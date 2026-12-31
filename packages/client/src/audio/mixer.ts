/** All sounds together, before loud moments are turned down. */
const LOUDNESS = 0.6;
/** Blasts are not turned down, so that they are louder than all the rest. */
const BLAST_LOUDNESS = 0.8;

/** Up to here a sound passes unchanged. What is louder nears full volume without reaching it. */
const UNCHANGED = 0.7;
/** The loudest mix that is still rounded off, where 1 is all that a speaker can play. */
const LOUDEST = 4;
const CURVE_POINTS = 4097;

/** Higher than anyone hears, and what is left for whoever was too near to a blast, in hertz. */
const EARS = { open: 20_000, deaf: 380, underWater: 520 } as const;
/** How a room answers: for how many seconds, and how loud. */
const ROOM = { seconds: 0.5, share: 0.5 } as const;
/** How quickly everything else sinks under a blast, and comes back, in seconds. */
const DUCKING = { down: 0.012, up: 0.28 } as const;

export type Mixer = {
  /** Where sounds go. */
  input: AudioNode;
  /** Where blasts go. */
  blasts: AudioNode;
  /** Lets all but blasts sink to this share for a moment, `delay` seconds from now. */
  duck: (share: number, seconds: number, delay: number) => void;
  /** Muffles all but blasts, as for somebody whose ears ring. */
  deafen: (seconds: number) => void;
  /** Lets everything echo from the walls of a room, for as long as the ears are in one. */
  enclose: (isIndoors: boolean) => void;
  /** Muffles everything for as long as the ears are under water. */
  submerge: (isUnder: boolean) => void;
  /** From 0 to 1. */
  setVolume: (share: number) => void;
};

/**
 * Brings all sounds together. Several loud ones at once add up to more than a speaker can play, and the
 * browser would cut that off, which crackles. So loud moments are turned down as a whole, and the few
 * peaks that are quicker than that are rounded off.
 */
export function mixer(context: BaseAudioContext): Mixer {
  const input = new GainNode(context, { gain: LOUDNESS });
  const levelled = new DynamicsCompressorNode(context, {
    threshold: -12,
    knee: 10,
    ratio: 9,
    attack: 0.008,
    release: 0.22,
  });
  const room = new GainNode(context, { gain: 0 });
  const answer = new ConvolverNode(context, { buffer: roomAnswer(context) });
  input.connect(room).connect(answer).connect(levelled);
  const ears = new BiquadFilterNode(context, { type: "lowpass", frequency: EARS.open });
  const ducked = new GainNode(context);
  const blasts = new GainNode(context, { gain: BLAST_LOUDNESS });
  const fitted = new GainNode(context, { gain: 1 / LOUDEST });
  const rounded = new WaveShaperNode(context, { curve: roundedOff() });
  const water = new BiquadFilterNode(context, { type: "lowpass", frequency: EARS.open });
  const volume = new GainNode(context);
  input.connect(levelled).connect(ears).connect(ducked).connect(fitted);
  blasts.connect(fitted).connect(rounded).connect(water).connect(volume).connect(context.destination);
  return {
    input,
    blasts,
    duck: (share, seconds, delay) => {
      const start = context.currentTime + delay;
      ducked.gain.cancelScheduledValues(start);
      ducked.gain.setTargetAtTime(share, start, DUCKING.down);
      ducked.gain.setTargetAtTime(1, start + seconds, DUCKING.up);
    },
    deafen: (seconds) => {
      const { currentTime } = context;
      ears.frequency.cancelScheduledValues(currentTime);
      ears.frequency.setValueAtTime(EARS.deaf, currentTime);
      ears.frequency.exponentialRampToValueAtTime(EARS.deaf * 2, currentTime + seconds / 2);
      ears.frequency.exponentialRampToValueAtTime(EARS.open, currentTime + seconds);
    },
    enclose: (isIndoors) => {
      room.gain.setTargetAtTime(isIndoors ? ROOM.share : 0, context.currentTime, 0.15);
    },
    submerge: (isUnder) => {
      water.frequency.setTargetAtTime(isUnder ? EARS.underWater : EARS.open, context.currentTime, 0.04);
    },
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

/** What is left of a clap in a room, a little different for each ear. */
function roomAnswer(context: BaseAudioContext): AudioBuffer {
  const length = Math.round(context.sampleRate * ROOM.seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (const channel of [0, 1]) {
    const answer = Float32Array.from({ length }, (_, index) => {
      return (Math.random() * 2 - 1) * Math.exp((-7 * index) / length);
    });
    buffer.copyToChannel(answer, channel);
  }
  return buffer;
}
