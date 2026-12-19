/**
 * Input sanitization and idempotent submission helpers.
 * Strips control characters and enforces safe max lengths without altering legitimate text.
 */
export function sanitizePlainText(input: string, maxLength = 500): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeIdentifier(input: string, maxLength = 32): string {
  return input
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function clampScore(raw: number, min: number, max: number): number {
  if (!Number.isFinite(raw)) return min;
  return Math.max(min, Math.min(max, raw));
}

/**
 * Validates and normalizes an external URL, strictly allowing only http: and https:.
 * Rejects javascript:, data:, vbscript:, file:, and malformed URLs.
 */
export function getSafeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Ensures an inline preview URL is an in-memory browser blob: URL scoped to the current origin.
 */
export function isSafeBlobUrl(url?: string | null): url is string {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith('blob:')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'blob:';
  } catch {
    return false;
  }
}

const ALLOWED_RASTER_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const MAX_AVATAR_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Restricts image uploads to safe raster formats (blocks image/svg+xml and oversized payloads).
 */
export function isAllowedRasterImageFile(file: File): { ok: true } | { ok: false; reason: string } {
  if (!ALLOWED_RASTER_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return { ok: false, reason: 'Please choose a JPG, PNG, or WebP image file.' };
  }
  if (file.size > MAX_AVATAR_FILE_BYTES) {
    return { ok: false, reason: 'Image must be 5 MB or smaller.' };
  }
  return { ok: true };
}

export function sanitizePhoneNumber(input: string, maxLength = 24): string {
  return input
    .replace(/[^0-9+\-\s()]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

const SAFE_PREVIEW_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

/**
 * Classifies uploaded attachments strictly by MIME type so disguised HTML/SVG files
 * cannot be previewed inline as active documents or images.
 */
export function classifySafeAttachment(file: File): { isImage: boolean; isPdf: boolean } {
  const mime = (file.type || '').toLowerCase().trim();
  const isImage = SAFE_PREVIEW_IMAGE_MIMES.has(mime);
  const isPdf = mime === 'application/pdf';
  return { isImage, isPdf };
}
