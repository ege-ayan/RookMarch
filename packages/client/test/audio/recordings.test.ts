import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { describe, expect, it } from "vitest";

import { Recorded } from "#/audio/recorded.ts";
import { filesOf } from "#/audio/recordings.ts";
import { reloadSounds } from "#/audio/reload-sounds.ts";
import { SHOTS } from "#/audio/shot-voices.ts";

const FILES = Object.keys(import.meta.glob("../../src/audio/recordings/*.mp3"));

describe("the recordings", () => {
  it("are all there, and each belongs to a sound", () => {
    const named = Object.values(Recorded).map((sound) => filesOf(sound).length);
    expect(Math.min(...named)).toBeGreaterThan(0);
    expect(named.reduce((sum, count) => sum + count, 0)).toBe(FILES.length);
  });

  it("let an automatic weapon ring out, and nothing else", () => {
    expect(SHOTS[Weapon.mg42]).toMatchObject({ echo: Recorded.echoGun });
    expect(SHOTS[Weapon.ppsh]).toMatchObject({ echo: Recorded.echoPpsh });
    expect(SHOTS[Weapon.garand]).toMatchObject({ echo: null });
  });
});

describe("loading a weapon", () => {
  it("clicks as often as something moves, and ends with the bolt", () => {
    expect(reloadSounds(Weapon.thompson, 3)).toEqual([Recorded.clipOut, Recorded.clipIn, Recorded.slide]);
    expect(reloadSounds(Weapon.trenchGun, 2)).toEqual([Recorded.shell, Recorded.shell]);
  });

  it("closes a breech behind a shell", () => {
    expect(ARSENAL[Weapon.tigerGun].blast?.power).toBeGreaterThan(5);
    expect(reloadSounds(Weapon.tigerGun, 3).at(-1)).toBe(Recorded.breech);
  });
});
