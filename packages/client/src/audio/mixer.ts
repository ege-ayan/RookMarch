/** All sounds together, before loud moments are turned down. */
const LOUDNESS = 0.6;

/** Up to here a sound passes unchanged. What is louder nears full volume without reaching it. */
const UNCHANGED = 0.7;
/** The loudest mix that is still rounded off, where 1 is all that a speaker can play. */
const LOUDEST = 4;
const CURVE_POINTS = 4097;

export type Mixer = {
  /** Where sounds go. */
  input: AudioNode;
  /** From 0 to 1. */
  setVolume: (share: number) => void;
};

/**
 * Brings all sounds together. Several loud ones at once add up to more than a speaker can play, and the
 * browser would cut that off, which crackles. So loud moments are turned down as a whole, and the few
 * peaks that are quicker than that are rounded off.
 */
export function mixer(context: AudioContext): Mixer {
  const input = new GainNode(context, { gain: LOUDNESS });
  const levelled = new DynamicsCompressorNode(context, {
    threshold: -12,
    knee: 10,
    ratio: 9,
    attack: 0.008,
    release: 0.22,
  });
  const fitted = new GainNode(context, { gain: 1 / LOUDEST });
  const rounded = new WaveShaperNode(context, { curve: roundedOff() });
  const volume = new GainNode(context);
  input.connect(levelled).connect(fitted).connect(rounded).connect(volume).connect(context.destination);
  return {
    input,
    setVolume: (share) => {
      // Ears hear loudness by its square, roughly.
      volume.gain.setTargetAtTime(share ** 2, context.currentTime, 0.03);
    },
  };
}

function roundedOff(): Float32Array<ArrayBuffer> {
  return Float32Array.from({ length: CURVE_POINTS }, (_, index) => {
    const wanted = ((index / (CURVE_POINTS - 1)) * 2 - 1) * LOUDEST;
    const excess = Math.max(0, Math.abs(wanted) - UNCHANGED);
    const room = 1 - UNCHANGED;
    return Math.sign(wanted) * (Math.min(Math.abs(wanted), UNCHANGED) + room * Math.tanh(excess / room));
  });
}
