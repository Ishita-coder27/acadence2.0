/** An error whose message is meant for the learner. */
export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

/** Wraps a route: HttpErrors reach the learner, anything else is logged and hidden. */
export const route = (handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (error) {
    if (error instanceof HttpError) return res.status(error.status).json({ message: error.message, ...error.extra });
    console.error(`${req.method} ${req.baseUrl}${req.route?.path || ""} failed:`, error.message);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
};

/** A trimmed string of at most `max` characters, or "" for anything that isn't text. */
export const cleanText = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
