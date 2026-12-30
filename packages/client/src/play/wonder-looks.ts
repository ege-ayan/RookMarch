import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Color } from "three";

import type { Burst } from "../scene/effects/effects-view.ts";

const UP: Position = [0, 1, 0];

/** What a weapon looks like that has no cartridges. */
type WonderLook = {
  /** What comes out of it, and what flies off where it strikes. */
  muzzle: (place: Position, towards: Position) => Burst[];
  impact: (place: Position, normal: Position) => Burst[];
  /** What it lights up at night. */
  light: Color;
};

type Stuff = Pick<Burst, "color" | "count" | "size" | "speed" | "seconds"> & Partial<Pick<Burst, "gravity" | "shines">>;

function look(light: string, strength: number, muzzle: readonly Stuff[], impact: readonly Stuff[]): WonderLook {
  return {
    muzzle: (place, towards) => muzzle.map((stuff) => ({ ...stuff, place, towards })),
    impact: (place, normal) => impact.map((stuff) => ({ ...stuff, place, towards: normal })),
    light: new Color(light).multiplyScalar(strength),
  };
}

const HOT = { color: "#ffd06a", shines: true } as const;
const RED = { color: "#ff6a1e", shines: true } as const;
const SOOT = { color: "#2a2826" } as const;
const ICE = { color: "#c9ecf6", shines: true } as const;
const MIST = { color: "#8fb3c2" } as const;
const BOLT = { color: "#9fdcff", shines: true } as const;
const MOON = { color: "#e8f0ff", shines: true } as const;
const STEAM = { color: "#c9c5b8" } as const;
const STEEL = { color: "#dfe6e8", shines: true } as const;

