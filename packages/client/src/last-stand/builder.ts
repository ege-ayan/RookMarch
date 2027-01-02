import type { Soldier } from "@rookmarch/shared/combat/soldier";
import {
  DEVICE_KINDS,
  DEVICE_TRAITS,
  DeviceKind,
  partsBackFrom,
  type StandDevice,
  spotInReach,
} from "@rookmarch/shared/last-stand/devices";
import type { BuildSpot } from "@rookmarch/shared/last-stand/positions";
import { StandPhase, type StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { Purchase } from "@rookmarch/shared/protocol/client-message";

import type { HudOffer, HudStore, Presses } from "../night/shopper.ts";

const DEVICE_WORDS: Readonly<Record<DeviceKind, { name: string; effect: string }>> = {
  [DeviceKind.wire]: { name: "Barbed wire", effect: "Holds them up and tears them, until it is worn out" },
  [DeviceKind.machineGun]: { name: "Machine gun", effect: "Somebody has to man it" },
  [DeviceKind.barrel]: { name: "Fuel barrel", effect: "Shoot it when they are near" },
  [DeviceKind.bell]: { name: "Bell", effect: "Ring it, and all of them go for it" },
};

/** Something that stands at a spot within reach. */
export type HudDevice = {
  name: string;
  /** Until a bell can be rung, 0 if it can be now. Null for anything else. */
  secondsToRing: number | null;
  /** How many parts somebody gets back who takes it down. */
  partsBack: number;
};

type Site = { store: HudStore | null; device: HudDevice | null; purchase: Purchase | null };
type Visitor = {
  /** Null for someone who is not on foot, or down. */
  soldier: Soldier | null;
  stand: StandState | null;
  secondsUntil: (tick: number) => number;
};

const NOTHING: Site = { store: null, device: null, purchase: null };

/** Somebody at a spot where something can be set up: turns to it with a key and chooses with the numbers. */
export class Builder {
  #spots: readonly BuildSpot[] = [];
  #isOpen = false;

  get isOpen(): boolean {
    return this.#isOpen;
  }

  /** From now on these are the spots. */
  survey(spots: readonly BuildSpot[]): void {
    this.#spots = spots;
    this.#isOpen = false;
  }

  /** Goes on by a frame. */
  visit({ soldier, stand, secondsUntil }: Visitor, presses: Presses): Site {
    const spot = soldier === null ? null : spotInReach(this.#spots, soldier.body.feet);
    const isOver = stand === null || stand.phase === StandPhase.lost || stand.phase === StandPhase.dawn;
    if (spot === null || isOver) {
      this.#isOpen = false;
      return NOTHING;
    }
    const device = stand.devices.find((one) => one.spot === spot);
    if (device !== undefined) {
      this.#isOpen = false;
      return { ...NOTHING, device: shownDevice(device, secondsUntil) };
    }
    this.#isOpen = this.#isOpen !== presses.use;
    const chosen = this.#isOpen && presses.number !== null ? DEVICE_KINDS[presses.number - 1] : undefined;
    const isPaid = chosen !== undefined && DEVICE_TRAITS[chosen].price <= stand.parts;
    return {
      store: { name: siteName(stand.parts), offers: this.#isOpen ? offersFor(stand.parts) : null, deal: null },
      device: null,
      purchase: isPaid ? { store: spot, offer: DEVICE_KINDS.indexOf(chosen) } : null,
    };
  }
}

function siteName(parts: number): string {
  return `Build here with ${parts} ${parts === 1 ? "part" : "parts"}`;
}

function offersFor(parts: number): HudOffer[] {
  return DEVICE_KINDS.map((kind) => {
    const { price } = DEVICE_TRAITS[kind];
    return { ...DEVICE_WORDS[kind], price, isUseful: true, isAffordable: price <= parts };
  });
}

function shownDevice(device: StandDevice, secondsUntil: (tick: number) => number): HudDevice {
  const { kind, readyAt } = device;
  return {
    name: DEVICE_WORDS[kind].name,
    secondsToRing: kind === DeviceKind.bell ? secondsUntil(readyAt) : null,
    partsBack: partsBackFrom(device),
  };
}
