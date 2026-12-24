/**
 * Reads the JSON object or array out of an AI reply. Clean JSON is used as is:
 * tidying it first would corrupt lessons that contain code, braces or quotes.
 */
export function parseAiJson(text) {
  const raw = String(text || "").trim();
  try {
    return JSON.parse(raw);
  } catch {
    const start = raw.search(/[[{]/);
    if (start === -1) throw new Error("No JSON found in the AI response");
    const end = raw.lastIndexOf(raw[start] === "{" ? "}" : "]");
    const body = raw.slice(start, end + 1);
    try {
      return JSON.parse(body);
    } catch {
      return JSON.parse(body.replace(/,\s*([}\]])/g, "$1")); // trailing commas
    }
  }
}
