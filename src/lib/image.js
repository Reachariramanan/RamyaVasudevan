// Shrinks a photo in the browser before upload: max 1600 px on the long side, WebP, under ~1.4 MB.
// This keeps the 1 GB free storage going for thousands of pictures.
const MAX_BYTES = 1_400_000;

function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

const toBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

export async function prepareImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose a picture file.');
  const bitmap = await createImageBitmap(file);
  let side = 1600;
  let quality = 0.84;
  for (let attempt = 0; attempt < 5; attempt++) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    // Safari cannot encode WebP and silently returns PNG; JPEG is accepted by the server as well.
    let blob = await toBlob(canvas, 'image/webp', quality);
    if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', quality);
    if (blob && blob.size <= MAX_BYTES) return toBase64(blob);
    side = Math.round(side * 0.8);
    quality = Math.max(0.6, quality - 0.08);
  }
  throw new Error('That picture is too large even after shrinking. Please try a smaller one.');
}
