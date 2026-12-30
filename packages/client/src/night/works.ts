import type { EngineSite, GameMap } from "@rookmarch/shared/maps/game-map";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { EngineKind, type EngineState, EngineStatus } from "@rookmarch/shared/night/engines";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { Color } from "three";

import { NightSound } from "../audio/night-voices.ts";
import type { Hearing } from "../play/spectacle.ts";
import type { Burst } from "../scene/effects/effects-view.ts";
import { HANGS_METRES, type ShownEngine, type ShownReach } from "../scene/engines/engines-view.ts";
import type { Light } from "../scene/night/night-light.ts";
import { exhaustPuff, jetBursts, notesBurst, wireSparks } from "./engine-looks.ts";

/** So that each kind can be told from afar. */
const LIGHTS: Readonly<Record<EngineKind, string>> = {
  [EngineKind.generator]: "#ffd27a",
  [EngineKind.fence]: "#8fd4ff",
  [EngineKind.burner]: "#ff7a26",
  [EngineKind.bell]: "#ffd94a",
  [EngineKind.well]: "#5fd0e8",
  [EngineKind.gunner]: "#ff9a4a",
  [EngineKind.organ]: "#ff6fb0",
  [EngineKind.chandelier]: "#ffc46a",
  [EngineKind.lift]: "#c9e07a",
};
/** How brightly each shines, by how it stands with it. */
const BRIGHTNESS: Readonly<Record<EngineStatus, number>> = {
  [EngineStatus.dead]: 0,
  [EngineStatus.ready]: 0.6,
  [EngineStatus.works]: 1.3,
  [EngineStatus.rests]: 0.12,
};
const LIGHT_METRES = { engine: 5, trap: 8 } as const;
const CANDLES = { metres: 15, color: new Color("#ffc27a").multiplyScalar(0.9) } as const;

/** What is heard while one works, again and again after so many seconds. */
const WORKING_SOUNDS = new Map<EngineKind, { sound: NightSound; every: number }>([
  [EngineKind.fence, { sound: NightSound.zap, every: 1.1 }],
  [EngineKind.burner, { sound: NightSound.flames, every: 0.6 }],
  [EngineKind.bell, { sound: NightSound.bell, every: 1.5 }],
  [EngineKind.organ, { sound: NightSound.organ, every: 4.2 }],
]);

/** What is heard of those that do all they do at once. */
const SOUNDS_AT_ONCE = new Map<EngineKind, NightSound>([
  [EngineKind.well, NightSound.mend],
  [EngineKind.chandelier, NightSound.crash],
  [EngineKind.lift, NightSound.liftBell],
]);

/** So many things fly about each second where one works, for each metre of a trap. */
const BURSTS_PER_SECOND = { trap: 9, engine: 3 } as const;
/** The Clockwork Gunner sees this far, in metres, and turns this quickly, in radians per second. */
const GUNNER = { metres: 42, turns: 7 } as const;

/** `ground` is what its reach covers, null for what has none. */
type Site = EngineSite & { place: Position; ground: ShownReach | null };

/** The machines of a night, as they are seen and heard. */
export class Works {
  readonly sites: readonly Site[];
  readonly #aims: number[];
  readonly #untilSound: number[];
  #states: readonly EngineState[] = [];

