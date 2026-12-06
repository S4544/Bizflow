import { AppError } from "./errors";

/** Safe demo attachment policy: small files, allowlisted MIME + extension pairs. Local demo storage only. */
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

export const ALLOWED_UPLOADS: Record<string, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "application/pdf": [".pdf"],
  "text/plain": [".txt"],
};

export function validateUpload(file: { name: string; type: string; size: number }): { ext: string } {
  if (file.size <= 0) throw new AppError("The file is empty.");
  if (file.size > MAX_UPLOAD_BYTES) throw new AppError("File is too large (maximum 2 MB).");
  const allowedExts = ALLOWED_UPLOADS[file.type];
  if (!allowedExts) throw new AppError("Unsupported file type. Allowed: JPG, PNG, WEBP, PDF, TXT.");
  const lower = file.name.toLowerCase();
  const ext = lower.includes(".") ? lower.slice(lower.lastIndexOf(".")) : "";
  if (!allowedExts.includes(ext)) throw new AppError("File extension does not match its type.");
  return { ext };
}

/** Basic magic-byte check so a renamed executable cannot pass as an image/PDF. */
export function sniffMatches(mime: string, bytes: Uint8Array): boolean {
  const startsWith = (sig: number[]) => sig.every((b, i) => bytes[i] === b);
  switch (mime) {
    case "image/jpeg":
      return startsWith([0xff, 0xd8, 0xff]);
    case "image/png":
      return startsWith([0x89, 0x50, 0x4e, 0x47]);
    case "image/webp":
      return startsWith([0x52, 0x49, 0x46, 0x46]) && bytes[8] === 0x57 && bytes[9] === 0x45;
    case "application/pdf":
      return startsWith([0x25, 0x50, 0x44, 0x46]);
    case "text/plain":
      return !bytes.slice(0, 512).includes(0);
    case "audio/ogg":
      // OggS
      return startsWith([0x4f, 0x67, 0x67, 0x53]);
    case "audio/wav":
      // RIFF....WAVE
      return startsWith([0x52, 0x49, 0x46, 0x46]) && bytes[8] === 0x57 && bytes[9] === 0x41 && bytes[10] === 0x56 && bytes[11] === 0x45;
    case "audio/mpeg":
      // ID3 tag or MPEG ADTS sync frame (0xFF 0xFB / 0xFF 0xF3 / 0xFF 0xF2)
      return startsWith([0x49, 0x44, 0x33]) || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    case "audio/webm":
      // EBML header 0x1A 0x45 0xDF 0xA3
      return startsWith([0x1a, 0x45, 0xdf, 0xa3]);
    case "audio/mp4":
      // ....ftyp at offset 4
      return bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
    default:
      return false;
  }
}

export const MAX_INTAKE_MEDIA_BYTES = 5 * 1024 * 1024;

export const ALLOWED_INTAKE_MEDIA: Record<string, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "application/pdf": [".pdf"],
  "audio/ogg": [".ogg", ".oga", ".opus"],
  "audio/mpeg": [".mp3", ".mpeg"],
  "audio/wav": [".wav"],
  "audio/webm": [".webm"],
  "audio/mp4": [".m4a", ".mp4", ".aac"],
};

export function validateIntakeMedia(file: { name: string; type: string; size: number; bytes: Uint8Array }): {
  ext: string;
  mediaKind: "IMAGE" | "AUDIO" | "DOCUMENT";
} {
  if (file.size <= 0) throw new AppError("Uploaded media file is empty.");
  if (file.size > MAX_INTAKE_MEDIA_BYTES) {
    throw new AppError("Intake media file exceeds the 5 MB limit.");
  }
  const normalizedMime = file.type.split(";")[0].trim().toLowerCase();
  const allowedExts = ALLOWED_INTAKE_MEDIA[normalizedMime];
  if (!allowedExts) {
    throw new AppError(
      "Unsupported intake media format. Allowed: JPG, PNG, WEBP, PDF, OGG, MP3, WAV, WEBM, M4A.",
    );
  }
  const lower = file.name.toLowerCase();
  const ext = lower.includes(".") ? lower.slice(lower.lastIndexOf(".")) : allowedExts[0];
  if (!allowedExts.includes(ext)) {
    throw new AppError("Intake media extension does not match its MIME type.");
  }
  if (!sniffMatches(normalizedMime, file.bytes)) {
    throw new AppError("Intake media binary header does not match its declared MIME type.");
  }
  const mediaKind: "IMAGE" | "AUDIO" | "DOCUMENT" = normalizedMime.startsWith("image/")
    ? "IMAGE"
    : normalizedMime.startsWith("audio/")
      ? "AUDIO"
      : "DOCUMENT";
  return { ext, mediaKind };
}
