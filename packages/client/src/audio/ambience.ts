import type { Position } from "@rookmarch/shared/movement/collision";
import { MathUtils } from "three";

import { ringOf } from "./engines.ts";
import { Recorded } from "./recorded.ts";
import type { Recordings } from "./recordings.ts";

/** What is around the player. */
export type Surroundings = {
  /** In metres per second: that of the weather, or of whoever flies. */
  wind: number;
  isCold: boolean;
  /** There is a roof over them. */
  isIndoors: boolean;
  /** Others fight beyond the hills. */
  isWar: boolean;
};

const CALM: Surroundings = { wind: 0, isCold: false, isIndoors: false, isWar: false };

/** How loud wind is that blows with so many metres per second, and no wind is louder. */
const WIND = { metresPerSecond: 60, volume: 0.75, least: 0.05 } as const;
const BATTLE_VOLUME = 0.14;
/** What comes through a roof. */
const INDOORS = { share: 0.45, hertz: 900 } as const;
const OPEN_HERTZ = 20_000;
/** Seconds in which it changes. */
const SMOOTHNESS = 0.6;

/** What is heard from beyond the map now and then, how far away it seems, and how many seconds later the next is. */
const AFAR = [
  { sound: Recorded.farGun, volume: 0.9 },
  { sound: Recorded.farBlast, volume: 1 },
  { sound: Recorded.farShot, volume: 0.6 },
  { sound: Recorded.farGun, volume: 0.65 },
] as const;
const AFAR_METRES = 160;
const PAUSE_SECONDS = { least: 2.5, most: 9 } as const;

type Ring = { gain: GainNode; source: AudioBufferSourceNode };

/** The wind, and the war that goes on where nobody can see it. */
export class Ambience {
  readonly #context: AudioContext;
  readonly #recordings: Recordings;
  readonly #filter: BiquadFilterNode;
  readonly #rings = new Map<Recorded, Ring>();
  #pause: number = PAUSE_SECONDS.least;
  #around = CALM;

  constructor(context: AudioContext, recordings: Recordings, output: AudioNode) {
    this.#context = context;
    this.#recordings = recordings;
    this.#filter = new BiquadFilterNode(context, { type: "lowpass", frequency: OPEN_HERTZ });
    this.#filter.connect(output);
  }

  /** Returns what is heard from afar just now, and from where next to the ears, or null. */
  advance(around: Surroundings, seconds: number): { sound: Recorded; volume: number; aside: Position } | null {
    this.#around = around;
    const { wind, isCold, isIndoors, isWar } = around;
    const share = isIndoors ? INDOORS.share : 1;
    const now = this.#context.currentTime;
    this.#filter.frequency.setTargetAtTime(isIndoors ? INDOORS.hertz : OPEN_HERTZ, now, SMOOTHNESS);
    const blows = Math.min(1, wind / WIND.metresPerSecond) ** 1.5 * WIND.volume + (wind > 0 ? WIND.least : 0);
    this.#ring(isCold ? Recorded.windCold : Recorded.wind, blows * share);
    this.#ring(isCold ? Recorded.wind : Recorded.windCold, 0);
    this.#ring(Recorded.battleAfar, isWar ? BATTLE_VOLUME * share : 0);
    this.#pause -= isWar ? seconds : 0;
    return this.#pause > 0 ? null : this.#next();
  }

  /** Whether there is a roof over the player, as of the last frame. */
  get isIndoors(): boolean {
    return this.#around.isIndoors;
  }

  #next(): { sound: Recorded; volume: number; aside: Position } | null {
    this.#pause = MathUtils.randFloat(PAUSE_SECONDS.least, PAUSE_SECONDS.most);
    const shot = AFAR[Math.floor(Math.random() * AFAR.length)];
    const angle = Math.random() * Math.PI * 2;
    const aside: Position = [Math.cos(angle) * AFAR_METRES, 0, Math.sin(angle) * AFAR_METRES];
    return shot === undefined ? null : { ...shot, aside };
  }

  #ring(sound: Recorded, volume: number): void {
    const ring = this.#rings.get(sound) ?? (volume > 0 ? this.#start(sound) : null);
    ring?.gain.gain.setTargetAtTime(volume, this.#context.currentTime, SMOOTHNESS);
  }

  /** Null until the recording has come. */
  #start(sound: Recorded): Ring | null {
    const take = this.#recordings.take(sound);
    if (take === null) {
      return null;
    }
    const source = ringOf(this.#context, take.buffer);
    const gain = new GainNode(this.#context, { gain: 0 });
    source.connect(gain).connect(this.#filter);
    source.start(0, Math.random() * source.loopEnd);
    const ring = { source, gain };
    this.#rings.set(sound, ring);
    return ring;
  }
}
