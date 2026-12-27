import { describe, expect, it } from "vitest";

import { MARGIN_SECONDS, TRACKS } from "#/audio/tracks.ts";

/** The music is encoded with 112 kbit/s, all the way through. */
const BYTES_PER_SECOND = 14_000;
/** Four letters stand for three bytes. */
const BYTES_PER_LETTER = 3 / 4;

const FILES = import.meta.glob<string>("#/audio/music/*.mp3", { eager: true, query: "?inline", import: "default" });

describe("the tracks", () => {
  it.each(TRACKS)("have a file as long as the game believes: $url", ({ url, seconds, climax }) => {
    const [, file = ""] = Object.entries(FILES).find(([path]) => url.endsWith(path.slice(path.lastIndexOf("/")))) ?? [];
    const recorded = (file.length * BYTES_PER_LETTER) / BYTES_PER_SECOND;
    expect(recorded).toBeGreaterThan(seconds + MARGIN_SECONDS * 2 - 0.05);
    expect(recorded).toBeLessThan(seconds + MARGIN_SECONDS * 2 + 0.2);
    expect(climax).toBeLessThan(seconds);
  });
});
