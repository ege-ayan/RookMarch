import { NightPhase } from "@rookmarch/shared/night/night-state";
import { Omen } from "@rookmarch/shared/night/omens";

import { NightSound } from "../audio/night-voices.ts";
import type { Hearing } from "../play/spectacle.ts";
import { Cry } from "./dead-voices.ts";

type Whisper = { sound: NightSound } | { cry: Cry };
/** Each comes from nobody at all. */
const WHISPERS: readonly Whisper[] = [
  { sound: NightSound.creak },
  { sound: NightSound.steps },
  { sound: NightSound.knock },
  { sound: NightSound.farTelephone },
  { sound: NightSound.scratching },
  { sound: NightSound.door },
  { sound: NightSound.piano },
  { cry: Cry.whisper },
  { cry: Cry.sob },
  { cry: Cry.giggle },
];

/** Seconds from one to the next: while it is loud, while people rest, and while there is hardly anything else to hear. */
const PAUSES = { loud: [14, 28], rest: [6, 13], quiet: [3.5, 8] } as const;
/** With so few left of a wave that has only few, one listens. */
const QUIET_LEFT = 12;
const AWAY = { least: 7, most: 15 } as const;

/** What a house does at night to somebody who listens. Nothing of it means anything, and nobody can be sure of that. */
export class Dread {
  #until: number = PAUSES.rest[1];
  #last: Whisper | null = null;

  advance(
    { phase, left, omen }: { phase: NightPhase; left: number; omen: Omen },
    seconds: number,
    { sounds, ears }: Hearing,
  ): void {
    const isOver = phase === NightPhase.dawn || phase === NightPhase.lost || omen === Omen.falseDawn;
    this.#until -= seconds;
    if (this.#until > 0 || isOver || sounds === null) {
      return;
    }
    const during = left < QUIET_LEFT ? PAUSES.quiet : PAUSES.loud;
    const [least, most] = phase === NightPhase.rest ? PAUSES.rest : during;
    this.#until = least + Math.random() * (most - least);
    const others = WHISPERS.filter((other) => other !== this.#last);
    const whisper = others[Math.floor(Math.random() * others.length)];
    if (whisper === undefined) {
      return;
    }
    this.#last = whisper;
    const [turn, away] = [Math.random() * Math.PI * 2, AWAY.least + Math.random() * (AWAY.most - AWAY.least)];
    const [x, y, z] = ears;
    // As often as not it is on the floor above.
    const place = [x + Math.cos(turn) * away, y + (Math.random() < 0.5 ? 4 : 0), z + Math.sin(turn) * away] as const;
    if ("sound" in whisper) {
      sounds.night(whisper.sound, [...place]);
    } else {
      sounds.cry(whisper.cry, [...place]);
    }
  }
}
