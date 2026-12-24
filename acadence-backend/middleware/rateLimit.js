import { rateLimit } from "express-rate-limit";

const limiter = (windowMs, limit, message, extra = {}) =>
  rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, message: { message, error: message }, ...extra });

// Password, code and sign-in checks, counted per IP address.
export const authLimiter = limiter(15 * 60 * 1000, 60, "Too many attempts. Please wait a few minutes.");

// AI calls cost quota, so they are counted per learner.
export const aiLimiter = limiter(60 * 60 * 1000, 60, "You've used the AI a lot this hour. Please try again later.", {
  keyGenerator: (req) => String(req.user.userId),
});

// Pages anyone can open, such as checking a certificate, counted per IP address.
export const publicLimiter = limiter(15 * 60 * 1000, 120, "Too many requests. Please wait a few minutes.");

// Friend requests are limited, so nobody can find people by guessing codes.
export const friendLimiter = limiter(60 * 60 * 1000, 30, "Too many friend requests. Please try again later.", {
  keyGenerator: (req) => String(req.user.userId),
});
