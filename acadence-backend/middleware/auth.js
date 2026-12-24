import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: 'Access token is required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Older tokens carry 'id', newer ones 'userId': expose both.
    const id = decoded.userId || decoded.id;
    req.user = { ...decoded, id, userId: id };
    next();
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Please log in again.' });
  }
};

// Admins are listed by email in ADMIN_EMAILS (comma separated). With none set,
// admin routes are closed to everyone.
const requireAdmin = async (req, res, next) => {
  try {
    const admins = (process.env.ADMIN_EMAILS || '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    const user = await User.findById(req.user.userId);
    if (user?.emailVerified && admins.includes(user.email)) return next();
    res.status(403).json({ message: 'Admins only' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export { authenticateToken, requireAdmin };
