import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Quiz from '../models/Quiz.js';
import { authenticateToken } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../config/email.js';
import { issueCode, checkCode, clearCode } from '../utils/codes.js';
import { liveStreak } from '../utils/activity.js';

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 6;
const MAX_PHOTO_CHARS = 400 * 1024;

const cleanEmail = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '');
const hashPassword = (password) => bcrypt.hash(password, 10);
const validPassword = (value) => typeof value === 'string' && value.length >= MIN_PASSWORD;

const signToken = (user) =>
  jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '24h' });

const PRIVATE_FIELDS = [
  'password',
  'resetPasswordToken', 'resetPasswordExpires', 'resetPasswordAttempts',
  'emailVerifyToken', 'emailVerifyExpires', 'emailVerifyAttempts',
];

// What a learner's own browser gets to see about their account.
const toProfile = (user, req) => {
  const profile = user.toObject();
  for (const field of PRIVATE_FIELDS) delete profile[field];
  return {
    ...profile,
    id: user._id,
    currentStreak: liveStreak(user, req.headers['x-timezone-offset']),
  };
};

const serverError = (res, error) => {
  console.error('User route error:', error.message);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
};

// Register a new user
router.post('/register', authLimiter, async (req, res) => {
  try {
    const email = cleanEmail(req.body.email);
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const { password } = req.body;

    if (!name) return res.status(400).json({ message: 'Name is required' });
    if (!EMAIL_REGEX.test(email)) return res.status(400).json({ message: 'Please enter a valid email address' });
    if (!validPassword(password)) {
      return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD} characters` });
    }
    if (await User.exists({ email })) return res.status(400).json({ message: 'User already exists' });

    const user = await User.create({ email, name, password: await hashPassword(password) });
    res.status(201).json({
      message: 'User registered successfully',
      token: signToken(user),
      user: toProfile(user, req),
    });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: 'User already exists' });
    serverError(res, error);
  }
});

// Login user
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { password } = req.body;
    const user = await User.findOne({ email: cleanEmail(req.body.email) });
    if (!user || typeof password !== 'string' || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Perfect scores from before the badge existed still count.
    if (
      !user.badges.perfectionist &&
      (await Quiz.exists({ attempts: { $elemMatch: { userId: user._id, score: 100 } } }))
    ) {
      user.badges.perfectionist = true;
      await user.save();
    }

    res.json({ message: 'Login successful', token: signToken(user), user: toProfile(user, req) });
  } catch (error) {
    serverError(res, error);
  }
});

// Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(toProfile(user, req));
  } catch (error) {
    serverError(res, error);
  }
});

// Update user profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { name, theme } = req.body;
    const changes = {};
    if (typeof name === 'string' && name.trim()) changes.name = name.trim();
    if (['light', 'dark'].includes(theme)) changes.theme = theme;

    const user = await User.findByIdAndUpdate(req.user.userId, changes, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'Profile updated successfully', user: toProfile(user, req) });
  } catch (error) {
    serverError(res, error);
  }
});

// Update user password
router.put('/password', authLimiter, authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!validPassword(newPassword)) {
      return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD} characters` });
    }

    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!(await bcrypt.compare(String(currentPassword || ''), user.password))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    user.password = await hashPassword(newPassword);
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    serverError(res, error);
  }
});

// Update profile photo (the browser shrinks it to a small square first)
router.put('/profile-photo', authenticateToken, async (req, res) => {
  try {
    const { profilePhoto } = req.body;
    if (typeof profilePhoto !== 'string' || !/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(profilePhoto)) {
      return res.status(400).json({ message: 'Please choose a PNG, JPG or WebP image' });
    }
    if (profilePhoto.length > MAX_PHOTO_CHARS) {
      return res.status(413).json({ message: 'That photo is too large' });
    }

    const user = await User.findByIdAndUpdate(req.user.userId, { profilePhoto }, { new: true });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'Profile photo updated successfully', user: toProfile(user, req) });
  } catch (error) {
    serverError(res, error);
  }
});

// Email a code that proves the learner owns their address
router.post('/verify-email/send', authLimiter, authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.emailVerified) return res.json({ message: 'Your email is already verified', alreadyVerified: true });

    const code = issueCode(user, 'emailVerify');
    await user.save();
    try {
      await sendVerificationEmail(user.email, code, user.name);
    } catch {
      return res.status(503).json({ message: "We couldn't send the email. Please try again later." });
    }
    res.json({ message: `We sent a 6-digit code to ${user.email}` });
  } catch (error) {
    serverError(res, error);
  }
});

router.post('/verify-email', authLimiter, authenticateToken, async (req, res) => {
  try {
    if (!(await checkCode(User, req.user.userId, 'emailVerify', req.body.code))) {
      return res.status(400).json({ message: 'Invalid or expired code' });
    }
    const user = await User.findById(req.user.userId);
    user.emailVerified = true;
    clearCode(user, 'emailVerify');
    await user.save();
    res.json({ message: 'Email verified', user: toProfile(user, req) });
  } catch (error) {
    serverError(res, error);
  }
});

// Forgot password - email a reset code
router.post('/forgot-password', authLimiter, async (req, res) => {
  try {
    const email = cleanEmail(req.body.email);
    if (!email) return res.status(400).json({ message: 'Email is required' });

    // Same answer whether or not the account exists.
    const reply = { message: 'If an account with that email exists, a reset code is on its way.', success: true };
    const user = await User.findOne({ email });
    if (!user) return res.json(reply);

    const code = issueCode(user, 'resetPassword');
    await user.save();
    try {
      await sendPasswordResetEmail(user.email, code, user.name);
    } catch {
      return res.status(503).json({ message: "We couldn't send the email. Please try again later.", success: false });
    }
    res.json(reply);
  } catch (error) {
    serverError(res, error);
  }
});

// Reset password with the emailed code
router.post('/reset-password', authLimiter, async (req, res) => {
  try {
    const { resetCode, newPassword } = req.body;
    const email = cleanEmail(req.body.email);
    if (!email || !resetCode || !newPassword) {
      return res.status(400).json({ message: 'Email, reset code, and new password are required' });
    }
    if (!validPassword(newPassword)) {
      return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD} characters` });
    }

    const user = await User.findOne({ email });
    if (!user || !(await checkCode(User, user._id, 'resetPassword', resetCode))) {
      return res.status(400).json({ message: 'Invalid or expired reset code' });
    }

    user.password = await hashPassword(newPassword);
    user.emailVerified = true; // the code only reached the owner of this address
    clearCode(user, 'resetPassword');
    await user.save();
    res.json({ message: 'Password reset successful. You can now log in with your new password.', success: true });
  } catch (error) {
    serverError(res, error);
  }
});

// Get user by ID. Learners can only read their own account.
// Keep this last: it would otherwise swallow routes such as /profile.
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    if (req.params.id !== String(req.user.userId)) {
      return res.status(403).json({ message: 'You can only view your own account' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(toProfile(user, req));
  } catch (error) {
    serverError(res, error);
  }
});

export default router;
