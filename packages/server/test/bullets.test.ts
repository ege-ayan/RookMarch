import { bulletTowards } from "@rookmarch/shared/combat/bullet";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { Team } from "@rookmarch/shared/team";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { type BulletHit, Bullets, type Combatant } from "../src/match/bullets.ts";

const world = new VoxelWorld();
world.fill({ from: [0, 0, 0], to: [512, 10, 512] }, Material.soil);
world.fill({ from: [190, 10, 0], to: [192, 20, 80] }, Material.brick);

const shooter = { id: 1, team: Team.allies };
const eastward = bulletTowards([10, 6.25, 100], -Math.PI / 2, 0);

function enemyAt(x: number, z: number): Combatant {
  // Looks back at the shooter.
  return { id: 2, team: Team.axis, feet: [x, 5, z], yaw: Math.PI / 2, isCrouched: false };
}

/** Lets 30 ticks pass in which an enemy runs across the line of fire, crossing it at tick 20. */
function runAcross(fire: (bullets: Bullets, tick: number) => BulletHit[]): BulletHit[] {
  const bullets = new Bullets(world);
  return Array.from({ length: 30 }, (_, tick) => [
    ...bullets.step(tick, [enemyAt(20, 100 + (tick - 20) * 0.11)]),
    ...fire(bullets, tick),
  ]).flat();
}

describe("bullets", () => {
  it("hit what their shooter saw, up to a quarter of a second ago", () => {
    const hits = runAcross((bullets, tick) => (tick === 29 ? bullets.fire(shooter, eastward, 20) : []));
    expect(hits).toMatchObject([{ victimId: 2, part: BodyPart.chest, shooter }]);
    expect(hits[0]?.metres).toBeCloseTo(9.85, 1);
  });

  it("miss what has gone from there, for a shooter who already sees that", () => {
    expect(runAcross((bullets, tick) => (tick === 29 ? bullets.fire(shooter, eastward, 29) : []))).toEqual([]);
  });

  it("reach further enemies only after their time of flight", () => {
    const bullets = new Bullets(world);
    const far = [enemyAt(210, 100)];
    bullets.step(0, far);
    const hitAt: number[] = [];
    bullets.fire(shooter, eastward, 0);
    for (let tick = 1; tick < 60; tick += 1) {
      hitAt.push(...bullets.step(tick, far).map(() => tick));
    }
    // 200 m at 850 m/s.
    expect(hitAt).toEqual([14]);
  });

  it("spare friends and stop at walls", () => {
    const bullets = new Bullets(world);
    const friend = { ...enemyAt(20, 100), id: 3, team: Team.allies };
    const everyone = [friend, enemyAt(30, 100), enemyAt(98, 30)];
    bullets.step(0, everyone);
    expect(bullets.fire(shooter, eastward, 0)).toMatchObject([]);
    expect(bullets.step(1, everyone)).toMatchObject([{ victimId: 2 }]);
    const throughWall = bulletTowards([90, 6.25, 30], -Math.PI / 2, 0);
    expect(bullets.fire(shooter, throughWall, 1)).toEqual([]);
    expect(bullets.step(2, everyone)).toEqual([]);
  });
});
