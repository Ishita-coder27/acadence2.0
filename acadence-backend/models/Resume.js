import mongoose from "mongoose";

export const LIMITS = { name: 80, text: 40000, jobDescription: 10000 };

// One saved version of a learner's resume, with the scores it had at the time.
const resumeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: LIMITS.name },
    text: { type: String, required: true, maxlength: LIMITS.text },
    jobDescription: { type: String, default: "", maxlength: LIMITS.jobDescription },
    overall: { type: Number, min: 0, max: 100, required: true },
    ats: { type: Number, min: 0, max: 100, required: true },
    match: { type: Number, min: 0, max: 100, default: null }, // null: the job listed no known skills
    missing: [{ type: String, maxlength: 60 }],
  },
  { timestamps: true }
);

export default mongoose.model("Resume", resumeSchema);
