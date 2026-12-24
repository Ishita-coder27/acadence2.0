import express from "express";
import mongoose from "mongoose";
import AppActivity from "../models/AppActivity.js";
import Friendship, { pairOf } from "../models/Friendship.js";
import User from "../models/User.js";
import { authenticateToken } from "../middleware/auth.js";
import { friendLimiter } from "../middleware/rateLimit.js";
import { liveStreak, recordActivity } from "../utils/activity.js";
import { addDays, mondayOf, offsetOf, startOf, todayFor } from "../utils/days.js";
import { HttpError, route } from "../utils/http.js";
import { readCode, shortCode } from "../utils/shortCode.js";
import { CHALLENGE_POINTS, challengeFor, lastWeek, sumWeek } from "../utils/week.js";

const router = express.Router();
router.use(authenticateToken);

const MAX_FRIENDS = 50;
const APP_METRICS = { code: "codevanta", talk: "voca" };

const newCode = async (userId) => {
  const friendCode = shortCode(2);
  await User.updateOne({ _id: userId }, { friendCode });
  return friendCode;
};

/** How many problems and interviews each person finished since `since`: { "<userId>": { code, talk } }. */
async function appCounts(userIds, since) {
  const rows = await AppActivity.aggregate([
    { $match: { userId: { $in: userIds }, app: { $in: Object.values(APP_METRICS) }, createdAt: { $gte: since } } },
    { $group: { _id: { user: "$userId", app: "$app" }, count: { $sum: 1 } } },
  ]);
  const count = (id, app) => rows.find((r) => String(r._id.user) === String(id) && r._id.app === app)?.count || 0;
  return Object.fromEntries(userIds.map((id) => [String(id), { code: count(id, APP_METRICS.code), talk: count(id, APP_METRICS.talk) }]));
}

const claimed = (userId, monday) => AppActivity.exists({ userId, app: "challenge", eventId: monday });

router.get("/", route(async (req, res) => {
  const { userId } = req.user;
  const offset = offsetOf(req);
  const monday = mondayOf(todayFor(offset));
  const challenge = challengeFor(monday);

  const links = await Friendship.find({ users: userId }).lean();
  const otherOf = (link) => link.users.find((id) => String(id) !== String(userId));
  const friendIds = links.filter((l) => l.accepted).map(otherOf);
  const incoming = links.filter((l) => !l.accepted && String(l.requestedBy) !== String(userId));

  const [people, senders, counts] = await Promise.all([
    User.find({ _id: { $in: [userId, ...friendIds] } }).select("name activityLog currentStreak lastActivityDate friendCode"),
    User.find({ _id: { $in: incoming.map(otherOf) } }).select("name"),
    appCounts([new mongoose.Types.ObjectId(String(userId)), ...friendIds], startOf(monday, offset)),
  ]);
  const me = people.find((p) => String(p._id) === String(userId));
  if (!me) throw new HttpError(404, "User not found");

  const board = people
    .map((person) => {
      const week = { ...sumWeek(person.activityLog, monday), ...counts[String(person._id)] };
      return {
        id: person._id, name: person.name, me: person === me,
        points: week.points, lessons: week.lessons, streak: liveStreak(person, offset),
        challenge: Math.min(week[challenge.metric], challenge.goal),
      };
    })
    .sort((a, b) => b.points - a.points || b.lessons - a.lessons || a.name.localeCompare(b.name));

  const before = people.map((p) => ({ name: p.name, me: p === me, points: sumWeek(p.activityLog, lastWeek(monday)).points }));
  const best = before.sort((a, b) => b.points - a.points)[0];
  const mine = board.find((p) => p.me).challenge;
  res.json({
    code: me.friendCode || (await newCode(userId)),
    board,
    requests: senders.map((s) => ({ id: s._id, name: s.name })),
    waiting: links.length - friendIds.length - incoming.length,
    lastWinner: people.length > 1 && best.points > 0 ? best : null,
    challenge: {
      title: challenge.title, goal: challenge.goal, metric: challenge.metric, mine, reward: CHALLENGE_POINTS,
      claimed: Boolean(await claimed(userId, monday)), endsOn: addDays(monday, 6),
    },
  });
}));

const findByCode = async (code) => {
  const friendCode = readCode(code);
  const person = friendCode.length === 9 && (await User.findOne({ friendCode }).select("name"));
  if (!person) throw new HttpError(404, "Nobody has this friend code. Ask your friend to send it again.");
  return person;
};

// Sends a request. If that person already asked first, this makes you friends.
router.post("/requests", friendLimiter, route(async (req, res) => {
  const { userId } = req.user;
  const person = await findByCode(req.body.code);
  if (String(person._id) === String(userId)) throw new HttpError(400, "That's your own code. Send it to a friend!");
  if ((await Friendship.countDocuments({ users: userId })) >= MAX_FRIENDS) throw new HttpError(409, `You can have ${MAX_FRIENDS} friends`);

  const pair = pairOf(userId, person._id);
  let link = await Friendship.findOne({ pair });
  if (!link) {
    try {
      await Friendship.create({ pair, users: [userId, person._id], requestedBy: userId });
      return res.status(201).json({ name: person.name, status: "requested" });
    } catch (error) {
      if (error.code !== 11000) throw error;
      link = await Friendship.findOne({ pair }); // both asked at the same moment
    }
  }
  if (link.accepted) return res.json({ name: person.name, status: "friends" });
  if (String(link.requestedBy) === String(userId)) return res.json({ name: person.name, status: "requested" });
  link.accepted = true;
  await link.save();
  res.json({ name: person.name, status: "friends" });
}));

router.post("/requests/:id/accept", route(async (req, res) => {
  const { userId } = req.user;
  // Only the person who was asked can accept
  const link = await Friendship.findOneAndUpdate(
    { pair: pairOf(userId, req.params.id), accepted: false, requestedBy: { $ne: userId } },
    { accepted: true }
  );
  if (!link) throw new HttpError(404, "This request is no longer there");
  res.json({ status: "friends" });
}));

// A new code, so an old one that was shared too widely stops working
router.post("/code", route(async (req, res) => {
  res.json({ code: await newCode(req.user.userId) });
}));

router.post("/challenge/claim", route(async (req, res) => {
  const { userId } = req.user;
  const offset = offsetOf(req);
  const monday = mondayOf(todayFor(offset));
  const challenge = challengeFor(monday);
  const user = await User.findById(userId);
  const counts = await appCounts([user._id], startOf(monday, offset));
  const reached = { ...sumWeek(user.activityLog, monday), ...counts[String(userId)] }[challenge.metric];
  if (reached < challenge.goal) throw new HttpError(403, "You haven't finished this challenge yet");

  try {
    await AppActivity.create({ userId, app: "challenge", eventId: monday, points: CHALLENGE_POINTS });
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, "You already have the points for this week");
    throw error;
  }
  recordActivity(user, { points: CHALLENGE_POINTS, tzOffset: offset });
  await user.save();
  res.json({ pointsAwarded: CHALLENGE_POINTS });
}));

// Declines a request, takes one back, or ends a friendship
router.delete("/:id", route(async (req, res) => {
  const { deletedCount } = await Friendship.deleteOne({ pair: pairOf(req.user.userId, req.params.id) });
  if (!deletedCount) throw new HttpError(404, "You're not connected to this person");
  res.json({ message: "Removed" });
}));

export default router;
