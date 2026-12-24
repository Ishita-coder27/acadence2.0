import mongoose from "mongoose";

export const MAX_DRAFT_CHARS = 60000;

// What a learner has typed in Resume Lab's builder. Kept as text, because only Resume Lab knows its shape.
const resumeDraftSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    draft: { type: String, required: true, maxlength: MAX_DRAFT_CHARS },
    revision: { type: Number, required: true }, // rises with every save, so a late one can't undo a newer one
  },
  { timestamps: true }
);

export default mongoose.model("ResumeDraft", resumeDraftSchema);
