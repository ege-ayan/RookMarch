import { Weapon } from "@rookmarch/shared/combat/arsenal";

import { Recorded } from "./recorded.ts";

/** A short burst of noise or a tone. Frequencies are in hertz and glide from the first to the second. */
export type Voice = { from: number; to: number; seconds: number; volume: number; delay?: number };

/** A shot of which there is no recording: the crack and hiss of it, and the thump beneath. */
export type ShotVoice = { hiss: Voice; tone: Voice };

/** A shot that was recorded. */
export type ShotSound = {
  near: Recorded;
  /** What rings out after the last shot of a burst. Null for a shot that has its echo with it. */
  echo: Recorded | null;
  /** The same from so far away that only the low tones are left. */
  far: Recorded;
  volume: number;
  /** How fast it is played: slower is deeper, and sounds larger. */
  rate: number;
  /** Up to so many metres it is as loud as it gets. */
  reach: number;
};

const RIFLE: ShotSound = {
  ...{ near: Recorded.shotRifle, echo: null, far: Recorded.farShot },
  ...{ volume: 0.85, rate: 1, reach: 18 },
};
const CARBINE: ShotSound = { ...RIFLE, near: Recorded.shotCarbine };
const MOSIN: ShotSound = { ...RIFLE, near: Recorded.shotMosin };
const SEMI_AUTOMATIC: ShotSound = { ...RIFLE, near: Recorded.shotSemi, volume: 0.8 };
const PISTOL: ShotSound = { ...RIFLE, near: Recorded.shotPistol, volume: 0.6, reach: 12 };
const COLT: ShotSound = { ...PISTOL, near: Recorded.shotColt, volume: 0.68 };
const REVOLVER: ShotSound = { ...PISTOL, near: Recorded.shotRevolver, volume: 0.75 };
const SHOTGUN: ShotSound = { ...RIFLE, near: Recorded.shotShotgun, volume: 0.95 };
const DOUBLE_BARREL: ShotSound = { ...SHOTGUN, near: Recorded.shotDouble };
const SUBMACHINE_GUN: ShotSound = {
  ...{ near: Recorded.burstSmg, echo: Recorded.echoSmg, far: Recorded.farShot },
  ...{ volume: 0.62, rate: 1, reach: 14 },
};
const PPSH: ShotSound = { ...SUBMACHINE_GUN, near: Recorded.burstPpsh, echo: Recorded.echoPpsh };
const MACHINE_GUN: ShotSound = {
  ...{ near: Recorded.burstGun, echo: Recorded.echoGun, far: Recorded.farShot },
  ...{ volume: 0.74, rate: 1, reach: 20 },
};
/** Of a calibre between that of a rifle and that of a cannon. */
const WING_GUN: ShotSound = { ...MACHINE_GUN, near: Recorded.burstHeavy, volume: 0.6, rate: 1.2, reach: 26 };
const LIGHT_CANNON: ShotSound = { ...WING_GUN, volume: 0.75, rate: 1 };
const FLAK: ShotSound = {
  ...{ near: Recorded.gunLight, echo: null, far: Recorded.farGun },
  ...{ volume: 0.9, rate: 1, reach: 34 },
};
const TANK_GUN: ShotSound = { ...FLAK, near: Recorded.gunTank, volume: 1.15, reach: 45 };
const HEAVY_GUN: ShotSound = { ...TANK_GUN, near: Recorded.gunHeavy, volume: 1.3, reach: 55 };
const ROCKET: ShotSound = { ...FLAK, near: Recorded.gunRocket, volume: 0.95, reach: 24 };
/** It whistles all the way down. */
const BOMB: ShotSound = { ...FLAK, near: Recorded.shellFalls, far: Recorded.shellFalls, volume: 0.45, reach: 30 };

function at(sound: ShotSound, change: Partial<ShotSound>): ShotSound {
  return { ...sound, ...change };
}

/** The air that a blade cuts. */
const BLADE: ShotVoice = {
  hiss: { from: 2600, to: 700, seconds: 0.13, volume: 0.3 },
  tone: { from: 260, to: 120, seconds: 0.06, volume: 0.05 },
};
/** Something heavy swung with both hands, and what it lands on. */
const BLOW: ShotVoice = {
  hiss: { from: 1500, to: 260, seconds: 0.18, volume: 0.42 },
  tone: { from: 165, to: 62, seconds: 0.12, volume: 0.4 },
};
/** Only the sleeve. */
const THROW: ShotVoice = {
  hiss: { from: 900, to: 2200, seconds: 0.16, volume: 0.22 },
  tone: { from: 120, to: 80, seconds: 0.05, volume: 0.06 },
};

