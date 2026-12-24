import crypto from "crypto";

const CODE_TTL_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

// A 6-digit code has only a million possibilities, so the stored hash is keyed
// with the server secret: a leaked database alone is not enough to recover it.
const hash = (code) =>
  crypto.createHmac("sha256", process.env.JWT_SECRET).update(String(code)).digest("hex");

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** Creates a code for `kind` ("resetPassword" or "emailVerify") on the user. Caller saves. */
export function issueCode(user, kind) {
  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
  user[`${kind}Token`] = hash(code);
  user[`${kind}Expires`] = new Date(Date.now() + CODE_TTL_MS);
  user[`${kind}Attempts`] = 0;
  return code;
}

export function clearCode(user, kind) {
  user[`${kind}Token`] = null;
  user[`${kind}Expires`] = null;
  user[`${kind}Attempts`] = 0;
}

/**
 * Checks a code. Each check first uses up one attempt in the database, so
 * parallel guesses cannot get past the limit. `User` is the mongoose model.
 */
export async function checkCode(User, userId, kind, code) {
  const user = await User.findOneAndUpdate(
    {
      _id: userId,
      [`${kind}Token`]: { $ne: null },
      [`${kind}Expires`]: { $gt: new Date() },
      [`${kind}Attempts`]: { $lt: MAX_ATTEMPTS },
    },
    { $inc: { [`${kind}Attempts`]: 1 } },
    { new: true }
  ).select(`+${kind}Token`);
  if (!user) return false;
  return safeEqual(user[`${kind}Token`], hash(String(code).trim()));
}
