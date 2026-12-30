import type { Player } from "./guitar.ts";
import type { Instrument } from "./instruments.ts";
import { seeded } from "./signal.ts";
import { Stage, type Stereo } from "./stage.ts";

/** A note, or several at once. Times are in beats. */
export type Note = {
  at: number;
  beats: number;
  pitches: readonly number[];
  force: number;
  /** For guitars: see `Stroke`. */
  isMuted?: boolean;
  bend?: number;
};

const STEPS: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SIGNS: Readonly<Record<string, number>> = { "": 0, "#": 1, b: -1 };

const NOTE = /^([_^]?)([A-G])([#b]?)(-?\d):([\d.]+)$/;
const MUTED = "_";
const BENT = "^";
const WHOLE_STEP = 2;
const REST = /^r:([\d.]+)$/;

/**
 * Reads "D4:1 A4:1.5 r:0.5": a pitch and how many beats it lasts. A guitar mutes "_D2:0.5" with its hand, and pulls
 * "^D5:2" up from a whole step below.
 */
export function melody(text: string, force = 0.8): Note[] {
  let at = 0;
  return text
    .trim()
    .split(/[\s|]+/)
    .flatMap((word): Note[] => {
      const start = at;
      const rest = REST.exec(word);
      if (rest !== null) {
        at += Number(rest[1]);
        return [];
      }
      const [, touch, letter = "", sign = "", octave, beats] = NOTE.exec(word) ?? misread(word);
      at += Number(beats);
      const pitch = (Number(octave) + 1) * 12 + (STEPS[letter] ?? 0) + (SIGNS[sign] ?? 0);
      const note = { at: start, beats: Number(beats), pitches: [pitch], force };
      return [{ ...note, isMuted: touch === MUTED, bend: touch === BENT ? WHOLE_STEP : 0 }];
    });
}

function misread(word: string): never {
  throw new Error(`"${word}" is no note.`);
}

/** `tones` are counted in half steps from the root. */
export type Chord = { at: number; beats: number; root: number; bass: number; tones: readonly number[] };

const KINDS: Readonly<Record<string, readonly number[]>> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  sus: [0, 5, 7],
  dim: [0, 3, 6],
  "5": [0, 7],
};
const CHORD = /^([A-G])([#b]?)(m7|m|7|sus|dim|5)?(?:\/([A-G])([#b]?))?:([\d.]+)$/;

/** Reads "D:4 A7/C#:2 Bm:2": a chord, what lies under it, and how many beats it lasts. */
export function chords(text: string): Chord[] {
  let at = 0;
  return text
    .trim()
    .split(/[\s|]+/)
    .map((word): Chord => {
      const [, letter = "", sign = "", kind = "", under, underSign = "", beats] = CHORD.exec(word) ?? misread(word);
      const root = (STEPS[letter] ?? 0) + (SIGNS[sign] ?? 0);
      const bass = under === undefined ? root : (STEPS[under] ?? 0) + (SIGNS[underSign] ?? 0);
      const start = at;
      at += Number(beats);
      return { at: start, beats: Number(beats), root, bass, tones: KINDS[kind] ?? [0] };
    });
}

/** Held chords around a pitch, in which every voice moves as little as it can. */
export function held(changes: readonly Chord[], middle: number, force = 0.6): Note[] {
  let before = [middle - 5, middle, middle + 4];
  return changes.map(({ at, beats, root, tones }) => {
    const pitches = before.map((pitch, voice) => {
      const wanted = tones.map((tone) => nearestTo(pitch, root + tone));
      // Each voice takes another tone of the chord first, so that none is missing.
      return (
        wanted.toSorted((one, other) => {
          const own = (tone: number): number => ((tone - root) % 12 === (tones[voice % tones.length] ?? 0) ? 0 : 2.5);
          return Math.abs(one - pitch) + own(one) - Math.abs(other - pitch) - own(other);
        })[0] ?? pitch
      );
    });
    // They do not wander off.
    before = pitches.map((pitch, voice) => Math.round(pitch * 0.7 + (middle - 5 + voice * 4.5) * 0.3));
    return { at, beats, pitches: Array.from(new Set(pitches)), force };
  });
}

/** The tone of a pitch class that lies nearest to a pitch. */
function nearestTo(pitch: number, tone: number): number {
  return tone + Math.round((pitch - tone) / 12) * 12;
}

/** Plays a pattern of half steps above the bass of each chord, one after the other. */
export function ostinato(
  changes: readonly Chord[],
  { pattern, beats, from, force }: { pattern: readonly (number | null)[]; beats: number; from: number; force: number },
): Note[] {
  return changes.flatMap((chord) =>
    Array.from({ length: Math.round(chord.beats / beats) }, (_, index): Note[] => {
      const step = pattern[index % pattern.length];
      const accent = index % Math.round(1 / beats) === 0 ? 1 : 0.76;
      return step === null || step === undefined
        ? []
        : [
            {
              at: chord.at + index * beats,
              beats: beats * 0.8,
              pitches: [from + above(chord, step)],
              force: force * accent,
            },
          ];
    }).flat(),
  );
}

/** So many half steps above the bass of a chord. With another bass than its root, it keeps to the tones of the chord. */
function above({ root, bass, tones }: Chord, step: number): number {
  if (bass === root || step % 12 === 0) {
    return bass + step;
  }
  const wanted = bass + step;
  const nearest = tones.map((tone) => nearestTo(wanted, root + tone));
  return nearest.reduce((best, pitch) => (Math.abs(pitch - wanted) < Math.abs(best - wanted) ? pitch : best));
}

/** Repeats a chord on certain beats of each bar, shortly. */
export function stabs(changes: readonly Note[], beatsOf: readonly number[], length: number): Note[] {
  return changes.flatMap(({ at, beats, pitches, force }) =>
    Array.from({ length: Math.ceil(beats / 4) }, (_, bar) => beatsOf.map((beat) => bar * 4 + beat))
      .flat()
      .filter((beat) => beat < beats)
      .map((beat) => ({ at: at + beat, beats: length, pitches, force })),
  );
}

const FORCES: Readonly<Record<string, number>> = { X: 1, x: 0.62, o: 0.34 };
const ROLL = "~";
/** A roll takes so many blows within a step, and swells from one step to the next. */
const ROLL_BLOWS = 2;

/** Reads bars of blows, one sign for each sixteenth: X is loud, x is not, o is soft, "~" is a roll. */
export function blows(text: string, pitch: number, times = 1): Note[] {
  const signs = Array.from(text.replaceAll(/[\s|]/g, "").repeat(times));
  return signs.flatMap((sign, index): Note[] => {
    const at = index / 4;
    if (sign === ROLL) {
      return Array.from({ length: ROLL_BLOWS }, (_, blow) => {
        return { at: at + blow / 4 / ROLL_BLOWS, beats: 0.1, pitches: [pitch], force: blow === 0 ? 0.36 : 0.26 };
      });
    }
    const force = FORCES[sign];
    return force === undefined ? [] : [{ at, beats: 0.2, pitches: [pitch], force }];
  });
}

export function shifted(notes: readonly Note[], halfSteps: number): Note[] {
  return notes.map((note) => ({ ...note, pitches: note.pitches.map((pitch) => pitch + halfSteps) }));
}

/** Grows from one share of its force to another. */
export function swelling(notes: readonly Note[], from: number, to: number): Note[] {
  const end = Math.max(...notes.map(({ at }) => at), 1);
  return notes.map((note) => ({ ...note, force: note.force * (from + ((to - from) * note.at) / end) }));
}

/** Where a group sits and how loud it is. `width` is how far it is spread out. */
export type Seat = {
  gain: number;
  pan: number;
  width: number;
  hall: number;
  /** How much of it the small room gives back in which a band plays. */
  room?: number;
  /** Comes back again and again, always so many beats later and by a share softer. */
  echo?: { beats: number; share: number };
  /** Whether it makes way for each blow of the kick drum. */
  isDucked?: boolean;
};

/** An echo this soft is not heard any more. */
const SILENT = 0.08;

/** A piece while it is written: whoever plays what from which bar on. */
export class Score {
  readonly #secondsPerBeat: number;
  readonly #beatsPerBar: number;
  readonly #stage: Stage;
  readonly #random = seeded(44);

  constructor({ beatsPerMinute, beatsPerBar, bars }: { beatsPerMinute: number; beatsPerBar: number; bars: number }) {
    this.#secondsPerBeat = 60 / beatsPerMinute;
    this.#beatsPerBar = beatsPerBar;
    this.#stage = new Stage(bars * beatsPerBar * this.#secondsPerBeat);
  }

  play(instrument: Instrument, seat: Seat, bar: number, notes: readonly Note[]): void {
    for (const { at, beats, pitches, force } of notes) {
      const start = this.#secondsAt(bar, at) + this.#human();
      for (const pitch of pitches) {
        const tone = { pitch, seconds: beats * this.#secondsPerBeat * 0.96, force };
        for (const { sound, seat: place } of instrument(tone, this.#random)) {
          this.#place(sound, Math.max(0, start), { ...seat, pan: seat.pan + place * seat.width });
        }
      }
    }
  }

  /** Has one player play all of it, who needs to know what comes next. */
  perform(player: Player, seat: Seat, bar: number, notes: readonly Note[]): void {
    const from = Math.min(...notes.map(({ at }) => at));
    const part = notes
      .toSorted((one, other) => one.at - other.at)
      .map(({ at, beats, ...note }) => ({
        ...note,
        start: (at - from) * this.#secondsPerBeat + 0.004 + this.#human(),
        seconds: beats * this.#secondsPerBeat * 0.97,
      }));
    this.#place(player(part, this.#random), this.#secondsAt(bar, from) - 0.004, seat);
  }

  /** The kick drum pushes the guitars aside for a moment, so that both are heard. */
  duck(bar: number, notes: readonly Note[]): void {
    for (const { at, force } of notes) {
      this.#stage.duck(this.#secondsAt(bar, at), force);
    }
  }

  record(): Stereo {
    return this.#stage.record();
  }

  #place(sound: Float64Array, at: number, seat: Seat): void {
    this.#stage.add(sound, at, seat);
    const { beats, share } = seat.echo ?? { beats: 0, share: 0 };
    for (let [time, left] = [1, share]; left > SILENT; time += 1, left *= share) {
      const pan = time % 2 === 0 ? -0.7 : 0.7;
      this.#stage.add(sound, at + time * beats * this.#secondsPerBeat, { ...seat, gain: seat.gain * left, pan });
    }
  }

  #secondsAt(bar: number, beat: number): number {
    return (bar * this.#beatsPerBar + beat) * this.#secondsPerBeat;
  }

  /** Nobody plays exactly on the beat. */
  #human(): number {
    return (this.#random() - 0.5) * 0.007;
  }
}
