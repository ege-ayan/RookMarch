/**
 * Speech that nobody understands, in the rhythm and with the vowels of what the subtitles say. It is a buzz through two
 * and a half formants, as in the first machines that could talk.
 */

/** Somebody's voice. */
export type Throat = {
  /** In hertz. */
  pitch: number;
  /** How far it goes up and down, as a share of that. */
  melody: number;
  /** How large the throat is: 1 for an ordinary man, more for a small one. */
  size: number;
  /** How hoarse it is, from 0 to 1. */
  breath: number;
  volume: number;
};

export type Syllable = {
  /** Seconds from the start of the line, and how long it is held. */
  at: number;
  seconds: number;
  vowel: Vowel;
  onset: Onset;
  /** Next to the pitch of the voice. */
  pitch: number;
  loudness: number;
};

const VOWELS = {
  a: [730, 1150, 2500],
  e: [540, 1800, 2500],
  i: [320, 2250, 2950],
  o: [500, 880, 2450],
  u: [340, 760, 2300],
} as const;
type Vowel = keyof typeof VOWELS;
/** Said with the mouth wide open. */
const OPEN: ReadonlySet<Vowel> = new Set(["a", "o"]);

/** What a syllable begins with. */
const Onset = { hiss: "hiss", stop: "stop", voice: "voice" } as const;
type Onset = (typeof Onset)[keyof typeof Onset];
/** How loud that is, how long it lasts, and how long the voice waits for it, in seconds. */
const ONSETS: Readonly<Record<Onset, { loudness: number; seconds: number; voiceAfter: number }>> = {
  hiss: { loudness: 0.16, seconds: 0.06, voiceAfter: 0.01 },
  stop: { loudness: 0.24, seconds: 0.012, voiceAfter: 0.035 },
  voice: { loudness: 0, seconds: 0, voiceAfter: 0.01 },
};

const VOWEL_LETTERS: readonly Vowel[] = ["a", "e", "i", "o", "u"];
const HISSES = new Set("sfzxchjt");
const STOPS = new Set("pbkdgqt");
/** What a pause is worth, next to a syllable. */
const PAUSES: Readonly<Record<string, number>> = { ",": 1.2, ".": 2, "?": 2, "!": 1.6, ":": 1.4 };
const LETTERS = /[a-z]*?[aeiouy]+(?:[^aeiouy\s]*(?=\s|$))?|[,.?!:]/gu;

/** The syllables of a line that takes so many seconds. */
export function syllablesOf(text: string, seconds: number): Syllable[] {
  const marks = text.toLowerCase().match(LETTERS) ?? [];
  const weights = marks.map((mark) => PAUSES[mark] ?? 0.8 + Math.min(4, mark.length) * 0.12);
  const all = weights.reduce((sum, weight) => sum + weight, 0);
  const isQuestion = text.trimEnd().endsWith("?");
  const isShouted = text.includes("!");
  let passed = 0;
  return marks.flatMap((mark, index): Syllable[] => {
    const at = (passed / all) * seconds;
    const length = ((weights[index] ?? 1) / all) * seconds;
    passed += weights[index] ?? 1;
    if (mark in PAUSES) {
      return [];
    }
    const share = passed / all;
    const vowel = vowelIn(mark);
    const first = mark.charAt(0);
    // A voice falls towards the end of a sentence, and rises towards that of a question.
    const fall = isQuestion ? Math.max(0, share - 0.6) * 1.4 : -share * 0.35;
    const lilt = Math.sin(index * 2.4 + text.length) * 0.5;
    return [
      {
        at,
        seconds: length * 0.86,
        vowel,
        onset: onsetOf(first),
        pitch: 1 + fall + lilt * 0.35,
        loudness: (isShouted ? 1.35 : 1) * (0.75 + (Math.cos(index * 1.7) + 1) * 0.16),
      },
    ];
  });
}

function vowelIn(mark: string): Vowel {
  const found = mark.match(/[aeiouy]/u)?.[0] ?? "a";
  // What is left over is a "y".
  return VOWEL_LETTERS.find((vowel) => vowel === found) ?? "i";
}

function onsetOf(letter: string): Onset {
  if (HISSES.has(letter)) {
    return Onset.hiss;
  }
  return STOPS.has(letter) ? Onset.stop : Onset.voice;
}

