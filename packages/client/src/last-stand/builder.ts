import { DRAW_TICKS, type Soldier } from "@rookmarch/shared/combat/soldier";
import {
  DEVICE_KINDS,
  DEVICE_PRICES,
  DeviceKind,
  deviceInReach,
  partsBackFrom,
  type StandDevice,
} from "@rookmarch/shared/last-stand/devices";
import type { Finds } from "@rookmarch/shared/last-stand/finds";
import {
  type BuildOrder,
  Hindrance,
  hindranceAt,
  MOST_DEVICES,
  placeAhead,
} from "@rookmarch/shared/last-stand/placing";
import { StandPhase, type StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Draft } from "../scene/devices/draft-view.ts";

const DEVICE_WORDS: Readonly<Record<DeviceKind, { name: string; effect: string }>> = {
  [DeviceKind.wire]: { name: "Barbed wire", effect: "Holds them up and tears them" },
  [DeviceKind.machineGun]: { name: "Machine gun", effect: "Somebody has to man it" },
  [DeviceKind.barrel]: { name: "Fuel barrel", effect: "Shoot it when they are near" },
  [DeviceKind.bell]: { name: "Bell", effect: "Ring it, and all of them go for it" },
};

const HINDRANCE_WORDS: Readonly<Record<Hindrance, string>> = {
  [Hindrance.noRoom]: "No room for it here",
  [Hindrance.crowded]: "Too near to something else",
  [Hindrance.tooMany]: `No more than ${MOST_DEVICES} can stand at once`,
};
const TOO_DEAR = "Not enough parts";

const BUILDING_PHASES: ReadonlySet<StandPhase> = new Set([StandPhase.preparation, StandPhase.push, StandPhase.march]);

/** The number keys below this one are for weapons. */
const FIRST_KEY = 4;
/** A key turns what is about to be set up by so much, in radians. */
const TURN = Math.PI / 4;
const INSIDE_METRES = 0.6;
/** How long the blow lasts with which something is set up. */
const BLOW_TICKS = 26;

/** What the player has in their hand instead of a weapon, and for how long they still move it. */
export type Tool = { kind: DeviceKind; drawTicks: number; waitTicks: number };

/** Something that stands within reach. */
export type HudDevice = {
  name: string;
  /** Until a bell can be rung, 0 if it can be now. Null for anything else. */
  secondsToRing: number | null;
  /** How many parts somebody gets back who takes it down. */
  partsBack: number;
};

export type HudTool = {
  kind: DeviceKind;
  key: number;
  name: string;
  price: number;
  isAffordable: boolean;
  isInHand: boolean;
};
/** What can be set up. `inHand` is for what is about to be, with what keeps it from that. */
export type HudTools = {
  offers: readonly HudTool[];
  inHand: { effect: string; hindrance: string | null } | null;
};

/** What there is to see of the building, and what the player has set up just now. */
export type Site = { tools: HudTools | null; device: HudDevice | null; draft: Draft | null; order: BuildOrder | null };

/** Somebody who could build now. */
export type Worker = { finds: Finds; soldier: Soldier; eyes: Position; yaw: number; pitch: number };
type Scene = { stand: StandState; world: VoxelWorld; secondsUntil: (tick: number) => number };
/** Which keys were pressed since the last frame. */
export type BuilderPresses = { build: boolean; turn: boolean };

export const NO_SITE: Site = { tools: null, device: null, draft: null, order: null };

/** Lets somebody take something to set up into their hands, and put it wherever they look. */
export class Builder {
  #kind: DeviceKind | null = null;
  #turns = 0;
  #drawTicks = 0;
  #waitTicks = 0;

