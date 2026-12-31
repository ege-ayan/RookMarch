/** With so many sounds at once, nobody hears the quiet ones, and with so many none more. */
const CROWDED = { voices: 40, least: 0.12 } as const;
const MOST_VOICES = 90;

/** Counts what is being played. Playing what nobody would hear could make all the rest stutter. */
export class Crowd {
  #voices = 0;

  /** Whether a sound that is so loud at the ears would be lost among all the others. */
  hides(loudness: number): boolean {
    return this.#voices >= MOST_VOICES || (this.#voices >= CROWDED.voices && loudness < CROWDED.least);
  }

  /** Counts a sound until it ends, and lets go of its last node then. */
  add(source: AudioScheduledSourceNode, last: AudioNode): void {
    this.#voices += 1;
    source.addEventListener("ended", () => {
      this.#voices -= 1;
      last.disconnect();
    });
  }
}
