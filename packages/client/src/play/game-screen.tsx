import { mapOf } from "@rookmarch/shared/maps/maps";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import { OrderType, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import { Mode } from "@rookmarch/shared/rules";
import type { Standings } from "@rookmarch/shared/standings";
import type { JSX } from "preact";
import { useCallback, useEffect, useRef, useState } from "preact/hooks";

import { Hud } from "../hud/hud.tsx";
import { useHudNews } from "../hud/hud-news.ts";
import type { HudState } from "../hud/hud-state.ts";
import { useAssets } from "../loading/assets.ts";
import { LoadingScreen } from "../loading/loading-screen.tsx";
import { PauseMenu } from "../pause/pause-menu.tsx";
import { AbsenceWatch } from "../room/absence.tsx";
import { MODE_NAMES } from "../room/plan-names.ts";
import { RoomScreen } from "../room/room-screen.tsx";
import type { Settings } from "../settings/settings.ts";
import { Battlefield } from "./battlefield.ts";
import { BuildingSite } from "./building-site.ts";
import { FIRST_MAP, Game, type GameEvents, type GameReport, type GameSurface, type Loading } from "./game.ts";
import type { RoomState, Visit } from "./match.ts";
import { Meters } from "./meters.tsx";

const STATISTICS_KEY = "F3";
const BACK_KEY = "Escape";
const FIRST_LOADING: Loading = { map: FIRST_MAP, share: 0 };
/** The share of the first loading that is fonts and pictures. The rest is the map. */
const ASSETS_SHARE = 0.2;

type GameScreenProps = {
  /** The room to play in, or null for only a view of the map. */
  visit: Visit | null;
  /** Something covers all of it. */
  isHidden: boolean;
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
  onOpenSettings: () => void;
  onLeave: () => void;
  /** The connection to the room was lost or refused. */
  onClosed: (closeCode: number, visit: Visit) => void;
  /** Nobody has touched the computer for a long time. */
  onAway: () => void;
  /** Everything is there that the first screens need. */
  onOpen: () => void;
};

/** The map with everything drawn over it that belongs to a room. */
export function GameScreen(props: GameScreenProps): JSX.Element {
  const { visit, isHidden, settings, onSettingsChange, onClosed, onOpen } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const nameTags = useRef<HTMLDivElement>(null);
  const crosshair = useRef<HTMLDivElement>(null);
  const gunMark = useRef<HTMLDivElement>(null);
  const bombMark = useRef<HTMLDivElement>(null);
  const reloadRing = useRef<HTMLDivElement>(null);
  const blood = useRef<HTMLCanvasElement>(null);
  const map = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<HTMLDivElement>(null);
  const strikePicture = useRef<HTMLDivElement>(null);
  const game = useRef<Game | null>(null);
  const firstSettings = useRef(settings);
  // The game lasts longer than any of these.
  const whenClosed = useRef((_closeCode: number): void => undefined);
  /** Whoever starts a match goes right into it. */
  const isEager = useRef(false);
  const [isSteering, setIsSteering] = useState(false);
  whenClosed.current = (closeCode) => {
    if (visit !== null) {
      onClosed(closeCode, { ...visit, isEager: isSteering });
    }
  };
  const [loading, setLoading] = useState<Loading | null>(FIRST_LOADING);
  const assets = useAssets();
  const [isOpen, setIsOpen] = useState(false);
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
      reloadRing: reloadRing.current,
      blood: blood.current,
      map: map.current,
      pointer: pointer.current,
      strikePicture: strikePicture.current,
    });
    if (surface === null) {
      return;
    }
    let running: Game | null = null;
    const events: GameEvents = {
      steeringChanged: setIsSteering,
      loadingChanged: setLoading,
      reported: setReport,
      roomChanged: setRoom,
      hudChanged: setHud,
      newsArrived: tellNews,
      standingsChanged: setStandings,
      closed: (closeCode) => {
        whenClosed.current(closeCode);
      },
    };
    const site = new BuildingSite(FIRST_MAP);
    void site.stage.then((stage) => {
      running = new Game(surface, new Battlefield(stage, site), firstSettings.current, events);
      game.current = running;
    });
    return () => {
      site.stop();
      running?.dispose();
      game.current = null;
    };
  }, [tellNews]);

  useEffect(() => {
    if (visit === null) {
      return;
    }
    isEager.current = visit.isEager;
    game.current?.enter(visit);
    return () => {
      game.current?.leave();
      setRoom(null);
    };
  }, [visit]);

  useEffect(() => {
    game.current?.apply(settings);
  }, [settings]);

  useEffect(() => {
    if (game.current !== null) {
      game.current.isHidden = isHidden;
    }
  }, [isHidden]);

  const hasAll = loading === null && assets === 1;
  useEffect(() => {
    if (hasAll) {
      setIsOpen(true);
      onOpen();
    }
  }, [hasAll, onOpen]);

  const lineup = room?.lineup ?? null;
  const isReady = loading === null && lineup !== null;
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

  const isShared = room !== null && isOpenToStrangers(room.plan);

  const order = useCallback((wanted: RoomOrder) => {
    game.current?.order(wanted);
  }, []);

  return (
    <>
      <canvas ref={canvas} class="arena" />
      <canvas ref={blood} class="blood" hidden />
      <div ref={nameTags} class="name-tags" />
      <div ref={crosshair} class="crosshair" hidden />
      <div ref={bombMark} class="bomb-mark" hidden />
      <div ref={gunMark} class="gun-mark" hidden />
      <div ref={reloadRing} class="reload-ring" role="progressbar" aria-label="Reloading" hidden />
      <canvas ref={map} class="map" role="img" aria-label="Map" hidden />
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
            onChoosePoint: (point) => {
              game.current?.comeInAt(point);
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
      <div ref={pointer} class="pointer" hidden />
      <div ref={strikePicture} class="strike-picture" />
      {isSteering && !showsStatistics && (
        <Meters
          framesPerSecond={settings.showsFrameRate ? (report?.framesPerSecond ?? null) : null}
          ping={settings.showsPing ? (room?.latency ?? null) : null}
        />
      )}
      {showsStatistics && report !== null && <Statistics report={report} />}
      {visit !== null && !isSteering && (
        <RoomOverlay
          {...{ room, hud, standings, settings, order, onSettingsChange }}
          code={visit.code}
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
      {isShared && <AbsenceWatch onAway={props.onAway} />}
      <Waiting isOpen={isOpen} assets={assets} loading={loading} room={room} />
    </>
  );
}

type RoomOverlayProps = Omit<Parameters<typeof PauseMenu>[0], "room" | "lineup"> & {
  room: RoomState | null;
  onStart: () => void;
};

/** What lies over the picture while the mouse is free: the lobby before a match, and the menu during one. */
function RoomOverlay({ room, onStart, ...props }: RoomOverlayProps): JSX.Element {
  if (room?.plan.isPlaying === false) {
    return <RoomScreen {...props} room={room} onStart={onStart} />;
  }
  // The server has not said yet who and where the player is.
  return room === null || room.lineup === null ? (
    <p class="panel joining">Joining {props.code}…</p>
  ) : (
    <PauseMenu {...props} room={room} lineup={room.lineup} />
  );
}

/** Whether somebody else could have the place of whoever does nothing with it. No quick match leads to football. */
function isOpenToStrangers({ hostId, isPlaying, settings }: RoomState["plan"]): boolean {
  return hostId === null || (isPlaying && settings.isOpen && settings.mode !== Mode.football);
}

type WaitingProps = { isOpen: boolean; assets: number; loading: Loading | null; room: RoomState | null };

/** What is shown until the game can begin, and until the map of a match is there. In a lobby nobody has to wait. */
function Waiting({ isOpen, assets, loading, room }: WaitingProps): JSX.Element | null {
  if (!isOpen) {
    const share = ASSETS_SHARE * assets + (1 - ASSETS_SHARE) * (loading?.share ?? 1);
    return <LoadingScreen title="Rookmarch" about={null} share={share} />;
  }
  if (loading === null || room?.plan.isPlaying !== true) {
    return null;
  }
  return (
    <LoadingScreen title={mapOf(loading.map).name} about={MODE_NAMES[room.plan.settings.mode]} share={loading.share} />
  );
}

type Unmounted<Surface> = { [Part in keyof Surface]: Surface[Part] | null };

/** Null until everything is on the page. */
function surfaceOf({
  canvas,
  blood,
  map,
  pointer,
  strikePicture,
  ...marks
}: Unmounted<GameSurface>): GameSurface | null {
  const { nameTags, crosshair, gunMark, bombMark, reloadRing } = marks;
  if (canvas === null || map === null || nameTags === null || crosshair === null || strikePicture === null) {
    return null;
  }
  if (blood === null || gunMark === null || bombMark === null || reloadRing === null || pointer === null) {
    return null;
  }
  return { canvas, blood, map, pointer, strikePicture, nameTags, crosshair, gunMark, bombMark, reloadRing };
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