  /** What they hold instead of a weapon, or null. */
  get tool(): Tool | null {
    const [drawTicks, waitTicks] = [this.#drawTicks, this.#waitTicks];
    return this.#kind === null ? null : { kind: this.#kind, drawTicks, waitTicks };
  }

  putAway(): void {
    this.#kind = null;
  }

  /** Goes on by a frame. */
  advance(worker: Worker, { stand, world, secondsUntil }: Scene, presses: BuilderPresses, seconds: number): Site {
    if (stand.phase === StandPhase.lost || stand.phase === StandPhase.dawn) {
      return NO_SITE;
    }
    const near = deviceInReach(stand.devices, worker.soldier.body.feet);
    const device = near === null ? null : shownDevice(near, worker.finds, secondsUntil);
    if (stand.phase === StandPhase.crossroads) {
      // What stands here can still be taken down.
      return { ...NO_SITE, device };
    }
    this.#drawTicks = Math.max(0, this.#drawTicks - seconds * TICKS_PER_SECOND);
    this.#waitTicks = Math.max(0, this.#waitTicks - seconds * TICKS_PER_SECOND);
    this.#turns += presses.turn ? 1 : 0;
    const site = { ...NO_SITE, device };
    const kind = this.#kind;
    if (kind === null) {
      return { ...site, tools: { offers: offersFor(stand.parts, null), inHand: null } };
    }
    const place = placeAhead(world, { ...worker, feet: worker.soldier.body.feet });
    const hindrance = hindranceTo({ kind, place }, stand, world);
    const draft = place === null ? null : { kind, place, yaw: worker.yaw + this.#turns * TURN };
    const isBuilt = presses.build && draft !== null && hindrance === null && this.#waitTicks === 0;
    this.#waitTicks = isBuilt ? BLOW_TICKS : this.#waitTicks;
    return {
      ...site,
      tools: { offers: offersFor(stand.parts, kind), inHand: { effect: DEVICE_WORDS[kind].effect, hindrance } },
      draft: draft === null || isInside(draft.place, stand) ? null : { ...draft, isPossible: hindrance === null },
      order: isBuilt ? draft : null,
    };
  }

  /**
   * Takes up what a number key stands for. The key of what they hold puts it away again, and so does one for a weapon.
   * The tools are only for where people hold out or are on their way to.
   */
  choose(number: number | null, phase: StandPhase): void {
    if (!BUILDING_PHASES.has(phase)) {
      this.putAway();
      return;
    }
    if (number === null) {
      return;
    }
    const chosen = DEVICE_KINDS[number - FIRST_KEY] ?? null;
    this.#kind = chosen === this.#kind ? null : chosen;
    this.#turns = 0;
    this.#drawTicks = DRAW_TICKS;
    this.#waitTicks = 0;
  }
}

/** What keeps somebody from setting that up there, in words, or null. */
function hindranceTo(
  { kind, place }: { kind: DeviceKind; place: Position | null },
  { devices, parts }: StandState,
  world: VoxelWorld,
): string | null {
  const hindrance = hindranceAt(world, devices, place);
  if (hindrance !== null) {
    return HINDRANCE_WORDS[hindrance];
  }
  return DEVICE_PRICES[kind] <= parts ? null : TOO_DEAR;
}

/** Whether it would stand in the middle of something, where nobody could tell the two apart. */
function isInside([x, , z]: Position, { devices }: StandState): boolean {
  return devices.some(({ place }) => Math.hypot(place[0] - x, place[2] - z) < INSIDE_METRES);
}

function offersFor(parts: number, inHand: DeviceKind | null): HudTool[] {
  return DEVICE_KINDS.map((kind, index) => {
    const price = DEVICE_PRICES[kind];
    const { name } = DEVICE_WORDS[kind];
    return { kind, key: index + FIRST_KEY, name, price, isAffordable: price <= parts, isInHand: kind === inHand };
  });
}

function shownDevice(device: StandDevice, finds: Finds, secondsUntil: (tick: number) => number): HudDevice {
  const { kind, readyAt } = device;
  return {
    name: DEVICE_WORDS[kind].name,
    secondsToRing: kind === DeviceKind.bell ? secondsUntil(readyAt) : null,
    partsBack: partsBackFrom(device, finds),
  };
}
