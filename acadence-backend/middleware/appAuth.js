import crypto from "crypto";
import jwt from "jsonwebtoken";

const ISSUED_FOR = "7d";

// Signed with its own key, so an app's token can never pass as a learner's
// login (or the other way round).
const key = () => crypto.createHmac("sha256", process.env.JWT_SECRET).update("linked-app-token").digest();

/** Lets one linked app act for one learner, on the few routes that allow that app. */
export const signAppToken = (userId, app) =>
  jwt.sign({ userId: String(userId), app }, key(), { expiresIn: ISSUED_FOR });

/** Only accepts tokens that belong to one of the named apps. */
export const authenticateApp = (...apps) => (req, res, next) => {
  const token = (req.headers.authorization || "").split(" ")[1];
  try {
    const { userId, app } = jwt.verify(token, key());
    if (!apps.includes(app)) return res.status(403).json({ message: "This app can't do that" });
    req.user = { id: userId, userId };
    req.linkedApp = app;
    next();
  } catch {
    res.status(401).json({ message: "Please open this app from Acadence again" });
  }
};
