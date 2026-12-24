import express from "express";
import AppActivity from "../models/AppActivity.js";
import User from "../models/User.js";
import { authenticateApp } from "../middleware/appAuth.js";
import { recordActivity } from "../utils/activity.js";

const router = express.Router();
// Points for one finished interview or solved problem, and how many earn points a day.
const REWARDS = {
  voca: { points: 15, perDay: 3 },
  codevanta: { points: 10, perDay: 5 },
};
const DAY_MS = 24 * 60 * 60 * 1000;

// Voca reports finished interviews and Codevanta solved problems. They earn points
// and keep the streak going.
router.post("/", authenticateApp(...Object.keys(REWARDS)), async (req, res) => {
  try {
    const { userId } = req.user;
    const app = req.linkedApp;
    const eventId = typeof req.body.eventId === "string" ? req.body.eventId.trim() : "";
    if (!eventId || eventId.length > 100) return res.status(400).json({ message: "eventId is required" });

    // Anything above the daily limit still counts for the streak.
    const today = await AppActivity.countDocuments({
      userId,
      app,
      points: { $gt: 0 },
      createdAt: { $gt: new Date(Date.now() - DAY_MS) },
    });
    const points = today < REWARDS[app].perDay ? REWARDS[app].points : 0;

    try {
      await AppActivity.create({ userId, app, eventId, points });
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
