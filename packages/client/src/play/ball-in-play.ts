import type { Ball } from "@rookmarch/shared/football/ball";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { FootballNews } from "@rookmarch/shared/protocol/server-message";
import { MathUtils } from "three";

/** The bomb of a match of football as it is shown. `strain` is how much it has taken, up to `MOST_STRAIN`. */
export type ShownBall = { place: Position; strain: number };

/** The player's own tank, and where the bomb would be for somebody who is as far ahead as they are. */
export type Pusher = { place: Position; foresee: (ball: Ball) => Position };

/**
 * This near to the player's tank the bomb is shown in the present, or it would be pushed before it is touched.
 * Further away than this it is shown in the past, among the tanks that push it there. In metres.
 */
const PRESENT = { all: 12, none: 26 } as const;
/** What a prediction was wrong by is made up for smoothly: this share is left after a second. */
const ERROR_LEFT_PER_SECOND = 0.0004;
/** Whoever was wrong by more than this, in metres, sees it jump. */
const EASED_METRES = 5;

const NO_ERROR: Position = [0, 0, 0];

/** Shows the bomb where it belongs next to everything else, although that is not all from the same moment. */
export class BallInPlay {
  /** Oldest first. Only the first may lie before what is shown. */
  #moments: FootballNews[] = [];
  /** How it was shown last. */
  #last: { place: Position; velocity: Position; at: number } | null = null;
  #error: Position = NO_ERROR;
  #hasNews = false;

  heard(news: FootballNews): void {
    this.#moments.push(news);
    this.#hasNews = true;
  }

  /** The last word of the server, null in a match of something else. */
  get newest(): FootballNews | null {
    return this.#moments.at(-1) ?? null;
  }

  /** `tick` is the one at which everybody else is shown `now`, and `pusher` is null for whoever has no tank. */
  at(now: number, tick: number, pusher: Pusher | null): ShownBall | null {
    const past = this.#pastAt(tick);
    const { newest } = this;
    if (past === null || newest === null) {
      this.#last = null;
      this.#error = NO_ERROR;
      return null;
    }
    const { strain, ball } = newest;
    if (ball === null) {
      // It has gone off already, but is not seen to do so yet.
      return { place: this.#last?.place ?? past, strain };
    }
    const seconds = this.#last === null ? 0 : Math.max(0, now - this.#last.at) / 1000;
    const wanted = pusher === null ? past : nearPusher(past, pusher, ball);
    this.#error = this.#errorAfter(wanted, seconds);
    const place = added(wanted, this.#error);
    const before = this.#last;
    const velocity =
      before === null || seconds === 0
        ? (before?.velocity ?? NO_ERROR)
        : scaled(less(place, before.place), 1 / seconds);
    this.#last = { place, velocity, at: now };
    this.#hasNews = false;
    return { place, strain };
  }

  #errorAfter(wanted: Position, seconds: number): Position {
    if (this.#last === null) {
      return NO_ERROR;
    }
    if (!this.#hasNews) {
      return scaled(this.#error, ERROR_LEFT_PER_SECOND ** seconds);
    }
    // News must not show, so the bomb goes on from where it would have been without them.
    const expected = added(this.#last.place, scaled(this.#last.velocity, seconds));
    const error = scaled(less(expected, wanted), ERROR_LEFT_PER_SECOND ** seconds);
    return Math.hypot(...error) > EASED_METRES ? NO_ERROR : error;
  }

  /** Null while there is no bomb. */
  #pastAt(tick: number): Position | null {
    this.#moments = this.#moments.slice(
      Math.max(
        0,
        this.#moments.findLastIndex((moment) => moment.tick <= tick),
      ),
    );
    const [from, to] = this.#moments;
    if (from === undefined || from.ball === null) {
      return null;
    }
    const next = to?.ball ?? null;
    const share = to === undefined ? 0 : Math.max(0, (tick - from.tick) / (to.tick - from.tick));
    return next === null ? from.ball.place : between(from.ball.place, next.place, share);
  }
}

function nearPusher(past: Position, { place, foresee }: Pusher, ball: Ball): Position {
  const present = foresee(ball);
  const metres = Math.hypot(present[0] - place[0], present[2] - place[2]);
  return between(present, past, MathUtils.smoothstep(metres, PRESENT.all, PRESENT.none));
}

export function between(from: Position, to: Position, share: number): Position {
  return added(from, scaled(less(to, from), share));
}

function added(one: Position, other: Position): Position {
  return [one[0] + other[0], one[1] + other[1], one[2] + other[2]];
}

function less(one: Position, other: Position): Position {
  return [one[0] - other[0], one[1] - other[1], one[2] - other[2]];
}

function scaled([x, y, z]: Position, by: number): Position {
  return [x * by, y * by, z * by];
}
