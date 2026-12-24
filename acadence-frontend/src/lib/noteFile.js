const MAX_BYTES = 10 * 1024 * 1024;
const MAX_SIDE = 2200; // enough to read handwriting
const TEXT_FILE = /\.(txt|md|markdown)$/i;

export const ACCEPT = ".pdf,.txt,.md,image/png,image/jpeg,image/webp";

async function shrinkPhoto(file) {
  const photo = await createImageBitmap(file).catch(() => {
    throw new Error("This photo can't be opened. Save it as a JPG and try again.");
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(photo.width, photo.height));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(photo.width * scale), height: Math.round(photo.height * scale) });
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // JPEG has no transparency
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
  photo.close();
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
}

/** Gets a chosen file ready to send: { text } for plain text, { file, type } for a PDF or photo. */
export async function readNoteFile(file) {
  if (TEXT_FILE.test(file.name) || file.type === "text/plain") return { text: await file.text() };
  if (file.type.startsWith("image/")) return { file: await shrinkPhoto(file), type: "image/jpeg" };
  if (file.type !== "application/pdf") throw new Error("Choose a PDF, a photo or a text file. Save Word files as PDF first.");
  if (file.size > MAX_BYTES) throw new Error("That file is too large. The limit is 10 MB.");
  return { file, type: "application/pdf" };
}