  constructor({ night, ground }: Pick<GameMap, "night" | "ground">) {
    this.sites = (night?.engines ?? []).map((site) => {
      const [x, z] = site.at;
      const level = site.level ?? ground(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)) * BLOCK_METRES;
      return { ...site, place: [x, level, z], ground: site.reach === undefined ? null : footprintOf(site.reach) };
    });
    this.#aims = this.sites.map(({ yaw }) => yaw);
    this.#untilSound = this.sites.map(() => 0);
  }

  /** Goes on by a frame. `targets` are the dead that a gunner may look at. Returns what flies about. */
  advance(
    states: readonly EngineState[],
    targets: readonly Position[],
    seconds: number,
    { sounds }: Pick<Hearing, "sounds">,
  ): Burst[] {
    const before = this.#states;
    this.#states = states;
    return this.sites.flatMap((site, index) => {
      const status = states[index]?.status ?? EngineStatus.dead;
      const last = before[index]?.status ?? status;
      if (status !== last) {
        this.#untilSound[index] = 0;
        const sound = soundOfChange(site.kind, last, status);
        if (sound !== null) {
          sounds?.night(sound, site.place);
        }
      }
      if (site.kind === EngineKind.gunner) {
        this.#aims[index] = turnedTo(this.#aims[index] ?? site.yaw, site, targets, seconds);
      }
      if (status !== EngineStatus.works) {
        return [];
      }
      this.#sound(site, index, seconds, sounds);
      return burstsOf(site, seconds);
    });
  }

  get shown(): ShownEngine[] {
    return this.sites.map(({ kind, place, yaw, ground }, index) => ({
      kind,
      place,
      yaw,
      reach: ground,
      status: this.#states[index]?.status ?? EngineStatus.dead,
      aim: this.#aims[index] ?? yaw,
    }));
  }

  /** What burns on the ceiling of a hall, unless it lies on the floor. */
  get candles(): Light[] {
    return this.sites.flatMap(({ kind, ground }, index): Light[] => {
      const isUp = kind === EngineKind.chandelier && this.#states[index]?.status !== EngineStatus.rests;
      if (!isUp || ground === null) {
        return [];
      }
      const [x, y, z] = ground.middle;
      return [{ place: [x, y + HANGS_METRES - 0.8, z], ...CANDLES }];
    });
  }

  get lights(): Light[] {
    return this.sites.flatMap(({ kind, place: [x, y, z], yaw, ground }, index): Light[] => {
      const status = this.#states[index]?.status ?? EngineStatus.dead;
      const color = new Color(LIGHTS[kind]).multiplyScalar(BRIGHTNESS[status]);
      if (status === EngineStatus.dead) {
        return [];
      }
      const [aheadX, , aheadZ] = directionOf(yaw, 0);
      const own: Light = { place: [x + aheadX, y + 1.7, z + aheadZ], metres: LIGHT_METRES.engine, color };
      if (ground === null || status !== EngineStatus.works) {
        return [own];
      }
      const [middleX, middleY, middleZ] = ground.middle;
      return [own, { place: [middleX, middleY + 1.2, middleZ], metres: LIGHT_METRES.trap, color }];
    });
  }

  #sound({ kind, place, ground }: Site, index: number, seconds: number, sounds: Hearing["sounds"]): void {
    const working = WORKING_SOUNDS.get(kind);
    const left = (this.#untilSound[index] ?? 0) - seconds;
    this.#untilSound[index] = left;
    if (working !== undefined && left <= 0) {
      this.#untilSound[index] = working.every;
      sounds?.night(working.sound, ground?.middle ?? place);
    }
  }
}

function footprintOf({ from, to }: NonNullable<EngineSite["reach"]>): ShownReach {
  const middle: Position = [(from[0] + to[0]) / 2, from[1], (from[2] + to[2]) / 2];
  return { middle, width: to[0] - from[0], depth: to[2] - from[2] };
}

/** Null for a change that nobody has to hear. */
function soundOfChange(kind: EngineKind, before: EngineStatus, now: EngineStatus): NightSound | null {
  if (before !== EngineStatus.ready) {
    return before === EngineStatus.works ? NightSound.engineOff : null;
  }
  if (kind === EngineKind.generator) {
    return NightSound.powerOn;
  }
  if (now === EngineStatus.dead) {
    return null;
  }
  return SOUNDS_AT_ONCE.get(kind) ?? NightSound.engineOn;
}

/** Looks at the nearest of them, or waits. */
function turnedTo(aim: number, { place }: Site, targets: readonly Position[], seconds: number): number {
  const [nearest] = targets
    .map((feet) => ({ feet, metres: Math.hypot(feet[0] - place[0], feet[2] - place[2]) }))
    .filter(({ metres }) => metres < GUNNER.metres)
    .toSorted((one, other) => one.metres - other.metres);
  if (nearest === undefined) {
    return aim;
  }
  const wanted = Math.atan2(place[0] - nearest.feet[0], place[2] - nearest.feet[2]);
  const off = Math.atan2(Math.sin(wanted - aim), Math.cos(wanted - aim));
  return aim + Math.max(-GUNNER.turns * seconds, Math.min(GUNNER.turns * seconds, off));
}

function burstsOf({ kind, place, ground }: Site, seconds: number): Burst[] {
  const length = ground === null ? 0 : Math.max(ground.width, ground.depth);
  const expected = seconds * (ground === null ? BURSTS_PER_SECOND.engine : BURSTS_PER_SECOND.trap * length);
  const count = Math.floor(expected + Math.random());
  return Array.from({ length: count }, () => burstOf(kind, ground === null ? place : somewhereIn(ground))).flat();
}

function burstOf(kind: EngineKind, place: Position): Burst[] {
  switch (kind) {
    case EngineKind.fence:
      return [wireSparks(place)];
    case EngineKind.burner:
      return jetBursts(place);
    case EngineKind.generator:
      return [exhaustPuff(place)];
    case EngineKind.organ:
    case EngineKind.bell:
      return [notesBurst(place)];
    case EngineKind.well:
    case EngineKind.gunner:
    case EngineKind.chandelier:
    case EngineKind.lift:
      return [];
  }
}

function somewhereIn({ middle: [x, y, z], width, depth }: ShownReach): Position {
  return [x + (Math.random() - 0.5) * width, y, z + (Math.random() - 0.5) * depth];
}
