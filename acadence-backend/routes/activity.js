import express from "express";
import AppActivity from "../models/AppActivity.js";
import User from "../models/User.js";
import { authenticateApp } from "../middleware/appAuth.js";
import { recordActivity } from "../utils/activity.js";

const router = express.Router();
const INTERVIEW_POINTS = 15;
const REWARDED_PER_DAY = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

// Voca reports a finished interview: it earns points and keeps the streak going.
router.post("/", authenticateApp("voca"), async (req, res) => {
  try {
    const { userId } = req.user;
    const eventId = typeof req.body.eventId === "string" ? req.body.eventId.trim() : "";
    if (!eventId || eventId.length > 64) return res.status(400).json({ message: "eventId is required" });

    // Extra interviews still count for the streak, just not for more points.
    const today = await AppActivity.countDocuments({
      userId,
      app: "voca",
      points: { $gt: 0 },
      createdAt: { $gt: new Date(Date.now() - DAY_MS) },
    });
    const points = today < REWARDED_PER_DAY ? INTERVIEW_POINTS : 0;

    try {
      await AppActivity.create({ userId, app: "voca", eventId, points });
    } catch (error) {
      if (error.code === 11000) return res.json({ pointsAwarded: 0, alreadyCounted: true });
      throw error;
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    recordActivity(user, { points, tzOffset: req.headers["x-timezone-offset"] });
    await user.save();
    res.status(201).json({ pointsAwarded: points });
  } catch (error) {
    console.error("Activity route error:", error.message);
    res.status(500).json({ message: "Something went wrong" });
  }
});

export default router;
