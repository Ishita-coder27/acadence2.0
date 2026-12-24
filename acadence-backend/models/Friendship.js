import mongoose from "mongoose";

// One document per pair. `pair` is both ids in a fixed order, so two people can't be linked twice.
const friendshipSchema = new mongoose.Schema(
  {
    pair: { type: String, required: true, unique: true },
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    accepted: { type: Boolean, default: false },
  },
  { timestamps: true }
);
friendshipSchema.index({ users: 1 });

export const pairOf = (a, b) => [String(a), String(b)].sort().join(":");

export default mongoose.model("Friendship", friendshipSchema);
