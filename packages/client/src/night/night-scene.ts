import type { GameMap } from "@rookmarch/shared/maps/game-map";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { type NightState, ToyKind } from "@rookmarch/shared/night/night-state";
import { isDark, Omen } from "@rookmarch/shared/night/omens";
import { StoreKind } from "@rookmarch/shared/night/stores";
import { isBoss, isHeavy, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import type { FallNews, ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color } from "three";

import { NightSound } from "../audio/night-voices.ts";
import type { Hearing } from "../play/spectacle.ts";
import type { Burst, Streak } from "../scene/effects/effects-view.ts";
import type { Light } from "../scene/night/night-light.ts";
import { lightOf } from "../scene/solid/solid-material.ts";
import type { ShownStore } from "../scene/stores/stores-view.ts";
import type { ShownNight } from "../scene/world-view.ts";
import { LOOKS } from "../scene/zombies/zombie-looks.ts";
import { DeadBodies, type Happenings } from "./dead-bodies.ts";
import { DeadChoir } from "./dead-choir.ts";
import { Cry } from "./dead-voices.ts";
import { Dread } from "./dread.ts";
import { blizzardBurst, giftSpark } from "./engine-looks.ts";
import { puddleBursts, puddleLight } from "./ground-looks.ts";
import { Lamps } from "./lamps.ts";
import { Lightning } from "./lightning.ts";
import { Works } from "./works.ts";

/** So that each kind of store can be told from afar. */
const STORE_LIGHTS: Readonly<Record<StoreKind, Color>> = {
  [StoreKind.ammunition]: new Color("#e8e2c0"),
  [StoreKind.guns]: new Color("#ff9a4a"),
  [StoreKind.bar]: new Color("#8fe08a"),
  [StoreKind.polisher]: new Color("#7fb8ff"),
  [StoreKind.quartermaster]: new Color("#ff5a3a"),
  [StoreKind.blades]: new Color("#c9d4dc"),
  [StoreKind.inventor]: new Color("#7fe8ff"),
  [StoreKind.crate]: new Color("#ffd94a"),
  [StoreKind.telephone]: new Color("#b8e06a"),
  [StoreKind.mason]: new Color("#e0a070"),
};
const STORE_LIGHT_METRES = 6;

/** Of what glows by itself. */
const HEAVY_LIGHT = { metres: 7, bossMetres: 11, strength: 0.55 } as const;
const GIFT_LIGHT = { metres: 4.5, color: new Color("#fff2b8").multiplyScalar(0.8) } as const;
const GIFT_SPARKS_PER_SECOND = 9;
/** What is heard of what people have thrown, for as long as it goes on. */
const TOY_SOUNDS: Readonly<Record<ToyKind, NightSound>> = {
  [ToyKind.alarmClock]: NightSound.ringing,
  [ToyKind.snowGlobe]: NightSound.blizzard,
};
const TOYS_HEARD_EVERY = 0.55;
const FLAKES_PER_SECOND = 60;
/** Where these are, lamps do not burn as they should. */
const TROUBLING: ReadonlySet<ZombieKind> = new Set([ZombieKind.shade, ZombieKind.patient, ZombieKind.widow]);

/** So many flashes at once are enough to be dazzled. */
const MOST_FLASHES = 4;

/** What there is to know of a night in a frame. */
export type NightNews = {
  zombies: readonly ZombiePose[];
  falls: readonly FallNews[];
  /** Null until the first word of it. */
  state: NightState | null;
  secondsUntil: (tick: number) => number;
};

/** What flies about in a frame, and where the ground has shaken. */
export type Stir = { bursts: Burst[]; landed: Happenings["landed"] };

/** Everything that only a night has to be seen and heard. */
export class NightScene {
  readonly #bodies: DeadBodies;
  readonly #choir = new DeadChoir();
  readonly #dread = new Dread();
  readonly #lamps: Lamps | null;
  readonly #lightning = new Lightning();
  readonly #works: Works;
  readonly stores: readonly ShownStore[];
  readonly #storeLights: readonly Light[];
  #news: NightNews = { zombies: [], falls: [], state: null, secondsUntil: () => 0 };
  #untilToys = 0;

  constructor(world: VoxelWorld, map: GameMap) {
    const { night, ground } = map;
    this.stores = (night?.stores ?? []).map(({ kind, at: [x, z], yaw, level }) => {
      const height = level ?? ground(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)) * BLOCK_METRES;
      return { kind, place: [x, height, z], yaw };
    });
    this.#storeLights = this.stores.map(({ kind, place: [x, y, z], yaw }) => {
      const [aheadX, , aheadZ] = directionOf(yaw, 0);
      return { place: [x + aheadX, y + 1.9, z + aheadZ], metres: STORE_LIGHT_METRES, color: STORE_LIGHTS[kind] };
    });
    this.#bodies = new DeadBodies(world, night?.breaches ?? []);
    this.#works = new Works(map);
    this.#lamps = night === null ? null : new Lamps(world, night.area);
  }

  get engines(): Works["sites"] {
    return this.#works.sites;
  }

  /** Goes on by a frame. */
  advance(news: NightNews, seconds: number, hearing: Hearing): Stir {
    this.#news = news;
    const { zombies, falls, state } = news;
    const happenings = this.#bodies.advance(zombies, falls, seconds);
    this.#sound(happenings, hearing);
    this.#lightning.strike(happenings.struck);
    this.#lightning.advance(seconds);
    this.#choir.sing(this.#bodies.up, happenings.begun, seconds, hearing);
    if (state !== null) {
      this.#dread.advance({ phase: state.phase, left: state.left, omen: state.omen.kind }, seconds, hearing);
    }
    this.#play(seconds, hearing);
    const targets = zombies.map(({ feet }) => feet);
    const bursts = [
      ...this.#bodies.takeBursts(),
      ...puddleBursts(state?.puddles ?? [], seconds),
      ...this.#works.advance(state?.engines ?? [], targets, seconds, hearing),
      ...(state?.gifts ?? [])
        .filter(() => Math.random() < seconds * GIFT_SPARKS_PER_SECOND)
        .map(({ place }) => giftSpark(place)),
      ...(state?.toys ?? [])
        .filter(({ kind }) => kind === ToyKind.snowGlobe && Math.random() < seconds * FLAKES_PER_SECOND)
        .map(({ place }) => blizzardBurst(place)),
    ];
    return { bursts, landed: happenings.landed };
  }

  #sound({ fallen, clanged, landed, struck, shattered }: Happenings, { sounds }: Hearing): void {
    for (const place of fallen) {
      sounds?.cry(Cry.gasp, place);
    }
    for (const place of clanged) {
      sounds?.clang(place);
    }
    for (const { place } of landed) {
      sounds?.night(NightSound.quake, place);
    }
    // However many it goes through, it is one flash.
    const [first] = struck;
    if (first !== undefined) {
      sounds?.night(NightSound.zap, first);
    }
    for (const place of shattered) {
      sounds?.night(NightSound.shatter, place);
    }
  }

  /** Lets what people have thrown be heard. */
  #play(seconds: number, { sounds }: Hearing): void {
    this.#untilToys -= seconds;
    if (this.#untilToys <= 0) {
      this.#untilToys = TOYS_HEARD_EVERY;
      for (const { kind, place } of this.#news.state?.toys ?? []) {
        sounds?.night(TOY_SOUNDS[kind], place);
      }
    }
  }

  /** Where there is somebody that lamps do not like. */
  #troubles(): Position[] {
    return Array.from(this.#bodies.up.values(), ({ stance }) => stance)
      .filter(({ kind }) => isHeavy(kind) || TROUBLING.has(kind))
      .map(({ feet: [x, y, z] }) => [x, y + 1.5, z]);
  }

  #glow(): Light[] {
    const { state } = this.#news;
    const gifts = (state?.gifts ?? []).map(({ place: [x, y, z] }): Light => ({ place: [x, y + 1, z], ...GIFT_LIGHT }));
    const heavies = Array.from(this.#bodies.up.values())
      .filter(({ stance }) => isHeavy(stance.kind))
      .map(({ stance: { kind, feet, yaw } }): Light => {
        const [x, , z] = directionOf(yaw, 0);
        const metres = isBoss(kind) ? HEAVY_LIGHT.bossMetres : HEAVY_LIGHT.metres;
        const { glow } = LOOKS[kind];
        const color = (glow === undefined ? new Color("#ff7a26") : lightOf(glow)).multiplyScalar(HEAVY_LIGHT.strength);
        return { place: [feet[0] - x * 1.2, feet[1] + 1.8, feet[2] - z * 1.2], metres, color };
      });
    return [...(state?.puddles ?? []).map(puddleLight), ...gifts, ...heavies, ...this.#works.lights];
  }

  /** The next night begins, and nothing is left of the last one. */
  forget(): void {
    this.#bodies.forget();
  }

  /** Lightning that jumps about just now. */
  streaks(): Streak[] {
    return this.#lightning.streaks();
  }

  shown(
    eyes: Position,
    { beams, flashes, hasNightEyes }: Pick<ShownNight, "beams"> & { flashes: readonly Light[]; hasNightEyes: boolean },
  ): ShownNight {
    const { state, secondsUntil } = this.#news;
    const omen = state?.omen.kind ?? Omen.none;
    const areOut = isDark(omen);
    const glowing = [...this.#storeLights, ...this.#glow(), ...(areOut ? [] : this.#works.candles)];
    const lamps = this.#lamps?.lights(eyes, glowing, { areOut, troubles: this.#troubles() }) ?? [];
    return {
      zombies: this.#bodies.shown,
      pieces: this.#bodies.pieces,
      lights: [...flashes.slice(-MOST_FLASHES), ...lamps],
      stores: this.stores,
      engines: this.#works.shown,
      puddles: state?.puddles ?? [],
      gifts: (state?.gifts ?? []).map(({ kind, place, until }) => ({ kind, place, secondsLeft: secondsUntil(until) })),
      toys: state?.toys ?? [],
      sky: { wave: state?.wave ?? 1, omen, hasNightEyes },
      areLampsOut: areOut,
      beams,
    };
  }
}