const WONDERS = new Map<Weapon, WonderLook>([
  [
    Weapon.flamethrower,
    look(
      "#ff8a3a",
      1.5,
      [
        { ...HOT, count: 3, size: 0.16, speed: 13, seconds: 0.45, gravity: -1 },
        { ...RED, count: 3, size: 0.3, speed: 10, seconds: 0.6, gravity: -2 },
      ],
      [
        { ...HOT, count: 2, size: 0.24, speed: 2, seconds: 0.7, gravity: -3 },
        { ...RED, count: 3, size: 0.36, speed: 2.4, seconds: 0.8, gravity: -3 },
        { ...SOOT, count: 1, size: 0.5, speed: 1.2, seconds: 1.6, gravity: -1.4 },
      ],
    ),
  ],
  [
    Weapon.icebox,
    look(
      "#8fd4ff",
      1,
      [
        { ...ICE, count: 2, size: 0.09, speed: 12, seconds: 0.5, gravity: 1 },
        { ...MIST, count: 3, size: 0.3, speed: 9, seconds: 0.7, gravity: 0.5 },
      ],
      [
        { ...ICE, count: 4, size: 0.1, speed: 2.5, seconds: 0.8 },
        { ...MIST, count: 2, size: 0.4, speed: 0.9, seconds: 1.3, gravity: 0.4 },
      ],
    ),
  ],
  [
    Weapon.arcLamp,
    look(
      "#8fd4ff",
      2,
      [{ ...BOLT, count: 9, size: 0.06, speed: 7, seconds: 0.16 }],
      [{ ...BOLT, count: 12, size: 0.08, speed: 6, seconds: 0.3 }],
    ),
  ],
  [
    Weapon.thunderBell,
    look(
      "#dfe8ff",
      1.6,
      [
        { ...MOON, count: 8, size: 0.14, speed: 16, seconds: 0.3, gravity: 0 },
        { ...STEAM, count: 14, size: 0.34, speed: 10, seconds: 0.6, gravity: 0 },
      ],
      [{ ...STEAM, count: 3, size: 0.24, speed: 3, seconds: 0.5 }],
    ),
  ],
  [
    Weapon.nailer,
    look(
      "#ffe2a0",
      0.5,
      [{ ...STEAM, count: 1, size: 0.12, speed: 2, seconds: 0.4, gravity: -0.4 }],
      [{ ...STEEL, count: 4, size: 0.05, speed: 4, seconds: 0.25 }],
    ),
  ],
  [
    Weapon.turnipGun,
    look(
      "#e0c8ff",
      0.8,
      [{ ...STEAM, count: 8, size: 0.24, speed: 5, seconds: 0.6, gravity: 0 }],
      [
        { color: "#c98ab0", count: 26, size: 0.14, speed: 6, seconds: 1 },
        { color: "#e9e0cf", count: 20, size: 0.12, speed: 5, seconds: 1 },
        { color: "#6f9a44", count: 8, size: 0.16, speed: 4, seconds: 1.1 },
      ],
    ),
  ],
  [
    Weapon.sawmill,
    look(
      "#ffe2a0",
      0.7,
      [{ ...STEEL, count: 6, size: 0.05, speed: 6, seconds: 0.3 }],
      [{ ...STEEL, count: 12, size: 0.06, speed: 7, seconds: 0.35 }],
    ),
  ],
  [
    Weapon.moonbeam,
    look(
      "#dfe8ff",
      2.2,
      [{ ...MOON, count: 10, size: 0.09, speed: 3, seconds: 0.45, gravity: 0 }],
      [{ ...MOON, count: 16, size: 0.1, speed: 4, seconds: 0.6, gravity: 0 }],
    ),
  ],
  [
    Weapon.champagne,
    look(
      "#ffe9a8",
      0.9,
      [
        { color: "#fff4cf", shines: true, count: 12, size: 0.07, speed: 8, seconds: 0.5, gravity: 5 },
        { color: "#c9a46a", count: 1, size: 0.1, speed: 12, seconds: 0.4 },
      ],
      [{ color: "#fff4cf", shines: true, count: 10, size: 0.08, speed: 4, seconds: 0.6, gravity: 4 }],
    ),
  ],
  [
    Weapon.typewriter,
    look(
      "#ffe2a0",
      0.5,
      [{ color: "#efe8d2", count: 1, size: 0.16, speed: 3, seconds: 0.9, gravity: 2 }],
      [
        { color: "#efe8d2", count: 3, size: 0.12, speed: 3, seconds: 0.9, gravity: 2 },
        { color: "#17181a", count: 3, size: 0.06, speed: 3.4, seconds: 0.5 },
      ],
    ),
  ],
  [
    Weapon.card,
    look(
      "#ffb0b0",
      0.4,
      [],
      [
        { color: "#efe8d2", count: 4, size: 0.12, speed: 3, seconds: 0.8, gravity: 3 },
        { color: "#b3202a", count: 2, size: 0.08, speed: 3, seconds: 0.8 },
      ],
    ),
  ],
  [
    Weapon.blizzard,
    look(
      "#bfe6ff",
      2.4,
      [],
      [
        { ...ICE, count: 60, size: 0.14, speed: 11, seconds: 1.2 },
        { ...MIST, count: 24, size: 0.6, speed: 4, seconds: 1.6, gravity: 0.3 },
      ],
    ),
  ],
  [
    Weapon.chandelier,
    look(
      "#ffe2a0",
      2,
      [],
      [
        { ...STEEL, count: 90, size: 0.09, speed: 9, seconds: 1.5 },
        { color: "#c79a3e", shines: true, count: 40, size: 0.13, speed: 6, seconds: 1.4 },
      ],
    ),
  ],
  [
    Weapon.molotov,
    look(
      "#ff8a3a",
      2,
      [],
      [
        { ...HOT, count: 40, size: 0.26, speed: 6, seconds: 0.9 },
        { ...RED, count: 46, size: 0.4, speed: 5, seconds: 1.2, gravity: 1 },
        { ...SOOT, count: 18, size: 0.8, speed: 1.8, seconds: 2, gravity: -1.1 },
        { color: "#6f8f5a", count: 14, size: 0.07, speed: 6, seconds: 1 },
      ],
    ),
  ],
  [
    Weapon.gob,
    look(
      "#8dff4a",
      0.6,
      [{ color: "#5b8a2a", count: 8, size: 0.14, speed: 5, seconds: 0.5 }],
      [
        { color: "#7fb52f", count: 26, size: 0.18, speed: 5, seconds: 0.9 },
        { color: "#4c7a24", count: 18, size: 0.26, speed: 3.4, seconds: 1.1 },
      ],
    ),
  ],
  [
    Weapon.spark,
    look(
      "#8fd4ff",
      1.6,
      [{ ...BOLT, count: 8, size: 0.08, speed: 6, seconds: 0.25 }],
      [{ ...BOLT, count: 12, size: 0.09, speed: 6, seconds: 0.35 }],
    ),
  ],
]);

/** Null for anything that burns powder. */
export function wonderOf(weapon: Weapon): WonderLook | null {
  return WONDERS.get(weapon) ?? null;
}

/** What an alarm clock leaves behind. */
export function clockworkBursts(place: Position): Burst[] {
  return [
    { place, towards: UP, color: "#c79a3e", count: 26, size: 0.08, speed: 8, seconds: 1.4 },
    { place, towards: UP, color: "#33383c", count: 14, size: 0.07, speed: 7, seconds: 1.4 },
  ];
}
