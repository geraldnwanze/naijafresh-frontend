const MAX_SIDE = 1280;
/** Comfortably under the API's 600 KB limit once base64 is decoded. */
const MAX_DATA_URL_LENGTH = 700_000;

/** Turns a camera photo into a small JPEG data URL, so uploads work on mobile data. */
export async function shrinkImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot resize photos.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.8, 0.65, 0.5, 0.35]) {
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length <= MAX_DATA_URL_LENGTH) return url;
  }
  throw new Error("That photo is too large. Try another one.");
}
