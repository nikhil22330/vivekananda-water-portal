import fs from 'node:fs';
import path from 'node:path';

export const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
export const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Inspects file magic bytes on disk to prevent spoofed Content-Type uploads.
 */
export function verifyUploadedFileSignature(filePath: string, kind: 'video' | 'image'): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(16);
    const bytesRead = fs.readSync(fd, buf, 0, 16, 0);
    fs.closeSync(fd);
    if (bytesRead < 8) return false;

    if (kind === 'video') {
      // ISO Base Media File Format (MP4 / MOV): bytes 4..7 == 'ftyp'
      const boxType = buf.subarray(4, 8).toString('ascii');
      if (boxType === 'ftyp') return true;
      // WebM / Matroska EBML header: 1A 45 DF A3
      if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return true;
      return false;
    }

    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    ) {
      return true;
    }
    // WebP: RIFF....WEBP
    if (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Resolves a filename strictly inside baseDir, blocking path traversal and invalid names.
 */
export function resolveConfinedUploadPath(baseDir: string, filename: string): string | null {
  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return null;
  }
  const normalizedBase = path.resolve(baseDir);
  const resolved = path.resolve(normalizedBase, filename);
  if (!resolved.startsWith(normalizedBase + path.sep)) {
    return null;
  }
  return resolved;
}

export function safeUnlink(filePath: string | null | undefined): void {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Ignore cleanup failures
  }
}
