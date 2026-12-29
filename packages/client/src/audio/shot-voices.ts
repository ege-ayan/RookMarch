import { Weapon } from "@rookmarch/shared/combat/arsenal";

/** A short burst of noise or a tone. Frequencies are in hertz and glide from the first to the second. */
export type Voice = { from: number; to: number; seconds: number; volume: number; delay?: number };

/** What a shot sounds like: the crack and hiss of it, and the thump beneath. */
export type ShotVoice = { hiss: Voice; tone: Voice };

const RIFLE: ShotVoice = {
  hiss: { from: 5200, to: 260, seconds: 0.32, volume: 0.9 },
  tone: { from: 150, to: 38, seconds: 0.16, volume: 0.8 },
};
const HEAVY_RIFLE: ShotVoice = {
  hiss: { from: 5600, to: 200, seconds: 0.44, volume: 1 },
  tone: { from: 138, to: 32, seconds: 0.2, volume: 0.95 },
};
const SHOTGUN: ShotVoice = {
  hiss: { from: 3600, to: 130, seconds: 0.5, volume: 1.35 },
  tone: { from: 118, to: 27, seconds: 0.3, volume: 1.4 },
};
const PISTOL: ShotVoice = {
  hiss: { from: 3700, to: 480, seconds: 0.14, volume: 0.55 },
  tone: { from: 205, to: 80, seconds: 0.08, volume: 0.5 },
};
const LAUNCHER: ShotVoice = {
  hiss: { from: 1800, to: 420, seconds: 0.7, volume: 0.9 },
  tone: { from: 95, to: 45, seconds: 0.3, volume: 0.6 },
};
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

const TANK_GUN: ShotVoice = {
  hiss: { from: 2600, to: 90, seconds: 1, volume: 1.2 },
  tone: { from: 88, to: 24, seconds: 0.6, volume: 1.4 },
};
/** Longer barrels crack. */
const LONG_TANK_GUN: ShotVoice = {
  hiss: { from: 3400, to: 100, seconds: 1.05, volume: 1.25 },
  tone: { from: 96, to: 24, seconds: 0.6, volume: 1.35 },
};
const HEAVY_GUN: ShotVoice = {
  hiss: { from: 2300, to: 70, seconds: 1.3, volume: 1.3 },
  tone: { from: 74, to: 20, seconds: 0.8, volume: 1.5 },
};
const LIGHT_CANNONS: ShotVoice = {
  hiss: { from: 3000, to: 260, seconds: 0.13, volume: 0.6 },
  tone: { from: 142, to: 46, seconds: 0.1, volume: 0.7 },
};
const WING_GUNS: ShotVoice = {
  hiss: { from: 3600, to: 420, seconds: 0.1, volume: 0.45 },
  tone: { from: 118, to: 52, seconds: 0.08, volume: 0.5 },
};
const WING_CANNONS: ShotVoice = {
  hiss: { from: 2900, to: 280, seconds: 0.15, volume: 0.6 },
  tone: { from: 104, to: 40, seconds: 0.12, volume: 0.7 },
};

/** Only the clank of letting go. */
const RELEASE: ShotVoice = {
  hiss: { from: 1300, to: 380, seconds: 0.12, volume: 0.4 },
  tone: { from: 210, to: 85, seconds: 0.14, volume: 0.35 },
};

