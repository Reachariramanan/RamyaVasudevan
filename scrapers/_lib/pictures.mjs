// Shrinks pictures for the archive with the Chrome already used for scraping, so no image library
// is needed: WebP no larger than 1280px, plus a 400px thumbnail for cards and the gallery.
import { chromium } from 'playwright-core';

const FULL = 1280;
const THUMB = 400;

async function resize(page, buf, type, limit, quality) {
  const out = await page.evaluate(async ({ data, type, limit, quality }) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type }));
    const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = new OffscreenCanvas(w, h);
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, w, h);
    const blob = await canvas.convertToBlob({ type: 'image/webp', quality });
    const encoded = new Uint8Array(await blob.arrayBuffer());
    let binary = '';
    for (let i = 0; i < encoded.length; i += 0x8000) binary += String.fromCharCode(...encoded.subarray(i, i + 0x8000));
    return { data: btoa(binary), w, h, shrunk: scale < 1 };
  }, { data: buf.toString('base64'), type, limit, quality });
  return { ...out, buf: Buffer.from(out.data, 'base64') };
}

/** Returns { convert, close }. Chrome starts on the first picture that needs converting. */
export function pictureConverter() {
  let browser;
  let page;
  return {
    async convert(buf, ext) {
      if (!page) {
        browser = await chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true });
        page = await browser.newPage();
      }
      const type = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
      const full = await resize(page, buf, type, FULL, 0.8);
      // Keep the original when re-encoding would not make it smaller.
      const keep = !full.shrunk && buf.length <= full.buf.length;
      const thumb = Math.max(full.w, full.h) > THUMB ? await resize(page, buf, type, THUMB, 0.75) : null;
      return {
        full: keep ? { buf, ext } : { buf: full.buf, ext: 'webp' },
        thumb: thumb ? { buf: thumb.buf, ext: 'webp' } : null,
        w: full.w,
        h: full.h,
      };
    },
    close: () => browser?.close(),
  };
}
