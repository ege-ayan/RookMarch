import type { ComponentChildren, JSX } from "preact";
import { useCallback, useEffect, useRef, useState } from "preact/hooks";

import { loadSettings, type Settings, saveSettings } from "../settings.ts";
import { Game, type GameReport } from "./game.ts";
import { SettingsForm } from "./settings-form.tsx";

const STATISTICS_KEY = "F3";

type GameScreenProps = {
  /** Whether there is a player on the map, or only a view of it. */
  isPlaying: boolean;
  /** Shown over the map whenever the mouse is free. */
  children: ComponentChildren;
};

/** The map with everything drawn over it. */
export function GameScreen({ isPlaying, children }: GameScreenProps): JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [report, setReport] = useState<GameReport | null>(null);
  const [settings, setSettings] = useState(loadSettings);
  const showsStatistics = useToggle(STATISTICS_KEY);

  useEffect(() => {
    if (canvas.current === null) {
      return;
    }
    const running = new Game(canvas.current, loadSettings(), { lockChanged: setIsLocked, reported: setReport });
    game.current = running;
    void running.loaded().then(() => {
      setIsLoaded(true);
    });
    return () => {
      running.dispose();
      game.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    game.current?.enter();
    return () => {
      game.current?.leave();
    };
  }, [isPlaying]);

  const change = useCallback((changed: Settings) => {
    setSettings(changed);
    saveSettings(changed);
    game.current?.apply(changed);
  }, []);

  return (
    <>
      <canvas ref={canvas} class="arena" />
      {isLocked && <div class="crosshair" />}
      {showsStatistics && report !== null && <Statistics report={report} />}
      {!isLocked && children}
      {isPlaying && !isLocked && (
        <section class="panel pause">
          <PlayButton
            isLoaded={isLoaded}
            onPlay={async () => {
              await game.current?.takeControl();
            }}
          />
          <Keys />
          <SettingsForm settings={settings} onChange={change} />
        </section>
      )}
    </>
  );
}

function PlayButton({ isLoaded, onPlay }: { isLoaded: boolean; onPlay: () => Promise<void> }): JSX.Element {
  const [isRefused, setIsRefused] = useState(false);
  const play = async (): Promise<void> => {
    try {
      await onPlay();
    } catch (error) {
      // Chrome refuses for about a second after Escape was pressed.
      console.warn(error);
      setIsRefused(true);
    }
  };
  return (
    <>
      <button
        type="button"
        class="primary"
        disabled={!isLoaded}
        onClick={() => {
          setIsRefused(false);
          void play();
        }}
      >
        {isLoaded ? "Play" : "Loading map"}
      </button>
      {isRefused && (
        <p role="alert" class="notice">
          The browser is not ready yet. Try again.
        </p>
      )}
    </>
  );
}

function Keys(): JSX.Element {
  return (
    <dl class="keys">
      <dt>W A S D</dt>
      <dd>Move</dd>
      <dt>Shift</dt>
      <dd>Sprint</dd>
      <dt>Space</dt>
      <dd>Jump</dd>
      <dt>C</dt>
      <dd>Crouch</dd>
      <dt>Esc</dt>
      <dd>Free the mouse</dd>
      <dt>F3</dt>
      <dd>Statistics</dd>
    </dl>
  );
}

function Statistics({ report }: { report: GameReport }): JSX.Element {
  const { framesPerSecond, slowestFrame, drawCalls, triangles, feet } = report;
  return (
    <output class="statistics">
      <span>{framesPerSecond.toFixed(0)} fps</span>
      <span>slowest frame {slowestFrame.toFixed(1)} ms</span>
      <span>{drawCalls} draw calls</span>
      <span>{(triangles / 1000).toFixed(0)}k triangles</span>
      {feet !== null && <span>at {feet.map((metres) => metres.toFixed(1)).join(" ")}</span>}
    </output>
  );
}

function useToggle(key: string): boolean {
  const [isOn, setIsOn] = useState(false);
  useEffect(() => {
    const toggle = (event: KeyboardEvent): void => {
      if (event.key === key) {
        event.preventDefault();
        setIsOn((wasOn) => !wasOn);
      }
    };
    window.addEventListener("keydown", toggle);
    return () => {
      window.removeEventListener("keydown", toggle);
    };
  }, [key]);
  return isOn;
}
