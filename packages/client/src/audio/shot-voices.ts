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
  hiss: { from: 3400, to: 160, seconds: 0.36, volume: 1.05 },
  tone: { from: 112, to: 30, seconds: 0.22, volume: 1.1 },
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

export const SHOTS: Readonly<Record<Weapon, ShotVoice>> = {
  [Weapon.garand]: RIFLE,
  [Weapon.gewehr43]: RIFLE,
  [Weapon.springfield]: HEAVY_RIFLE,
  [Weapon.kar98k]: HEAVY_RIFLE,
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
  [Weapon.mosin]: HEAVY_RIFLE,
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
  [Weapon.cannon]: {
    hiss: { from: 2600, to: 90, seconds: 1, volume: 1.2 },
    tone: { from: 88, to: 24, seconds: 0.6, volume: 1.4 },
  },
  [Weapon.wingGuns]: {
    hiss: { from: 3600, to: 420, seconds: 0.1, volume: 0.45 },
    tone: { from: 118, to: 52, seconds: 0.08, volume: 0.5 },
  },
  [Weapon.heavyCannon]: {
    hiss: { from: 2300, to: 70, seconds: 1.3, volume: 1.3 },
    tone: { from: 74, to: 20, seconds: 0.8, volume: 1.5 },
  },
  [Weapon.autocannon]: {
    hiss: { from: 3000, to: 260, seconds: 0.13, volume: 0.6 },
    tone: { from: 142, to: 46, seconds: 0.1, volume: 0.7 },
  },
  [Weapon.wingCannon]: {
    hiss: { from: 2900, to: 280, seconds: 0.15, volume: 0.6 },
    tone: { from: 104, to: 40, seconds: 0.12, volume: 0.7 },
  },
  [Weapon.bomb]: RELEASE,
  [Weapon.heavyBomb]: RELEASE,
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
};

/** When the bolt or the pump of a weapon is heard after a shot, in seconds: back, and home again. */
const BOLT = [0.38, 0.66] as const;
const PUMP = [0.24, 0.44] as const;

const WORKED = new Map<Weapon, readonly number[]>([
  [Weapon.springfield, BOLT],
  [Weapon.kar98k, BOLT],
  [Weapon.springfieldScoped, BOLT],
  [Weapon.kar98kScoped, BOLT],
  [Weapon.mosin, BOLT],
  [Weapon.mosinScoped, BOLT],
  [Weapon.trenchGun, PUMP],
]);

/** The clicks of loading the next round by hand. */
export function workVoices(weapon: Weapon): Voice[] {
  return (WORKED.get(weapon) ?? []).map((delay, index) => {
    return { from: index === 0 ? 2700 : 3600, to: 1300, seconds: 0.06, volume: 0.26, delay };
  });
}
