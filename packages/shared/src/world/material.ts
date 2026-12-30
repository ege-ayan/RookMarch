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
  /** A street that lorries drive on. */
  asphalt: 27,
  /** Lime on the walls of a farm, and pale stone. */
  whitewash: 28,
  /** Painted plaster of a town. */
  ochre: 29,
  /** Of a conifer. */
  needles: 30,
  /** White bark with dark scars. */
  birch: 31,
  /** A ripe field, and what has been cut of it. */
  wheat: 32,
  /** A dome that has turned green. */
  copper: 33,
  /** A house front that has seen a fire. */
  ash: 34,
  /** Pale and coarse: tents, and what covers a lorry. */
  canvas: 35,
  /** Deep red, with a border: the floors of a hotel. */
  carpet: 36,
  /** Dark green damask that has seen better guests. */
  wallpaper: 37,
  /** Polished squares, black and white. */
  marble: 38,
  /** Dark walnut on the walls. */
  panelling: 39,
  /** Laid in a herringbone. */
  parquet: 40,
  /** White tiles that were clean once. */
  tile: 41,
  brass: 42,
} as const;
export type Material = (typeof Material)[keyof typeof Material];

/** What a tank drives through as if it were not there: leaves, needles and corn. */
export const LOOSE: ReadonlySet<Material> = new Set<Material>([Material.foliage, Material.needles, Material.wheat]);
