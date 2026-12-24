import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  topic: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  difficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner'
  },
  estimatedDuration: {
    type: String,
    trim: true
  },
  learningObjectives: [{
    type: String,
    trim: true
  }],
  totalLessons: {
    type: Number,
    default: 0
  },
  completedLessons: {
    type: Number,
    default: 0
  },
  // Where the course came from. Outlines and hand-made courses can't earn a certificate.
  source: {
    type: String,
    enum: ['ai', 'notes', 'outline', 'custom'],
    default: 'ai'
  }
}, {
  timestamps: true // This adds createdAt and updatedAt automatically
});

export default mongoose.model('Course', courseSchema);