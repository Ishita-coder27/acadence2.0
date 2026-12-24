import mongoose from "mongoose";

// One-time sign-in codes handed to the linked apps. Only a hash is stored.
const ssoTicketSchema = new mongoose.Schema({
  codeHash: { type: String, required: true, unique: true },
  app: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export default mongoose.model("SsoTicket", ssoTicketSchema);
