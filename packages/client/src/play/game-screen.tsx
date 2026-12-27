import { mapOf } from "@rookmarch/shared/maps/maps";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import type { Standings } from "@rookmarch/shared/standings";
import { Team } from "@rookmarch/shared/team";
import type { ComponentChildren, JSX } from "preact";
import { useCallback, useEffect, useRef, useState } from "preact/hooks";

import { Hud } from "../hud/hud.tsx";
import { useHudNews } from "../hud/hud-news.ts";
import type { HudState } from "../hud/hud-state.ts";
import { loadSettings, type Settings, saveSettings } from "../settings.ts";
import { Game, type GameReport, type GameSurface } from "./game.ts";
import { KitPicker } from "./kit-picker.tsx";
import type { RoomState, Visit } from "./match.ts";
import { SettingsForm } from "./settings-form.tsx";

const STATISTICS_KEY = "F3";

type GameScreenProps = {
  /** The room to play in, or null for only a view of the map. */
  visit: Visit | null;
  onRoomChange: (room: RoomState) => void;
  /** The connection to the room was lost or refused. */
  onClosed: (closeCode: number) => void;
  /** Shown over the map whenever the mouse is free. */
  children: ComponentChildren;
};

/** The map with everything drawn over it. */
export function GameScreen({ visit, onRoomChange, onClosed, children }: GameScreenProps): JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null);
  const nameTags = useRef<HTMLDivElement>(null);
  const crosshair = useRef<HTMLDivElement>(null);
  const gunMark = useRef<HTMLDivElement>(null);
  const bombMark = useRef<HTMLDivElement>(null);
  const game = useRef<Game | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [report, setReport] = useState<GameReport | null>(null);
  const [hud, setHud] = useState<HudState | null>(null);
  const [news, tellNews] = useHudNews();
  const [room, setRoom] = useState<RoomState | null>(null);
  const [standings, setStandings] = useState<Standings | null>(null);
  const [settings, setSettings] = useState(loadSettings);
  const showsStatistics = useToggle(STATISTICS_KEY);

  useEffect(() => {
    const surface = surfaceOf({
      canvas: canvas.current,
      nameTags: nameTags.current,
      crosshair: crosshair.current,
      gunMark: gunMark.current,
      bombMark: bombMark.current,
    });
    if (surface === null) {
      return;
    }
    const running = new Game(surface, loadSettings(), {
      lockChanged: setIsLocked,
      loadedChanged: setIsLoaded,
      reported: setReport,
      roomChanged: (changed) => {
        setRoom(changed);
        onRoomChange(changed);
      },
      hudChanged: setHud,
      newsArrived: tellNews,
      standingsChanged: setStandings,
      closed: onClosed,
    });
    game.current = running;
    return () => {
      running.dispose();
      game.current = null;
    };
  }, [onRoomChange, onClosed, tellNews]);

  useEffect(() => {
    if (visit === null) {
      return;
    }
    game.current?.enter(visit);
    return () => {
      game.current?.leave();
    };
  }, [visit]);

  const change = useCallback((changed: Settings) => {
    setSettings(changed);
    saveSettings(changed);
    game.current?.apply(changed);
  }, []);

  const self = room?.players.find(({ id }) => id === room.playerId);
  return (
    <>
      <canvas ref={canvas} class="arena" />
      <div ref={nameTags} class="name-tags" />
      <div ref={crosshair} class="crosshair" hidden />
      <div ref={bombMark} class="bomb-mark" hidden />
      <div ref={gunMark} class="gun-mark" hidden />
      {isLocked && hud !== null && room !== null && (
        <Hud
          state={hud}
          news={news}
          teams={teamsOf(mapOf(room.map))}
          players={room.players}
          playerId={room.playerId}
          standings={standings}
        />
      )}
      {showsStatistics && report !== null && <Statistics report={report} />}
      {!isLocked && children}
      {visit !== null && !isLocked && (
        <section class="panel pause">
          <PlayButton
            isLoaded={isLoaded}
            onPlay={async () => {
              await game.current?.takeControl();
            }}
          />
          <KitPicker
            team={self?.team ?? Team.allies}
            wanted={settings.kit}
            granted={self?.kit ?? null}
            onChange={(kit) => {
              change({ ...settings, kit });
            }}
          />
          <SettingsForm settings={settings} onChange={change} />
          <Keys />
        </section>
      )}
    </>
  );
}

type Unmounted<Surface> = { [Part in keyof Surface]: Surface[Part] | null };

/** Null until everything is on the page. */
function surfaceOf({ canvas, nameTags, crosshair, gunMark, bombMark }: Unmounted<GameSurface>): GameSurface | null {
  return canvas === null || nameTags === null || crosshair === null || gunMark === null || bombMark === null
    ? null
    : { canvas, nameTags, crosshair, gunMark, bombMark };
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
      <dd>Move, drive, or fly faster and slower</dd>
      <dt>Shift</dt>
      <dd>Sprint. Nobody can fire on the run</dd>
      <dt>Space</dt>
      <dd>Jump, or drop a bomb</dd>
      <dt>C</dt>
      <dd>Crouch</dd>
      <dt>Left click</dt>
      <dd>Fire</dd>
      <dt>Right click</dt>
      <dd>Aim</dd>
      <dt>R</dt>
      <dd>Reload</dd>
      <dt>G</dt>
      <dd>Ready a grenade, smoke or ammo box, let go to throw</dd>
      <dt>F</dt>
      <dd>Put up sandbags</dd>
      <dt>1 2</dt>
      <dd>Your two weapons, or seats</dd>
      <dt>E</dt>
      <dd>Get in or out, or bail out</dd>
      <dt>Tab</dt>
      <dd>Scoreboard</dd>
      <dt>Esc</dt>
      <dd>Free the mouse</dd>
      <dt>F3</dt>
      <dd>Statistics</dd>
    </dl>
  );
}

function Statistics({ report }: { report: GameReport }): JSX.Element {
  const { framesPerSecond, slowestFrame, drawCalls, triangles, player } = report;
  return (
    <output class="statistics">
      <span>{framesPerSecond.toFixed(0)} fps</span>
      <span>slowest frame {slowestFrame.toFixed(1)} ms</span>
      <span>{drawCalls} draw calls</span>
      <span>{(triangles / 1000).toFixed(0)}k triangles</span>
      {player !== null && (
        <>
          <span>at {player.place.map((metres) => metres.toFixed(1)).join(" ")}</span>
          <span>{player.corrections} corrections</span>
          <span>{player.replacedChunks} chunks replaced</span>
        </>
      )}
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
