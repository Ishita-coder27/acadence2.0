import mongoose from "mongoose";

// Something a learner finished in a linked app. The unique index makes sure the
// same interview can't be counted twice.
const appActivitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    app: { type: String, required: true },
    eventId: { type: String, required: true, maxlength: 100 },
    points: { type: Number, default: 0 },
  },
  { timestamps: true }
);
appActivitySchema.index({ userId: 1, app: 1, eventId: 1 }, { unique: true });

export default mongoose.model("AppActivity", appActivitySchema);
