import type { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Material } from "@rookmarch/shared/world/material";
import { MathUtils } from "three";

import type { Praising } from "../honours/cues.ts";
import { type Cry, deadVoice } from "../night/dead-voices.ts";
import { Ambience, type Surroundings } from "./ambience.ts";
import { Crowd } from "./crowd.ts";
import { Engines, type RunningEngine } from "./engines.ts";
import { GROUNDS } from "./ground.ts";
import { mixer } from "./mixer.ts";
import { mumble, type Utterance } from "./mumble.ts";
import { type Chord, NIGHT_SOUNDS, type NightSound } from "./night-voices.ts";
import { Player, type Playing } from "./player.ts";
import { Recorded } from "./recorded.ts";
import { Recordings } from "./recordings.ts";
import { reloadSounds } from "./reload-sounds.ts";
import { SHOTS, type ShotSound, WORKED } from "./shot-voices.ts";
import { type Outlet, Space, type Walls } from "./space.ts";
import { Synthesizer } from "./synthesizer.ts";

/** Up to this distance a sound is as loud as it gets, if it is an ordinary one. */
const NEAR_METRES = 6;

/** From here on the crack of a shot gives way to its rumble, until nothing but that is left, in metres. */
const FAR = { from: 55, to: 170 } as const;
/** How much further the rumble carries. */
const RUMBLE_REACH = 2;

/** The strengths of what rings along with a church bell, and how high they are next to its note. */
const BELL_PARTIALS = [
  [0.5, 0.35],
  [1, 0.5],
  [1.19, 0.32],
  [1.5, 0.2],
  [2, 0.28],
  [2.74, 0.12],
] as const;

/** What is left of all other sounds next to a blast, and for how many seconds. */
const DUCKED = { least: 0.3, seconds: 0.35 } as const;
/** For so many seconds the ears ring of whoever was too near, at this pitch. */
const RINGING = { seconds: 2.4, hertz: 3650, volume: 0.05 } as const;
/** The power of a shell, next to which everything else sounds smaller or larger, and of what sounds like a grenade. */
const POWER = { shell: 6, small: 4 } as const;
/** A tank that breaks through a wall is not heard more often than this, in seconds. */
const CRUNCH_SECONDS = 0.13;
/** Within this many metres a bullet that misses is heard to pass, and a shell. */
export const HEARD_PASSING = { bullet: 7, shell: 16 } as const;

const OWN: Pick<Outlet, "loudness" | "metres" | "delay"> = { loudness: 1, metres: 0, delay: 0 };

/** The game's sounds. Most are recordings, and what nobody could record is made by the browser. Silent until `start`. */
export class Sounds {
  readonly #context = new AudioContext();
  readonly #crowd = new Crowd();
  readonly #mixer = mixer(this.#context);
  readonly #space = new Space(this.#context);
  readonly #recordings = new Recordings(this.#context);
  readonly #player = new Player(this.#context, this.#crowd, this.#recordings);
  readonly #synthesizer = new Synthesizer(this.#context, this.#crowd);
  readonly #engines = new Engines(this.#context, this.#recordings, { space: this.#space, output: this.#mixer.input });
  readonly #ambience = new Ambience(this.#context, this.#recordings, this.#mixer.input);
  readonly #own: Outlet = { ...OWN, node: this.#mixer.input };
  #ears: Position = [0, 0, 0];
  #crunchedAt = Number.NEGATIVE_INFINITY;
  #isSubmerged = false;
  /** How to cut off what rings out after the last shot of a shooter. */
  readonly #echoes = new Map<number, () => void>();

