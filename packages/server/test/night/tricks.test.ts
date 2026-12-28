import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import type { Area } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { HEAVIES, ZOMBIE_KINDS, ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Director } from "#/night/director.ts";
import { Horde, type Prey } from "#/night/horde.ts";
import { HordeGrid } from "#/night/horde-grid.ts";
import { type Deed, DeedKind } from "#/night/tricks/trick.ts";
import type { Zombie } from "#/night/zombie.ts";

const GROUND = 20;
const AREA: Area = { x: 0, z: 0, width: 40, depth: 40 };
const COMMON_HEALTH = 100;

function placed(x: number, z: number): Position {
  return [x, GROUND / 2, z];
}

type Scene = { horde: Horde; zombie: Zombie; world: VoxelWorld; grid: HordeGrid };

/** One of a kind on level ground, which looks for someone. */
function sceneWith(
  kind: ZombieKind,
  from: Position,
  prey: readonly Prey[],
  build: (world: VoxelWorld) => void = () => undefined,
): Scene {
  const world = new VoxelWorld(() => GROUND);
  world.fill({ from: [0, 0, 0], to: [200, GROUND, 200] }, Material.soil);
  build(world);
  const grid = new HordeGrid(world, AREA);
  const horde = new Horde(world, grid, () => 0.5);
  horde.raise({ kind, feet: from, yaw: 0, hasHelmet: false }, COMMON_HEALTH);
  horde.scout(prey);
  const [zombie] = horde.zombies;
  if (zombie === undefined) {
    throw new Error("Nobody came up.");
  }
  return { horde, zombie, world, grid };
}

/** Lets time pass until something is so. Returns what was done until then. */
function passUntil({ horde }: Scene, prey: readonly Prey[], isDone: () => boolean, seconds = 30): Deed[] {
  const deeds: Deed[] = [];
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND && !isDone(); tick += 1) {
    deeds.push(...horde.step(prey).deeds);
  }
  return deeds;
}

const NEVER = (): boolean => false;
const someone: Prey = { id: 1, feet: placed(20.5, 20.5) };

describe("a drowned one", () => {
  it("bursts beside somebody and is gone", () => {
    const scene = sceneWith(ZombieKind.drowned, placed(12.5, 20.5), [someone]);
    const deeds = passUntil(scene, [someone], () => scene.horde.size === 0);
    expect(deeds.map(({ kind }) => kind)).toEqual([DeedKind.burst]);
    expect(Math.hypot(scene.zombie.feet[0] - 20.5, scene.zombie.feet[2] - 20.5)).toBeLessThan(2.6);
  });
});

describe("a howler", () => {
  it("calls others from afar, but not without end", () => {
    const scene = sceneWith(ZombieKind.howler, placed(2.5, 20.5), [someone]);
    const deeds = passUntil(scene, [someone], NEVER, 25);
    expect(deeds.map(({ kind }) => kind)).toEqual([DeedKind.summon, DeedKind.summon]);
  });

  it("is stopped by a good hit", () => {
    const scene = sceneWith(ZombieKind.howler, placed(2.5, 20.5), [someone]);
    passUntil(scene, [someone], () => scene.zombie.action === ZombieAction.howl);
    scene.horde.strike(scene.zombie, { part: BodyPart.chest, damage: 50 });
    expect(passUntil(scene, [someone], NEVER, 4)).toEqual([]);
  });
});

describe("a leaper", () => {
  it("holds down whom it catches until somebody hits it", () => {
    const prey = [someone, { id: 2, feet: placed(35.5, 35.5) }];
    const scene = sceneWith(ZombieKind.leaper, placed(10.5, 20.5), prey);
    passUntil(scene, prey, () => scene.horde.pinned.size > 0);
    expect(scene.horde.pinned).toEqual(new Set([1]));
    const bites = passUntil(scene, prey, NEVER, 2);
    expect(bites).toHaveLength(4);
    scene.horde.strike(scene.zombie, { part: BodyPart.arm, damage: 5 });
    expect(scene.horde.pinned.size).toBe(0);
  });

  it("lets go as soon as nobody is left who could help", () => {
    const prey = [someone, { id: 2, feet: placed(35.5, 35.5) }];
    const scene = sceneWith(ZombieKind.leaper, placed(10.5, 20.5), prey);
    passUntil(scene, prey, () => scene.horde.pinned.size > 0);
    passUntil(scene, [someone], NEVER, 0.1);
    expect(scene.horde.pinned.size).toBe(0);
  });

  it("never holds down someone alone", () => {
    const scene = sceneWith(ZombieKind.leaper, placed(10.5, 20.5), [someone]);
    passUntil(scene, [someone], () => scene.horde.pinned.size > 0, 20);
    expect(scene.horde.pinned.size).toBe(0);
  });
});

describe("the Baron's company", () => {
  it.each([
    { people: 1, kind: ZombieKind.shambler },
    { people: 2, kind: ZombieKind.leaper },
  ])("is fit for $people of them", ({ people, kind }) => {
    const { horde, world, grid, zombie } = sceneWith(ZombieKind.baron, placed(10.5, 20.5), [someone]);
    // Of the ordinary ones, the last lot is of those that walk.
    const director = new Director(world, grid, horde, () => 0.99);
    director.begin(50, people);
    director.ambush(2, ZombieKind.leaper, [someone], COMMON_HEALTH);
    const company = Array.from(horde.zombies).filter((one) => one !== zombie);
    expect(company.map((one) => one.kind)).toEqual([kind, kind]);
  });
});

