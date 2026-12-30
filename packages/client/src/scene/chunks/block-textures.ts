import { Material } from "@rookmarch/shared/world/material";
import { DataArrayTexture, NearestFilter, NearestMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from "three";

/** Pixels along one side of a block. */
export const BLOCK_PIXELS = 16;

type Color = readonly [red: number, green: number, blue: number];

/** How much lighter or darker than its material's colour a pixel is, from about -1 to 1. */
type Pattern = (x: number, y: number) => number;

/** One 16x16 picture per material, in the order of their numbers. */
const LOOKS: Readonly<Record<Material, { color: Color; contrast: number; pattern: Pattern }>> = {
  [Material.air]: { color: [0, 0, 0], contrast: 0, pattern: speckle },
  [Material.core]: { color: [74, 72, 66], contrast: 14, pattern: cobbles },
  [Material.grass]: { color: [106, 116, 62], contrast: 13, pattern: speckle },
  [Material.soil]: { color: [112, 88, 60], contrast: 12, pattern: speckle },
  [Material.gravel]: { color: [146, 132, 106], contrast: 14, pattern: speckle },
  [Material.stone]: { color: [146, 138, 120], contrast: 22, pattern: cobbles },
  [Material.brick]: { color: [142, 76, 56], contrast: 24, pattern: bricks },
  [Material.plaster]: { color: [204, 188, 150], contrast: 7, pattern: speckle },
  [Material.wood]: { color: [122, 88, 54], contrast: 20, pattern: planks },
  [Material.roofTile]: { color: [112, 62, 50], contrast: 24, pattern: tiles },
  [Material.concrete]: { color: [142, 142, 134], contrast: 8, pattern: speckle },
  [Material.sandbag]: { color: [170, 148, 104], contrast: 26, pattern: bags },
  [Material.foliage]: { color: [70, 88, 44], contrast: 26, pattern: speckle },
  [Material.hay]: { color: [178, 148, 78], contrast: 18, pattern: straw },
  [Material.slate]: { color: [78, 82, 86], contrast: 16, pattern: tiles },
  [Material.metal]: { color: [104, 108, 108], contrast: 12, pattern: plates },
  [Material.rust]: { color: [118, 72, 48], contrast: 16, pattern: plates },
  [Material.rubble]: { color: [130, 118, 104], contrast: 34, pattern: speckle },
  [Material.mud]: { color: [88, 70, 48], contrast: 14, pattern: speckle },
  [Material.sand]: { color: [196, 172, 122], contrast: 8, pattern: speckle },
  [Material.clay]: { color: [186, 150, 104], contrast: 10, pattern: cobbles },
  [Material.sootyBrick]: { color: [84, 66, 60], contrast: 20, pattern: bricks },
  [Material.cloth]: { color: [150, 62, 52], contrast: 10, pattern: stripes },
  [Material.lamp]: { color: [236, 196, 118], contrast: 60, pattern: panes },
  [Material.snow]: { color: [226, 232, 239], contrast: 5, pattern: speckle },
  [Material.ice]: { color: [142, 178, 198], contrast: 16, pattern: cracks },
  [Material.water]: { color: [52, 78, 84], contrast: 20, pattern: ripples },
  [Material.asphalt]: { color: [92, 92, 90], contrast: 9, pattern: speckle },
  [Material.whitewash]: { color: [224, 218, 200], contrast: 6, pattern: speckle },
  [Material.ochre]: { color: [198, 152, 92], contrast: 8, pattern: speckle },
  [Material.needles]: { color: [44, 66, 46], contrast: 22, pattern: speckle },
  [Material.birch]: { color: [208, 204, 192], contrast: 70, pattern: scars },
  [Material.wheat]: { color: [192, 160, 78], contrast: 20, pattern: ears },
  [Material.copper]: { color: [104, 146, 124], contrast: 14, pattern: tiles },
  [Material.ash]: { color: [132, 126, 114], contrast: 20, pattern: speckle },
  [Material.canvas]: { color: [186, 178, 146], contrast: 8, pattern: folds },
  [Material.carpet]: { color: [116, 26, 34], contrast: 16, pattern: lozenges },
  [Material.wallpaper]: { color: [50, 72, 60], contrast: 13, pattern: damask },
  [Material.marble]: { color: [116, 114, 110], contrast: 74, pattern: squares },
  [Material.panelling]: { color: [78, 48, 34], contrast: 16, pattern: panels },
  [Material.parquet]: { color: [122, 80, 48], contrast: 18, pattern: herringbone },
  [Material.tile]: { color: [186, 190, 182], contrast: 34, pattern: glazed },
  [Material.brass]: { color: [176, 136, 58], contrast: 26, pattern: plates },
};

/** What a block looks like from far away, in shares of 255. */
export function colorOf(material: Material): Color {
  return LOOKS[material].color;
}

/** Other colours for some materials. */
export type Repaint = ReadonlyMap<Material, Color>;

export function blockTextures(repaint?: Repaint): DataArrayTexture {
  const materials = Object.values(Material);
  const layerBytes = BLOCK_PIXELS * BLOCK_PIXELS * 4;
  const pixels = new Uint8Array(layerBytes * materials.length);
  for (const material of materials) {
    const { contrast, pattern, ...look } = LOOKS[material];
    const color = repaint?.get(material) ?? look.color;
    for (let pixel = 0; pixel < BLOCK_PIXELS * BLOCK_PIXELS; pixel += 1) {
      const shift = pattern(pixel % BLOCK_PIXELS, Math.floor(pixel / BLOCK_PIXELS)) * contrast;
      const channels = color.map((channel) => Math.min(255, Math.max(0, channel + shift)));
      pixels.set([...channels, 255], material * layerBytes + pixel * 4);
    }
  }
  const texture = new DataArrayTexture(pixels, BLOCK_PIXELS, BLOCK_PIXELS, materials.length);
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

/** The same scattered values every time, in four steps so that they read as pixels and not as noise. */
function speckle(x: number, y: number): number {
  let mixed = Math.imul(x + y * BLOCK_PIXELS + 1, 0x9e3779b1);
  mixed = Math.imul(mixed ^ (mixed >>> 16), 0x85ebca6b);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae35);
  return ((mixed >>> 24) % 4) / 1.5 - 1;
}

/** Rows of stones 8 wide and 4 high, each row shifted by half, with dark joints. */
function bricks(x: number, y: number): number {
  const shifted = x + (Math.floor(y / 4) % 2) * 4;
  return y % 4 === 0 || shifted % 8 === 0 ? 0.9 : speckle(Math.floor(shifted / 8), Math.floor(y / 4)) * 0.4 - 0.2;
}

function cobbles(x: number, y: number): number {
  const row = Math.floor(y / 5);
  const shifted = (x + row * 3) % BLOCK_PIXELS;
  const isJoint = y % 5 === 0 || shifted % 6 === 0;
  return isJoint ? -1 : speckle(Math.floor(shifted / 6), row) * 0.6 + 0.1;
}

function planks(x: number, y: number): number {
  return y % 4 === 0 ? -1 : speckle(Math.floor(x / 6), y) * 0.4;
}

/** Dark marks that lie across a pale trunk. */
function scars(x: number, y: number): number {
  const isScar = speckle(Math.floor((x + y * 7) / 5), y) > 0.9 && y % 3 === 0;
  return isScar ? -1.4 : speckle(x, y) * 0.08;
}

/** Stalks that stand upright, with their ears at the top. */
function ears(x: number, y: number): number {
  return speckle(x, Math.floor(y / 5)) * 0.7 + (y > 11 ? 0.4 : -0.1);
}

/** Stalks that lie across. */
function straw(x: number, y: number): number {
  return speckle(Math.floor((x + y * 5) / 5), y);
}

/** Sheets with a seam and rivets along it. */
function plates(x: number, y: number): number {
  if (y % 8 === 0) {
    return -1;
  }
  return y % 8 === 2 && x % 4 === 1 ? 0.9 : speckle(x, y) * 0.3;
}

/** Clear ice with a few white lines through it. */
function cracks(x: number, y: number): number {
  const isCrack = (x + Math.floor(y / 3)) % BLOCK_PIXELS === 4 || (y * 2 + x) % 32 === 21;
  return isCrack ? 1.8 : speckle(x >> 1, y >> 1) * 0.35;
}

/** Glass in an iron frame. */
function panes(x: number, y: number): number {
  const isFrame = x % 15 === 0 || y % 15 === 0 || x === 7 || x === 8;
  return isFrame ? -3 : 0.3 - Math.hypot(x - 7.5, y - 7.5) / 24;
}

/** Mostly dark, with a few long glints. */
function ripples(x: number, y: number): number {
  const isGlint = speckle(Math.floor((x + y * 3) / 4), y) > 0.9 && y % 3 === 0;
  return isGlint ? 2.2 : speckle(Math.floor(x / 4), Math.floor(y / 2)) * 0.35;
}

function stripes(x: number, y: number): number {
  return x % 8 < 4 ? 1 : speckle(x, y) * 0.4 - 0.6;
}

/** Coarse cloth in broad lengths, sewn together. */
function folds(x: number, y: number): number {
  return x % 8 === 0 ? -1.6 : speckle(x, y) * 0.7;
}

/** A diamond in each block, and a dot in the middle of it. */
function lozenges(x: number, y: number): number {
  const away = Math.abs(x - 7.5) + Math.abs(y - 7.5);
  if (away < 2 || (away > 6 && away < 8)) {
    return 1.7;
  }
  return speckle(x, y) * 0.4;
}

/** Leaves that climb between two stripes. */
function damask(x: number, y: number): number {
  const leaf = Math.abs(((x + 8) % BLOCK_PIXELS) - 8) - (Math.abs((y % 8) - 4) + 1);
  if (x % 8 === 0) {
    return -1.1;
  }
  return leaf === 0 || leaf === -1 ? 1 : speckle(x, y) * 0.25;
}

/** Four squares to a block. */
function squares(x: number, y: number): number {
  const isPale = Math.floor(x / 8) % 2 === Math.floor(y / 8) % 2;
  const vein = (x * 3 + y * 5) % 23 === 0 ? 0.25 : 0;
  return (isPale ? 0.9 : -0.9) + (isPale ? -vein : vein) + speckle(x, y) * 0.04;
}

/** A raised field in a frame. */
function panels(x: number, y: number): number {
  const edge = Math.min(x, y, BLOCK_PIXELS - 1 - x, BLOCK_PIXELS - 1 - y);
  if (edge === 0) {
    return -1.6;
  }
  return edge === 3 ? 1.1 : speckle(x, Math.floor(y / 3)) * 0.35;
}

function herringbone(x: number, y: number): number {
  const isLeft = Math.floor(x / 8) % 2 === 0;
  const along = (isLeft ? x + y : x - y + BLOCK_PIXELS) % 8;
  return along % 4 === 0 ? -1 : speckle(Math.floor(along / 4) + (isLeft ? 0 : 3), Math.floor(y / 4)) * 0.5;
}

/** Tiles with dark joints, some of them stained. */
function glazed(x: number, y: number): number {
  if (x % 8 === 0 || y % 8 === 0) {
    return -2.2;
  }
  return speckle(x >> 3, (y >> 3) + 5) * 0.3 + (speckle(x, y) > 0.9 && y > 9 ? -0.9 : 0.1);
}

function tiles(x: number, y: number): number {
  const shifted = x + (Math.floor(y / 4) % 2) * 2;
  return y % 4 === 0 || shifted % 4 === 0 ? -0.9 : speckle(Math.floor(shifted / 4), Math.floor(y / 4)) * 0.4 + 0.2;
}

/** Bags 8 wide and 5 high, darker towards their seams. */
function bags(x: number, y: number): number {
  const shifted = (x + (Math.floor(y / 5) % 2) * 4) % 8;
  if (y % 5 === 0 || shifted === 0) {
    return -1;
  }
  return y % 5 === 3 ? 0.4 : 0;
}
