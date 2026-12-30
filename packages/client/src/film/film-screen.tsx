import { MapId } from "@rookmarch/shared/maps/game-map";
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

import { Music } from "../audio/music.ts";
import { Sounds } from "../audio/sounds.ts";
import { LoadingScreen } from "../loading/loading-screen.tsx";
import { BuildingSite } from "../play/building-site.ts";
import type { Settings } from "../settings/settings.ts";
import { Film, type Words } from "./film.ts";
import { type Speech, type Title, TitleKind } from "./shot.ts";
import { VOICES } from "./throats.ts";

const SKIP_KEY = "Escape";
/** What the building of the hotel is worth, next to that of its picture. */
const BUILDING_SHARE = 0.3;

type FilmScreenProps = {
  settings: Settings;
  /** It is over, or somebody has had enough of it. */
  onEnd: () => void;
};

/** How the night began, from the first word to the last. */
export function FilmScreen({ settings, onEnd }: FilmScreenProps): JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null);
  const first = useRef(settings);
  const whenOver = useRef(onEnd);
  whenOver.current = onEnd;
  const [share, setShare] = useState(0);
  const [words, setWords] = useState<Words>({ speech: null, titles: [], isBlack: true });

  useEffect(() => {
    if (canvas.current === null) {
      return;
    }
    const over = new AbortController();
    void show(canvas.current, first.current, over.signal, {
      onShare: setShare,
      onWords: setWords,
      onEnd: () => {
        whenOver.current();
      },
    });
    return () => {
      over.abort();
    };
  }, []);

  useEffect(() => {
    const skip = (event: KeyboardEvent): void => {
      if (event.key === SKIP_KEY) {
        event.preventDefault();
        whenOver.current();
      }
    };
    window.addEventListener("keydown", skip);
    return () => {
      window.removeEventListener("keydown", skip);
    };
  }, []);

  return (
    <main class="film">
      <canvas ref={canvas} role="img" aria-label="How the night began" />
      <div class="curtain" hidden={!words.isBlack} />
      {words.titles.map((title) => (
        <Writing key={`${title.kind} ${title.lines.join()}`} title={title} />
      ))}
      <Subtitle speech={words.speech} />
      <button
        type="button"
        onClick={() => {
          onEnd();
        }}
      >
        Skip
      </button>
      {share < 1 && <LoadingScreen title="Night Shift" about="How it began" share={share} />}
    </main>
  );
}

function Writing({ title: { kind, lines } }: { title: Title }): JSX.Element {
  const [first = "", ...others] = lines;
  return (
    <div class={`writing ${kind}`}>
      {kind === TitleKind.name ? <h1>{first}</h1> : <p>{first}</p>}
      {others.length > 0 && <p>{others.join("\n")}</p>}
    </div>
  );
}

function Subtitle({ speech }: { speech: Speech | null }): JSX.Element {
  return (
    <p class="subtitle" aria-live="polite">
      {speech !== null && (
        <>
          <b style={{ color: VOICES[speech.who].color }}>{VOICES[speech.who].name}</b> <span>{speech.text}</span>
        </>
      )}
    </p>
  );
}

type Telling = { onShare: (share: number) => void; onWords: (words: Words) => void; onEnd: () => void };

/** Builds the hotel, and runs the film in it until it ends or `signal` says so. */
async function show(
  canvas: HTMLCanvasElement,
  settings: Settings,
  signal: AbortSignal,
  telling: Telling,
): Promise<void> {
  const isOver = (): boolean => signal.aborted;
  const site = new BuildingSite(MapId.hotelMorgenruh);
  signal.addEventListener("abort", () => {
    site.stop();
  });
  const stage = await site.stage;
  site.stop();
  if (isOver()) {
    return;
  }
  const [sounds, music] = [new Sounds(), new Music(settings.musicVolume)];
  sounds.setVolume(settings.effectsVolume);
  const film = new Film({
    canvas,
    stage,
    quality: settings,
    sounds,
    music,
    onWords: telling.onWords,
    onEnd: telling.onEnd,
  });
  signal.addEventListener("abort", () => {
    film.dispose();
    void sounds.dispose();
    void music.dispose();
  });
  // It has a click behind it that a browser accepts.
  void sounds.start();
  music.start();
  for (let share = 0; share < 1 && !isOver(); ) {
    share = film.prepare();
    telling.onShare(BUILDING_SHARE + (1 - BUILDING_SHARE) * Math.min(share, 0.99));
    await nextFrame();
  }
  if (!isOver()) {
    await film.warmUp();
  }
  if (!isOver()) {
    telling.onShare(1);
    film.run();
  }
}

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });
}
