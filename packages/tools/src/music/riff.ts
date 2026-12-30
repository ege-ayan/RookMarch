import type { Chord, Note } from "./score.ts";

/** Root, fifth and octave. Without a third it stays clear, however much an amplifier tears at it. */
const POWER = [0, 7, 12] as const;

/** Makes power chords of the notes of a riff. A muted one only gets its fifth, or it would be mud. */
export function powered(notes: readonly Note[]): Note[] {
  return notes.map((note) => {
    const [root = 0] = note.pitches;
    const tones = note.isMuted === true ? POWER.slice(0, 2) : POWER;
    return { ...note, pitches: tones.map((tone) => root + tone) };
  });
}

const RING = "X";
const MUTE = "x";
const REST_ON = ".";

/**
 * Plays chords in a rhythm with one sign for each sixteenth: "X" rings until the next sign, "x" is muted, "-" is
 * silence and "." leaves it as it is. No bass lies lower than `from`.
 */
export function chugs(changes: readonly Chord[], rhythm: string, from: number, force = 0.9): Note[] {
  const signs = Array.from(rhythm.replaceAll(/[\s|]/g, ""));
  return changes.flatMap((chord) => {
    const steps = Array.from({ length: Math.round(chord.beats * 4) }, (_, step) => {
      const sign = signs[(chord.at * 4 + step) % signs.length] ?? REST_ON;
      // A new chord is always struck, or it would only be heard late.
      return step === 0 && sign === REST_ON ? RING : sign;
    });
    const low = from + ((((chord.bass - from) % 12) + 12) % 12);
    return steps.flatMap((sign, step): Note[] => {
      const at = chord.at + step / 4;
      if (sign === MUTE) {
        return [
          { at, beats: 0.25, pitches: [low, low + 7], force: step % 4 === 0 ? force : force * 0.85, isMuted: true },
        ];
      }
      const next = steps.findIndex((other, index) => index > step && other !== REST_ON);
      const beats = ((next === -1 ? steps.length : next) - step) / 4;
      return sign === RING ? [{ at, beats, pitches: ringing(chord, low), force }] : [];
    });
  });
}

/** Above another bass than its root, a chord is only bass and root. Its other tones would be mud. */
function ringing({ root, bass }: Chord, low: number): number[] {
  const tones = bass === root ? POWER : [0, (root - bass + 12) % 12, 12];
  return tones.map((tone) => low + tone);
}

/** Picks the tones of each chord one by one: 0 is its root, and every tone after its last is an octave higher. */
export function arpeggio(
  changes: readonly Chord[],
  { order, beats, from, force }: { order: readonly number[]; beats: number; from: number; force: number },
): Note[] {
  return changes.flatMap(({ at, beats: long, root, tones }) => {
    const low = from + ((((root - from) % 12) + 12) % 12);
    return Array.from({ length: Math.round(long / beats) }, (_, index) => {
      const step = order[index % order.length] ?? 0;
      const pitch = low + (tones[step % tones.length] ?? 0) + 12 * Math.floor(step / tones.length);
      return { at: at + index * beats, beats, pitches: [pitch], force: index % 4 === 0 ? force : force * 0.82 };
    });
  });
}

/** Only the lowest note of each chord, for as long as it lasts. */
export function roots(changes: readonly Chord[], from: number, force: number): Note[] {
  return changes.map(({ at, beats, bass }) => ({ at, beats, pitches: [from + bass], force }));
}

/** What the bass guitar plays below a riff: its lowest notes, an octave down. */
export function underneath(notes: readonly Note[]): Note[] {
  return notes.map(({ isMuted: _, ...note }) => ({ ...note, pitches: [Math.min(...note.pitches) - 12] }));
}

const LETTERS: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** A second voice, so many steps of a scale like "G A B C D E F#" above the first. */
export function harmony(notes: readonly Note[], scale: string, steps: number): Note[] {
  const classes = scale.split(" ").map((name) => {
    const sign = name.endsWith("#") ? 1 : 0;
    return (LETTERS[name.charAt(0)] ?? 0) + (name.endsWith("b") ? -1 : sign);
  });
  const ladder = Array.from({ length: 128 }, (_, pitch) => pitch).filter((pitch) => {
    return classes.some((tone) => (tone + 12) % 12 === pitch % 12);
  });
  return notes.map((note) => ({
    ...note,
    pitches: note.pitches.map((pitch) => ladder[ladder.findIndex((rung) => rung >= pitch) + steps] ?? pitch),
  }));
}

/** Picks every note again and again for as long as it lasts, as quickly as the hand can. */
export function picked(notes: readonly Note[], beats: number): Note[] {
  return notes.flatMap((note) =>
    Array.from({ length: Math.max(1, Math.round(note.beats / beats)) }, (_, index) => ({
      ...note,
      at: note.at + index * beats,
      beats,
      force: index === 0 ? note.force : note.force * 0.8,
    })),
  );
}

/** One deep note and two high ones for each bar of three, as at a ball. The chords are held ones. */
export function waltzed(
  changes: readonly Chord[],
  voices: readonly Note[],
  from: number,
): { deep: Note[]; high: Note[] } {
  const bars = changes.flatMap(({ at, beats, bass }, index) => {
    const pitches = voices[index]?.pitches ?? [];
    return Array.from({ length: Math.round(beats / 3) }, (_, bar) => ({ at: at + bar * 3, bass, pitches }));
  });
  return {
    deep: bars.map(({ at, bass }) => ({ at, beats: 0.9, pitches: [from + bass], force: 0.85 })),
    high: bars.flatMap(({ at, pitches }) =>
      [1, 2].map((beat) => ({ at: at + beat, beats: 0.45, pitches, force: beat === 1 ? 0.62 : 0.5 })),
    ),
  };
}
