import type { Position } from "@rookmarch/shared/movement/collision";

import type { Burst } from "../scene/effects/effects-view.ts";

const UP: Position = [0, 1, 0];
const NOTES = ["#ffd94a", "#ff6fb0", "#7fe0ff"] as const;

/** Lightning leaps from a wire. */
export function wireSparks([x, y, z]: Position): Burst {
  const place: Position = [x, y + 0.3 + Math.random() * 1.6, z];
  return { place, towards: UP, color: "#9fdcff", shines: true, count: 3, size: 0.07, speed: 4, seconds: 0.22 };
}

/** Fire shoots up out of a pipe. */
export function jetBursts([x, y, z]: Position): Burst[] {
  const place: Position = [x, y + 0.3, z];
  return [
    { place, towards: UP, color: "#ffd06a", shines: true, count: 1, size: 0.22, speed: 6, seconds: 0.4, gravity: -2 },
    { place, towards: UP, color: "#ff6a1e", shines: true, count: 2, size: 0.34, speed: 4, seconds: 0.55, gravity: -2 },
    { place, towards: UP, color: "#2a2826", count: 1, size: 0.5, speed: 2, seconds: 1.4, gravity: -1.4 },
  ];
}

/** Out of the chimney of the generator. */
export function exhaustPuff([x, y, z]: Position): Burst {
  const place: Position = [x - 0.9, y + 2.3, z + 0.2];
  return { place, towards: UP, color: "#3a3833", count: 1, size: 0.34, speed: 0.9, seconds: 1.8, gravity: -0.9 };
}

/** What is played rises into the night. */
export function notesBurst([x, y, z]: Position): Burst {
  const place: Position = [x + (Math.random() - 0.5) * 2, y + 2.2, z + (Math.random() - 0.5)];
  const color = NOTES[Math.floor(Math.random() * NOTES.length)] ?? NOTES[0];
  return { place, towards: UP, color, shines: true, count: 1, size: 0.16, speed: 1.4, seconds: 2, gravity: -0.5 };
}

/** Something for everybody waits there. */
export function giftSpark([x, y, z]: Position): Burst {
  const place: Position = [x, y + 0.5 + Math.random() * 0.8, z];
  return {
    place,
    towards: UP,
    color: "#fff2b8",
    shines: true,
    count: 1,
    size: 0.07,
    speed: 0.9,
    seconds: 0.9,
    gravity: -0.4,
  };
}

/** Snow that turns around a globe, and draws in more of itself. */
export function blizzardBurst([x, y, z]: Position): Burst {
  const [turn, away] = [Math.random() * Math.PI * 2, 1.5 + Math.random() * 6];
  const place: Position = [x + Math.cos(turn) * away, y + Math.random() * 2.2, z + Math.sin(turn) * away];
  // Around it, and a little towards it.
  const towards: Position = [-Math.sin(turn) - Math.cos(turn) * 0.6, 0.05, Math.cos(turn) - Math.sin(turn) * 0.6];
  return { place, towards, color: "#e4f2f8", shines: true, count: 2, size: 0.1, speed: 9, seconds: 0.6, gravity: 0 };
}

/** What burns or freezes on the ground. */
export function emberBurst(place: Position): Burst {
  return {
    place,
    towards: UP,
    color: "#ff8a2e",
    shines: true,
    count: 1,
    size: 0.24,
    speed: 1.8,
    seconds: 0.7,
    gravity: -2.4,
  };
}

export function mistBurst(place: Position): Burst {
  return { place, towards: UP, color: "#a5cfde", count: 1, size: 0.3, speed: 0.4, seconds: 1.4, gravity: -0.1 };
}
