// Image checks and storage, shared by the admin upload route and the scrapers.
import { randomBytes } from 'node:crypto';
import { writeBlob } from './blob.js';

export const MAX_IMAGE_BYTES = 1_500_000;
const TYPES = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };

/** File type from the bytes themselves (never from a name or header); null if not allowed. */
export function sniffImage(buf) {
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  return null;
}

/** Store checked bytes under img/<yyyymm>/ and return the site URL used in posts. */
export async function saveImage(buf, ext, { date = new Date(), name = randomBytes(8).toString('hex') } = {}) {
  const month = date.toISOString().slice(0, 7).replace('-', '');
  const file = `${name}.${ext}`;
  await writeBlob(`img/${month}/${file}`, buf, { contentType: TYPES[ext], cacheSeconds: 31536000 });
  return `/api/img/${month}/${file}`;
}
