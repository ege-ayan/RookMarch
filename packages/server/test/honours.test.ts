import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { Kit } from "@rookmarch/shared/combat/kits";
import { Medal, Title } from "@rookmarch/shared/honours";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import { TankOrgan } from "@rookmarch/shared/vehicles/tank-insides";
import { beforeEach, describe, expect, it } from "vitest";

import { Fighter } from "../src/match/fighter.ts";
import { Honours, type Slaying } from "../src/match/honours.ts";

const base = { feet: [0, 0, 0], yaw: 0 } as const;

describe("honours", () => {
  let medals: Medal[] = [];
  let titles: { id: number; title: Title }[] = [];
  let honours: Honours;
  let hero: Fighter;
  let enemies: Fighter[];

  beforeEach(() => {
    medals = [];
    titles = [];
    honours = new Honours({
      honoured: (id, earned) => {
        medals.push(...(id === hero.id ? earned : []));
      },
      entitled: (id, title) => {
        titles.push({ id, title });
      },
    });
    hero = new Fighter(0, { team: Team.allies, kit: Kit.sniper }, { ...base });
    enemies = Array.from({ length: 24 }, (_, index) => {
      return new Fighter(index + 1, { team: Team.axis, kit: Kit.rifleman }, { ...base });
    });
  });

  /** The hero kills the enemy with this number. */
  function kill(number: number, tick: number, how: Partial<Slaying> = {}): void {
    const victim = enemies[number] ?? hero;
    const usual = { means: KillMeans.shot, weapon: Weapon.garand, metres: 20, victimBerth: null };
    honours.killed({
      killer: hero,
      victim,
      tick,
      ...usual,
      isFromBehind: false,
      tankMake: null,
      isInZone: false,
      ...how,
    });
    honours.died(victim.id, hero.id);
  }

  it("count kills that follow each other quickly", () => {
    for (const [index, tick] of [1000, 1100, 1200, 1300, 1400, 1500].entries()) {
      kill(index, tick);
    }
    const series = [Medal.doubleKill, Medal.tripleKill, Medal.quadKill, Medal.pentaKill, Medal.massacre];
    expect(medals.filter((medal) => medal <= Medal.massacre)).toEqual(series);
    medals = [];
    kill(6, 2000);
    expect(medals).toEqual([]);
  });

  it("give the first kill of a match away only once", () => {
    kill(0, 1000);
    kill(1, 3000);
    expect(medals).toEqual([Medal.firstBlood]);
  });

  it("know two for one bullet from two bullets", () => {
    const through = { weapon: Weapon.kar98kScoped };
    kill(0, 1000, through);
    kill(1, 1000, through);
    expect(medals).toContain(Medal.twoForOne);
    medals = [];
    kill(2, 3000, through);
    kill(3, 3070, through);
    expect(medals).not.toContain(Medal.twoForOne);
  });

  it("praise what is hard to do", () => {
    kill(0, 0);
    const cases: [Partial<Slaying>, Medal][] = [
      [{ means: KillMeans.headshot }, Medal.headshot],
      [{ metres: 120 }, Medal.longShot],
      [{ metres: 240 }, Medal.eagleEye],
      [{ means: KillMeans.blade, weapon: Weapon.spade }, Medal.gravedigger],
      [{ means: KillMeans.blade, weapon: Weapon.knife, isFromBehind: true }, Medal.backstab],
      [{ means: KillMeans.struck }, Medal.lightsOut],
      [{ means: KillMeans.crush, weapon: null }, Medal.roadkill],
      [{ means: KillMeans.blast, weapon: Weapon.stukaBomb }, Medal.deathFromAbove],
      [{ means: KillMeans.blast, weapon: Weapon.bazooka }, Medal.overkill],
      [{ weapon: Weapon.kar98kScoped }, Medal.noScope],
      [{ victimBerth: { seat: Seat.gunner, tankId: 1 } }, Medal.knockKnock],
      [{ tankMake: Team.axis }, Medal.grandTheftPanzer],
      [{ isInZone: true }, Medal.evictionNotice],
    ];
    for (const [index, [how, medal]] of cases.entries()) {
      medals = [];
      kill(index + 1, (index + 1) * 1000, how);
      expect(medals).toContain(medal);
    }
  });

  it("remember who has killed whom, and whose streak has ended", () => {
    const rival = enemies[0];
    const others = enemies.slice(1, 6);
    for (const [index, victim] of others.entries()) {
      const how = { means: KillMeans.shot, weapon: Weapon.gewehr43, metres: 10, victimBerth: null, isInZone: false };
      honours.killed({
        killer: rival ?? hero,
        victim,
        tick: index * 1000,
        isFromBehind: false,
        tankMake: null,
        ...how,
      });
    }
    honours.died(hero.id, rival?.id ?? null);
    kill(0, 9000);
    expect(medals).toEqual([Medal.buzzkill, Medal.payback]);
  });

  it("tell how a tank or an aircraft was destroyed, and give titles for doing so again", () => {
    honours.wreckedTank({ killer: hero, weapon: Weapon.ptrs }, [TankOrgan.ammunition]);
    expect(medals).toEqual([Medal.tankHunter, Medal.cookOff]);
    expect(titles).toEqual([]);
    honours.wreckedTank({ killer: hero, weapon: Weapon.bazooka }, []);
    expect(titles).toEqual([{ id: hero.id, title: Title.tankHunter }]);
    medals = [];
    for (const weapon of [Weapon.mg42, Weapon.machineGun, Weapon.tigerGun, Weapon.flak, Weapon.yak9Guns]) {
      honours.shotDown({ killer: hero, weapon });
    }
    const expected = [Medal.duckHunt, Medal.duckHunt, Medal.skeetShooting, Medal.flakMaster, Medal.dogfight];
    expect(medals).toEqual(expected);
    expect(titles.map(({ title }) => title)).toEqual([Title.tankHunter, Title.duckHunter]);
  });

  it("notice a tank that leaves nothing standing", () => {
    for (let wall = 0; wall < 10; wall += 1) {
      honours.broke(hero.id, 60);
    }
    expect(medals).toEqual([Medal.bulldozer, Medal.bulldozer, Medal.bulldozer, Medal.bulldozer]);
    expect(titles).toEqual([{ id: hero.id, title: Title.wreckingBall }]);
  });
});