describe("a doorman", () => {
  it("is hurt through its door only once that is broken", () => {
    const { horde, zombie } = sceneWith(ZombieKind.doorman, placed(10.5, 20.5), [someone]);
    const door = { part: BodyPart.shield, damage: 160 };
    expect(horde.strike(zombie, door).isBlocked).toBe(true);
    expect(zombie.health).toBe(zombie.fullHealth);
    horde.strike(zombie, door);
    expect(zombie.hasHelmet).toBe(false);
    expect(horde.strike(zombie, { part: BodyPart.chest, damage: 500 }).isKill).toBe(true);
  });
});

describe("an ox", () => {
  it("runs over whoever stays where they are", () => {
    const scene = sceneWith(ZombieKind.ox, placed(8.5, 20.5), [someone]);
    const deeds = passUntil(scene, [someone], () => scene.zombie.cooldown > 0);
    expect(deeds).toMatchObject([{ kind: DeedKind.maul, preyId: 1 }]);
  });

  it("breaks into a wall, and is stunned if that stands", () => {
    const scene = sceneWith(ZombieKind.ox, placed(8.5, 20.5), [someone]);
    const { world, grid } = scene;
    const wall = Array.from({ length: 80 }, (_, z) => [28, GROUND, z] as const);
    world.fill({ from: [28, GROUND, 0], to: [30, GROUND + 14, 80] }, Material.concrete);
    grid.resurvey(wall);
    const deeds = passUntil(scene, [someone], () => scene.zombie.action === ZombieAction.stunned);
    expect(deeds.some(({ kind }) => kind === DeedKind.breach)).toBe(true);
    expect(scene.zombie.action).toBe(ZombieAction.stunned);
  });
});

describe("Old Iron", () => {
  it("shells people while it wears its plates", () => {
    const scene = sceneWith(ZombieKind.oldIron, placed(3.5, 20.5), [someone]);
    const isShell = ({ kind }: Deed): boolean => kind === DeedKind.shell;
    expect(passUntil(scene, [someone], NEVER, 5).filter(isShell)).toHaveLength(1);
    scene.horde.strike(scene.zombie, { part: null, damage: 10_000 });
    expect(scene.zombie.hasHelmet).toBe(false);
    expect(passUntil(scene, [someone], NEVER, 8).filter(isShell)).toHaveLength(0);
  });
});

describe("those that do several things", () => {
  /** What one of a kind does in so many seconds, and what it looks like then. */
  const watched = (kind: ZombieKind, metres: number, seconds: number) => {
    const scene = sceneWith(kind, placed(20.5 - metres, 20.5), [someone]);
    const actions = new Set<ZombieAction>();
    const deeds = passUntil(
      scene,
      [someone],
      () => {
        actions.add(scene.zombie.action);
        return false;
      },
      seconds,
    );
    return { deeds, actions, kinds: new Set(deeds.map(({ kind: deed }) => deed)), zombie: scene.zombie };
  };

  it("fire at people", () => {
    const { deeds } = watched(ZombieKind.conscript, 16, 4);
    expect(deeds).toMatchObject([{ kind: DeedKind.shell, weapon: Weapon.musket }]);
  });

  it("go under the ground and come up beside somebody", () => {
    const { actions, zombie } = watched(ZombieKind.digger, 17, 5);
    expect(actions).toContain(ZombieAction.sink);
    expect(Math.hypot(zombie.feet[0] - 20.5, zombie.feet[2] - 20.5)).toBeLessThan(5);
  });

  it("make the others whole again", () => {
    expect(watched(ZombieKind.sawbones, 15, 6).kinds).toContain(DeedKind.mend);
  });

  it("spit puddles that come down later", () => {
    const { deeds } = watched(ZombieKind.spitter, 15, 4);
    const puddle = deeds.find((deed) => deed.kind === DeedKind.spill);
    expect(puddle?.inTicks).toBeGreaterThan(10);
  });

  it("leave a widow alone that weeps, until somebody hits her", () => {
    const scene = sceneWith(ZombieKind.widow, placed(4.5, 20.5), [someone]);
    passUntil(scene, [someone], NEVER, 4);
    expect(scene.zombie.action).toBe(ZombieAction.weep);
    scene.horde.strike(scene.zombie, { part: BodyPart.chest, damage: 10 });
    passUntil(scene, [someone], () => scene.zombie.action === ZombieAction.swipe, 6);
    expect(scene.zombie.action).toBe(ZombieAction.swipe);
  });

  it("do more than strike, if they are great", () => {
    for (const kind of HEAVIES) {
      const metres = kind === ZombieKind.butcher ? 10 : 12;
      const { deeds } = watched(kind, metres, 30);
      expect(deeds.length, `${kind}`).toBeGreaterThan(0);
    }
  });
});

describe("a wall that nothing breaks", () => {
  /** Around somebody, as high as those of a map. */
  const enclose = (world: VoxelWorld): void => {
    world.fill({ from: [28, GROUND, 28], to: [54, GROUND + 9, 54] }, Material.core);
    world.fill({ from: [31, GROUND, 31], to: [51, GROUND + 9, 51] }, Material.air);
  };

  it.each(ZOMBIE_KINDS)("holds none of them up, not even a %i", (kind) => {
    const scene = sceneWith(kind, placed(8.5, 20.5), [someone], enclose);
    const isInside = (): boolean => Math.hypot(scene.zombie.feet[0] - 20.5, scene.zombie.feet[2] - 20.5) < 5;
    passUntil(scene, [someone], isInside, 60);
    expect(isInside()).toBe(true);
  });
});
