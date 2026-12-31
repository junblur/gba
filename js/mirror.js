// できた絵の左右を裏返す。利き手だけが違う場面に使う
export function mirror(img) {
  const data = new Uint8ClampedArray(img.data.length);
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) data.set(img.data.subarray((y * img.w + x) * 4, (y * img.w + x) * 4 + 4), (y * img.w + img.w - 1 - x) * 4);
  return { ...img, data };
}
