import express from "express";
import crypto from "crypto";
import User from "../models/User.js";
import SsoTicket from "../models/SsoTicket.js";
import { getApp } from "../config/apps.js";
import { authenticateToken } from "../middleware/auth.js";
import { signAppToken } from "../middleware/appAuth.js";
import { authLimiter } from "../middleware/rateLimit.js";

const router = express.Router();
// Long enough for the other app's server to wake up first: on a free plan that takes about a minute
const TICKET_TTL_MS = 5 * 60 * 1000;

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");
const sameSecret = (a, b) =>
  crypto.timingSafeEqual(Buffer.from(sha256(String(a))), Buffer.from(sha256(String(b))));

// The signed-in learner opens one of the linked apps.
router.post("/launch", authenticateToken, async (req, res) => {
  try {
    const name = String(req.body.app || "");
    const app = getApp(name);
    if (!app) return res.status(404).json({ message: "Unknown app" });

    const user = await User.findById(req.user.userId);
    if (!user) return res.status(401).json({ message: "Please log in again" });

    // Without a shared secret the app still opens, just not signed in.
    if (!app.secret()) return res.json({ url: app.url(), signedIn: false });

    // The other apps match accounts by email, so the address must be proven
    // first. Otherwise anyone could register someone else's email here and
    // walk into that person's account there.
    if (!user.emailVerified) {
      return res.status(403).json({
        code: "EMAIL_NOT_VERIFIED",
        message: "Verify your email to open this app with your Acadence account",
      });
    }

    const code = crypto.randomBytes(32).toString("base64url");
    await SsoTicket.create({
      codeHash: sha256(code),
      app: name,
      userId: user._id,
      expiresAt: new Date(Date.now() + TICKET_TTL_MS),
    });
    res.json({ url: app.link(app.url(), code), signedIn: true });
  } catch (error) {
    console.error("SSO launch failed:", error.message);
    res.status(500).json({ message: "Could not open the app. Please try again." });
  }
});

// Called by the linked app's server to swap a code for the learner's identity.
router.post("/redeem", authLimiter, async (req, res) => {
  try {
    const { app: name, code } = req.body;
    const app = getApp(String(name || ""));
    const secret = app?.secret();
    if (!secret || !sameSecret(req.headers["x-sso-secret"] || "", secret)) {
      return res.status(401).json({ message: "Not allowed" });
    }
    if (typeof code !== "string" || !code) {
      return res.status(400).json({ message: "Code is required" });
    }

    // Deleting while reading makes the code usable exactly once.
    const ticket = await SsoTicket.findOneAndDelete({
      codeHash: sha256(code),
      app: String(name),
      expiresAt: { $gt: new Date() },
    });
    const user = ticket && (await User.findById(ticket.userId));
    if (!user) return res.status(400).json({ message: "This sign-in link has expired" });

    res.json({
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      // For the app's server only. What it may do with it depends on the app.
      token: signAppToken(user._id, String(name)),
    });
  } catch (error) {
    console.error("SSO redeem failed:", error.message);
    res.status(500).json({ message: "Sign-in failed" });
  }
});

export default router;
