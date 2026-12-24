import express from "express";
import mongoose from "mongoose";
import Resume, { LIMITS } from "../models/Resume.js";
import { authenticateApp } from "../middleware/appAuth.js";

const router = express.Router();
const MAX_SAVED = 20;

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const serverError = (res, error) => {
  console.error("Resume route error:", error.message);
  res.status(500).json({ message: "Something went wrong. Please try again." });
};

// Looks up one of the learner's own resumes.
const findOwn = (req) =>
  mongoose.isValidObjectId(req.params.id)
    ? Resume.findOne({ _id: req.params.id, userId: req.user.userId })
    : null;

// Resume Lab saves a version after a scan
router.post("/", authenticateApp("resume"), async (req, res) => {
  try {
    const { body } = req;
    if ((await Resume.countDocuments({ userId: req.user.userId })) >= MAX_SAVED) {
      return res.status(409).json({ message: `You can keep ${MAX_SAVED} versions. Delete one to save another.` });
    }
    const resume = await Resume.create({
      userId: req.user.userId,
      name: text(body.name, LIMITS.name),
      text: text(body.text, LIMITS.text),
      jobDescription: text(body.jobDescription, LIMITS.jobDescription),
      overall: body.overall,
      ats: body.ats,
      match: body.match,
      missing: (Array.isArray(body.missing) ? body.missing : []).slice(0, 15).map((s) => text(s, 60)),
    });
    res.status(201).json({ id: resume._id });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: "Give this version a name and scan a resume first" });
    }
    serverError(res, error);
  }
});

// The list leaves out the resume text, which can be long
router.get("/", authenticateApp("resume", "voca"), async (req, res) => {
  try {
    const resumes = await Resume.find({ userId: req.user.userId })
      .select("name overall ats match missing createdAt")
      .sort({ createdAt: -1 });
    res.json(resumes);
  } catch (error) {
    serverError(res, error);
  }
});

// Voca reads one version to prepare an interview about it
router.get("/:id", authenticateApp("voca"), async (req, res) => {
  try {
    const resume = await findOwn(req);
    if (!resume) return res.status(404).json({ message: "Resume not found" });
    res.json({ id: resume._id, name: resume.name, text: resume.text, jobDescription: resume.jobDescription });
  } catch (error) {
    serverError(res, error);
  }
});

router.delete("/:id", authenticateApp("resume"), async (req, res) => {
  try {
    const resume = await findOwn(req);
    if (!resume) return res.status(404).json({ message: "Resume not found" });
    await resume.deleteOne();
    res.json({ message: "Deleted" });
  } catch (error) {
    serverError(res, error);
  }
});

export default router;
