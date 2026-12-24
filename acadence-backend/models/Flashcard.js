import mongoose from "mongoose";

export const CARD_LIMITS = { front: 300, back: 1000 };

const flashcardSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null }, // null: the learner's own cards
    front: { type: String, required: true, trim: true, maxlength: CARD_LIMITS.front },
    back: { type: String, required: true, trim: true, maxlength: CARD_LIMITS.back },
    // When it comes back, as a day in the learner's calendar, and how well it is known
    due: { type: String, required: true },
    interval: { type: Number, default: 0 }, // days; 0 means not learned yet
    ease: { type: Number, default: 2.5 },
    reviews: { type: Number, default: 0 },
    lapses: { type: Number, default: 0 },
  },
  { timestamps: true }
);
flashcardSchema.index({ userId: 1, due: 1 });

export default mongoose.model("Flashcard", flashcardSchema);
