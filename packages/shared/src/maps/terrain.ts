/** Scatters a pair of whole numbers into a whole number that looks random but never changes. */
export function scatter(x: number, z: number): number {
  let mixed = Math.imul(x, 0x9e3779b1) ^ Math.imul(z, 0x85ebca6b);
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0xc2b2ae35);
  return (mixed ^ (mixed >>> 13)) >>> 0;
}

/** Rolling hills: how many blocks of ground lie at a place. */
export function groundHeight(x: number, z: number): number {
  return 24 + rolling(x, z, 90) * 22 + rolling(x + 1000, z, 34) * 7;
}

/** From 0 to 1: how thickly trees grow at a place. */
export function woodland(x: number, z: number): number {
  return rolling(x + 5000, z + 3000, 120) * 0.7 + rolling(x, z + 7000, 40) * 0.3;
}

/** From 0 to 1, changing smoothly over about `size` blocks. */
function rolling(x: number, z: number, size: number): number {
  const column = Math.floor(x / size);
  const row = Math.floor(z / size);
  const alongX = ease(x / size - column);
  const alongZ = ease(z / size - row);
  const near = blend(corner(column, row), corner(column + 1, row), alongX);
  const far = blend(corner(column, row + 1), corner(column + 1, row + 1), alongX);
  return blend(near, far, alongZ);
}

function corner(column: number, row: number): number {
  return (scatter(column, row) % 1024) / 1023;
}

function ease(ratio: number): number {
  return ratio * ratio * (3 - 2 * ratio);
}

function blend(from: number, to: number, ratio: number): number {
  return from + (to - from) * ratio;
}
