/** Everything here works on one channel of samples from -1 to 1. */
export const SAMPLES_PER_SECOND = 44_100;

/** A sound is looked for this long before and after the place that is given for it, in seconds. */
const LOOKED_FOR = { before: 0.06, after: 0.2 } as const;
/** It sets in where it first reaches this share of its loudest, and is cut so many seconds before that. */
const ONSET = { share: 0.12, before: 0.002 } as const;
/** How much of its end a sound takes to die away. */
const FADED = 0.45;
/** Seconds in which the end of a loop goes over into its beginning, and which are there once more after it. */
export const LOOP = { crossed: 0.6, spare: 0.3 } as const;
const PEAK = 0.95;
/** Engines and wind are levelled by how loud they are, not by their one loudest moment. */
const LOOP_LOUDNESS = 0.16;

const inSamples = (seconds: number): number => Math.round(seconds * SAMPLES_PER_SECOND);

function peakOf(samples: Float32Array): number {
  return samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
}

/** Where the sound sets in that is about there. */
export function onsetNear(samples: Float32Array, seconds: number): number {
  const from = Math.max(0, inSamples(seconds - LOOKED_FOR.before));
  const near = samples.subarray(from, inSamples(seconds + LOOKED_FOR.after));
  const enough = peakOf(near) * ONSET.share;
  const index = near.findIndex((sample) => Math.abs(sample) >= enough);
  return Math.max(0, from + index - inSamples(ONSET.before));
}

/** So many samples from there on, played at this rate. */
export function stretch(
  samples: Float32Array,
  { from, length, rate }: { from: number; length: number; rate: number },
): Float32Array {
  return Float32Array.from({ length }, (_, index) => {
    const at = from + index * rate;
    const before = Math.floor(at);
    const [one, other] = [samples[before] ?? 0, samples[before + 1] ?? 0];
    return one + (other - one) * (at - before);
  });
}

export const Pass = { high: "high", low: "low" } as const;
export type Pass = (typeof Pass)[keyof typeof Pass];

/** Takes out what is lower, or higher, than so many hertz, by 12 dB for each octave. */
export function filtered(samples: Float32Array, pass: Pass, hertz: number): Float32Array {
  const angle = (2 * Math.PI * hertz) / SAMPLES_PER_SECOND;
  const [cos, alpha] = [Math.cos(angle), Math.sin(angle) / Math.SQRT2];
  const scale = 1 + alpha;
  const middle = pass === Pass.low ? 1 - cos : -(1 + cos);
  const side = Math.abs(middle) / 2;
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  return samples.map((x) => {
    const y = (side * x + middle * x1 + side * x2 + 2 * cos * y1 - (1 - alpha) * y2) / scale;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    return y;
  });
}

/** All of them at once. */
export function mixed(layers: readonly Float32Array[]): Float32Array {
  const length = Math.max(...layers.map((layer) => layer.length));
  return Float32Array.from({ length }, (_, index) => layers.reduce((sum, layer) => sum + (layer[index] ?? 0), 0));
}

/** The same with its loudest moment at 1. */
export function levelled(samples: Float32Array, peak = 1): Float32Array {
  const factor = peak / Math.max(1e-6, peakOf(samples));
  return samples.map((sample) => sample * factor);
}

/** Pushes the quiet parts up to the loud ones, as a tape does that is recorded too hot. */
export function driven(samples: Float32Array, drive: number): Float32Array {
  return drive <= 1 ? samples : levelled(samples).map((sample) => Math.tanh(sample * drive));
}

/** Lets a sound die away instead of breaking off, and sooner than it did if it `dies` within some seconds. */
export function faded(samples: Float32Array, dies: number | null): Float32Array {
  const from = Math.floor(samples.length * (1 - FADED));
  const finished = samples.map((sample, index) => {
    const share = Math.max(0, (index - from) / (samples.length - from));
    const left = dies === null ? 1 : Math.exp(-index / SAMPLES_PER_SECOND / dies);
    return sample * left * Math.cos((share * Math.PI) / 2) ** 2;
  });
  return levelled(finished, PEAK);
}

/**
 * Bends a stretch into a ring. What is needed is longer than the ring by `LOOP.crossed`. The beginning
 * follows once more at the end, so that a player may turn back a little too late or too early.
 */
export function looped(samples: Float32Array): Float32Array {
  const crossed = inSamples(LOOP.crossed);
  const length = samples.length - crossed;
  const ring = Float32Array.from({ length }, (_, index) => {
    const share = Math.min(1, index / crossed);
    const [begins, ends] = [Math.sin((share * Math.PI) / 2), Math.cos((share * Math.PI) / 2)];
    return (samples[index] ?? 0) * begins + (share < 1 ? (samples[length + index] ?? 0) * ends : 0);
  });
  const loudness = Math.sqrt(ring.reduce((sum, sample) => sum + sample ** 2, 0) / length);
  const factor = Math.min(PEAK / peakOf(ring), LOOP_LOUDNESS / Math.max(1e-6, loudness));
  return Float32Array.from({ length: length + inSamples(LOOP.spare) }, (_, index) => {
    return (ring[index % length] ?? 0) * factor;
  });
}
