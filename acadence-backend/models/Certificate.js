import mongoose from "mongoose";

// Everything on the certificate is copied here, so it stays valid if the course is deleted.
const certificateSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    title: { type: String, required: true },
    difficulty: { type: String },
    fromNotes: { type: Boolean, default: false },
    lessons: { type: Number, required: true },
    score: { type: Number, required: true },
    skills: [{ type: String }],
  },
  { timestamps: true }
);
certificateSchema.index({ userId: 1, courseId: 1 }, { unique: true });

export default mongoose.model("Certificate", certificateSchema);
