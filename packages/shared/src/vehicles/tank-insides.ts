import { entryInto, type HitBox } from "../combat/boxes.ts";
import type { Position } from "../movement/collision.ts";
import { plus, turnedIn } from "./attitude.ts";
import { tankBuild } from "./tank-builds.ts";
import { TankFault } from "./tank-faults.ts";
import type { TankType } from "./tank-kinds.ts";

/** What a shell can hit inside a tank. */
export const TankOrgan = { engine: 0, leftTrack: 1, rightTrack: 2, ammunition: 3, gun: 4, turret: 5, crew: 6 } as const;
export type TankOrgan = (typeof TankOrgan)[keyof typeof TankOrgan];

export const TANK_ORGANS: readonly TankOrgan[] = Object.values(TankOrgan);

/** Metres from the middle of the underside, or from the ring of the turret for what turns with that. */
export type OrganBox = { organ: TankOrgan; box: HitBox; isInTurret: boolean };

/** The way of a splinter, or of the shell itself, in metres from the middle of the underside. `organ` is what it hit. */
export type Splinter = { from: Position; to: Position; organ: TankOrgan | null };

/** Where and which way something goes through the armour, as seen from the hull. `way` is one metre long. */
export type Breakthrough = { place: Position; way: Position; turretYaw: number };

/** What no longer works once it is hit. Ammunition goes off instead. */
const FAULT_OF: Readonly<Record<TankOrgan, TankFault | null>> = {
  [TankOrgan.engine]: TankFault.engine,
  [TankOrgan.leftTrack]: TankFault.tracks,
  [TankOrgan.rightTrack]: TankFault.tracks,
  [TankOrgan.ammunition]: null,
  [TankOrgan.gun]: TankFault.gun,
  [TankOrgan.turret]: TankFault.turret,
  [TankOrgan.crew]: TankFault.crew,
};

/** How far a shell goes on behind the armour, and its splinters, in metres. */
const REACH = { shell: 3.4, splinter: 2.3 } as const;
/** Splinters fly in rings around the way of the shell: how many, and how far aside, in radians. */
const RINGS = [
  { count: 3, aside: 0.24 },
  { count: 6, aside: 0.55 },
] as const;

export function organsOf(type: TankType): OrganBox[] {
  const { ring, gun, hull, turret } = tankBuild(type);
  const [halfWidth, roof, rear] = hull.to;
  const front = hull.from[2];
  const inHull = (organ: TankOrgan, from: Position, to: Position): OrganBox => {
    return { organ, box: { from, to }, isInTurret: false };
  };
  const inTurret = (organ: TankOrgan, from: Position, to: Position): OrganBox => {
    return { organ, box: { from, to }, isInTurret: true };
  };
  const head = turret.to[1] - 0.12;
  return [
    inHull(TankOrgan.leftTrack, [-halfWidth, 0.1, front + 0.2], [0.4 - halfWidth, 0.95, rear - 0.2]),
    inHull(TankOrgan.rightTrack, [halfWidth - 0.4, 0.1, front + 0.2], [halfWidth, 0.95, rear - 0.2]),
    inHull(TankOrgan.engine, [-0.75, 0.45, rear * 0.45], [0.75, roof - 0.25, rear - 0.25]),
    inHull(TankOrgan.ammunition, [-0.85, 0.4, ring[2] - 0.55], [0.85, roof * 0.6, ring[2] + 0.55]),
    // The driver, and whoever sits beside them.
    inHull(TankOrgan.crew, [-0.95, 0.5, front + 0.4], [-0.35, roof - 0.12, front + 1.15]),
    inHull(TankOrgan.crew, [0.35, 0.5, front + 0.4], [0.95, roof - 0.12, front + 1.15]),
    inTurret(TankOrgan.gun, [-0.2, gun.up - 0.2, -gun.ahead], [0.2, gun.up + 0.2, 0.45]),
    inTurret(TankOrgan.turret, [-0.8, -0.14, -0.8], [0.8, 0.05, 0.8]),
    // The loader, the gunner, and the commander behind them.
    inTurret(TankOrgan.crew, [0.32, 0, -0.35], [0.8, head, 0.4]),
    inTurret(TankOrgan.crew, [-0.8, 0, -0.45], [-0.32, head, 0.35]),
    inTurret(TankOrgan.crew, [-0.6, 0, 0.6], [-0.1, head, turret.to[2] - 0.15]),
  ];
}