/** How far a mouth is open that says this, from 0 to 1, so many seconds after the start of the line. */
export function openness(syllables: readonly Syllable[], seconds: number): number {
  const now = syllables.find(({ at, seconds: held }) => seconds >= at && seconds < at + held);
  if (now === undefined) {
    return 0;
  }
  const wide = OPEN.has(now.vowel) ? 1 : 0.6;
  return Math.sin(((seconds - now.at) / now.seconds) * Math.PI) * wide;
}

/** What a line of a telephone lets through, in hertz. */
const WIRE = { low: 480, high: 2600 } as const;

export type Utterance = { throat: Throat; syllables: readonly Syllable[]; isOnTelephone: boolean };

/** Says a line, starting now. */
export function mumble(
  context: BaseAudioContext,
  { noise, output }: { noise: AudioBuffer; output: AudioNode },
  { throat, syllables, isOnTelephone }: Utterance,
): void {
  const last = syllables.at(-1);
  if (last === undefined) {
    return;
  }
  const start = context.currentTime + 0.02;
  const end = start + last.at + last.seconds + 0.15;
  const buzz = new OscillatorNode(context, { type: "sawtooth", frequency: throat.pitch });
  const air = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
  const airGain = new GainNode(context, { gain: throat.breath * 0.35 });
  const voice = new GainNode(context, { gain: 0 });
  const formants = ([0, 1, 2] as const).map((index) => {
    const filter = new BiquadFilterNode(context, { type: "bandpass", Q: [5, 9, 9][index] ?? 6 });
    const share = new GainNode(context, { gain: [1, 0.7, 0.32][index] ?? 0.3 });
    voice.connect(filter).connect(share);
    return { filter, share, index };
  });
  const chest = new BiquadFilterNode(context, { type: "lowpass", frequency: throat.pitch * 2.2 });
  const lips = new GainNode(context, { gain: throat.volume });
  voice
    .connect(chest)
    .connect(new GainNode(context, { gain: 0.3 }))
    .connect(lips);
  buzz.connect(voice);
  air.connect(airGain).connect(voice);
  const consonants = new BiquadFilterNode(context, { type: "highpass", frequency: 2600 });
  const tongue = new GainNode(context, { gain: 0 });
  air.connect(consonants).connect(tongue).connect(lips);
  for (const { share } of formants) {
    share.connect(lips);
  }
  for (const { at, seconds, vowel, onset, pitch, loudness } of syllables) {
    const from = start + at;
    const hertz = throat.pitch * (1 + (pitch - 1) * throat.melody);
    buzz.frequency.setTargetAtTime(hertz, from, 0.03);
    buzz.frequency.setTargetAtTime(hertz * (1 - throat.melody * 0.12), from + seconds * 0.5, 0.06);
    for (const { filter, index } of formants) {
      filter.frequency.setTargetAtTime(VOWELS[vowel][index] * throat.size, from, 0.028);
    }
    const { loudness: hiss, seconds: length, voiceAfter } = ONSETS[onset];
    voice.gain.setTargetAtTime(loudness, from + voiceAfter, 0.016);
    voice.gain.setTargetAtTime(0, from + seconds * 0.72, 0.03);
    tongue.gain.setTargetAtTime(hiss * loudness, from - 0.01, 0.006);
    tongue.gain.setTargetAtTime(0, from + length, 0.012);
  }
  if (isOnTelephone) {
    const low = new BiquadFilterNode(context, { type: "highpass", frequency: WIRE.low, Q: 1.2 });
    const high = new BiquadFilterNode(context, { type: "lowpass", frequency: WIRE.high, Q: 2 });
    const worn = new WaveShaperNode(context, {
      curve: Float32Array.from({ length: 65 }, (_, at) => Math.tanh((at / 32 - 1) * 4)),
    });
    lips
      .connect(low)
      .connect(high)
      .connect(worn)
      .connect(new GainNode(context, { gain: 0.3 }))
      .connect(output);
  } else {
    lips.connect(output);
  }
  for (const source of [buzz, air]) {
    source.start(start);
    source.stop(end);
  }
  buzz.onended = (): void => {
    lips.disconnect();
  };
}
