// Draws a certificate on a canvas, so what you see is exactly what you download.
export const SIZE = { width: 1600, height: 1130 };

const INK = "#0e1214";
const MUTED = "#53606a";
const FIELD = "#0e1214";
const ROUTES = ["#2f6bff", "#00b37a", "#ff5a36", "#f5a800"];
const FONT = 'Archivo, "Helvetica Neue", Arial, sans-serif';
const CELL = 40;
const FIELD_WIDTH = CELL * 13;
const LEFT = 610; // where the text starts
const TEXT_WIDTH = SIZE.width - LEFT - 90;

/** Splits text into lines that fit, ending with "..." if there are too many. */
function wrap(ctx, text, width, maxLines) {
  const lines = [""];
  for (const word of text.split(/\s+/)) {
    const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (ctx.measureText(longer).width <= width || !lines.at(-1)) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  if (lines.length <= maxLines) return lines;
  let last = lines[maxLines - 1];
  while (last && ctx.measureText(`${last}...`).width > width) last = last.slice(0, -1);
  return [...lines.slice(0, maxLines - 1), `${last.trimEnd()}...`];
}

/** Writes lines and returns the y below them. Text shrinks until it fits. */
function write(ctx, text, { y, size, min = size, weight, wide = false, colour = INK, maxLines = 1, gap = 1.12 }) {
  let lines;
  if ("fontStretch" in ctx) ctx.fontStretch = wide ? "semi-expanded" : "normal";
  for (; ; size -= 4) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    lines = wrap(ctx, text, TEXT_WIDTH, maxLines);
    const fits = lines.every((l) => ctx.measureText(l).width <= TEXT_WIDTH) && !lines.at(-1).endsWith("...");
    if (fits || size <= min) break;
  }
  ctx.fillStyle = colour;
  lines.forEach((line, i) => ctx.fillText(line, LEFT, y + size + i * size * gap));
  return y + size + (lines.length - 1) * size * gap;
}

/** Four routes over a grid that end in one place. The same certificate always gets the same drawing. */
function drawRoutes(ctx, code) {
  let seed = [...code].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  ctx.fillStyle = FIELD;
  ctx.fillRect(0, 0, FIELD_WIDTH, SIZE.height);
  ctx.fillStyle = "#262c30";
  for (let x = CELL; x < FIELD_WIDTH; x += CELL) ctx.fillRect(x, 0, 1, SIZE.height);
  for (let y = CELL; y < SIZE.height; y += CELL) ctx.fillRect(0, y, FIELD_WIDTH, 1);

  const centre = (cell) => (cell + 0.5) * CELL;
  const goal = { x: 9, y: 5 };
  ROUTES.forEach((colour, i) => {
    const x1 = 1 + i * 3; // each route starts at the bottom, wanders, and joins the others
    const x2 = 2 + i * 2;
    const y1 = 15 + Math.floor(random() * 7);
    const y2 = goal.y + 3 + i;
    ctx.beginPath();
    ctx.moveTo(centre(x1), SIZE.height);
    for (const [x, y] of [[x1, y1 + 1], [x1 + Math.sign(x2 - x1), y1], [x2, y1], [x2, y2 + 1], [x2 + (goal.x > x2 ? 1 : 0), y2], [goal.x, y2], [goal.x, goal.y]]) ctx.lineTo(centre(x), centre(y));
    Object.assign(ctx, { strokeStyle: colour, lineWidth: 13, lineJoin: "miter", lineCap: "butt" });
    ctx.stroke();
  });
  ctx.fillStyle = "#fff";
  ctx.fillRect(centre(goal.x) - 40, centre(goal.y) - 40, 80, 80);
  Object.assign(ctx, { strokeStyle: FIELD, lineWidth: 11, lineCap: "square" });
  ctx.stroke(new Path2D(`M${centre(goal.x) - 19} ${centre(goal.y) + 1}l13 14l26 -29`));
}

export async function drawCertificate(canvas, { name, title, difficulty, lessons, score, skills, issuedAt, code }, address) {
  await Promise.all([`700 80px ${FONT}`, `500 30px ${FONT}`].map((font) => document.fonts.load(font))).catch(() => {});
  canvas.width = SIZE.width;
  canvas.height = SIZE.height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, SIZE.width, SIZE.height);
  drawRoutes(ctx, code);

  ctx.textBaseline = "alphabetic";
  let y = write(ctx, "Acadence certificate", { y: 90, size: 34, weight: 700, colour: MUTED });
  y = write(ctx, name, { y: y + 70, size: 116, min: 60, weight: 700, wide: true });
  y = write(ctx, "finished every lesson and passed the quiz in", { y: y + 38, size: 34, weight: 500, colour: MUTED });
  y = write(ctx, title, { y: y + 30, size: 66, min: 46, weight: 650, wide: true, maxLines: 3 });
  y = write(ctx, `${lessons} lessons, ${score}% in the quiz${difficulty ? `, ${difficulty} level` : ""}`, { y: y + 36, size: 32, weight: 700 });

  y += 26;
  for (const skill of skills) {
    if (y > 890) break; // keeps clear of the last lines
    y = write(ctx, skill, { y: y + 14, size: 27, weight: 500, colour: MUTED, maxLines: 1 });
  }

  const date = new Date(issuedAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  write(ctx, date, { y: 980, size: 30, weight: 700 });
  write(ctx, `Check it at ${address}`, { y: 1024, size: 25, min: 18, weight: 500, colour: MUTED });
}