/** The shell goes through whatever is in its way, and its splinters stop in the first thing that they hit. */
export function splintersIn(type: TankType, { place, way, turretYaw }: Breakthrough): Splinter[] {
  const organs = organsOf(type);
  const { ring } = tankBuild(type);
  const fly = (direction: Position, metres: number): { organ: TankOrgan; share: number }[] => {
    const end = along(place, direction, metres);
    const inTurret = (at: Position): Position => {
      return turnedIn({ yaw: turretYaw, pitch: 0, roll: 0 }, [at[0] - ring[0], at[1] - ring[1], at[2] - ring[2]]);
    };
    return organs
      .flatMap(({ organ, box, isInTurret }) => {
        const [from, to] = isInTurret ? [inTurret(place), inTurret(end)] : [place, end];
        const entry = entryInto(box, from, to);
        return entry === null ? [] : [{ organ, share: entry.share }];
      })
      .toSorted((one, other) => one.share - other.share);
  };
  const shell = fly(way, REACH.shell);
  const through = shell.map(({ organ, share }): Splinter => {
    return { from: place, to: along(place, way, REACH.shell * share), organ };
  });
  const splinters = strays(way).map((direction): Splinter => {
    const [first] = fly(direction, REACH.splinter);
    const metres = REACH.splinter * (first?.share ?? 1);
    return { from: place, to: along(place, direction, metres), organ: first?.organ ?? null };
  });
  return [...through, { from: place, to: along(place, way, REACH.shell), organ: null }, ...splinters];
}

/** What a shell and its splinters hit, each only once. A weak one leaves no splinters. */
export function organsHit(type: TankType, through: Breakthrough, hasSplinters: boolean): TankOrgan[] {
  const isOnWay = ({ to }: Splinter): boolean => {
    const [x, y, z] = [to[0] - through.place[0], to[1] - through.place[1], to[2] - through.place[2]];
    const [wayX, wayY, wayZ] = through.way;
    return x * wayX + y * wayY + z * wayZ > Math.hypot(x, y, z) * 0.999;
  };
  const hits = splintersIn(type, through).filter((splinter) => hasSplinters || isOnWay(splinter));
  return TANK_ORGANS.filter((organ) => hits.some((hit) => hit.organ === organ));
}

export function faultsFrom(organs: readonly TankOrgan[]): TankFault[] {
  return organs.flatMap((organ) => FAULT_OF[organ] ?? []);
}

/** Directions around another one, each one metre long. */
function strays(way: Position): Position[] {
  const [x, y, z] = way;
  const level = Math.hypot(x, z);
  const right: Position = level < 1e-3 ? [1, 0, 0] : [z / level, 0, -x / level];
  const up: Position = [y * right[2] - z * right[1], z * right[0] - x * right[2], x * right[1] - y * right[0]];
  return RINGS.flatMap(({ count, aside }) =>
    Array.from({ length: count }, (_, index): Position => {
      const turn = ((index + 0.25) / count) * Math.PI * 2;
      const [across, over] = [Math.cos(turn) * Math.sin(aside), Math.sin(turn) * Math.sin(aside)];
      const ahead = Math.cos(aside);
      return [
        x * ahead + right[0] * across + up[0] * over,
        y * ahead + right[1] * across + up[1] * over,
        z * ahead + right[2] * across + up[2] * over,
      ];
    }),
  );
}

function along(from: Position, [x, y, z]: Position, metres: number): Position {
  return plus(from, [x * metres, y * metres, z * metres]);
}
