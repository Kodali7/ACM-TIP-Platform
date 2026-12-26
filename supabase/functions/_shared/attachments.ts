export const maxFileBytes = 12 * 1024 * 1024;
export const maxEncodedBytes = Math.ceil(maxFileBytes / 3) * 4;
export const fileHelp = "Choose a PNG, JPEG, WebP or PDF up to 12 MB.";
export function validateFile(bytes: Uint8Array, mime: string) {
  if (!bytes.length || bytes.length > maxFileBytes) throw Error(fileHelp);
  const head = String.fromCharCode(...bytes.subarray(0, 16));
  const valid =
    (mime === "application/pdf" &&
      head.startsWith("%PDF-") &&
      String.fromCharCode(...bytes.slice(-1024))
        .trimEnd()
        .endsWith("%%EOF")) ||
    (mime === "image/png" && head.startsWith("\x89PNG\r\n\x1a\n")) ||
    (mime === "image/jpeg" && head.startsWith("\xff\xd8\xff")) ||
    (mime === "image/webp" &&
      head.startsWith("RIFF") &&
      head.slice(8, 15) === "WEBPVP8" &&
      new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(
        4,
        true,
      ) ===
        bytes.length - 8);
  if (!valid)
    throw Error("File contents do not match the selected type. " + fileHelp);
}
// The browser converts all accepted image types to WebP before transport.
export function decodeAttachment(value: unknown) {
  if (typeof value !== "string") throw Error(fileHelp);
  const prefix = /^data:(application\/pdf|image\/webp);base64,/.exec(value);
  if (!prefix || value.length - prefix[0].length > maxEncodedBytes)
    throw Error(fileHelp);
  const raw = atob(value.slice(prefix[0].length));
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const mime = prefix[1];
  validateFile(bytes, mime);
  return {
    bytes,
    mime,
    extension: mime === "application/pdf" ? "pdf" : "webp",
  };
}
