export type ImageMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/avif"
  | "image/gif";

const JPEG = [0xff, 0xd8, 0xff];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const GIF = [0x47, 0x49, 0x46, 0x38];
const RIFF = [0x52, 0x49, 0x46, 0x46];
const WEBP = [0x57, 0x45, 0x42, 0x50];
const FTYP = [0x66, 0x74, 0x79, 0x70];
const AVIF = [0x61, 0x76, 0x69, 0x66];

function matches(buf: Uint8Array, offset: number, signature: number[]): boolean {
  if (buf.length < offset + signature.length) return false;
  return signature.every((byte, index) => buf[offset + index] === byte);
}

export function detectImageType(buf: Uint8Array): ImageMimeType | null {
  if (matches(buf, 0, JPEG)) return "image/jpeg";
  if (matches(buf, 0, PNG)) return "image/png";
  if (matches(buf, 0, GIF)) return "image/gif";
  if (matches(buf, 0, RIFF) && matches(buf, 8, WEBP)) return "image/webp";
  if (matches(buf, 4, FTYP) && matches(buf, 8, AVIF)) return "image/avif";
  return null;
}
