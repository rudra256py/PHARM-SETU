// lib/validate.ts - checks that an uploaded "image" really is a JPEG / PNG / WEBP (by its first bytes), not just labelled as one.
export type ImageMime = "image/jpeg" | "image/png" | "image/webp";

export function sniffImage(b64: string): ImageMime | null {
  try {
    const head = Buffer.from(b64.slice(0, 32), "base64");
    if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "image/jpeg";
    if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
    if (head.subarray(0, 4).toString("latin1") === "RIFF" && head.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  } catch { /* fall through */ }
  return null;
}
