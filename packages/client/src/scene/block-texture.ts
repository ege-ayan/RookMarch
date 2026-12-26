import { DataTexture, NearestFilter, NearestMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from "three";

const SIZE = 16;

/** One block face of 16x16 pixels, speckled from a palette of `[red, green, blue]` colours. */
export function blockTexture(palette: readonly (readonly [number, number, number])[]): DataTexture {
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  for (let pixel = 0; pixel < SIZE * SIZE; pixel += 1) {
    const color = palette[speckle(pixel) % palette.length];
    if (color !== undefined) {
      pixels.set([...color, 255], pixel * 4);
    }
  }
  const texture = new DataTexture(pixels, SIZE, SIZE);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = NearestFilter;
  // Far blocks blend into their average colour; nearest alone would make them flicker.
  texture.minFilter = NearestMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** Scatters neighbouring numbers, the same way every time. */
function speckle(value: number): number {
  let mixed = Math.imul(value + 1, 0x9e3779b1);
  mixed = Math.imul(mixed ^ (mixed >>> 16), 0x85ebca6b);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae35);
  return (mixed ^ (mixed >>> 16)) >>> 0;
}