/** Only the clank of letting go. */
const RELEASE: ShotVoice = {
  hiss: { from: 1300, to: 380, seconds: 0.12, volume: 0.4 },
  tone: { from: 210, to: 85, seconds: 0.14, volume: 0.35 },
};

export const SHOTS: Readonly<Record<Weapon, ShotSound | ShotVoice>> = {
  [Weapon.garand]: RIFLE,
  [Weapon.gewehr43]: CARBINE,
  [Weapon.springfieldScoped]: at(RIFLE, { rate: 0.93 }),
  [Weapon.kar98kScoped]: at(CARBINE, { rate: 0.93 }),
  [Weapon.thompson]: at(SUBMACHINE_GUN, { rate: 0.84, volume: 0.75 }),
  [Weapon.mp40]: SUBMACHINE_GUN,
  [Weapon.bar]: at(MACHINE_GUN, { rate: 0.9 }),
  [Weapon.mg42]: at(MACHINE_GUN, { rate: 1.14 }),
  [Weapon.trenchGun]: SHOTGUN,
  [Weapon.svt40]: SEMI_AUTOMATIC,
  [Weapon.mosinScoped]: MOSIN,
  [Weapon.ppsh]: PPSH,
  [Weapon.dp27]: at(MACHINE_GUN, { rate: 0.86 }),
  [Weapon.ptrs]: at(MOSIN, { rate: 0.66, volume: 1, reach: 26 }),
  [Weapon.tozB]: DOUBLE_BARREL,
  [Weapon.tokarev]: at(PISTOL, { rate: 1.08 }),
  [Weapon.drilling]: DOUBLE_BARREL,
  [Weapon.colt]: COLT,
  [Weapon.luger]: PISTOL,
  [Weapon.bazooka]: ROCKET,
  [Weapon.panzerschreck]: at(ROCKET, { rate: 0.9 }),
  [Weapon.spade]: BLADE,
  [Weapon.knife]: BLADE,
  [Weapon.grenade]: THROW,
  [Weapon.smokeGrenade]: THROW,
  [Weapon.ammoBox]: THROW,
  [Weapon.machineGun]: at(MACHINE_GUN, { rate: 0.92 }),
  [Weapon.heavyCannon]: HEAVY_GUN,
  [Weapon.shermanGun]: TANK_GUN,
  [Weapon.panzer4Gun]: at(TANK_GUN, { rate: 1.1 }),
  [Weapon.t34Gun]: at(TANK_GUN, { rate: 0.95 }),
  [Weapon.pershingGun]: at(HEAVY_GUN, { rate: 1.05 }),
  [Weapon.tigerGun]: at(HEAVY_GUN, { rate: 1.12 }),
  [Weapon.is2Gun]: at(HEAVY_GUN, { rate: 0.84 }),
  [Weapon.skinkGuns]: LIGHT_CANNON,
  [Weapon.wirbelwindGuns]: at(LIGHT_CANNON, { rate: 1.12 }),
  [Weapon.zsu37Gun]: FLAK,
  [Weapon.mustangGuns]: WING_GUN,
  [Weapon.messerschmittGuns]: LIGHT_CANNON,
  [Weapon.yak9Guns]: LIGHT_CANNON,
  [Weapon.lightningGuns]: WING_GUN,
  [Weapon.fockeWulfGuns]: LIGHT_CANNON,
  [Weapon.la5Guns]: LIGHT_CANNON,
  [Weapon.dauntlessGuns]: WING_GUN,
  [Weapon.stukaGuns]: at(MACHINE_GUN, { rate: 1.1, volume: 0.6 }),
  [Weapon.il2Guns]: at(LIGHT_CANNON, { rate: 0.85 }),
  [Weapon.mustangBomb]: BOMB,
  [Weapon.messerschmittBomb]: BOMB,
  [Weapon.yak9Bomb]: BOMB,
  [Weapon.dauntlessBomb]: BOMB,
  [Weapon.stukaBomb]: BOMB,
  [Weapon.il2Bomb]: BOMB,
  [Weapon.charge]: RELEASE,
  [Weapon.ram]: RELEASE,
  [Weapon.horns]: RELEASE,
  [Weapon.bile]: RELEASE,
  [Weapon.card]: {
    hiss: { from: 5200, to: 2200, seconds: 0.12, volume: 0.4 },
    tone: { from: 520, to: 240, seconds: 0.05, volume: 0.15 },
  },
  [Weapon.flak]: FLAK,
  [Weapon.owen]: at(SUBMACHINE_GUN, { rate: 0.94 }),
  /** A spring, and something heavy that leaves. */
  [Weapon.piat]: {
    hiss: { from: 900, to: 260, seconds: 0.24, volume: 0.5 },
    tone: { from: 180, to: 70, seconds: 0.22, volume: 0.8 },
  },
  /** Somebody has closed a book. */
  [Weapon.welrod]: {
    hiss: { from: 1100, to: 500, seconds: 0.07, volume: 0.14 },
    tone: { from: 170, to: 110, seconds: 0.05, volume: 0.1 },
  },
  [Weapon.mg34]: at(MACHINE_GUN, { rate: 1.06 }),
  [Weapon.beretta38]: at(SUBMACHINE_GUN, { rate: 1.05 }),
  [Weapon.p38]: at(PISTOL, { rate: 0.96 }),
  [Weapon.volkssturmgewehr]: at(SEMI_AUTOMATIC, { rate: 1.05 }),
  [Weapon.avs36]: at(MACHINE_GUN, { rate: 0.96 }),
  [Weapon.fedorov]: at(MACHINE_GUN, { rate: 1.03 }),
  [Weapon.pps43]: at(PPSH, { rate: 0.94 }),
  [Weapon.maximTokarev]: at(MACHINE_GUN, { rate: 0.84 }),
  [Weapon.nagant]: REVOLVER,
  [Weapon.obrez]: at(MOSIN, { rate: 0.9, volume: 1 }),
  [Weapon.quadMaxim]: at(MACHINE_GUN, { rate: 1.02 }),
  [Weapon.medicineBox]: THROW,
  [Weapon.repairKit]: {
    hiss: { from: 4800, to: 2200, seconds: 0.07, volume: 0.3 },
    tone: { from: 620, to: 540, seconds: 0.12, volume: 0.28 },
  },
  [Weapon.sandbags]: {
    hiss: { from: 1300, to: 240, seconds: 0.22, volume: 0.45 },
    tone: { from: 110, to: 60, seconds: 0.14, volume: 0.45 },
  },
  [Weapon.signalSmoke]: THROW,
  [Weapon.bouncingMine]: THROW,
  [Weapon.airStrike]: RELEASE,
  [Weapon.mineBurst]: RELEASE,
  [Weapon.dud]: RELEASE,
  [Weapon.sten]: at(SUBMACHINE_GUN, { rate: 1.08 }),
  [Weapon.greaseGun]: at(SUBMACHINE_GUN, { rate: 0.76 }),
  [Weapon.m1Carbine]: at(SEMI_AUTOMATIC, { rate: 1.12, volume: 0.7 }),
  [Weapon.webley]: at(REVOLVER, { rate: 0.86 }),
  [Weapon.mauserC96]: at(PISTOL, { rate: 1.14 }),
  [Weapon.sawnOff]: at(DOUBLE_BARREL, { rate: 0.86, volume: 1 }),
  [Weapon.stg44]: at(MACHINE_GUN, { rate: 1.08, volume: 0.75 }),
  [Weapon.fg42]: at(MACHINE_GUN, { rate: 1 }),
  [Weapon.bren]: at(MACHINE_GUN, { rate: 0.88 }),
  [Weapon.browning]: at(MACHINE_GUN, { rate: 0.94 }),
  [Weapon.auto5]: at(SHOTGUN, { rate: 1.05 }),
  [Weapon.panzerfaust]: at(ROCKET, { rate: 0.8 }),
  [Weapon.grenadePistol]: {
    hiss: { from: 1400, to: 220, seconds: 0.22, volume: 0.65 },
    tone: { from: 140, to: 48, seconds: 0.2, volume: 0.85 },
  },
  [Weapon.axe]: BLADE,
  [Weapon.sabre]: {
    hiss: { from: 3800, to: 1200, seconds: 0.14, volume: 0.32 },
    tone: { from: 420, to: 240, seconds: 0.05, volume: 0.05 },
  },
  [Weapon.sledgehammer]: BLOW,
  [Weapon.pitchfork]: BLADE,
  [Weapon.flamethrower]: {
    hiss: { from: 900, to: 420, seconds: 0.2, volume: 0.34 },
    tone: { from: 70, to: 52, seconds: 0.12, volume: 0.16 },
  },
  [Weapon.arcLamp]: {
    hiss: { from: 7600, to: 1500, seconds: 0.34, volume: 0.8 },
    tone: { from: 880, to: 90, seconds: 0.26, volume: 0.4 },
  },
  [Weapon.icebox]: {
    hiss: { from: 5200, to: 3000, seconds: 0.22, volume: 0.22 },
    tone: { from: 300, to: 180, seconds: 0.12, volume: 0.05 },
  },
  [Weapon.thunderBell]: {
    hiss: { from: 1100, to: 60, seconds: 0.9, volume: 1.1 },
    tone: { from: 196, to: 180, seconds: 1.6, volume: 1.1 },
  },
  [Weapon.nailer]: {
    hiss: { from: 5200, to: 1400, seconds: 0.06, volume: 0.4 },
    tone: { from: 330, to: 150, seconds: 0.05, volume: 0.4 },
  },
  [Weapon.turnipGun]: {
    hiss: { from: 900, to: 180, seconds: 0.2, volume: 0.6 },
    tone: { from: 190, to: 62, seconds: 0.24, volume: 0.9 },
  },
  [Weapon.sawmill]: {
    hiss: { from: 6200, to: 2600, seconds: 0.7, volume: 0.55 },
    tone: { from: 310, to: 220, seconds: 0.4, volume: 0.4 },
  },
  [Weapon.pocket88]: at(HEAVY_GUN, { rate: 1.1 }),
  [Weapon.scythe]: {
    hiss: { from: 3000, to: 600, seconds: 0.24, volume: 0.42 },
    tone: { from: 300, to: 140, seconds: 0.12, volume: 0.1 },
  },
  [Weapon.moonbeam]: {
    hiss: { from: 6400, to: 5200, seconds: 0.1, volume: 0.05 },
    tone: { from: 523, to: 520, seconds: 0.12, volume: 0.12 },
  },
  /** A cork. */
  [Weapon.champagne]: {
    hiss: { from: 3400, to: 1500, seconds: 0.32, volume: 0.35 },
    tone: { from: 460, to: 130, seconds: 0.09, volume: 1 },
  },
  /** A key, and the bar that it throws. */
  [Weapon.typewriter]: {
    hiss: { from: 4600, to: 2100, seconds: 0.05, volume: 0.55 },
    tone: { from: 240, to: 170, seconds: 0.05, volume: 0.5 },
  },
  [Weapon.molotov]: THROW,
  [Weapon.alarmClock]: THROW,
  [Weapon.snowGlobe]: THROW,
  [Weapon.blizzard]: RELEASE,
  [Weapon.clockwork]: RELEASE,
  [Weapon.barrage]: RELEASE,
  [Weapon.blockbuster]: RELEASE,
  [Weapon.chandelier]: RELEASE,
  [Weapon.clockGun]: at(MACHINE_GUN, { rate: 1.1 }),
  [Weapon.satchel]: THROW,
  [Weapon.spark]: {
    hiss: { from: 7000, to: 1200, seconds: 0.3, volume: 0.6 },
    tone: { from: 700, to: 80, seconds: 0.22, volume: 0.3 },
  },
  [Weapon.gob]: {
    hiss: { from: 700, to: 160, seconds: 0.24, volume: 0.5 },
    tone: { from: 120, to: 60, seconds: 0.16, volume: 0.4 },
  },
};

/** When the bolt or the pump of a weapon is heard after a shot, in seconds. */
const BOLT = { sound: Recorded.bolt, delay: 0.36 } as const;
const PUMP = { sound: Recorded.cock, delay: 0.24 } as const;

/** How the next round is loaded by hand, for weapons that need that. */
export const WORKED: ReadonlyMap<Weapon, { sound: Recorded; delay: number }> = new Map<
  Weapon,
  { sound: Recorded; delay: number }
>([
  [Weapon.springfieldScoped, BOLT],
  [Weapon.kar98kScoped, BOLT],
  [Weapon.mosinScoped, BOLT],
  [Weapon.trenchGun, PUMP],
  [Weapon.obrez, BOLT],
  [Weapon.welrod, BOLT],
]);