export const SHOTS: Readonly<Record<Weapon, ShotVoice>> = {
  [Weapon.garand]: RIFLE,
  [Weapon.gewehr43]: RIFLE,
  [Weapon.springfieldScoped]: HEAVY_RIFLE,
  [Weapon.kar98kScoped]: HEAVY_RIFLE,
  [Weapon.thompson]: {
    hiss: { from: 2900, to: 420, seconds: 0.12, volume: 0.55 },
    tone: { from: 175, to: 70, seconds: 0.08, volume: 0.6 },
  },
  [Weapon.mp40]: {
    hiss: { from: 3300, to: 520, seconds: 0.11, volume: 0.5 },
    tone: { from: 205, to: 85, seconds: 0.07, volume: 0.55 },
  },
  [Weapon.bar]: {
    hiss: { from: 4400, to: 240, seconds: 0.22, volume: 0.75 },
    tone: { from: 128, to: 40, seconds: 0.13, volume: 0.8 },
  },
  /** So quick that the shots run into each other. */
  [Weapon.mg42]: {
    hiss: { from: 4900, to: 700, seconds: 0.07, volume: 0.55 },
    tone: { from: 160, to: 62, seconds: 0.06, volume: 0.65 },
  },
  [Weapon.trenchGun]: SHOTGUN,
  [Weapon.svt40]: RIFLE,
  [Weapon.mosinScoped]: HEAVY_RIFLE,
  [Weapon.ppsh]: {
    hiss: { from: 3900, to: 640, seconds: 0.09, volume: 0.48 },
    tone: { from: 225, to: 95, seconds: 0.06, volume: 0.5 },
  },
  [Weapon.dp27]: {
    hiss: { from: 4100, to: 260, seconds: 0.2, volume: 0.72 },
    tone: { from: 118, to: 42, seconds: 0.13, volume: 0.8 },
  },
  /** Closer to a cannon than to a rifle. */
  [Weapon.ptrs]: {
    hiss: { from: 4600, to: 120, seconds: 0.62, volume: 1.15 },
    tone: { from: 104, to: 26, seconds: 0.32, volume: 1.2 },
  },
  [Weapon.tozB]: SHOTGUN,
  [Weapon.tokarev]: PISTOL,
  [Weapon.drilling]: SHOTGUN,
  [Weapon.colt]: PISTOL,
  [Weapon.luger]: PISTOL,
  [Weapon.bazooka]: LAUNCHER,
  [Weapon.panzerschreck]: LAUNCHER,
  [Weapon.spade]: BLADE,
  [Weapon.knife]: BLADE,
  [Weapon.grenade]: THROW,
  [Weapon.smokeGrenade]: THROW,
  [Weapon.ammoBox]: THROW,
  [Weapon.machineGun]: {
    hiss: { from: 3900, to: 300, seconds: 0.16, volume: 0.65 },
    tone: { from: 130, to: 48, seconds: 0.1, volume: 0.7 },
  },
  [Weapon.heavyCannon]: HEAVY_GUN,
  [Weapon.shermanGun]: TANK_GUN,
  [Weapon.panzer4Gun]: LONG_TANK_GUN,
  [Weapon.t34Gun]: TANK_GUN,
  [Weapon.pershingGun]: HEAVY_GUN,
  [Weapon.tigerGun]: {
    hiss: { from: 3900, to: 80, seconds: 1.4, volume: 1.4 },
    tone: { from: 86, to: 20, seconds: 0.85, volume: 1.5 },
  },
  /** More of a thump than a crack. */
  [Weapon.is2Gun]: {
    hiss: { from: 1700, to: 55, seconds: 1.7, volume: 1.4 },
    tone: { from: 62, to: 16, seconds: 1.1, volume: 1.7 },
  },
  [Weapon.skinkGuns]: LIGHT_CANNONS,
  /** So quick that its shots run into each other. */
  [Weapon.wirbelwindGuns]: {
    hiss: { from: 3300, to: 320, seconds: 0.1, volume: 0.55 },
    tone: { from: 156, to: 54, seconds: 0.08, volume: 0.65 },
  },
  [Weapon.zsu37Gun]: {
    hiss: { from: 3300, to: 160, seconds: 0.3, volume: 0.85 },
    tone: { from: 124, to: 34, seconds: 0.2, volume: 0.95 },
  },
  [Weapon.mustangGuns]: WING_GUNS,
  [Weapon.messerschmittGuns]: WING_CANNONS,
  [Weapon.yak9Guns]: WING_CANNONS,
  [Weapon.lightningGuns]: WING_GUNS,
  [Weapon.fockeWulfGuns]: WING_CANNONS,
  [Weapon.la5Guns]: WING_CANNONS,
  [Weapon.dauntlessGuns]: WING_GUNS,
  /** Of the calibre of a rifle. */
  [Weapon.stukaGuns]: {
    hiss: { from: 4300, to: 620, seconds: 0.08, volume: 0.35 },
    tone: { from: 160, to: 70, seconds: 0.06, volume: 0.35 },
  },
  [Weapon.il2Guns]: {
    hiss: { from: 2700, to: 200, seconds: 0.2, volume: 0.75 },
    tone: { from: 98, to: 34, seconds: 0.16, volume: 0.85 },
  },
  [Weapon.mustangBomb]: RELEASE,
  [Weapon.messerschmittBomb]: RELEASE,
  [Weapon.yak9Bomb]: RELEASE,
  [Weapon.dauntlessBomb]: RELEASE,
  [Weapon.stukaBomb]: RELEASE,
  [Weapon.il2Bomb]: RELEASE,
  [Weapon.charge]: RELEASE,
  [Weapon.ram]: RELEASE,
  [Weapon.horns]: RELEASE,
  [Weapon.bile]: RELEASE,
  [Weapon.ironGun]: {
    hiss: { from: 2200, to: 80, seconds: 1.1, volume: 1.1 },
    tone: { from: 70, to: 22, seconds: 0.7, volume: 1.3 },
  },
  [Weapon.flak]: {
    hiss: { from: 3300, to: 180, seconds: 0.24, volume: 0.8 },
    tone: { from: 135, to: 36, seconds: 0.17, volume: 0.9 },
  },
  [Weapon.owen]: {
    hiss: { from: 2700, to: 480, seconds: 0.12, volume: 0.52 },
    tone: { from: 182, to: 76, seconds: 0.08, volume: 0.58 },
  },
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
  [Weapon.mg34]: {
    hiss: { from: 4700, to: 520, seconds: 0.11, volume: 0.62 },
    tone: { from: 150, to: 54, seconds: 0.08, volume: 0.7 },
  },
  [Weapon.beretta38]: {
    hiss: { from: 3500, to: 460, seconds: 0.11, volume: 0.52 },
    tone: { from: 195, to: 80, seconds: 0.07, volume: 0.55 },
  },
  [Weapon.p38]: PISTOL,
  [Weapon.volkssturmgewehr]: {
    hiss: { from: 4200, to: 340, seconds: 0.2, volume: 0.75 },
    tone: { from: 156, to: 50, seconds: 0.11, volume: 0.7 },
  },
  [Weapon.avs36]: {
    hiss: { from: 5400, to: 320, seconds: 0.2, volume: 0.8 },
    tone: { from: 146, to: 42, seconds: 0.12, volume: 0.8 },
  },
  [Weapon.fedorov]: {
    hiss: { from: 4300, to: 360, seconds: 0.16, volume: 0.68 },
    tone: { from: 164, to: 54, seconds: 0.1, volume: 0.7 },
  },
  [Weapon.pps43]: {
    hiss: { from: 3700, to: 600, seconds: 0.1, volume: 0.48 },
    tone: { from: 215, to: 90, seconds: 0.07, volume: 0.5 },
  },
  [Weapon.maximTokarev]: {
    hiss: { from: 3700, to: 240, seconds: 0.19, volume: 0.74 },
    tone: { from: 108, to: 38, seconds: 0.14, volume: 0.88 },
  },
  [Weapon.nagant]: {
    hiss: { from: 3300, to: 340, seconds: 0.2, volume: 0.65 },
    tone: { from: 178, to: 60, seconds: 0.12, volume: 0.65 },
  },
  /** Most of its powder burns outside. */
  [Weapon.obrez]: {
    hiss: { from: 5000, to: 120, seconds: 0.6, volume: 1.4 },
    tone: { from: 126, to: 28, seconds: 0.32, volume: 1.4 },
  },
  [Weapon.quadMaxim]: {
    hiss: { from: 4000, to: 420, seconds: 0.09, volume: 0.6 },
    tone: { from: 138, to: 52, seconds: 0.07, volume: 0.66 },
  },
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
  [Weapon.sten]: {
    hiss: { from: 3100, to: 560, seconds: 0.1, volume: 0.5 },
    tone: { from: 190, to: 82, seconds: 0.07, volume: 0.55 },
  },
  [Weapon.greaseGun]: {
    hiss: { from: 2300, to: 300, seconds: 0.14, volume: 0.55 },
    tone: { from: 150, to: 58, seconds: 0.1, volume: 0.7 },
  },
  [Weapon.m1Carbine]: {
    hiss: { from: 4400, to: 380, seconds: 0.2, volume: 0.7 },
    tone: { from: 170, to: 56, seconds: 0.11, volume: 0.6 },
  },
  [Weapon.webley]: {
    hiss: { from: 3000, to: 180, seconds: 0.3, volume: 0.85 },
    tone: { from: 150, to: 42, seconds: 0.17, volume: 0.95 },
  },
  [Weapon.mauserC96]: {
    hiss: { from: 4100, to: 640, seconds: 0.09, volume: 0.5 },
    tone: { from: 230, to: 96, seconds: 0.06, volume: 0.5 },
  },
  [Weapon.sawnOff]: {
    hiss: { from: 3200, to: 100, seconds: 0.62, volume: 1.5 },
    tone: { from: 110, to: 24, seconds: 0.36, volume: 1.6 },
  },
  [Weapon.stg44]: {
    hiss: { from: 3900, to: 320, seconds: 0.15, volume: 0.68 },
    tone: { from: 150, to: 52, seconds: 0.1, volume: 0.75 },
  },
  [Weapon.fg42]: {
    hiss: { from: 4600, to: 300, seconds: 0.17, volume: 0.72 },
    tone: { from: 140, to: 46, seconds: 0.11, volume: 0.78 },
  },
  [Weapon.bren]: {
    hiss: { from: 4200, to: 240, seconds: 0.2, volume: 0.74 },
    tone: { from: 124, to: 42, seconds: 0.14, volume: 0.82 },
  },
  [Weapon.browning]: {
    hiss: { from: 4000, to: 260, seconds: 0.18, volume: 0.76 },
    tone: { from: 112, to: 38, seconds: 0.13, volume: 0.88 },
  },
  [Weapon.auto5]: SHOTGUN,
  [Weapon.panzerfaust]: {
    hiss: { from: 1500, to: 240, seconds: 0.6, volume: 1 },
    tone: { from: 88, to: 36, seconds: 0.32, volume: 0.9 },
  },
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
  [Weapon.pocket88]: {
    hiss: { from: 3700, to: 70, seconds: 1.5, volume: 1.5 },
    tone: { from: 90, to: 20, seconds: 0.9, volume: 1.6 },
  },
  [Weapon.scythe]: {
    hiss: { from: 3000, to: 600, seconds: 0.24, volume: 0.42 },
    tone: { from: 300, to: 140, seconds: 0.12, volume: 0.1 },
  },
  [Weapon.moonbeam]: {
    hiss: { from: 6400, to: 5200, seconds: 0.1, volume: 0.05 },
    tone: { from: 523, to: 520, seconds: 0.12, volume: 0.12 },
  },
  [Weapon.pocketOrgan]: {
    hiss: { from: 2600, to: 700, seconds: 0.5, volume: 0.6 },
    tone: { from: 330, to: 120, seconds: 0.3, volume: 0.35 },
  },
  [Weapon.beehive]: {
    hiss: { from: 2400, to: 900, seconds: 0.4, volume: 0.4 },
    tone: { from: 232, to: 208, seconds: 0.9, volume: 0.4 },
  },
  [Weapon.molotov]: THROW,
  [Weapon.alarmClock]: THROW,
  [Weapon.clockwork]: RELEASE,
  [Weapon.barrage]: RELEASE,
  [Weapon.blockbuster]: RELEASE,
  [Weapon.grapeshot]: SHOTGUN,
  [Weapon.clockGun]: {
    hiss: { from: 3900, to: 420, seconds: 0.12, volume: 0.6 },
    tone: { from: 150, to: 60, seconds: 0.09, volume: 0.6 },
  },
  [Weapon.berthaGun]: HEAVY_GUN,
  [Weapon.satchel]: THROW,
  [Weapon.musket]: {
    hiss: { from: 2600, to: 180, seconds: 0.4, volume: 0.6 },
    tone: { from: 120, to: 40, seconds: 0.18, volume: 0.6 },
  },
  [Weapon.spark]: {
    hiss: { from: 7000, to: 1200, seconds: 0.3, volume: 0.6 },
    tone: { from: 700, to: 80, seconds: 0.22, volume: 0.3 },
  },
  [Weapon.gob]: {
    hiss: { from: 700, to: 160, seconds: 0.24, volume: 0.5 },
    tone: { from: 120, to: 60, seconds: 0.16, volume: 0.4 },
  },
};

/** When the bolt or the pump of a weapon is heard after a shot, in seconds: back, and home again. */
const BOLT = [0.38, 0.66] as const;
const PUMP = [0.24, 0.44] as const;

const WORKED = new Map<Weapon, readonly number[]>([
  [Weapon.springfieldScoped, BOLT],
  [Weapon.kar98kScoped, BOLT],
  [Weapon.mosinScoped, BOLT],
  [Weapon.trenchGun, PUMP],
  [Weapon.obrez, BOLT],
  [Weapon.welrod, BOLT],
]);

/** The clicks of loading the next round by hand. */
export function workVoices(weapon: Weapon): Voice[] {
  return (WORKED.get(weapon) ?? []).map((delay, index) => {
    return { from: index === 0 ? 2700 : 3600, to: 1300, seconds: 0.06, volume: 0.26, delay };
  });
}
