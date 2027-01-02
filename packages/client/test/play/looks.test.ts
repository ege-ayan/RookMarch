import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BLAZE } from "@rookmarch/shared/combat/blaze";
import { buildStage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { Material } from "@rookmarch/shared/world/material";
import { describe, expect, it } from "vitest";

import { BattleNight } from "#/night/battle-night.ts";
import { Blazes } from "#/play/blazes.ts";
import { breachBursts, COLLAPSE_BLOCKS } from "#/play/breach-looks.ts";
import {
  brokenPuff,
  burningPuffs,
  caseBurst,
  dustBurst,
  explosionBursts,
  falteringPuffs,
  flakBursts,
  fuelPuff,
  fuseSparks,
  impactBurst,
  muzzleBurst,
  muzzleSmoke,
  oilPuff,
  petrolBursts,
  tornWingBursts,
  trailPuff,
} from "#/play/burst-looks.ts";
import { Surface } from "#/play/first-met.ts";
import { KICKS } from "#/play/kicks.ts";

const HERE: Position = [1, 2, 3];
const UP: Position = [0, 1, 0];
const met = (surface: Surface, material: Material | null) => ({ place: HERE, normal: UP, surface, material });

describe("what flies through the air", () => {
  it("starts where it happened, and is gone after a moment", () => {
    const bursts = [
      ...explosionBursts(met(Surface.block, Material.soil), 1),
      ...explosionBursts(met(Surface.body, null), 1),
      ...flakBursts(HERE),
      ...petrolBursts(HERE, UP),
      ...falteringPuffs(HERE, true),
      ...burningPuffs(HERE, true),
      ...tornWingBursts(HERE, UP),
      ...[oilPuff, fuelPuff, dustBurst, trailPuff, fuseSparks, brokenPuff].map((puff) => puff(HERE)),
      ...[muzzleBurst(HERE, UP, 1, UP), caseBurst(HERE, UP)],
    ];
    for (const { place, count, size, seconds } of bursts) {
      expect(place).toEqual(HERE);
      expect(count).toBeGreaterThan(0);
      expect(size).toBeGreaterThan(0);
      expect(seconds).toBeGreaterThan(0);
      expect(seconds).toBeLessThan(5);
    }
  });

  it("is sparks from armour, blood from somebody, and dust of its colour from a block", () => {
    expect(impactBurst(met(Surface.armour, null)).shines).toBe(true);
    const [blood, brick, snow] = [null, Material.brick, Material.snow].map(
      (material) => impactBurst(met(Surface.block, material)).color,
    );
    expect(new Set([blood, brick, snow]).size).toBe(3);
  });

  it("is larger the stronger the blast is", () => {
    const sizes = (scale: number): number[] =>
      explosionBursts(met(Surface.block, Material.soil), scale).map(({ size }) => size);
    const small = sizes(1);
    expect(sizes(2).every((size, index) => size > (small[index] ?? 0))).toBe(true);
  });

  it("burns only from a wreck, and from an aircraft that is lost", () => {
    expect(burningPuffs(HERE, false).some(({ shines }) => shines === true)).toBe(false);
    expect(burningPuffs(HERE, true).some(({ shines }) => shines === true)).toBe(true);
    expect(falteringPuffs(HERE, false).some(({ shines }) => shines === true)).toBe(false);
    expect(falteringPuffs(HERE, true).some(({ shines }) => shines === true)).toBe(true);
  });

  it("is flames, soot and glass from a bottle of petrol", () => {
    const shining = petrolBursts(HERE, UP).map(({ shines }) => shines === true);
    expect(shining).toContain(true);
    expect(shining).toContain(false);
  });

  it("leaves the eyes of whoever has fired", () => {
    expect(muzzleSmoke(HERE, [0, 0, -1]).towards[2]).toBeLessThan(-1);
  });
});

describe("blocks that break", () => {
  const blocks = (count: number) =>
    Array.from({ length: count }, (_, x) => ({ place: [x, 0, 0] as const, material: Material.brick }));

  it("fly, fall and raise dust, but never more of them than can be drawn", () => {
    expect(breachBursts({ broken: blocks(3), fallen: [] }, [0, 0, 0])).toHaveLength(3);
    const many = breachBursts({ broken: blocks(900), fallen: blocks(900) }, [0, 0, 0]);
    expect(many.length).toBeGreaterThan(COLLAPSE_BLOCKS);
    expect(many.length).toBeLessThan(400);
  });

  it("fly away from the blast, and rather up than down", () => {
    const [piece] = breachBursts({ broken: [{ place: [10, 0, 0], material: Material.brick }], fallen: [] }, [0, 9, 0]);
    expect(piece?.towards[0]).toBeGreaterThan(0);
    expect(piece?.towards[1]).toBeGreaterThan(0);
  });
});

describe("a fire on the ground", () => {
  it("throws flames up and lights its surroundings until it has burnt down", () => {
    const blazes = new Blazes();
    expect(blazes.advance(1)).toEqual([]);
    blazes.add(HERE);
    expect(blazes.lights).toHaveLength(1);
    const flames = blazes.advance(1);
    expect(flames.length).toBeGreaterThan(50);
    for (const { place } of flames) {
      expect(Math.hypot(place[0] - HERE[0], place[2] - HERE[2])).toBeLessThanOrEqual(BLAZE.metres);
    }
    blazes.advance(BLAZE.ticks / TICKS_PER_SECOND);
    expect(blazes.lights).toEqual([]);
  });
});

describe("the sky over a battle by night", () => {
  const lights = (secondsLeft: number) => {
    const night = new BattleNight(buildStage(VILLAGE));
    night.advance(secondsLeft, 1);
    return night.lights([]);
  };

  it("has a star shell now and then, which sinks, and the same one for everybody", () => {
    expect(lights(400 - 2)).toEqual(lights(400 - 2));
    const [early, late] = [lights(400 - 2)[0], lights(400 - 10)[0]];
    expect(late?.place[1]).toBeLessThan(early?.place[1] ?? 0);
    expect(lights(400 - 40)).toEqual([]);
  });

  it("dazzles nobody with more than a few flashes", () => {
    const night = new BattleNight(buildStage(VILLAGE));
    const [flare] = lights(398);
    expect(flare).toBeDefined();
    const flashes = Array.from({ length: 12 }, () => flare).filter((light) => light !== undefined);
    expect(night.lights(flashes)).toHaveLength(5);
  });
});

describe("the kick of a weapon", () => {
  it("is never stronger from a steady one", () => {
    expect(Object.values(KICKS).every(({ loose, steady }) => steady <= loose)).toBe(true);
    expect(KICKS[Weapon.garand].loose).toBeGreaterThan(0);
  });
});