  /** Must follow a click or a key press, or the browser stays silent. */
  async start(): Promise<void> {
    await Promise.all([this.#context.resume(), this.#recordings.load()]);
  }

  /** What stands between a sound and the ears muffles it. */
  set walls(walls: Walls) {
    this.#space.walls = walls;
  }

  /** From 0 to 1. */
  setVolume(share: number): void {
    this.#mixer.setVolume(share);
  }

  /** Hears from there from now on. */
  listenFrom(ears: Position, yaw: number): void {
    this.#ears = ears;
    this.#space.listenFrom(ears, yaw);
  }

  /** Lets time pass for the wind and the war afar. */
  surround(around: Surroundings, seconds: number): void {
    const afar = this.#ambience.advance(around, seconds);
    this.#mixer.enclose(around.isIndoors);
    if (afar !== null) {
      const { sound, volume, aside } = afar;
      const [x, y, z] = this.#ears;
      this.#record(sound, [x + aside[0], y, z + aside[2]], { volume, reach: 60 });
    }
  }

  /** Whether the ears are under water from now on. */
  submerge(isUnder: boolean): void {
    if (isUnder !== this.#isSubmerged) {
      this.#isSubmerged = isUnder;
      this.#mixer.submerge(isUnder);
    }
  }

  /** Somebody falls into the water, or parts it. `strength` is from 0 to 1, and `place` null for the player. */
  splash(place: Position | null, strength: number): void {
    const isPlunge = strength > 0.6;
    this.#record(isPlunge ? Recorded.splash : Recorded.wade, place, { volume: 0.25 + strength * 0.6 });
  }

  /** Somebody sets a foot down. `strength` is from 0 to 1, and `place` null for the player. */
  step(place: Position | null, ground: Material, strength: number): void {
    this.#record(GROUNDS[ground].step, place, { volume: strength * (place === null ? 0.36 : 0.75), reach: 4 });
  }

  /** `place` is null for what the player fires themselves, and `shooterId` tells the bursts of several apart. */
  shot(weapon: Weapon, place: Position | null, metres: number, shooterId = -1): void {
    const shot = SHOTS[weapon];
    if ("near" in shot) {
      this.#fire(shot, place, { metres, shooterId });
    } else {
      const outlet = this.#outletAt(place);
      this.#synthesizer.hiss(outlet, { ...shot.hiss, delay: outlet.delay });
      this.#synthesizer.tone(outlet, { ...shot.tone, delay: outlet.delay });
    }
    const work = WORKED.get(weapon);
    if (work !== undefined && place === null) {
      this.#record(work.sound, null, { volume: 0.5, delay: work.delay });
    }
  }

  /** The case of a cartridge falls to the ground next to the player. */
  dropCase(): void {
    this.#record(Recorded.case, null, { volume: 0.16, delay: MathUtils.randFloat(0.45, 0.7) });
  }

  /** A bullet or a shell misses the ears by so many metres. */
  pass(place: Position, metres: number, isShell: boolean): void {
    if (isShell) {
      this.#record(Recorded.shellBy, place, { volume: 0.9 * (1 - metres / HEARD_PASSING.shell), reach: 20 });
      return;
    }
    const nearness = 1 - metres / HEARD_PASSING.bullet;
    this.#record(Recorded.crack, place, { volume: 0.25 + nearness * 0.75, reach: 12 });
    const whizzes = { from: 4200, to: 900, seconds: 0.2, volume: nearness * 0.3 };
    this.#synthesizer.hiss(this.#outletAt(place, 12), whizzes);
  }

  /** A smoke grenade lets go of its smoke. */
  smoke(place: Position): void {
    this.#record(Recorded.case, place, { volume: 0.6, rate: 0.6 });
    this.#synthesizer.hiss(this.#outletAt(place), { from: 5200, to: 2400, seconds: 2.4, volume: 0.3 });
  }

  /** Somebody puts up sandbags. */
  thud(place: Position): void {
    this.#record(Recorded.sandbag, place, { volume: 0.7 });
  }

  /** Something goes off that breaks blocks with this power. */
  explosion(place: Position, metres: number, power: number): void {
    const size = Math.sqrt(power / POWER.shell);
    const reach = 12 + power * 4;
    const isSmall = power < POWER.small;
    const afar = MathUtils.smoothstep(metres, FAR.from, FAR.to);
    const into = this.#mixer.blasts;
    const rate = MathUtils.clamp(isSmall ? 1.2 - power * 0.08 : 1.25 - size * 0.25, 0.7, 1.2);
    const outlet = this.#outletAt(place, reach, into);
    this.#sound(isSmall ? Recorded.blastSmall : Recorded.blast, outlet, { volume: 1.5 * (1 - afar * 0.85), rate });
    if (afar > 0) {
      const carried = this.#outletAt(place, reach * RUMBLE_REACH, into);
      this.#sound(Recorded.farBlast, carried, { volume: afar, rate: rate * 1.1 });
    }
    if (metres < reach * 1.5) {
      this.#record(Recorded.debris, place, { volume: 0.7 * size, reach: 9, delay: 0.45 });
    }
    this.#mixer.duck(1 - (1 - DUCKED.least) * outlet.loudness, DUCKED.seconds, outlet.delay);
    this.#deafen(metres, power * 1.1);
  }

  /** A tank breaks through so many blocks. */
  crunch(place: Position, blocks: number): void {
    const { currentTime } = this.#context;
    if (currentTime - this.#crunchedAt < CRUNCH_SECONDS) {
      return;
    }
    this.#crunchedAt = currentTime;
    this.#record(Recorded.stones, place, { volume: Math.min(1.1, 0.5 + blocks * 0.06), reach: NEAR_METRES * 2 });
  }

  /** What a gunner hears of their own hit on a tank: it glances off, goes through, or destroys it. */
  strike({ isGlancing, isDestroyed }: { isGlancing: boolean; isDestroyed: boolean }): void {
    if (isGlancing) {
      this.#record(Recorded.ricochet, null, { volume: 0.5 });
      this.#record(Recorded.hitArmour, null, { volume: 0.25, rate: 1.4 });
      return;
    }
    this.#record(Recorded.hitArmour, null, { volume: 0.8 });
    if (isDestroyed) {
      this.#record(Recorded.blastSmall, null, { volume: 0.7, rate: 0.8, delay: 0.16 });
    }
  }

  /** The player is praised. */
  praise({ cues, throats }: Praising): void {
    for (const { sound, ...how } of cues) {
      this.#record(sound, null, how);
    }
    for (const throat of throats) {
      for (const pause of [0, 0.26]) {
        this.#synthesizer.throat(this.#own, throat, pause);
      }
    }
  }

  /** Walls come down. */
  collapse(place: Position): void {
    this.#record(Recorded.collapse, place, { volume: 1.1, reach: NEAR_METRES * 4, delay: 0.2 });
  }

  /** A shell bursts in the air. */
  airBurst(place: Position): void {
    this.#record(Recorded.blastSmall, place, { volume: 0.7, rate: 1.25, reach: NEAR_METRES * 5 });
  }

  /** A siren that is cranked by hand, for as long as one of the dead needs for that. */
  handSiren(place: Position): void {
    this.#record(Recorded.sirenDies, place, { volume: 0.9, reach: NEAR_METRES * 5 });
  }

  /** Something heavy runs. */
  stampede(place: Position): void {
    for (let step = 0; step < 9; step += 1) {
      this.#record(Recorded.sandbag, place, { volume: 0.9, rate: 0.6, reach: NEAR_METRES * 2, delay: step * 0.24 });
    }
  }

  /** A bottle of petrol breaks, and burns. */
  shatter(place: Position): void {
    this.#record(Recorded.glass, place, { volume: 0.7 });
    this.#record(Recorded.flame, place, { volume: 0.9, reach: 9, delay: 0.05 });
  }

  /** An engine in the air is hit for good: it bangs, backfires, and blows off its oil. */
  breakEngine(place: Position | null): void {
    const reach = NEAR_METRES * 4;
    this.#record(Recorded.hitArmour, place, { volume: 0.9, rate: 0.8, reach });
    for (const [delay, volume] of [
      [0.12, 0.6],
      [0.42, 0.45],
      [0.6, 0.3],
    ] as const) {
      this.#record(Recorded.blastSmall, place, { volume, rate: 1.7, reach, delay });
    }
    const outlet = this.#outletAt(place, reach);
    this.#synthesizer.hiss(outlet, { from: 4800, to: 1500, seconds: 1.3, volume: 0.16, delay: outlet.delay + 0.1 });
  }

  /** An aircraft goes up in flames. */
  ignite(place: Position | null): void {
    const reach = NEAR_METRES * 6;
    this.#record(Recorded.blastSmall, place, { volume: 1, rate: 0.75, reach });
    this.#record(Recorded.flame, place, { volume: 1.1, rate: 0.85, reach, delay: 0.08 });
  }

  /** Part of an aircraft breaks, a whole wing or something smaller. `place` is null for that of the player. */
  tearMetal(place: Position | null, isWing: boolean): void {
    const size = isWing ? 1 : 0.5;
    const reach = NEAR_METRES * (isWing ? 5 : 3);
    this.#record(Recorded.hitArmour, place, { volume: 0.5 + size * 0.6, rate: 1.1 - size * 0.5, reach });
    if (isWing) {
      this.#record(Recorded.blastSmall, place, { volume: 0.5, rate: 1.3, reach });
      this.#record(Recorded.helmet, place, { volume: 0.5, rate: 0.5, reach, delay: 0.16 });
    }
    const outlet = this.#outletAt(place, reach);
    const { delay } = outlet;
    const seconds = 0.2 + size * 0.4;
    this.#synthesizer.hiss(outlet, { from: 3600, to: 320, seconds, volume: size * 0.35, delay });
    this.#synthesizer.tone(outlet, { from: 210, to: 58, seconds, volume: size * 0.3, delay });
  }

  /** Something bounces off armour. */
  ricochet(place: Position): void {
    this.#record(Recorded.ricochet, place, { volume: 0.55, reach: 8 });
  }

  /** One of the dead calls out. */
  cry(cry: Cry, place: Position): void {
    this.#synthesizer.throat(this.#outletAt(place), deadVoice(cry, Math.random()));
  }

  /** A bullet knocks a helmet off. */
  clang(place: Position): void {
    this.#record(Recorded.helmet, place, { volume: 0.8 });
  }

  /** Something of the night, heard from a place, or by everybody. */
  night(sound: NightSound, place: Position | null = null): void {
    this.play(NIGHT_SOUNDS[sound], place);
  }

  /** Several sounds at once, from a place or for everybody. */
  play({ hisses, tones }: Chord, place: Position | null = null): void {
    const outlet = this.#outletAt(place, NEAR_METRES * 2);
    for (const hiss of hisses) {
      this.#synthesizer.hiss(outlet, hiss);
    }
    for (const tone of tones) {
      this.#synthesizer.tone(outlet, tone);
    }
  }

  /** Somebody says something that only a subtitle explains. */
  say(utterance: Utterance, place: Position | null): void {
    mumble(this.#context, { noise: this.#synthesizer.noise, output: this.#outletAt(place).node }, utterance);
  }

  /** The church bell tolls, for everyone to hear. */
  toll(times: number): void {
    for (let time = 0; time < times; time += 1) {
      const delay = time * 1.5;
      for (const [height, volume] of BELL_PARTIALS) {
        const pitch = 196 * height;
        const rings = { from: pitch, to: pitch * 0.995, seconds: 3.4, volume: volume * 0.5, delay };
        this.#synthesizer.tone(this.#own, rings);
      }
      this.#synthesizer.hiss(this.#own, { from: 2400, to: 500, seconds: 0.05, volume: 0.12, delay });
    }
  }

  /** Somebody has taken a zone: a whistle for friends, and guns far away for enemies. */
  capture(isOurs: boolean): void {
    if (isOurs) {
      this.#synthesizer.whistle(this.#own, 0.35);
    } else {
      this.#record(Recorded.farGun, null, { volume: 0.4 });
    }
  }

  /** The player has a part in taking a zone, or their side has lost what mattered. */
  triumph(isOurs: boolean): void {
    if (!isOurs) {
      this.#record(Recorded.sirenDies, null, { volume: 0.35 });
      return;
    }
    this.#synthesizer.whistle(this.#own, 0.3);
    this.#synthesizer.whistle(this.#own, 0.75, 0.42);
    for (const delay of [0.9, 1.15, 1.4]) {
      this.#record(Recorded.farGun, null, { volume: 0.4, delay });
    }
  }

  /** Somebody of the team has pointed something out by radio. */
  beacon(): void {
    this.#synthesizer.hiss(this.#own, { from: 5200, to: 3400, seconds: 0.09, volume: 0.22 });
    this.#synthesizer.hiss(this.#own, { from: 2600, to: 1900, seconds: 0.16, volume: 0.12, delay: 0.09 });
    this.#record(Recorded.clipIn, null, { volume: 0.2, rate: 1.4, delay: 0.24 });
  }

  /** The clockwork of a bomb ticks. `share` is how much of what it can take it has taken. */
  tick(place: Position, share: number): void {
    const pitch = 1500 + share * 1500;
    const click = { from: pitch, to: pitch * 0.8, seconds: 0.04, volume: 0.12 + share * 0.25 };
    this.#synthesizer.tone(this.#outletAt(place, NEAR_METRES * 2), click);
  }

  /** Something hits a bomb, which is hollow in places. `strength` is 1 for the hardest. */
  knock(place: Position, strength: number): void {
    const rate = 0.75 - strength * 0.2;
    this.#record(Recorded.hitArmour, place, { volume: 0.25 + strength * 0.7, rate, reach: NEAR_METRES * 2 });
  }

  /** Coins fall into a till. */
  till(): void {
    for (const delay of [0, 0.07, 0.13]) {
      this.#record(Recorded.case, null, { volume: 0.4, rate: 1.3, delay });
    }
  }

  /** Lets exactly these engines run. */
  engines(engines: readonly RunningEngine[]): void {
    this.#engines.run(engines);
  }

  /** A bullet hits a block, or somebody if that is null. */
  impact(place: Position, material: Material | null): void {
    const sound = material === null ? Recorded.hitBody : GROUNDS[material].hit;
    this.#record(sound, place, { volume: 0.55, reach: 5 });
  }

  /** The player has hit somebody. */
  hit(isHeadshot: boolean): void {
    this.#record(isHeadshot ? Recorded.helmet : Recorded.hitBody, null, { volume: isHeadshot ? 0.5 : 0.4 });
  }

  /** The player has killed somebody. */
  kill(): void {
    this.#record(Recorded.hitBody, null, { volume: 0.6, rate: 0.7 });
    this.#record(Recorded.bodyFalls, null, { volume: 0.4, delay: 0.18 });
  }

  /** Somebody falls dead to the ground. */
  fall(place: Position): void {
    this.#record(Recorded.bodyFalls, place, { volume: 0.8, reach: 5, delay: 0.25 });
  }

  hurt(): void {
    this.#record(Recorded.hitBody, null, { volume: 0.85, rate: 0.8 });
  }

  /** The player hears their own heart. `danger` is from 0 to 1. */
  heartbeat(danger: number): void {
    this.#record(Recorded.heartbeat, null, { volume: 0.7 + danger * 0.5, rate: 1 + danger * 0.25 });
  }

  /** Something clicks at each of these shares of the time that loading takes. */
  reload(weapon: Weapon, seconds: number, clicks: readonly number[]): void {
    for (const [index, sound] of reloadSounds(weapon, clicks.length).entries()) {
      this.#record(sound, null, { volume: 0.5, delay: (clicks[index] ?? 0) * seconds });
    }
  }

  /** The empty clip of a Garand rings as it flies out. */
  ping(delay: number): void {
    for (const [pitch, volume] of [
      [3150, 0.16],
      [4730, 0.09],
    ] as const) {
      this.#synthesizer.tone(this.#own, { from: pitch, to: pitch * 0.98, seconds: 0.42, volume, delay });
    }
  }

  async dispose(): Promise<void> {
    await this.#context.close();
  }

  #fire(
    { near, echo, far, volume, rate, reach }: ShotSound,
    place: Position | null,
    { metres, shooterId }: { metres: number; shooterId: number },
  ): void {
    const afar = MathUtils.smoothstep(metres, FAR.from, FAR.to);
    const outlet = this.#outletAt(place, reach);
    this.#sound(near, outlet, { volume: volume * (1 - afar * 0.85), rate });
    if (afar > 0) {
      const carried = this.#outletAt(place, reach * RUMBLE_REACH);
      this.#sound(far, carried, { volume: volume * afar * 0.7, rate });
    }
    if (echo !== null) {
      this.#echoes.get(shooterId)?.();
      const cut = this.#sound(echo, outlet, { volume: volume * 0.6, rate, delay: 0.05 });
      if (cut === null) {
        this.#echoes.delete(shooterId);
      } else {
        this.#echoes.set(shooterId, cut);
      }
    }
  }

  /** The ears of whoever was nearer to a blast than so many metres hear little else for a while. */
  #deafen(metres: number, deafMetres: number): void {
    if (metres < deafMetres) {
      const seconds = RINGING.seconds * (1 - (metres / deafMetres) * 0.6);
      this.#mixer.deafen(seconds);
      const ringing = { from: RINGING.hertz, to: RINGING.hertz, seconds, volume: RINGING.volume };
      this.#synthesizer.tone({ node: this.#mixer.blasts, loudness: 1 }, ringing);
    }
  }

  #record(sound: Recorded, place: Position | null, { reach, ...how }: Playing & { reach?: number }): void {
    this.#sound(sound, this.#outletAt(place, reach), how);
  }

  /** Plays a recording as soon as it can have reached the ears. Returns how to break it off. */
  #sound(sound: Recorded, outlet: Outlet, { delay = 0, ...how }: Playing): (() => void) | null {
    return this.#player.play(sound, outlet, { ...how, delay: outlet.delay + delay });
  }

  /** `place` is null for what the player hears right at their own ears. */
  #outletAt(place: Position | null, reach = NEAR_METRES, into = this.#mixer.input): Outlet {
    return place === null ? this.#own : this.#space.outlet(place, reach, into);
  }
}
