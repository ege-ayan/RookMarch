/** All sounds together, before the peaks are rounded off. */
const LOUDNESS = 0.55;

/** Up to here a sound passes unchanged. What is louder nears full volume without reaching it. */
const UNCHANGED = 0.6;
/** The loudest mix that is still rounded off, where 1 is all that a speaker can play. */
const LOUDEST = 4;
const CURVE_POINTS = 4097;

/**
 * Where all sounds go. Several loud ones at once add up to more than a speaker can play, and the
 * browser would cut that off, which crackles. Here the peaks are rounded off instead.
 */
export function mixer(context: AudioContext): AudioNode {
  const input = new GainNode(context, { gain: LOUDNESS });
  const fitted = new GainNode(context, { gain: 1 / LOUDEST });
  const rounded = new WaveShaperNode(context, { curve: roundedOff() });
  input.connect(fitted).connect(rounded).connect(context.destination);
  return input;
}

function roundedOff(): Float32Array<ArrayBuffer> {
  return Float32Array.from({ length: CURVE_POINTS }, (_, index) => {
    const wanted = ((index / (CURVE_POINTS - 1)) * 2 - 1) * LOUDEST;
    const excess = Math.max(0, Math.abs(wanted) - UNCHANGED);
    const room = 1 - UNCHANGED;
    return Math.sign(wanted) * (Math.min(Math.abs(wanted), UNCHANGED) + room * Math.tanh(excess / room));
  });
}
