import mongoose from "mongoose";

const studyPlanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    kind: { type: String, enum: ["interview", "exam"], required: true },
    goal: { type: String, required: true },
    date: { type: String, required: true }, // the exam or interview, as YYYY-MM-DD
    minutes: { type: Number, required: true },
    weekdays: [{ type: Number, min: 0, max: 6 }],
    topics: [{ type: String }], // most important first
    coding: [{ type: String }], // Codevanta topics
    tip: { type: String, default: "" },
    leftOut: [{ type: String }], // topics there is no time for
    days: [
      {
        _id: false,
        day: { type: String, required: true },
        tasks: [
          {
            kind: { type: String, required: true },
            app: { type: String, required: true },
            topic: { type: String, default: "" },
            title: { type: String, required: true },
            minutes: { type: Number, required: true },
            done: { type: Boolean, default: false },
          },
        ],
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("StudyPlan", studyPlanSchema);
