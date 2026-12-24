import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  profilePhoto: {
    type: String,
    default: null
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  // Hashed one-time codes. Never selected by default, so they can't end up in
  // an API response by accident.
  resetPasswordToken: { type: String, default: null, select: false },
  resetPasswordExpires: { type: Date, default: null, select: false },
  resetPasswordAttempts: { type: Number, default: 0, select: false },
  emailVerifyToken: { type: String, default: null, select: false },
  emailVerifyExpires: { type: Date, default: null, select: false },
  emailVerifyAttempts: { type: Number, default: 0, select: false },
  theme: {
    type: String,
    enum: ['light', 'dark'],
    default: 'light'
  },
  totalPoints: {
    type: Number,
    default: 0
  },
  activityLog: [{
    date: {
      type: Date,
      default: Date.now
    },
    lessonsCompleted: {
      type: Number,
      default: 0
    },
    points: {
      type: Number,
      default: 0
    },
    cardsReviewed: {
      type: Number,
      default: 0
    },
    early: {
      type: Boolean,
      default: false
    }
  }],
  badges: {
    earlyBird: { type: Boolean, default: false },
    perfectionist: { type: Boolean, default: false }
  },
  currentStreak: {
    type: Number,
    default: 0
  },
  longestStreak: {
    type: Number,
    default: 0
  },
  lastActivityDate: {
    type: Date
  },
  // What a learner gives to friends so they can send a request
  friendCode: { type: String, unique: true, sparse: true }
}, {
  timestamps: true // This adds createdAt and updatedAt automatically
});

export default mongoose.model('User', userSchema);