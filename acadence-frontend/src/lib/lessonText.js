// Lessons are written by AI in a mix of Markdown and simple HTML. This makes it all Markdown.
const CODE = /```[\s\S]*?(?:```|$)|`[^`\n]+`/g;
// Only real formatting tags are removed. "low <= high" and "List<String>" have to survive.
const LEFTOVER_TAGS = /<\/?(?:p|div|span|section|b|i|u|em|strong|h[1-6]|ul|ol|li|br|hr|a|code|pre|blockquote)(?:\s[^>]*)?\/?>/gi;
const ENTITIES = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&amp;": "&" };

const decode = (text) => text.replace(/&(?:lt|gt|quot|amp|#39);/g, (entity) => ENTITIES[entity]);
const list = (items, mark) => {
  let n = 0;
  return `\n${items.replace(/\s*<li[^>]*>\s*/gi, () => `\n${mark(++n)} `)}\n\n`;
};

export function toMarkdown(content) {
  if (!content) return "";

  // Set code aside, so nothing below can change it
  const code = [];
  const keep = (snippet) => `\u0000${code.push(snippet) - 1}\u0000`;

  return content
    .replace(CODE, keep)
    .replace(/<pre[^>]*>\s*(?:<code[^>]*>)?([\s\S]*?)(?:<\/code>)?\s*<\/pre>/gi, (_, body) => `\n\n${keep(`\`\`\`\n${decode(body)}\n\`\`\``)}\n\n`)
    .replace(/<code[^>]*>([^\n]*?)<\/code>/gi, (_, body) => keep(`\`${decode(body)}\``))
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level, text) => `\n\n${"#".repeat(level)} ${text.trim()}\n\n`)
    .replace(/<(b|strong)>([\s\S]*?)<\/\1>/gi, "**$2**")
    .replace(/<(i|em)>([\s\S]*?)<\/\1>/gi, "*$2*")
    .replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_, items) => list(items, (n) => `${n}.`))
    .replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_, items) => list(items, () => "-"))
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(LEFTOVER_TAGS, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\u0000(\d+)\u0000/g, (_, i) => code[i])
    .trim();
}
