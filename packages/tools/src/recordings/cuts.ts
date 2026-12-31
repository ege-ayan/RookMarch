import type { SourceName } from "./sources.ts";

/** A stretch of a recording. Several of them at once make a sound. */
export type Layer = {
  from: SourceName;
  /** About where it sets in, in seconds. The exact place is looked for from there. */
  at: number;
  gain?: number;
  /** How fast it is played: slower is deeper, and sounds larger. */
  rate?: number;
  /** What is below and above these pitches is taken out, in hertz. */
  high?: number;
  low?: number;
};

export type Cut = {
  /** The same sound a few times, so that nobody hears one twice in a row. */
  takes: readonly (readonly Layer[])[];
  seconds: number;
  /**
   * How far it is pushed into saturation. A shot is over within a few milliseconds, and as it was recorded
   * the rest of it is so quiet next to them that it sounds like a clap.
   */
  drive?: number;
  /** After so many seconds about a third of it is left. Without it a sound is as long as it was recorded. */
  dies?: number;
  /** It goes round without an end. */
  isLoop?: boolean;
};

type Look = Omit<Layer, "from" | "at">;

/** One take from each of these places. */
function takes(from: SourceName, places: readonly number[], look: Look = {}): Layer[][] {
  return places.map((at) => [{ from, at, ...look }]);
}

/**
 * A shot as it was recorded at the weapon, over the same weapon as heard from some way off. A cannon far
 * below fills the moment between the shot and its echo, which is silent only to a microphone.
 */
function shot(near: SourceName, far: SourceName, places: readonly (readonly [near: number, far: number])[]): Layer[][] {
  return places.map(([atNear, atFar]) => [
    { from: near, at: atNear, high: 45 },
    { from: far, at: atFar, gain: 0.3, high: 45 },
    { from: "artillery", at: 0.58, gain: 0.22, rate: 1.5, high: 45, low: 1800 },
  ]);
}

/** The shot of a gun that was recorded long ago lacks its crack, which that of a rifle can lend it. */
function crackled(layers: readonly Layer[][], gain: number, rate: number): Layer[][] {
  return layers.map((layer, index) => [...layer, { from: "tikka", at: index % 2 === 0 ? 0.57 : 5.66, gain, rate }]);
}

const RIFLE = { seconds: 1.3, drive: 5, dies: 0.3 } as const;
const PISTOL = { seconds: 0.9, drive: 4, dies: 0.2 } as const;
/** Of an automatic weapon every shot is heard, and only the last one rings out. */
const BURST = { seconds: 0.14, drive: 6 } as const;
const ECHO = { seconds: 1.3, drive: 2 } as const;
const STEP = { seconds: 0.26, dies: 0.12 } as const;
const CLICK = { seconds: 0.3, drive: 1.5 } as const;

