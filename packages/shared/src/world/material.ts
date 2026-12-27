/** What a block is made of. Stored as one byte per block. */
export const Material = {
  air: 0,
  /** Never breaks. Also what lies beyond the edges of the world. */
  core: 1,
  grass: 2,
  soil: 3,
  gravel: 4,
  stone: 5,
  brick: 6,
  plaster: 7,
  wood: 8,
  roofTile: 9,
  concrete: 10,
  sandbag: 11,
  foliage: 12,
  /** Of straw: bales, thatch and ripe fields. */
  hay: 13,
  /** A dark roof. */
  slate: 14,
  metal: 15,
  rust: 16,
  /** What is left of walls. */
  rubble: 17,
  mud: 18,
  sand: 19,
  /** A wall of sun-dried bricks. */
  clay: 20,
  /** Brick that is black from smoke. */
  sootyBrick: 21,
  cloth: 22,
  /** Shines at night. */
  lamp: 23,
  snow: 24,
  /** Of a frozen river. */
  ice: 25,
  /** The surface of a stream, which carries whoever wades through it. */
  water: 26,
} as const;
export type Material = (typeof Material)[keyof typeof Material];
