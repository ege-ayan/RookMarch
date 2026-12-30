import type { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";

import type { Fanfare } from "../honours/fanfares.ts";
import { type Cry, type DeadVoice, deadVoice } from "../night/dead-voices.ts";
import { blastVoice } from "./blast-voices.ts";
import { Engines, type RunningEngine } from "./engines.ts";
import { mixer } from "./mixer.ts";
import { mumble, type Utterance } from "./mumble.ts";
import { type Chord, NIGHT_SOUNDS, type NightSound } from "./night-voices.ts";
import { SHOTS, type Voice, workVoices } from "./shot-voices.ts";

const METRES_PER_SECOND = 343;
/** Up to this distance a sound is as loud as it gets. */
const NEAR_METRES = 6;

/** A sound sets in this quickly. Anything sudden would click. */
const ATTACK_SECONDS = 0.003;
/** Seconds in which the ears follow the player. */
const EARS_SMOOTHNESS = 0.02;

/** With so many sounds at once, nobody hears the quiet ones, and with so many none more. */
const CROWDED = { voices: 40, least: 0.12 } as const;
const MOST_VOICES = 90;

/** Air swallows high tones: after so many metres half of the pitch of a hiss is left. */
const MUFFLING_METRES = 70;

/** How long it takes until a cry is at its loudest, as a share of it. */
const CRY_SWELLS = 0.18;
/** How often a dead throat rattles, in hertz, and by how much of its pitch. */
const RATTLE = { hertz: 23, depth: 0.09 } as const;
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
const RINGING = { seconds: 2.4, hertz: 3650, volume: 0.07 } as const;
/** A tank that breaks through a wall is not heard more often than this, in seconds. */
const CRUNCH_SECONDS = 0.13;

/** Where a sound comes from. `loudness` is what is left of it at the ears. */
type Outlet = { node: AudioNode; loudness: number };

/** The game's sounds, made by the browser itself until there are recordings. Silent until `start`. */
export class Sounds {
  readonly #context = new AudioContext();
  readonly #noise = whiteNoise(this.#context);
  readonly #mixer = mixer(this.#context);
  readonly #own: Outlet = { node: this.#mixer.input, loudness: 1 };
  readonly #engines = new Engines(this.#context, this.#noise, this.#mixer.input);
  #ears: Position = [0, 0, 0];
  #crunchedAt = Number.NEGATIVE_INFINITY;
  #isSubmerged = false;
  /** How many sounds are being played. */
  #voices = 0;

  /** Must follow a click or a key press, or the browser stays silent. */
  async start(): Promise<void> {
    await this.#context.resume();
  }

  /** From 0 to 1. */
  setVolume(share: number): void {
    this.#mixer.setVolume(share);
  }

  /** Hears from there from now on. */
  listenFrom(ears: Position, yaw: number): void {
    this.#ears = ears;
    const { listener } = this.#context;
    // Firefox knows only the older way to place a listener.
    if (typeof listener.positionX === "undefined") {
      return;
    }
    const { currentTime } = this.#context;
    const follow = (parameter: AudioParam, value: number): void => {
      parameter.setTargetAtTime(value, currentTime, EARS_SMOOTHNESS);
    };
    follow(listener.positionX, ears[0]);
    follow(listener.positionY, ears[1]);
    follow(listener.positionZ, ears[2]);
    follow(listener.forwardX, -Math.sin(yaw));
    follow(listener.forwardZ, -Math.cos(yaw));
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
    const output = this.#outputAt(place);
    const seconds = 0.22 + strength * 0.5;
    this.#hiss(output, { from: 900, to: 2600, seconds: 0.12, volume: 0.25 + strength * 0.5 });
    this.#hiss(output, { from: 2400, to: 260, seconds, volume: 0.2 + strength * 0.55, delay: 0.05 });
    if (strength > 0.6) {
      this.#tone(output, { from: 150, to: 48, seconds: 0.2, volume: strength * 0.5 });
      this.#hiss(output, { from: 3800, to: 1100, seconds: 0.7, volume: 0.16, delay: 0.3 });
    }
  }

  /** `place` is null for what the player fires themselves. */
  shot(weapon: Weapon, place: Position | null, metres: number): void {
    const output = this.#outputAt(place);
    const delay = metres / METRES_PER_SECOND;
    const { hiss, tone } = SHOTS[weapon];
    const clear = 1 / (1 + metres / MUFFLING_METRES);
    this.#hiss(output, { ...hiss, from: Math.max(hiss.to, hiss.from * clear), delay });
    this.#tone(output, { ...tone, delay });
    for (const voice of place === null ? workVoices(weapon) : []) {
      this.#hiss(output, voice);
    }
  }

  /** A smoke grenade lets go of its smoke. */
  smoke(place: Position): void {
    this.#tone(this.#outputAt(place), { from: 420, to: 160, seconds: 0.08, volume: 0.3 });
    this.#hiss(this.#outputAt(place), { from: 5200, to: 2400, seconds: 2.4, volume: 0.3 });
  }

  /** Somebody puts up sandbags. */
  thud(place: Position): void {
    for (const delay of [0, 0.09, 0.2]) {
      this.#hiss(this.#outputAt(place), { from: 620, to: 140, seconds: 0.14, volume: 0.5, delay });
    }
  }

  /** Something goes off that breaks blocks with this power. */
  explosion(place: Position, metres: number, power: number): void {
    const { hisses, tones, loudMetres, deafMetres } = blastVoice(power);
    const output = this.#outputAt(place, loudMetres, this.#mixer.blasts);
    const delay = metres / METRES_PER_SECOND;
    const later = (voice: Voice): Voice => ({ ...voice, delay: delay + (voice.delay ?? 0) });
    for (const hiss of hisses) {
      this.#hiss(output, later(hiss));
    }
    for (const tone of tones) {
      this.#tone(output, later(tone));
    }
    this.#mixer.duck(1 - (1 - DUCKED.least) * output.loudness, DUCKED.seconds, delay);
    if (metres < deafMetres) {
      const seconds = RINGING.seconds * (1 - (metres / deafMetres) * 0.6);
      this.#mixer.deafen(seconds);
      const ringing = { from: RINGING.hertz, to: RINGING.hertz, seconds, volume: RINGING.volume };
      this.#tone({ node: this.#mixer.blasts, loudness: 1 }, ringing);
    }
  }

  /** A tank breaks through so many blocks. */
  crunch(place: Position, blocks: number): void {
    const { currentTime } = this.#context;
    if (currentTime - this.#crunchedAt < CRUNCH_SECONDS) {
      return;
    }
    this.#crunchedAt = currentTime;
    const output = this.#outputAt(place, NEAR_METRES * 2);
    const volume = Math.min(1.3, 0.5 + blocks * 0.07);
    this.#hiss(output, { from: 1300, to: 110, seconds: 0.42, volume });
    this.#tone(output, { from: 92, to: 34, seconds: 0.3, volume });
    for (const delay of [0.02, 0.09, 0.19]) {
      const from = 2200 + Math.random() * 1800;
      this.#hiss(output, { from, to: 600, seconds: 0.05, volume: volume * 0.6, delay });
    }
  }

  /** What a gunner hears of their own hit on a tank: it glances off, goes through, or destroys it. */
  strike({ isGlancing, isDestroyed }: { isGlancing: boolean; isDestroyed: boolean }): void {
    if (isGlancing) {
      this.#tone(this.#own, { from: 1500, to: 3400, seconds: 0.5, volume: 0.12 });
      this.#tone(this.#own, { from: 2250, to: 2190, seconds: 0.3, volume: 0.1 });
      return;
    }
    this.#hiss(this.#own, { from: 6400, to: 500, seconds: 0.12, volume: 0.5 });
    for (const [pitch, volume] of [
      [140, 0.5],
      [331, 0.24],
      [742, 0.13],
    ] as const) {
      this.#tone(this.#own, { from: pitch, to: pitch * 0.96, seconds: 0.5, volume });
    }
    if (isDestroyed) {
      this.#hiss(this.#own, { from: 900, to: 60, seconds: 1.1, volume: 0.6, delay: 0.16 });
      this.#tone(this.#own, { from: 74, to: 22, seconds: 0.9, volume: 0.7, delay: 0.16 });
    }
  }

  /** The player is praised. */
  praise({ hisses, tones, throats }: Fanfare): void {
    for (const hiss of hisses) {
      this.#hiss(this.#own, hiss);
    }
    for (const tone of tones) {
      this.#tone(this.#own, tone);
    }
    for (const throat of throats) {
      for (const pause of [0, 0.26]) {
        this.#throat(this.#own, throat, pause);
      }
    }
  }

  /** Walls come down. */
  collapse(place: Position, metres: number): void {
    const output = this.#outputAt(place, NEAR_METRES * 3);
    const delay = metres / METRES_PER_SECOND + 0.25;
    this.#hiss(output, { from: 700, to: 90, seconds: 2.2, volume: 0.9, delay });
    this.#tone(output, { from: 52, to: 24, seconds: 1.6, volume: 0.8, delay });
  }

  /** A shell bursts in the air. */
  airBurst(place: Position, metres: number): void {
    const voice = { from: 1500, to: 110, seconds: 0.4, volume: 0.6, delay: metres / METRES_PER_SECOND };
    this.#hiss(this.#outputAt(place, NEAR_METRES * 4), voice);
  }

  /** A siren that is cranked by hand, for as long as one of the dead needs for that. */
  handSiren(place: Position): void {
    const output = this.#outputAt(place, NEAR_METRES * 5);
    for (const pitch of [1, 1.2]) {
      this.#tone(output, { from: 120 * pitch, to: 560 * pitch, seconds: 1.9, volume: 0.42 });
      this.#tone(output, { from: 560 * pitch, to: 430 * pitch, seconds: 1.2, volume: 0.42, delay: 1.7 });
      this.#tone(output, { from: 430 * pitch, to: 640 * pitch, seconds: 1.3, volume: 0.42, delay: 2.8 });
    }
  }

  /** Something heavy runs. */
  stampede(place: Position): void {
    for (let step = 0; step < 9; step += 1) {
      const delay = step * 0.24;
      this.#tone(this.#outputAt(place, NEAR_METRES * 2), { from: 82, to: 30, seconds: 0.18, volume: 0.9, delay });
      this.#hiss(this.#outputAt(place, NEAR_METRES * 2), { from: 500, to: 90, seconds: 0.16, volume: 0.5, delay });
    }
  }

  /** Something bounces off armour. */
  ricochet(place: Position): void {
    this.#tone(this.#outputAt(place), { from: 2900, to: 1300, seconds: 0.16, volume: 0.22 });
  }

  /** One of the dead calls out. */
  cry(cry: Cry, place: Position): void {
    this.#throat(this.#outputAt(place), deadVoice(cry, Math.random()));
  }

  /** A bullet knocks a helmet off. */
  clang(place: Position): void {
    const output = this.#outputAt(place);
    for (const [pitch, volume] of [
      [1180, 0.35],
      [1890, 0.22],
      [2960, 0.14],
    ] as const) {
      this.#tone(output, { from: pitch, to: pitch * 0.97, seconds: 0.4, volume });
    }
    this.#hiss(output, { from: 6000, to: 2400, seconds: 0.04, volume: 0.5 });
  }

  /** Something of the night, heard from a place, or by everybody. */
  night(sound: NightSound, place: Position | null = null): void {
    this.play(NIGHT_SOUNDS[sound], place);
  }

  /** Several sounds at once, from a place or for everybody. */
  play({ hisses, tones }: Chord, place: Position | null = null): void {
    const output = this.#outputAt(place, NEAR_METRES * 2);
    for (const hiss of hisses) {
      this.#hiss(output, hiss);
    }
    for (const tone of tones) {
      this.#tone(output, tone);
    }
  }

  /** Somebody says something that only a subtitle explains. */
  say(utterance: Utterance, place: Position | null): void {
    mumble(this.#context, { noise: this.#noise, output: this.#outputAt(place).node }, utterance);
  }

  /** The church bell tolls, for everyone to hear. */
  toll(times: number): void {
    for (let time = 0; time < times; time += 1) {
      for (const [height, volume] of BELL_PARTIALS) {
        const pitch = 196 * height;
        this.#tone(this.#own, {
          from: pitch,
          to: pitch * 0.995,
          seconds: 3.4,
          volume: volume * 0.5,
          delay: time * 1.5,
        });
      }
      this.#hiss(this.#own, { from: 2400, to: 500, seconds: 0.05, volume: 0.12, delay: time * 1.5 });
    }
  }

  /** Somebody has taken a zone: a call that rises for friends, and falls for enemies. */
  capture(isOurs: boolean): void {
    for (const [index, pitch] of (isOurs ? [392, 523, 659] : [330, 262, 196]).entries()) {
      for (const [height, volume] of [
        [1, 0.16],
        [2, 0.07],
        [3, 0.04],
      ] as const) {
        const note = { from: pitch * height, to: pitch * height, seconds: index === 2 ? 0.55 : 0.2, volume };
        this.#tone(this.#own, { ...note, delay: index * 0.14 });
      }
    }
  }

  /** Somebody of the team has pointed something out. */
  beacon(): void {
    for (const [index, pitch] of [880, 1320].entries()) {
      const note = { from: pitch, to: pitch, seconds: 0.16, delay: index * 0.1 };
      this.#tone(this.#own, { ...note, volume: 0.14 });
      this.#tone(this.#own, { ...note, from: pitch * 2, to: pitch * 2, volume: 0.04 });
    }
  }

  /** Coins fall into a till. */
  till(): void {
    for (const [index, pitch] of [1320, 1760, 2640].entries()) {
      const delay = index * 0.055;
      this.#tone(this.#own, { from: pitch, to: pitch * 0.99, seconds: 0.22, volume: 0.1, delay });
      this.#hiss(this.#own, { from: 6000, to: 3000, seconds: 0.03, volume: 0.08, delay });
    }
  }

  /** Lets exactly these engines run. */
  engines(engines: readonly RunningEngine[]): void {
    this.#engines.run(engines);
  }

  impact(place: Position): void {
    this.#hiss(this.#outputAt(place), { from: 2600, to: 700, seconds: 0.07, volume: 0.35 });
  }

  hit(isHeadshot: boolean): void {
    const pitch = isHeadshot ? 2300 : 1500;
    this.#tone(this.#own, { from: pitch, to: pitch * 0.8, seconds: 0.05, volume: 0.16 });
  }

  kill(): void {
    for (const [index, pitch] of [900, 620].entries()) {
      const voice = { from: pitch, to: pitch, seconds: 0.09, volume: 0.16, delay: index * 0.08 };
      this.#tone(this.#own, voice);
    }
  }

  hurt(): void {
    this.#tone(this.#own, { from: 190, to: 60, seconds: 0.14, volume: 0.5 });
  }

  /** The player hears their own heart. `danger` is from 0 to 1. */
  heartbeat(danger: number): void {
    const volume = 0.5 + danger * 0.4;
    for (const [delay, share] of [
      [0, 1],
      [0.17, 0.7],
    ] as const) {
      this.#tone(this.#own, { from: 74, to: 38, seconds: 0.16, volume: volume * share, delay });
      // Small speakers play nothing as deep as that.
      this.#tone(this.#own, { from: 148, to: 72, seconds: 0.1, volume: volume * share * 0.5, delay });
      this.#hiss(this.#own, { from: 260, to: 60, seconds: 0.09, volume: volume * share * 0.8, delay });
    }
  }

  /** Something clicks at each of these shares of the time that loading takes. */
  reload(seconds: number, clicks: readonly number[]): void {
    for (const [index, share] of clicks.entries()) {
      // One goes out, the next goes in, and that sounds deeper.
      const [from, to, volume] = index % 2 === 0 ? [3600, 1700, 0.2] : [2300, 700, 0.3];
      this.#hiss(this.#own, { from, to, seconds: 0.055, volume, delay: share * seconds });
      this.#tone(this.#own, { from: 240, to: 110, seconds: 0.03, volume: volume * 0.4, delay: share * seconds });
    }
  }

  /** The empty clip of a Garand rings as it flies out. */
  ping(delay: number): void {
    for (const [pitch, volume] of [
      [3150, 0.16],
      [4730, 0.09],
    ] as const) {
      this.#tone(this.#own, { from: pitch, to: pitch * 0.98, seconds: 0.42, volume, delay });
    }
  }

  async dispose(): Promise<void> {
    await this.#context.close();
  }

  #outputAt(place: Position | null, refDistance = NEAR_METRES, into = this.#mixer.input): Outlet {
    if (place === null) {
      return this.#own;
    }
    const [positionX, positionY, positionZ] = place;
    const panner = new PannerNode(this.#context, { positionX, positionY, positionZ, refDistance });
    panner.connect(into);
    const metres = Math.hypot(positionX - this.#ears[0], positionY - this.#ears[1], positionZ - this.#ears[2]);
    return { node: panner, loudness: refDistance / Math.max(refDistance, metres) };
  }

  #hiss(outlet: Outlet, voice: Voice): void {
    if (this.#isLost(outlet, voice)) {
      return;
    }
    const source = new AudioBufferSourceNode(this.#context, { buffer: this.#noise, loop: true });
    const filter = new BiquadFilterNode(this.#context, { type: "lowpass" });
    this.#glide(filter.frequency, voice);
    source.connect(filter);
    this.#play(source, filter, outlet, voice);
  }

  /** A buzz and some breath, shaped by a mouth. */
  #throat(outlet: Outlet, { pitches, vowels, seconds, volume, rasp }: DeadVoice, delay = 0): void {
    if (this.#isLost(outlet, { from: 0, to: 0, seconds, volume })) {
      return;
    }
    const start = this.#context.currentTime + delay;
    const end = start + seconds;
    const through = (parameter: AudioParam, values: readonly number[], factor = 1): void => {
      for (const [index, value] of values.entries()) {
        const at = start + (seconds * index) / Math.max(1, values.length - 1);
        parameter.linearRampToValueAtTime(value * factor, at);
      }
    };
    const buzz = new OscillatorNode(this.#context, { type: "sawtooth", frequency: pitches[0] ?? 80 });
    through(buzz.frequency, pitches);
    const rattle = new OscillatorNode(this.#context, { frequency: RATTLE.hertz });
    const depth = new GainNode(this.#context, { gain: (pitches[0] ?? 80) * RATTLE.depth });
    rattle.connect(depth).connect(buzz.frequency);
    const breath = new AudioBufferSourceNode(this.#context, { buffer: this.#noise, loop: true });
    const breathing = new GainNode(this.#context, { gain: rasp });
    breath.connect(breathing);
    const mouth = new GainNode(this.#context, { gain: 0 });
    // The two bands that make a vowel.
    for (const [factor, share] of [
      [1, 2.2],
      [2.7, 0.9],
    ] as const) {
      const band = new BiquadFilterNode(this.#context, { type: "bandpass", Q: 3.5, frequency: 400 * factor });
      through(band.frequency, vowels, factor);
      const loudness = new GainNode(this.#context, { gain: share });
      buzz.connect(band);
      breathing.connect(band);
      band.connect(loudness).connect(mouth);
    }
    mouth.gain.setValueAtTime(0, start);
    mouth.gain.linearRampToValueAtTime(volume, start + seconds * CRY_SWELLS);
    mouth.gain.linearRampToValueAtTime(volume * 0.7, start + seconds * 0.7);
    mouth.gain.linearRampToValueAtTime(0, end);
    mouth.connect(outlet.node);
    this.#voices += 1;
    buzz.onended = (): void => {
      this.#voices -= 1;
      mouth.disconnect();
    };
    for (const source of [buzz, rattle, breath]) {
      source.start(start);
      source.stop(end);
    }
  }

  #tone(outlet: Outlet, voice: Voice): void {
    if (this.#isLost(outlet, voice)) {
      return;
    }
    const source = new OscillatorNode(this.#context);
    this.#glide(source.frequency, voice);
    this.#play(source, source, outlet, voice);
  }

  /** Whether nobody would hear a sound among all the others. Playing it anyway could make them stutter. */
  #isLost({ loudness }: Outlet, { volume }: Voice): boolean {
    return this.#voices >= MOST_VOICES || (this.#voices >= CROWDED.voices && loudness * volume < CROWDED.least);
  }

  #glide(frequency: AudioParam, { from, to, seconds, delay = 0 }: Voice): void {
    const start = this.#context.currentTime + delay;
    frequency.setValueAtTime(from, start);
    frequency.exponentialRampToValueAtTime(to, start + seconds);
  }

  #play(source: AudioScheduledSourceNode, last: AudioNode, { node }: Outlet, voice: Voice): void {
    const { seconds, volume, delay = 0 } = voice;
    const start = this.#context.currentTime + delay;
    const gain = new GainNode(this.#context, { gain: 0 });
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + ATTACK_SECONDS);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    last.connect(gain).connect(node);
    this.#voices += 1;
    source.onended = (): void => {
      this.#voices -= 1;
      gain.disconnect();
    };
    source.start(start);
    source.stop(start + seconds);
  }
}

function whiteNoise(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  buffer.copyToChannel(
    Float32Array.from({ length: context.sampleRate }, () => Math.random() * 2 - 1),
    0,
  );
  return buffer;
}