export const CUTS = {
  "shot-rifle": {
    ...RIFLE,
    takes: shot("enfield", "enfieldAfar", [
      [1.3, 0.6],
      [6.73, 5.97],
    ]),
  },
  "shot-carbine": {
    ...RIFLE,
    takes: shot("tikka", "tikkaAfar", [
      [0.57, 0.75],
      [5.66, 5.38],
    ]),
  },
  "shot-mosin": {
    ...RIFLE,
    takes: shot("mosin", "mosinAfar", [
      [1.03, 1.14],
      [5.01, 6.1],
    ]),
  },
  "shot-semi": {
    ...RIFLE,
    takes: shot("sks", "sksAfar", [
      [3.58, 2.61],
      [6.75, 8.02],
    ]),
  },
  "shot-colt": {
    ...PISTOL,
    takes: shot("colt", "coltAfar", [
      [0.94, 1.54],
      [5, 6.66],
    ]),
  },
  "shot-pistol": {
    ...PISTOL,
    takes: shot("walther", "waltherAfar", [
      [1.41, 1.08],
      [6.44, 5.24],
    ]),
  },
  "shot-revolver": {
    ...PISTOL,
    takes: shot("revolver", "revolverAfar", [
      [0.81, 0.67],
      [6.21, 5.5],
    ]),
  },
  "shot-shotgun": {
    seconds: 1.4,
    drive: 6,
    dies: 0.32,
    takes: shot("winchester", "winchesterAfar", [
      [0.84, 0.91],
      [7.45, 7.05],
    ]),
  },
  "shot-double": {
    seconds: 1.4,
    drive: 6,
    dies: 0.32,
    takes: shot("doubleBarrel", "doubleBarrelAfar", [
      [0.46, 0.6],
      [3.08, 4.12],
    ]),
  },

  "burst-smg": { ...BURST, takes: takes("gustav", [0.31, 3.5, 6.72]) },
  "burst-ppsh": { ...BURST, takes: takes("ppsh", [0.96, 4.38, 8.24]) },
  "burst-gun": { ...BURST, takes: takes("kalashnikov", [0.61, 3.25, 6.02, 9.15]) },
  "burst-heavy": {
    seconds: 0.4,
    drive: 4,
    dies: 0.12,
    takes: [0.61, 3.25, 6.02].map((at, index) => [
      { from: "kalashnikov", at, rate: 0.68, high: 45 },
      { from: "gun75", at: index % 2 === 0 ? 6.2 : 9.65, gain: 0.4, rate: 1.7, high: 40, low: 900 },
    ]),
  },
  "echo-smg": { ...ECHO, takes: takes("gustavBurst", [1.1]) },
  "echo-ppsh": { ...ECHO, takes: takes("ppshBurst", [1.63]) },
  "echo-gun": { ...ECHO, takes: takes("kalashnikovBurst", [1.47]) },

  "gun-tank": { seconds: 2.4, drive: 2.5, dies: 0.65, takes: crackled(takes("gun75", [6.2, 9.65]), 0.9, 0.62) },
  "gun-heavy": {
    seconds: 3,
    drive: 2.5,
    dies: 0.85,
    takes: crackled([...takes("largeArtillery", [5.45]), ...takes("largeGun", [18.35])], 0.9, 0.5),
  },
  "gun-light": { seconds: 0.8, drive: 3, dies: 0.22, takes: crackled(takes("artillery", [0.58, 5.9]), 0.8, 0.75) },
  "gun-rocket": { seconds: 2.4, drive: 2, dies: 0.7, takes: crackled(takes("bazooka", [0.02]), 0.4, 0.55) },
  flame: { seconds: 1.1, takes: takes("flamethrower", [6.75, 11.9]) },

  blast: {
    seconds: 3.6,
    drive: 2.5,
    dies: 0.95,
    takes: crackled(
      [
        ...takes("dynamite", [0.04]),
        ...takes("blastOne", [0.04]),
        ...takes("blastTwo", [0.04]),
        ...takes("blastDebris", [0.04]),
      ],
      0.8,
      0.42,
    ),
  },
  "blast-small": {
    seconds: 1.6,
    drive: 2.5,
    dies: 0.45,
    takes: crackled([...takes("grenades", [4.72, 10.84]), ...takes("dullBlast", [0.02])], 0.8, 0.6),
  },
  debris: { seconds: 1.8, takes: takes("tunnel", [6.3, 9.1], { high: 300 }) },

  "far-shot": { seconds: 1.6, dies: 0.5, takes: takes("distantRifles", [4.98, 8.06, 11.08, 17.6]) },
  "far-gun": { seconds: 3, dies: 0.9, takes: takes("distantBombs", [15.4, 36.65]) },
  "far-blast": { seconds: 4.5, dies: 1.5, takes: takes("distantBombs", [47.8, 25.68]) },

  crack: { seconds: 0.09, drive: 5, takes: takes("tikka", [0.57, 5.66], { rate: 1.5, high: 1400 }) },
  "shell-by": { seconds: 1.9, takes: takes("shellsOverhead", [0.18, 2.65, 5.35]) },
  "shell-falls": { seconds: 2.8, takes: takes("shellFalls", [3.1]) },
  ricochet: { seconds: 0.9, dies: 0.4, takes: takes("ricochets", [1.77, 3.6, 5.18, 9.64, 11.48], { high: 300 }) },
  "hit-ground": { seconds: 0.2, dies: 0.07, takes: takes("shovel", [0.09, 2.88, 3.21, 4.45], { rate: 1.15 }) },
  "hit-stone": { seconds: 0.2, dies: 0.05, takes: takes("stones", [2.63, 4.53, 6.65], { rate: 2, high: 500 }) },
  "hit-water": { seconds: 0.35, takes: takes("hitsWater", [2.77, 4.19, 5.6, 6.88]) },
  "hit-body": { seconds: 0.2, dies: 0.05, takes: takes("sweeteners", [2.33, 6.45, 11.11]) },
  "hit-armour": { seconds: 0.9, drive: 2, takes: takes("metal", [0.55, 5.12, 10.4], { rate: 0.8 }) },
  helmet: { seconds: 0.6, takes: takes("shovels", [35.26, 38.68, 56.85], { high: 500 }) },
  case: { seconds: 0.35, takes: takes("cases", [4.02, 6.17, 9.24, 18.7], { high: 900 }) },

  "body-falls": { seconds: 0.6, takes: takes("bodyFalls", [1.64, 3.09, 6.39, 6.91]) },
  sandbag: { seconds: 0.45, takes: takes("sandbags", [7.71, 8.77, 9.29]) },
  stones: { seconds: 0.8, takes: takes("stones", [0.13, 2.63, 4.53, 6.65]) },
  collapse: {
    seconds: 4,
    takes: [
      [
        { from: "woodenHouse", at: 0.04 },
        { from: "stones", at: 6.65, gain: 0.6, rate: 0.7 },
      ],
      [
        { from: "tunnel", at: 8.4 },
        { from: "stones", at: 2.63, gain: 0.8, rate: 0.6 },
      ],
    ],
  },
  glass: { seconds: 0.7, takes: takes("glass", [46.02, 47.66, 77.89]) },
  splash: { seconds: 1.1, takes: takes("intoWater", [1.1, 4.7, 7.12]) },
  wade: { seconds: 0.5, takes: takes("runsInWater", [3.61, 4.99, 8.2, 9.4]) },
  heartbeat: { seconds: 0.5, takes: takes("heart", [2.81], { low: 400 }) },

  bolt: { seconds: 0.55, drive: 1.5, takes: takes("bolt", [0.18, 2.34]) },
  "clip-out": { ...CLICK, takes: takes("handling", [5.13, 5.51, 6.19], { high: 250 }) },
  "clip-in": { ...CLICK, takes: takes("clip", [4.51, 5.65]) },
  shell: { ...CLICK, takes: takes("shells", [1.91, 6.08, 9.85, 14.67]) },
  slide: { ...CLICK, takes: takes("slide", [5.2, 7.14]) },
  cock: { ...CLICK, takes: takes("cocking", [0.13, 1.84]) },
  breech: { seconds: 0.9, takes: takes("ironFalls", [2.21, 3.92]) },

  "step-dirt": {
    ...STEP,
    takes: [...takes("onDirt", [0.64, 3.29, 6.06, 9.94], { high: 90 }), ...takes("onGround", [5.26], { high: 90 })],
  },
  "step-gravel": { ...STEP, takes: takes("onGravel", [5.23, 8.17, 11.55, 13.91], { high: 90 }) },
  "step-stone": { ...STEP, takes: takes("onStone", [4.29, 5.02, 7.52, 13.81], { high: 90 }) },
  "step-snow": { ...STEP, takes: takes("onSnow", [20.11, 35.1, 56.74, 58.6], { high: 120 }) },
  "step-wood": {
    ...STEP,
    takes: [...takes("onWood", [1.88, 6.06, 6.97], { high: 70 }), ...takes("onBoards", [3.98], { high: 70 })],
  },
  "step-water": { seconds: 0.4, takes: takes("inWater", [3.65, 12.77, 15.58, 21.87], { high: 120 }) },

  "engine-tank": { seconds: 7, isLoop: true, takes: takes("tanks", [26]) },
  "engine-tracks": { seconds: 7, isLoop: true, takes: takes("sherman", [34], { high: 350 }) },
  "engine-car": { seconds: 5, isLoop: true, takes: takes("jeep", [17]) },
  "engine-fighter": { seconds: 7, isLoop: true, takes: takes("fighter", [4]) },
  "engine-twin": { seconds: 7, isLoop: true, takes: takes("twinEngine", [16]) },
  "engine-stuka": { seconds: 8, isLoop: true, takes: takes("stuka", [20]) },
  "engine-siren": { seconds: 5, isLoop: true, takes: takes("siren", [9]) },
  "siren-dies": { seconds: 6, takes: takes("siren", [19.5]) },
  fire: { seconds: 7, isLoop: true, takes: takes("fire", [1.5]) },
  wind: { seconds: 16, isLoop: true, takes: takes("wind", [12]) },
  "wind-cold": { seconds: 18, isLoop: true, takes: takes("gustyWind", [1], { high: 160 }) },
  "battle-afar": {
    seconds: 26,
    isLoop: true,
    takes: [
      [
        { from: "bombardment", at: 8, low: 700 },
        { from: "gunBattle", at: 3, gain: 0.35, low: 1100 },
      ],
    ],
  },
} as const satisfies Record<string, Cut>;
