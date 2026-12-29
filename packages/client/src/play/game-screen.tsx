import { mapOf } from "@rookmarch/shared/maps/maps";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import { OrderType, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import type { Standings } from "@rookmarch/shared/standings";
import type { JSX } from "preact";
import { useCallback, useEffect, useRef, useState } from "preact/hooks";

import { Hud } from "../hud/hud.tsx";
import { useHudNews } from "../hud/hud-news.ts";
import type { HudState } from "../hud/hud-state.ts";
import { RoomScreen } from "../room/room-screen.tsx";
import type { Settings } from "../settings/settings.ts";
import { Game, type GameReport, type GameSurface } from "./game.ts";
import type { RoomState, Visit } from "./match.ts";
import { Meters } from "./meters.tsx";

const STATISTICS_KEY = "F3";
const BACK_KEY = "Escape";

type GameScreenProps = {
  /** The room to play in, or null for only a view of the map. */
  visit: Visit | null;
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
  onOpenSettings: () => void;
  onLeave: () => void;
  /** The connection to the room was lost or refused. */
  onClosed: (closeCode: number) => void;
};

/** The map with everything drawn over it that belongs to a room. */
export function GameScreen(props: GameScreenProps): JSX.Element {
  const { visit, settings, onSettingsChange, onClosed } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const nameTags = useRef<HTMLDivElement>(null);
  const crosshair = useRef<HTMLDivElement>(null);
  const gunMark = useRef<HTMLDivElement>(null);
  const bombMark = useRef<HTMLDivElement>(null);
  const loadingBar = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<HTMLDivElement>(null);
  const strikePicture = useRef<HTMLDivElement>(null);
  const game = useRef<Game | null>(null);
  const firstSettings = useRef(settings);
  // The game lasts longer than any of these.
  const whenClosed = useRef(onClosed);
  whenClosed.current = onClosed;
  /** Whoever starts a match goes right into it. */
  const isEager = useRef(false);
  const [isSteering, setIsSteering] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [report, setReport] = useState<GameReport | null>(null);
  const [hud, setHud] = useState<HudState | null>(null);
  const [news, tellNews] = useHudNews();
  const [room, setRoom] = useState<RoomState | null>(null);
  const [standings, setStandings] = useState<Standings | null>(null);
  const showsStatistics = useToggle(STATISTICS_KEY);

  useEffect(() => {
    const surface = surfaceOf({
      canvas: canvas.current,
      nameTags: nameTags.current,
      crosshair: crosshair.current,
      gunMark: gunMark.current,
      bombMark: bombMark.current,
      loadingBar: loadingBar.current,
      map: map.current,
      pointer: pointer.current,
      strikePicture: strikePicture.current,
    });
    if (surface === null) {
      return;
    }
    const running = new Game(surface, firstSettings.current, {
      steeringChanged: setIsSteering,
      loadedChanged: setIsLoaded,
      reported: setReport,
      roomChanged: setRoom,
      hudChanged: setHud,
      newsArrived: tellNews,
      standingsChanged: setStandings,
      closed: (closeCode) => {
        whenClosed.current(closeCode);
      },
    });
    game.current = running;
    return () => {
      running.dispose();
      game.current = null;
    };
  }, [tellNews]);

  useEffect(() => {
    if (visit === null) {
      return;
    }
    game.current?.enter(visit);
    return () => {
      game.current?.leave();
      setRoom(null);
    };
  }, [visit]);

  useEffect(() => {
    game.current?.apply(settings);
  }, [settings]);

  const lineup = room?.lineup ?? null;
  const isReady = isLoaded && lineup !== null;
  useEffect(() => {
    if (isReady && isEager.current) {
      isEager.current = false;
      game.current?.takeControl();
    }
  }, [isReady]);

  const isPaused = isReady && !isSteering;
  useEffect(() => {
    if (!isPaused) {
      return;
    }
    const goBack = (event: KeyboardEvent): void => {
      // It closes what lies over the pause first. Held down, it is still the press that has paused.
      const isTaken = event.defaultPrevented || event.repeat || document.querySelector("dialog[open]") !== null;
      if (event.key === BACK_KEY && !isTaken) {
        game.current?.takeControl();
      }
    };
    window.addEventListener("keydown", goBack);
    return () => {
      window.removeEventListener("keydown", goBack);
    };
  }, [isPaused]);

  const order = useCallback((wanted: RoomOrder) => {
    game.current?.order(wanted);
  }, []);

  return (
    <>
      <canvas ref={canvas} class="arena" />
      <div ref={nameTags} class="name-tags" />
      <div ref={crosshair} class="crosshair" hidden />
      <div ref={bombMark} class="bomb-mark" hidden />
      <div ref={gunMark} class="gun-mark" hidden />
      <div ref={loadingBar} class="loading-bar" role="progressbar" aria-label="Reloading" hidden />
      {isSteering && hud !== null && lineup !== null && (
        <Hud
          state={hud}
          news={news}
          desk={{
            settings,
            onSettingsChange,
            onChoose: (number) => {
              game.current?.deploy(number);
            },
            onRespawn: () => {
              game.current?.respawn();
            },
          }}
          teams={teamsOf(mapOf(lineup.map))}
          players={lineup.players}
          playerId={lineup.playerId}
          standings={standings}
        />
      )}
      <canvas ref={map} class="map" role="img" aria-label="Map" hidden />
      <div ref={pointer} class="pointer" hidden />
      <div ref={strikePicture} class="strike-picture" />
      {isSteering && !showsStatistics && (
        <Meters
          framesPerSecond={settings.showsFrameRate ? (report?.framesPerSecond ?? null) : null}
          ping={settings.showsPing ? (room?.latency ?? null) : null}
        />
      )}
      {showsStatistics && report !== null && <Statistics report={report} />}
      {visit !== null && room === null && <p class="panel joining">Joining {visit.code}…</p>}
      {visit !== null && room !== null && !isSteering && (
        <RoomScreen
          code={visit.code}
          room={room}
          settings={settings}
          isLoaded={isLoaded}
          order={order}
          onSettingsChange={onSettingsChange}
          onPlay={() => {
            game.current?.takeControl();
          }}
          onStart={() => {
            isEager.current = true;
            order({ order: OrderType.start });
          }}
          onOpenSettings={props.onOpenSettings}
          onLeave={props.onLeave}
        />
      )}
    </>
  );
}

type Unmounted<Surface> = { [Part in keyof Surface]: Surface[Part] | null };

/** Null until everything is on the page. */
function surfaceOf({ canvas, map, pointer, strikePicture, ...marks }: Unmounted<GameSurface>): GameSurface | null {
  const { nameTags, crosshair, gunMark, bombMark, loadingBar } = marks;
  if (canvas === null || map === null || nameTags === null || crosshair === null || strikePicture === null) {
    return null;
  }
  if (gunMark === null || bombMark === null || loadingBar === null || pointer === null) {
    return null;
  }
  return { canvas, map, pointer, strikePicture, nameTags, crosshair, gunMark, bombMark, loadingBar };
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
