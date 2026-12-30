import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import type { Area } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { LETTERS_OF_DISMISSAL } from "@rookmarch/shared/night/afflictions";
import { Omen } from "@rookmarch/shared/night/omens";
import { HEAVIES, ZOMBIE_KINDS, ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Horde, type Prey } from "#/night/horde.ts";
import { HordeGrid } from "#/night/horde-grid.ts";
import { keepsTime } from "#/night/tricks/foreman.ts";
import { type Deed, DeedKind } from "#/night/tricks/trick.ts";
import type { Zombie } from "#/night/zombie.ts";

const GROUND = 20;
const AREA: Area = { x: 0, z: 0, width: 40, depth: 40 };
const COMMON_HEALTH = 100;

function placed(x: number, z: number): Position {
  return [x, GROUND / 2, z];
}

type Scene = { horde: Horde; zombie: Zombie };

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
  return { horde, zombie };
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
/** Looks away from most of what comes. */
const someone: Prey = { id: 1, feet: placed(20.5, 20.5), yaw: -Math.PI / 2, noise: 0 };
const friend: Prey = { ...someone, id: 2, feet: placed(35.5, 35.5) };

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
    const prey = [someone, friend];
    const scene = sceneWith(ZombieKind.leaper, placed(10.5, 20.5), prey);
    passUntil(scene, prey, () => scene.horde.pinned.size > 0);
    expect(scene.horde.pinned).toEqual(new Set([1]));
    const bites = passUntil(scene, prey, NEVER, 2);
    expect(bites).toHaveLength(4);
    scene.horde.strike(scene.zombie, { part: BodyPart.arm, damage: 5 });
    expect(scene.horde.pinned.size).toBe(0);
  });

  it("lets go as soon as nobody is left who could help", () => {
    const prey = [someone, friend];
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

describe("a patient", () => {
  it("does not stir while somebody looks at it, and is there as soon as they do not", () => {
    const scene = sceneWith(ZombieKind.patient, placed(8.5, 20.5), [someone]);
    // West of them, where they do not look.
    const looking = { ...someone, yaw: Math.PI / 2 };
    passUntil(scene, [looking], () => scene.zombie.action === ZombieAction.freeze);
    const before = scene.zombie.feet;
    passUntil(scene, [looking], NEVER, 3);
    expect(scene.zombie.feet).toEqual(before);
    passUntil(scene, [someone], () => scene.zombie.action === ZombieAction.swipe, 3);
    expect(scene.zombie.action).toBe(ZombieAction.swipe);
  });

  it("feels little while it does not stir", () => {
    const { horde, zombie } = sceneWith(ZombieKind.patient, placed(8.5, 20.5), [someone]);
    zombie.action = ZombieAction.freeze;
    horde.strike(zombie, { part: BodyPart.chest, damage: 100 });
    expect(zombie.fullHealth - zombie.health).toBeLessThan(50);
  });
});

describe("an impostor", () => {
  it("lies there until somebody comes to help", () => {
    const scene = sceneWith(ZombieKind.impostor, placed(8.5, 20.5), [someone]);
    passUntil(scene, [someone], NEVER, 5);
    expect(scene.zombie.action).toBe(ZombieAction.plead);
    const helpful = { ...someone, feet: placed(10.5, 20.5) };
    passUntil(scene, [helpful], () => scene.zombie.action === ZombieAction.swipe, 3);
    expect(scene.zombie.action).toBe(ZombieAction.swipe);
  });
});

describe("the concierge", () => {
  it("rings, and stands behind somebody once it is dark", () => {
    const scene = sceneWith(ZombieKind.concierge, placed(6.5, 20.5), [someone]);
    const deeds = passUntil(scene, [someone], () => scene.zombie.action === ZombieAction.freeze);
    expect(deeds).toContainEqual(expect.objectContaining({ kind: DeedKind.omen, omen: Omen.darkness }));
    expect(Math.hypot(scene.zombie.feet[0] - 20.5, scene.zombie.feet[2] - 20.5)).toBeLessThan(5);
  });
});

describe("the soprano", () => {
  it("goes for whoever is loud, and not for whoever is near", () => {
    const quiet = { ...someone, feet: placed(14.5, 6.5) };
    const loud = { ...friend, feet: placed(24.5, 34.5), noise: 1 };
    const scene = sceneWith(ZombieKind.soprano, placed(14.5, 14.5), [quiet, loud]);
    const metres = (): number => Math.hypot(scene.zombie.feet[0] - 24.5, scene.zombie.feet[2] - 34.5);
    passUntil(scene, [quiet, loud], () => metres() < 4, 10);
    expect(metres()).toBeLessThan(4);
  });
});

describe("the foreman", () => {
  it("winds up his clock again, unless somebody stops him", () => {
    const scene = sceneWith(ZombieKind.foreman, placed(3.5, 20.5), [someone]);
    scene.horde.strike(scene.zombie, { part: null, damage: 10_000 });
    expect(keepsTime(scene.zombie)).toBe(false);
    passUntil(scene, [someone], () => scene.zombie.action === ZombieAction.cast);
    scene.horde.strike(scene.zombie, { part: BodyPart.sore, damage: scene.zombie.fullHealth * 0.1 });
    passUntil(scene, [someone], NEVER, 0.1);
    expect(scene.zombie.action).toBe(ZombieAction.stunned);
    passUntil(scene, [someone], () => keepsTime(scene.zombie), 40);
    expect(keepsTime(scene.zombie)).toBe(true);
  });
});

describe("the field marshal", () => {
  it("never plays the same suit twice in a row", () => {
    const scene = sceneWith(ZombieKind.marshal, placed(3.5, 20.5), [someone]);
    const omens = passUntil(scene, [someone], NEVER, 60).flatMap((deed) =>
      deed.kind === DeedKind.omen ? [deed.omen] : [],
    );
    expect(omens.length).toBeGreaterThan(3);
    expect(omens.some((omen, index) => omen === omens[index - 1])).toBe(false);
  });
});

describe("one that has been dismissed", () => {
  it("goes for its colleagues, and falls apart in the end", () => {
    const scene = sceneWith(ZombieKind.guest, placed(8.5, 8.5), [someone]);
    const colleague = scene.horde.raise(
      { kind: ZombieKind.trencher, feet: placed(11.5, 8.5), yaw: 0, hasHelmet: false },
      COMMON_HEALTH,
    );
    const letters = { culpritId: 1, commonHealth: COMMON_HEALTH, towards: [1, 0] } as const;
    scene.horde.afflict(scene.zombie, { letters: LETTERS_OF_DISMISSAL }, letters);
    const hurt = new Set<Zombie>();
    for (let tick = 0; tick < 13 * TICKS_PER_SECOND; tick += 1) {
      for (const { zombie } of scene.horde.step([someone]).scorched) {
        hurt.add(zombie);
      }
    }
    expect(hurt).toEqual(new Set([colleague, scene.zombie]));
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
    const { deeds } = watched(ZombieKind.wireman, 16, 4);
    expect(deeds).toMatchObject([{ kind: DeedKind.shell, weapon: Weapon.spark }]);
  });

  it("go under the ground and come up beside somebody", () => {
    const { actions, zombie } = watched(ZombieKind.digger, 17, 5);
    expect(actions).toContain(ZombieAction.sink);
    expect(Math.hypot(zombie.feet[0] - 20.5, zombie.feet[2] - 20.5)).toBeLessThan(5);
  });

  it("spit puddles that come down later", () => {
    const { deeds } = watched(ZombieKind.stoker, 15, 6);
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
