import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { type Bullet, isSteady, spreadOf } from "@rookmarch/shared/combat/bullet";
import type { LoadoutSet } from "@rookmarch/shared/combat/loadouts";
import { fullHealth, heldWeapon, RAISE_TICKS, shownWeapon } from "@rookmarch/shared/combat/soldier";
import type { Medal, Title } from "@rookmarch/shared/honours";
import { Condition } from "@rookmarch/shared/last-stand/conditions";
import { type Finds, NO_FINDS } from "@rookmarch/shared/last-stand/finds";
import { positionOn } from "@rookmarch/shared/last-stand/positions";
import { StandPhase, type StandState } from "@rookmarch/shared/last-stand/stand-state";
import { Climate, MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import { firstObstacle } from "@rookmarch/shared/maps/landscape";
import { groundedAt, isAtBase, zoneSites } from "@rookmarch/shared/maps/stage";
import { directionOf, shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import { isSwimming } from "@rookmarch/shared/movement/swimming";
import { Drink, hasDrink, NO_DRINKS } from "@rookmarch/shared/night/drinks";
import { EngineStatus } from "@rookmarch/shared/night/engines";
import { type Gift, NightPhase, type NightState, type Survivor, UNPOLISHED } from "@rookmarch/shared/night/night-state";
import { isDark, Omen } from "@rookmarch/shared/night/omens";
import { actOf, firstWaveOf } from "@rookmarch/shared/night/waves";
import { isBoss } from "@rookmarch/shared/night/zombie-kinds";
import type { PlanePose, TankPose } from "@rookmarch/shared/protocol/poses";
import type { RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import {
  DEAD_OF_THE_NIGHT,
  HitPart,
  KillMeans,
  type KillNews,
  type StrikeNews,
  type WreckNews,
} from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Standings } from "@rookmarch/shared/standings";
import { Team } from "@rookmarch/shared/team";
import type { Actor, Ride } from "@rookmarch/shared/vehicles/actor";
import { isBeyondBorder } from "@rookmarch/shared/vehicles/airspace";
import { bombStrike } from "@rookmarch/shared/vehicles/bombing";
import { GUN_TRAITS, gunLook } from "@rookmarch/shared/vehicles/fixed-gun";
import type { PlaneState } from "@rookmarch/shared/vehicles/plane";
import { Seat, VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { holderOf, isInZone, ZONE_LETTERS, type ZoneState } from "@rookmarch/shared/zones";

import type { Surroundings } from "../audio/ambience.ts";
import { NightSound } from "../audio/night-voices.ts";
import { Sounds } from "../audio/sounds.ts";
import { Controls, Lamp } from "../controls/controls.ts";
import { Pointer } from "../controls/pointer.ts";
import { praising } from "../honours/cues.ts";
import { Praises, weightOf } from "../honours/praises.ts";
import { type Capture, type HudNews, HudNewsKind, type KillParty } from "../hud/hud-news.ts";
import {
  fullReloadTicks,
  type HudFlight,
  type HudState,
  hasTrigger,
  hudFlight,
  hudGear,
  hudPosture,
  hudVehicle,
  hudWeapon,
  secondsLeft,
  weaponOf,
} from "../hud/hud-state.ts";
import { type HudNight, hudNight } from "../hud/night-hud-state.ts";
import { ENCORE_HERALD, FUSE_HERALD, OMEN_HERALDS } from "../hud/night-words.ts";
import { choiceOf, findOf, type HudStand, hudStand } from "../hud/stand-hud-state.ts";
import { STRONGHOLDS } from "../hud/stronghold-looks.ts";
import { swapHint } from "../hud/swap-hint.ts";
import { boardingHint } from "../hud/vehicle-names.ts";
import { hudZones } from "../hud/zone-hud-state.ts";
import { Builder, NO_SITE, type Site } from "../last-stand/builder.ts";
import { StandPath } from "../last-stand/stand-path.ts";
import { StandScene, shellingOver, shownDevices, shownDrop } from "../last-stand/stand-scene.ts";
import { cacheSigns, roadSigns, withCalls } from "../last-stand/stand-signs.ts";
import { chosenLoadouts } from "../loadouts/slots.ts";
import { BattleMap, MapMode } from "../map/battle-map.ts";
import { type NetworkConditions, networkConditions } from "../network/simulated-network.ts";
import { BattleNight } from "../night/battle-night.ts";
import { type Bearers, beamsOf, cockpitLamp, planeMarkers, spillOf } from "../night/beams.ts";
import { rememberAct } from "../night/furthest-act.ts";
import { NightScene, type Stir } from "../night/night-scene.ts";
import { type HudStore, Shopper } from "../night/shopper.ts";
import { chunksAround, chunksShowing } from "../scene/chunks/stale-chunks.ts";
import type { Flight } from "../scene/cockpits/flight-readings.ts";
import type { ShownSoldier } from "../scene/soldiers/soldiers-view.ts";
import type { PictureArea } from "../scene/tanks/strike-view.ts";
import { Countdown } from "../scene/weapons/countdown.ts";
import type { Handling } from "../scene/weapons/held-weapon.ts";
import { reloadOf } from "../scene/weapons/reloads.ts";
import { type Darkness, type ShownFallen, type ShownNight, type Viewpoint, WorldView } from "../scene/world-view.ts";
import type { ShownZone } from "../scene/zones/zones-view.ts";
import type { Settings } from "../settings/settings.ts";
import { Aftermath } from "./aftermath.ts";
import type { Battlefield } from "./battlefield.ts";
import { Beacons, beaconSigns, pointedAt } from "./beacons.ts";
import { Blood } from "./blood.ts";
import {
  doorSigns,
  droppedSigns,
  engineSigns,
  friendsNames,
  impostorNames,
  marksOnEnemies,
  shownDriver,
  shownGuns,
  shownSelf,
  shownSoldiers,
  shownTanks,
  storeSigns,
  supplySigns,
  type Tagged,
  type Viewer,
  withinSight,
} from "./cast.ts";
import { PilotHead } from "./cockpit-sight.ts";
import { Crosshair } from "./crosshair.ts";
import { Deployment, type Depot } from "./deployment.ts";
import { along, type Look } from "./follow-view.ts";
import { Footfalls } from "./footfalls.ts";
import { FrameMeter, type FrameReport } from "./frame-meter.ts";
import { HeadMotion } from "./head-motion.ts";
import { Heart } from "./heart.ts";
import { KICKS } from "./kicks.ts";
import { LastVehicle } from "./last-vehicle.ts";
import type { LocalPlayer } from "./local-player.ts";
import { Mark } from "./mark.ts";
import { Match, type RoomState, type Visit } from "./match.ts";
import { type NameTag, NameTags, TagLook } from "./name-tags.ts";
import { noseMark } from "./plane-sight.ts";
import { ReloadRing } from "./reload-ring.ts";
import { Ripples } from "./ripples.ts";
import { NOTHING_SHOWN, riddenBy, type Scenery } from "./scenery.ts";
import { seatViewpoint } from "./seat-view.ts";
import { aboveTank, type Hearing, Spectacle } from "./spectacle.ts";
import { aimFrom, driverViewpoint, gunMark } from "./tank-sight.ts";
import { ZoneScene, zoneSigns } from "./zone-scene.ts";

/** When the breech of a mounted gun is heard while it is loaded, and the clip of a Garand, in shares of the time. */
const MOUNTED_CLICKS = [0.06, 0.55, 0.62, 0.93] as const;
const PING_AFTER = 0.06;

export type GameReport = FrameReport & {
  /** Null while nobody plays. */
  player: { place: Position; corrections: number; replacedChunks: number } | null;
};

/** The map that is on its way, and how much of the work is done, from 0 to 1. */
export type Loading = { map: MapId; share: number };

export type GameEvents = {
  /** The mouse steers the player, or it is free again. */
  steeringChanged: (isSteering: boolean) => void;
  /** Null once the map is there to be played on. */
  loadingChanged: (loading: Loading | null) => void;
  /** Called twice a second. */
  reported: (report: GameReport) => void;
  roomChanged: (room: RoomState) => void;
  /** Null while nobody plays. */
  hudChanged: (state: HudState | null) => void;
  newsArrived: (news: HudNews) => void;
  /** Null once the player has left. */
  standingsChanged: (standings: Standings | null) => void;
  /** The connection to the room ended without `leave`. */
  closed: (closeCode: number) => void;
};

/**
 * What the game draws to: the scene, and over it the names, how far a shot may stray, where a vehicle's guns and
 * bombs would strike, the map, and the pointer to choose with.
 */
export type GameSurface = {
  canvas: HTMLCanvasElement;
  nameTags: HTMLElement;
  crosshair: HTMLElement;
  gunMark: HTMLElement;
  bombMark: HTMLElement;
  reloadRing: HTMLElement;
  blood: HTMLCanvasElement;
  map: HTMLCanvasElement;
  pointer: HTMLElement;
  /** The inside of a tank is drawn where this is. */
  strikePicture: HTMLElement;
};

/** Shown until the player enters a room, which may be on another map. */
export const FIRST_MAP = MapId.mortain;
/** The share of the work that is done once a map is built and only has to be drawn. */
const BUILT_SHARE = 0.4;
/** Progress is told in so many steps. */
const SHARE_STEPS = 50;
const FLIGHT = { middle: [256, 160], radius: 62, height: 42, secondsAround: 150, pitch: -0.36 } as const;

/** How hard the ground shakes when something comes down on it that is as large as a man. */
function isTorch(lamp: Lamp): boolean {
  return lamp === Lamp.torch || lamp === Lamp.nightTorch;
}

/** What is heard as the night does something to everybody. */
const OMEN_SOUNDS: Readonly<Record<Omen, NightSound | null>> = {
  [Omen.none]: null,
  [Omen.darkness]: NightSound.fuse,
  [Omen.falseDawn]: NightSound.cockcrow,
  [Omen.highNote]: null,
  [Omen.spades]: NightSound.card,
  [Omen.clubs]: NightSound.card,
  [Omen.hearts]: NightSound.card,
  [Omen.diamonds]: NightSound.card,
};
const QUAKE_POWER = 3.5;

/** By which side of the picture they are out of sight at, from the left to the right. */
const EDGE_LOOKS = {
  [TagLook.person]: { [-1]: TagLook.personToTheLeft, [0]: TagLook.person, [1]: TagLook.personToTheRight },
  [TagLook.calling]: { [-1]: TagLook.callingToTheLeft, [0]: TagLook.calling, [1]: TagLook.callingToTheRight },
  [TagLook.beacon]: { [-1]: TagLook.beaconToTheLeft, [0]: TagLook.beacon, [1]: TagLook.beaconToTheRight },
} as const;

/** The keys that take something also vote. Who presses one twice must not vote with it by mistake, in milliseconds. */
const VOTE_PAUSE = 700;

/** By day nobody sells anything. */
const NOTHING_DRAWN = { drawCalls: 0, triangles: 0 } as const;
const NO_COUNTERS = { stores: [], doors: [], engines: [] } as const;

/** Faster than anyone walks. */
const SPRINT_METRES_PER_SECOND = 5;
/** Steps are not heard from further away than this. */
const STEPS_METRES = 32;
/** How long it takes until fog is as thick as it gets. */
const FOG_SECONDS = 12;
/** What is this near to a wall does not stand behind it. */
const TOUCHING_METRES = 0.9;
/** A roof is looked for this far over the eyes. */
const ROOF_METRES = 9;
/** How hard the wind blows near the ground, in metres per second. */
const WEATHER = { mild: 5, cold: 13 } as const;

/** How far apart the lines are for the guns of a vehicle, in radians. */
const MOUNTED_SPREAD = 0.008;

/** A pilot is warned so long before they would hit something. */
const PULL_UP_SECONDS = 1.7;
/** This share of the way to where their aircraft points a pilot is turned each second while it turns back. */
const TURNING_BACK = 2.5;

/** Runs on a surface from construction until `dispose`. Circles above the map while nobody plays. */
export class Game {
  readonly #battlefield: Battlefield;
  readonly #view: WorldView;
  readonly #nameTags: NameTags;
  readonly #crosshair: Crosshair;
  readonly #gunMark: Mark;
  readonly #bombMark: Mark;
  readonly #reloadRing: ReloadRing;
  readonly #blood: Blood;
  readonly #heart = new Heart();
  readonly #ripples = new Ripples();
  readonly #footfalls: Footfalls;
  readonly #strikePicture: HTMLElement;
  /** How far the weapon that the player fires is loaded. */
  readonly #loading = new Countdown();
  #loaded: number | null = null;
  /** Whether the graphics card is ready for all there is. */
  #isWarm = false;
  /** Whether something else covers the whole picture, which then need not be drawn. */
  isHidden = false;
  /** What was last said about the map that is on its way. */
  #told: Loading | null = null;
  readonly #controls: Controls;
  readonly #pointer: Pointer;
  readonly #events: GameEvents;
  readonly #meter = new FrameMeter();
  readonly #conditions: NetworkConditions | null;
  readonly #spectacle: Spectacle;
  /** Browsers allow sound only once the player has clicked. */
  #sounds: Sounds | null = null;
  #volume: number;
  #match: Match | null = null;
  /** Null until the first word of a night. */
  #night: NightScene | null = null;
  /** Null until the first word of a last stand. */
  #stand: StandScene | null = null;
  /** How thick the fog of a last stand is, from 0 to 1. */
  #fog = 0;
  /** What shines in a battle by night, null by day. */
  #battleNight: BattleNight | null = null;
  /** Where something can be set up in a last stand. */
  #shopper = new Shopper(NO_COUNTERS);
  readonly #builder = new Builder();
  #site: Site = NO_SITE;
  readonly #zoneScene = new ZoneScene();
  readonly #beacons = new Beacons();
  /** Those of a match that is about them, as the last frame showed them. */
  #zones: readonly ShownZone[] = [];
  /** All that the player has earned in this match. */
  #medals: Medal[] = [];
  /** The store in front of the player. */
  #store: HudStore | null = null;
  /** The match as the last frame showed it. */
  #shown: Scenery = NOTHING_SHOWN;
  readonly #lastVehicle = new LastVehicle();
  readonly #map: BattleMap;
  /** Where people have been in this stand. */
  #path = new StandPath();
  readonly #deployment = new Deployment();
  readonly #aftermath = new Aftermath();
  readonly #head = new HeadMotion();
  readonly #pilotHead = new PilotHead();
  /** Pilots look out of their cockpit, and not at their aircraft from behind. */
  #prefersCockpit = false;
  /** Before this the number keys do not choose where to go. */
  #votesFrom = 0;
  /** What everyone is known for, by their ids. */
  readonly #praises = new Praises();
  readonly #titles = new Map<number, Title>();
  /** The player has the whole map before them. */
  #isMapOpen = false;
  /** The aircraft or the gun that the player had a frame ago. */
  #station = "";
  #hud = "";
  #loadouts: LoadoutSet;
  /** The player has said since they died that they want to come back. */
  #hasAsked = false;
  #lastFrameAt = performance.now();
  #nextFrame: number;

  constructor(surface: GameSurface, battlefield: Battlefield, settings: Settings, events: GameEvents) {
    const { canvas } = surface;
    this.#battlefield = battlefield;
    this.#events = events;
    this.#loadouts = chosenLoadouts(settings);
    this.#volume = settings.volume;
    this.#conditions = networkConditions(location.search);
    this.#view = new WorldView(canvas, this.#battlefield.stage, settings);
    this.#footfalls = new Footfalls(this.#world);
    this.#spectacle = new Spectacle(this.#world, this.#view, (chunks) => {
      this.#spoil(chunks);
    });
    this.#nameTags = new NameTags(surface.nameTags);
    this.#crosshair = new Crosshair(surface.crosshair);
    this.#gunMark = new Mark(surface.gunMark);
    this.#bombMark = new Mark(surface.bombMark);
    this.#reloadRing = new ReloadRing(surface.reloadRing);
    this.#blood = new Blood(surface.blood);
    this.#strikePicture = surface.strikePicture;
    this.#map = new BattleMap(surface.map, this.#world);
    this.#pointer = new Pointer(surface.pointer);
    this.#controls = new Controls({ canvas, pointer: this.#pointer }, settings, events.steeringChanged);
    this.#nextFrame = requestAnimationFrame(this.#frame);
    void this.#warmUp();
    void this.#drawMap();
  }

  get #world(): VoxelWorld {
    return this.#battlefield.world;
  }

  /** Whether this is about the dead and not about another team. */
  get #isAgainstTheDead(): boolean {
    return this.#match?.isAgainstTheDead === true;
  }

  async #warmUp(): Promise<void> {
    await this.#view.warmUp();
    this.#isWarm = true;
  }

  async #drawMap(): Promise<void> {
    this.#map.forget();
    this.#map.unfold(await this.#battlefield.paper);
  }

  /** Says how far the map is, whenever that has changed enough to be seen. */
  #tellLoading(): void {
    const loading = this.#loadingNow();
    if (loading?.map !== this.#told?.map || loading?.share !== this.#told?.share) {
      this.#told = loading;
      this.#events.loadingChanged(loading);
    }
  }

  #loadingNow(): Loading | null {
    const { awaited, map } = this.#battlefield;
    if (awaited !== null) {
      return { map: awaited, share: 0 };
    }
    const { shownShare } = this.#view;
    if (this.#isWarm && this.#map.isDrawn && shownShare === 1) {
      return null;
    }
    const share = BUILT_SHARE + (1 - BUILT_SHARE) * shownShare;
    return { map: map.id, share: Math.floor(share * SHARE_STEPS) / SHARE_STEPS };
  }

  apply(settings: Settings): void {
    const { volume } = settings;
    const loadouts = chosenLoadouts(settings);
    this.#volume = volume;
    this.#sounds?.setVolume(volume);
    this.#view.setQuality(settings);
    this.#controls.apply(settings);
    if (loadouts !== this.#loadouts) {
      this.#loadouts = loadouts;
      this.#match?.choose(loadouts);
    }
  }

  /** Joins the match in a room. */
  enter(visit: Visit): void {
    this.#hasAsked = false;
    this.#match = new Match(
      this.#world,
      { code: visit.code, name: visit.name, loadouts: this.#loadouts },
      this.#conditions,
      {
        roomChanged: this.#events.roomChanged,
        standingsChanged: (standings) => {
          this.#tellTitles(standings);
          this.#events.standingsChanged(standings);
        },
        closed: this.#events.closed,
        mapEntered: async (map, hour) => {
          const { id: former } = this.#battlefield.map;
          const arrival = this.#battlefield.enter(map, this.#view);
          this.#tellLoading();
          await arrival;
          if (map !== former) {
            void this.#drawMap();
          }
          this.#battleNight = hour === Hour.night ? new BattleNight(this.#battlefield.stage) : null;
        },
        gathered: () => {
          this.#forget();
        },
        nightChanged: (state, before) => {
          this.#beginNight();
          this.#tellNight(state, before);
        },
        standChanged: (state, before) => {
          this.#path.note(state);
          this.#beginStand(state);
          this.#tellStand(state, before);
        },
        zonesChanged: (zones, before) => {
          const flags = ZONE_LETTERS.map((name) => ({ name, stronghold: null }));
          this.#tellFlags(zones, before, flags);
        },
        strongholdsChanged: (strongholds, before) => {
          const flags = this.#battlefield.map.strongholds.map(({ kind }) => {
            return { name: STRONGHOLDS[kind].name, stronghold: kind };
          });
          this.#tellFlags(strongholds, before, flags);
        },
        restarted: () => {
          this.#night?.forget();
          this.#stand = null;
          this.#fog = 0;
          this.#zoneScene.forget();
          this.#beacons.forget();
          this.#deployment.reset();
          this.#titles.clear();
          this.#praises.forget();
          this.#medals = [];
        },
        pointedOut: (beacon) => {
          this.#beacons.hear(beacon, performance.now());
          this.#sounds?.beacon();
        },
        nextMapKnown: (map) => {
          this.#battlefield.expect(map, this.#view);
        },
        spawned: (yaw) => {
          this.#hasAsked = false;
          this.#deployment.forget();
          this.#aftermath.forget();
          this.#isMapOpen = false;
          this.#controls.face(yaw, 0);
        },
        fired: (shooterId, bullets) => {
          this.#showShot(shooterId, bullets);
        },
        hit: (news) => {
          this.#sounds?.hit(news.part === HitPart.head);
          if (news.isKill) {
            this.#sounds?.kill();
          }
          this.#events.newsArrived({ kind: HudNewsKind.hit, ...news });
        },
        hurt: (from) => {
          this.#sounds?.hurt();
          this.#events.newsArrived({ kind: HudNewsKind.hurt, angle: this.#angleTo(from) });
        },
        killed: (news) => {
          this.#tellKill(news);
        },
        wrecked: (news) => {
          this.#tellWreck(news);
        },
        burst: (ending) => {
          this.#spectacle.burst(ending, this.#hearing());
        },
        crushed: (breach) => {
          this.#spectacle.crush(breach, this.#hearing());
        },
        restored: (blocks) => {
          this.#spoil(chunksShowing(blocks));
        },
        struck: (news) => {
          this.#tellStrike(news);
        },
        honoured: (medals) => {
          this.#medals.push(...medals);
          this.#praises.add(
            medals.map((medal) => ({ medal })),
            performance.now(),
          );
        },
        built: (blocks) => {
          this.#spectacle.build(blocks, this.#hearing());
        },
        chunksReplaced: (chunks) => {
          this.#spoil(chunksAround(chunks));
        },
      },
    );
  }

  leave(): void {
    this.#battlefield.stayHere();
    this.#match?.leave();
    this.#match = null;
    this.#battleNight = null;
    this.#forget();
  }

  /** Asks for a change to the room. */
  order(order: RoomOrder): void {
    this.#match?.order(order);
  }

  /** Chooses what to go into battle in, by its number in the list. */
  deploy(number: number): void {
    const isInBattle = this.#match?.isWaiting === false;
    if (this.#deployment.choose(number) && isInBattle && this.#deployment.isOnFoot) {
      this.#isMapOpen = false;
    }
  }

  /** Chooses where to come in, by the number of the place. */
  comeInAt(point: number): void {
    this.#deployment.chooseAt(point);
  }

  /** Lets the player come in who has seen enough of the map. At night they come once the wave is over. */
  respawn(): void {
    this.#hasAsked = true;
    this.#match?.respawn();
  }

  /** Shows these chunks as they are now. */
  #spoil(chunks: ReadonlySet<number>): void {
    this.#view.spoil(chunks);
    this.#map.spoil(chunks);
  }

  /** Leaves nothing of a match on the screen. */
  #forget(): void {
    this.#path = new StandPath();
    this.#controls.letGo();
    this.#night = null;
    this.#stand = null;
    this.#fog = 0;
    this.#shopper = new Shopper(NO_COUNTERS);
    this.#shown = NOTHING_SHOWN;
    this.#zoneScene.forget();
    this.#beacons.forget();
    this.#deployment.reset();
    this.#aftermath.forget();
    this.#titles.clear();
    this.#praises.forget();
    this.#medals = [];
    this.#view.hideStrike();
    this.#isMapOpen = false;
    this.#events.newsArrived({ kind: HudNewsKind.left });
    this.#events.standingsChanged(null);
  }

  /** Lets the mouse and keyboard steer. */
  takeControl(): void {
    this.#sounds ??= new Sounds();
    this.#sounds.walls = (from, to): boolean => isWalledOff(this.#world, from, to);
    this.#sounds.setVolume(this.#volume);
    // Whoever took too long to come is on foot by now, and still where the vehicles are.
    this.#isMapOpen ||= this.#isAtBase();
    this.#controls.steer();
    void this.#sounds.start();
  }

  dispose(): void {
    cancelAnimationFrame(this.#nextFrame);
    this.leave();
    this.#battlefield.dispose();
    this.#controls.dispose();
    this.#view.dispose();
    this.#map.dispose();
    void this.#sounds?.dispose();
  }

  readonly #frame = (now: number): void => {
    this.#nextFrame = requestAnimationFrame(this.#frame);
    const seconds = (now - this.#lastFrameAt) / 1000;
    this.#lastFrameAt = now;
    this.#takeUp();
    this.#play(now, seconds);
    this.#build(now, seconds);
    this.#shown = this.#match?.shownAt(now) ?? NOTHING_SHOWN;
    this.#board();
    this.#remember(now, seconds);
    const cockpit = this.#cockpit(now, seconds);
    const viewpoint = this.#viewpoint(now, cockpit);
    const roster = this.#match?.roster ?? new Map();
    const viewer = { id: this.#match?.playerId ?? -1, team: this.#match?.team ?? Team.allies, look: this.#look };
    const springs = this.#view.tankSprings;
    springs.advance(this.#shown.tanks, seconds);
    const cast = shownSoldiers(this.#shown, roster, { springs, areWeaponsDropped: !this.#isAgainstTheDead });
    const soldiers = [...cast, ...this.#ownDriver(viewer)];
    this.#sounds?.listenFrom(viewpoint.eyes, viewpoint.yaw);
    this.#spectacle.advance(seconds, this.#shown, viewpoint, this.#hearing());
    const night = this.#showNight(now, seconds, viewpoint);
    const fallen = this.#showFallen(now, seconds, viewpoint);
    const drop = this.#shownDrop(now, viewpoint.eyes);
    const stand = this.#match?.stand ?? null;
    const isUnder = this.#isUnderWater(viewpoint.eyes);
    this.#sounds?.submerge(isUnder);
    this.#ripple(viewer, seconds);
    this.#listen(viewer, viewpoint.eyes, seconds);
    const zones = this.#shownZones(seconds);
    this.#zones = zones;
    const cost = this.isHidden
      ? NOTHING_DRAWN
      : this.#view.draw({
          viewpoint: this.#spectacle.tremor.shaken(viewpoint),
          isUnderWater: isUnder,
          soldiers,
          self: this.#ownShadow(viewer),
          tanks: shownTanks(this.#shown, viewer, this.#tankInSight()),
          planes: this.#shown.planes,
          guns: shownGuns(this.#shown, viewer),
          crates: [...this.#shown.crates, ...(drop === null ? [] : [drop.crate])],
          devices: stand === null ? [] : shownDevices(stand),
          draft: this.#site.draft,
          droppedWeapons: this.#match?.droppedWeapons ?? [],
          zones,
          smoke: this.#spectacle.smoke,
          bullets: [...this.#spectacle.streaks(), ...(this.#night?.streaks() ?? [])],
          weapon: this.#handling(),
          cockpit,
          night,
          fallen,
          darkness: this.#darkness(now, seconds, { viewpoint, cockpit }),
          strikeArea: this.#view.showsStrike ? this.#strikeArea() : null,
          seconds,
        });
    this.#tellLoading();
    this.#controls.zoom = this.#view.zoom;
    this.#nameTags.show(
      [
        ...this.#names(soldiers, viewpoint.eyes),
        ...marksOnEnemies(this.#shown),
        ...this.#signs(viewpoint.eyes, now),
      ].flatMap((tagged) => {
        return this.#inPicture(tagged);
      }),
    );
    this.#showMarks(cockpit !== null);
    this.#bleed(seconds);
    this.#shop(now);
    this.#deploy(now);
    this.#showMap(now, seconds, viewpoint.eyes);
    this.#pointOut(viewpoint);
    this.#praise(now);
    this.#showHud(now);
    const report = this.#meter.count(now, cost);
    if (report !== null) {
      this.#events.reported({ ...report, player: this.#playerReport() });
    }
  };

  /** Where a tag is in the picture. That of a person or a beacon that is out of sight stays at the edge. */
  #inPicture({ place, ...tagged }: Tagged): NameTag[] {
    if (tagged.look === TagLook.person || tagged.look === TagLook.calling || tagged.look === TagLook.beacon) {
      const { side, ...at } = this.#view.towards(place);
      return [{ ...tagged, place: at, look: EDGE_LOOKS[tagged.look][side] }];
    }
    const at = this.#view.inPicture(place);
    return at === null ? [] : [{ ...tagged, place: at }];
  }

  /** Lets the player at this computer play for as long as the last frame was shown. */
  #play(now: number, seconds: number): void {
    const wasReloading = this.#isReloading();
    this.#controls.settle(seconds);
    this.#controls.lamp = this.#lampAtHand();
    const ride = this.#ride;
    if (ride?.seat === Seat.pilot) {
      this.#steer(ride.plane, seconds);
    }
    if (ride?.seat === Seat.gun) {
      const { yaw, pitch } = gunLook(ride, this.#look);
      this.#controls.hold(yaw, pitch);
    }
    if (this.#match?.advance(now, seconds, this.#input()) === true) {
      this.#controls.taken();
    }
    const actor = this.#match?.player?.actor;
    // The server may put right how long it still takes, which is no new start.
    const isNew = actor !== undefined && weaponOf(actor).state.reloadTicks > fullReloadTicks(actor) / 2;
    if (!wasReloading && isNew) {
      this.#hearReload(actor);
    }
    if (actor !== undefined) {
      this.#head.advance(actor.soldier, { yaw: this.#controls.yaw, isAiming: this.#controls.read().aim }, seconds);
    }
    const reloadTicks = actor?.soldier.isAlive === true ? weaponOf(actor).state.reloadTicks : 0;
    this.#loaded = this.#loading.advance(reloadTicks, seconds, actor === undefined ? null : fullReloadTicks(actor));
  }

  #hearReload(actor: Actor): void {
    const { state, weapon } = weaponOf(actor);
    const seconds = state.reloadTicks / TICKS_PER_SECOND;
    const clicks = actor.ride === null ? reloadOf(heldWeapon(actor.soldier.arms)).clicks : MOUNTED_CLICKS;
    this.#sounds?.reload(weapon, seconds, clicks);
    if (weapon === Weapon.garand) {
      this.#sounds?.ping(seconds * PING_AFTER);
    }
  }

  /** Turns a pilot's view with their aircraft while it turns back by itself. */
  #steer(plane: PlaneState, seconds: number): void {
    if (isBeyondBorder(plane.place)) {
      this.#controls.yaw += shortestTurn(this.#controls.yaw, plane.yaw) * Math.min(1, seconds * TURNING_BACK);
    }
  }

  /** What the player asks for. At the wheel, that is where the gun must point and not where they look. */
  #input(): PlayerInput {
    const soldier = this.#walkingPlayer()?.soldier;
    if (soldier === undefined || soldier.isDown || isSwimming(soldier.body)) {
      this.#controls.getUp();
    }
    const input = this.#controls.read();
    const player = this.#match?.player ?? null;
    const tank = this.#ownTank();
    if (tank === null || player?.actor.ride?.seat !== Seat.driver) {
      return input;
    }
    const viewpoint = driverViewpoint(this.#world, tank, this.#look, input.aim);
    return { ...input, ...aimFrom(this.#world, this.#shown, tank.driverId ?? -1, { tank, viewpoint }) };
  }

  get #look(): Look {
    return { yaw: this.#controls.yaw, pitch: this.#controls.pitch };
  }

  get #ride(): Ride | null {
    return this.#match?.player?.actor.ride ?? null;
  }

  /** The tank that the player sits in, as it is shown. */
  #ownTank(): TankPose | null {
    const ride = this.#ride;
    return ride?.seat === Seat.driver || ride?.seat === Seat.gunner
      ? (this.#shown.tanks.find(({ id }) => id === ride.tankId) ?? null)
      : null;
  }

  /** The aircraft that the player flies, as it is shown. */
  #ownPlane(): PlanePose | null {
    const ride = this.#ride;
    return ride?.seat === Seat.pilot ? (this.#shown.planes.find(({ id }) => id === ride.planeId) ?? null) : null;
  }

  /** Where the player is, in a vehicle or on foot. */
  #ownPlace(): Position | null {
    return (this.#ownTank() ?? this.#ownPlane())?.place ?? this.#match?.player?.soldier.body.feet ?? null;
  }

  /**
   * Lets a new pilot look where their aircraft flies, or it would turn away at once, and whoever steps up
   * to a gun that turns only so far look where that points.
   */
  #board(): void {
    const ride = this.#ride;
    const plane = this.#ownPlane();
    let station = "";
    if (ride?.seat === Seat.pilot && plane !== null) {
      station = `aircraft ${ride.planeId}`;
      this.#faceOnce(station, plane.yaw);
    }
    if (ride?.seat === Seat.gun && GUN_TRAITS[ride.kind].arc !== null) {
      station = `gun ${ride.gunId}`;
      this.#faceOnce(station, ride.yaw);
    }
    this.#station = station;
  }

  #faceOnce(station: string, yaw: number): void {
    if (station !== this.#station) {
      this.#controls.face(yaw, 0);
    }
  }

  #hearing(): Hearing {
    return { sounds: this.#sounds, ears: this.#ownPlace() ?? [0, 0, 0], selfId: this.#match?.playerId ?? -1 };
  }

  #isReloading(): boolean {
    const actor = this.#match?.player?.actor;
    return actor !== undefined && weaponOf(actor).state.reloadTicks > 0;
  }

  /** The player at this computer while they are alive and on foot. */
  #walkingPlayer(): LocalPlayer | null {
    const player = this.#match?.player ?? null;
    return player?.soldier.isAlive === true && player.actor.ride === null ? player : null;
  }

  /** The player at the wheel of a car, whom they see from behind. */
  #ownDriver({ id, team }: Viewer): ShownSoldier[] {
    const tank = this.#ride?.seat === Seat.driver ? this.#ownTank() : null;
    if (tank === null || this.#controls.read().aim) {
      return [];
    }
    const driver = shownDriver(id, tank, team, this.#view.tankSprings.of(tank.id));
    return driver === null ? [] : [driver];
  }

  #ownShadow(viewer: Viewer): ShownSoldier | null {
    const player = this.#walkingPlayer();
    return player === null ? null : shownSelf(player.soldier, player.eyes(), viewer, this.#controls.read().aim);
  }

  #handling(): Handling | null {
    const player = this.#walkingPlayer();
    if (player === null || this.#match?.night?.phase === NightPhase.lost) {
      return null;
    }
    const { body, arms } = player.soldier;
    const speed = Math.hypot(body.velocity[0], body.velocity[2]);
    const isAiming = this.#controls.read().aim;
    const { reloadTicks, waitTicks } = weaponOf(player.actor).state;
    const { tool } = this.#builder;
    return {
      team: this.#match?.team ?? Team.allies,
      weapon: tool === null ? shownWeapon(arms) : Weapon.spade,
      tool: tool?.kind ?? null,
      thrown: arms.thrown,
      isAiming,
      reloadTicks: tool === null ? reloadTicks : 0,
      allReloadTicks: fullReloadTicks(player.actor),
      waitTicks: tool?.waitTicks ?? waitTicks,
      drawTicks: tool?.drawTicks ?? arms.drawTicks,
      throwTicks: arms.throwTicks,
      blowTicks: arms.blowTicks,
      speed: body.isGrounded ? speed : 0,
      aside: body.velocity[0] * Math.cos(this.#look.yaw) - body.velocity[2] * Math.sin(this.#look.yaw),
      climb: body.isGrounded ? 0 : body.velocity[1],
      // Whoever lies down or gets up needs their hands for that, too.
      isSprinting: arms.raiseTicks > RAISE_TICKS || (arms.raiseTicks > 0 && speed > SPRINT_METRES_PER_SECOND),
      isClimbing: body.climbTicks > 0,
      isSwimming: isSwimming(body),
      isLit: this.#controls.isLit && isTorch(this.#controls.lamp),
    };
  }

  /** Whether the eyes of the player are below the surface on which their body rests. */
  #isUnderWater([, height]: Position): boolean {
    const body = this.#walkingPlayer()?.soldier.body;
    return body !== undefined && isSwimming(body) && height < body.feet[1];
  }

  /** Lets the water splash around everybody who gets into it. */
  #ripple(viewer: Viewer, seconds: number): void {
    const player = this.#walkingPlayer();
    const self = player === null ? [] : [shownSelf(player.soldier, player.eyes(), viewer, false).pose];
    const { bursts, splashes } = this.#ripples.advance([...this.#shown.poses, ...self], seconds);
    for (const burst of bursts) {
      this.#view.burst(burst);
    }
    for (const { place, strength } of splashes) {
      this.#sounds?.splash(place, strength);
    }
  }

  /** Lets everybody's steps be heard, and what is around the player. */
  #listen(viewer: Viewer, eyes: Position, seconds: number): void {
    const { poses, tanks, planes, guns } = this.#shown;
    const seated = new Set([
      ...tanks.flatMap(({ driverId, gunnerId }) => [driverId, gunnerId]),
      ...planes.map(({ pilotId }) => pilotId),
      ...guns.map(({ gunnerId }) => gunnerId),
    ]);
    const player = this.#walkingPlayer();
    const self = player === null ? [] : [shownSelf(player.soldier, player.eyes(), viewer, false).pose];
    const others = poses.filter(({ id }) => id !== viewer.id && !seated.has(id));
    const { steps, falls } = this.#footfalls.advance([...others, ...self], seconds);
    for (const { id, place, ground, strength } of steps) {
      if (Math.hypot(place[0] - eyes[0], place[1] - eyes[1], place[2] - eyes[2]) < STEPS_METRES) {
        this.#sounds?.step(id === viewer.id ? null : place, ground, strength);
      }
    }
    for (const { place } of falls) {
      this.#sounds?.fall(place);
    }
    this.#sounds?.surround(this.#surroundings(eyes), seconds);
  }

  #surroundings(eyes: Position): Surroundings {
    const isCold = this.#battlefield.map.climate === Climate.winter;
    const plane = this.#ride?.seat === Seat.pilot ? this.#ride.plane : null;
    const roof: Position = [eyes[0], eyes[1] + ROOF_METRES, eyes[2]];
    return {
      wind: this.#match === null ? 0 : (plane?.speed ?? WEATHER[isCold ? "cold" : "mild"]),
      isCold,
      isIndoors: plane === null && firstObstacle(this.#world, eyes, roof) !== null,
      isWar: this.#match !== null && !this.#isAgainstTheDead,
    };
  }

  #showShot(shooterId: number, bullets: readonly Bullet[]): void {
    const isOwn = shooterId === this.#match?.playerId;
    const input = this.#controls.read();
    this.#spectacle.fire({ id: shooterId, isOwn }, bullets);
    if (isOwn) {
      this.#pilotHead.feelShot();
    }
    const weapon = bullets[0]?.weapon;
    const soldier = this.#match?.player?.soldier;
    if (isOwn && weapon !== undefined && soldier !== undefined) {
      const { loose, steady, aside } = KICKS[weapon];
      if (loose > 0) {
        this.#view.fireWeapon(Math.min(1.5, loose / KICKS[Weapon.garand].loose));
      }
      const up = isSteady(weapon, soldier, input) ? steady : loose;
      this.#controls.kick(up, (Math.random() - 0.5) * 2 * aside);
    }
  }

  /** Shows a player who has died how that came. At night there is nothing to choose, and a key brings them back. */
  #remember(now: number, seconds: number): void {
    const wantsBack = this.#controls.takeRespawn();
    if (this.#aftermath.isPlaying(now)) {
      const place = this.#ownPlace();
      this.#aftermath.watch(this.#shown, place);
      const { yaw, pitch } = this.#aftermath.turned(this.#look, place, seconds, now);
      this.#controls.hold(yaw, pitch);
    } else if (wantsBack && this.#match?.night !== null && this.#match?.condition?.health === 0) {
      this.respawn();
    }
  }

  #tellKill({ killerId, victimId, ...how }: KillNews): void {
    if (victimId === this.#match?.playerId && !this.#match.isAgainstTheDead) {
      const isOwnFault = killerId === victimId || how.means === KillMeans.crash || how.means === KillMeans.fall;
      this.#aftermath.begin(isOwnFault ? null : killerId, performance.now());
    }
    const [killer, victim] = [this.#partyOf(killerId), this.#partyOf(victimId)];
    const ridden = riddenBy(killerId, this.#shown);
    this.#events.newsArrived({ kind: HudNewsKind.kill, killer, victim, ridden, ...how });
  }

  #tellWreck({ killerId, vehicleId, vehicle, weapon }: WreckNews): void {
    this.#events.newsArrived({ kind: HudNewsKind.wreck, killer: this.#partyOf(killerId), vehicle, weapon });
    if (vehicle.type === VehicleKind.tank) {
      const tank = this.#shown.tanks.find(({ id }) => id === vehicleId);
      if (tank !== undefined) {
        this.#spectacle.wreck(aboveTank(tank), this.#hearing());
      }
    }
  }

  #tellStrike(news: StrikeNews): void {
    this.#view.showStrike(news);
    this.#sounds?.strike({ isGlancing: news.isGlancing, isDestroyed: news.health === 0 });
    this.#events.newsArrived({ kind: HudNewsKind.strike, ...news });
  }

  #strikeArea(): PictureArea {
    const { left, top, width, height } = this.#strikePicture.getBoundingClientRect();
    return { left: left / innerWidth, top: top / innerHeight, width: width / innerWidth, height: height / innerHeight };
  }

  #praise(now: number): void {
    const praise = this.#praises.next(now);
    if (praise !== null) {
      const { tier, flourish } = weightOf(praise);
      this.#sounds?.praise(praising(tier, flourish));
      this.#events.newsArrived({ kind: HudNewsKind.praise, praise });
    }
  }

  /** Whoever is known for something new is announced to all. */
  #tellTitles({ scores }: Standings): void {
    for (const { playerId, title } of scores) {
      if (title !== null && this.#titles.get(playerId) !== title) {
        this.#titles.set(playerId, title);
        const party = this.#partyOf(playerId);
        this.#events.newsArrived({ kind: HudNewsKind.title, party, title });
        if (party.isSelf) {
          this.#praises.add([{ title }], performance.now());
        }
      }
    }
  }

  /** Once at the first word of a night. */
  #beginNight(): void {
    if (this.#night === null) {
      const { map } = this.#battlefield;
      this.#night = new NightScene(this.#world, map);
      this.#shopper = new Shopper(map.night ?? NO_COUNTERS);
    }
  }

  /** At the first word of each last stand, and whenever another position is the one to hold. */
  #beginStand({ position: number, condition }: StandState): void {
    const { stage } = this.#battlefield;
    const position = positionOn(stage.map.id, number);
    if (this.#stand?.position === position) {
      return;
    }
    if (this.#stand === null) {
      this.#stand = new StandScene(this.#world, position);
    } else {
      this.#stand.moveTo(position);
    }
    this.#battleNight = new BattleNight(stage, shellingOver(position, condition));
  }

  /** The bell tolls when a push comes, and when the sun rises. */
  #tellStand(state: StandState, before: StandState | null): void {
    const { phase, overrun, rushes, bearings, drop, caches, devices } = state;
    if (before === null) {
      return;
    }
    if (rushes > before.rushes) {
      this.#stand?.roar(bearings, this.#hearing());
    }
    if (drop !== null && before.drop === null) {
      this.#sounds?.night(NightSound.gift);
    } else if (drop === null && before.drop !== null) {
      this.#sounds?.night(NightSound.boon);
    }
    if (caches.length < before.caches.length) {
      this.#sounds?.night(NightSound.polish);
    }
    if (devices.length > before.devices.length) {
      this.#sounds?.night(NightSound.mend);
    }
    if (this.#match !== null && findsIn(state, this.#match.playerId) > findsIn(before, this.#match.playerId)) {
      this.#sounds?.night(NightSound.polish);
    }
    if (overrun > 0 && before.overrun === 0) {
      this.#sounds?.night(NightSound.bell);
    }
    if (phase === before.phase) {
      return;
    }
    switch (phase) {
      case StandPhase.preparation:
        break;
      case StandPhase.push:
        this.#sounds?.toll(1);
        break;
      case StandPhase.crossroads:
        this.#sounds?.night(NightSound.triumph);
        break;
      case StandPhase.march:
        this.#sounds?.night(NightSound.act);
        break;
      case StandPhase.lost:
        this.#sounds?.night(NightSound.herald);
        break;
      case StandPhase.dawn:
        this.#sounds?.toll(4);
        this.#sounds?.night(NightSound.cockcrow);
        break;
    }
  }

  /** The names of friends, and of those who only look like one. Whoever is down calls for help. */
  #names(soldiers: readonly ShownSoldier[], eyes: Position): Tagged[] {
    const reader = { roster: this.#match?.roster ?? new Map(), viewerId: this.#match?.playerId ?? -1, eyes };
    const stand = this.#match?.stand ?? null;
    const friends = friendsNames(this.#shown, soldiers, reader);
    return [
      ...(stand === null ? friends : withCalls(friends, stand, reader)),
      ...impostorNames(this.#shown.zombies, reader),
    ];
  }

  /** Over the stores, the closed doors and the engines of a night. */
  #signs(eyes: Position, now: number): Tagged[] {
    const drop = this.#shownDrop(now, eyes);
    const { night } = this.#battlefield.map;
    const missing = this.#match?.night?.doors ?? [];
    const states = this.#match?.night?.engines ?? [];
    return [
      ...withinSight(this.#world, eyes, [
        ...storeSigns(this.#night?.stores ?? [], eyes),
        ...doorSigns(night?.doors ?? [], missing, eyes),
        ...engineSigns(this.#night?.engines ?? [], states, {
          eyes,
          secondsUntil: (tick) => this.#match?.secondsUntil(tick, now) ?? 0,
        }),
      ]),
      ...zoneSigns(this.#zones, eyes),
      ...beaconSigns(this.#beacons.shown(now), { roster: this.#match?.roster ?? new Map(), zones: this.#zones, eyes }),
      ...(drop === null ? [] : [drop.sign]),
      ...this.#standSigns(eyes),
      ...supplySigns(this.#shown.crates, this.#match?.team ?? Team.allies, eyes),
      ...droppedSigns(this.#match?.droppedWeapons ?? [], eyes),
    ];
  }

  /** Where parts lie, and where people could go from here. */
  #standSigns(eyes: Position): Tagged[] {
    const stand = this.#match?.stand ?? null;
    if (stand === null) {
      return [];
    }
    return [
      ...cacheSigns(stand, eyes),
      ...roadSigns(stand, { map: this.#battlefield.map.id, world: this.#world, eyes }),
    ];
  }

  #shownZones(seconds: number): ShownZone[] {
    const match = this.#match;
    if (match === null) {
      return [];
    }
    return this.#stand === null || match.stand === null
      ? this.#zoneScene.shown(this.#battlefield.stage, match, match.team, seconds)
      : [this.#stand.flagOf(match.stand, match.team)];
  }

  /**
   * Whoever takes a zone or a stronghold is heard by all. A stronghold matters to everybody whose side takes or loses
   * it, and a zone only gets a badge from those who were there.
   */
  #tellFlags(
    states: readonly ZoneState[],
    before: readonly ZoneState[],
    flags: readonly Omit<Capture, "isOurs">[],
  ): void {
    for (const [index, flag] of flags.entries()) {
      const [state, last] = [states[index], before[index]];
      if (state !== undefined && last !== undefined && holderOf(state) !== holderOf(last)) {
        this.#tellFlag(flag, { holder: holderOf(state), last: holderOf(last) }, index);
      }
    }
  }

  #tellFlag(
    flag: Omit<Capture, "isOurs">,
    { holder, last }: Readonly<Record<"holder" | "last", Team | null>>,
    index: number,
  ): void {
    const own = this.#match?.team;
    const isOurs = holder === own;
    const isRemarkable = flag.stronghold === null ? isOurs && this.#isInZone(index) : isOurs || last === own;
    if (holder !== null) {
      this.#events.newsArrived({ kind: HudNewsKind.zone, name: flag.name, team: holder });
    }
    if (isRemarkable) {
      this.#sounds?.triumph(isOurs);
      this.#events.newsArrived({ kind: HudNewsKind.capture, ...flag, isOurs });
    } else if (holder !== null) {
      this.#sounds?.capture(isOurs);
    }
  }

  /** Whether the player stands in the zone with this number. */
  #isInZone(index: number): boolean {
    const middle = zoneSites(this.#battlefield.stage)[index];
    const feet = this.#walkingPlayer()?.soldier.body.feet;
    return middle !== undefined && feet !== undefined && isInZone(middle, feet);
  }

  /** Lets the player set something up in a last stand where they look. */
  #build(now: number, seconds: number): void {
    // Clicks would otherwise wait until there is something to build.
    const { fire, reload } = this.#controls.takeClicks();
    const [match, player] = [this.#match, this.#walkingPlayer()];
    const stand = match?.stand ?? null;
    if (match === null || stand === null || player === null || !this.#hasFreeHands) {
      this.#site = NO_SITE;
    } else {
      const worker = {
        finds: match.defender?.finds ?? NO_FINDS,
        soldier: player.soldier,
        eyes: player.eyes(),
        ...this.#look,
      };
      const scene = { stand, world: this.#world, secondsUntil: (tick: number) => match.secondsUntil(tick, now) };
      const presses = { build: fire, turn: reload };
      this.#site = this.#builder.advance(worker, scene, presses, seconds);
      if (this.#site.order !== null) {
        match.build(this.#site.order);
      }
    }
  }

  /** Whether the player could work with a tool now. */
  get #hasFreeHands(): boolean {
    const soldier = this.#walkingPlayer()?.soldier;
    return soldier !== undefined && !soldier.isDown && !isSwimming(soldier.body);
  }

  /**
   * Lets the number keys of a last stand do what they do. That comes before anything else in a frame, as a click is
   * no shot for somebody who has just taken a tool into their hands.
   */
  #takeUp(): void {
    const stand = this.#match?.stand ?? null;
    if (stand !== null && stand.choices.length > 0) {
      this.#vote(stand);
    }
    if (stand === null || !this.#hasFreeHands) {
      this.#builder.putAway();
    } else {
      this.#builder.choose(this.#controls.takeNumber(), stand.phase);
    }
    this.#controls.isBuilding = this.#builder.tool !== null;
  }

  /** Lets the player take something with the number keys, and then say where to go from here. */
  #vote(stand: StandState): void {
    const number = this.#controls.takeNumber();
    if (number === null) {
      return;
    }
    const offer = this.#match?.defender?.offer ?? NO_FINDS;
    const now = performance.now();
    const find = findOf(number, offer);
    const choice = offer === NO_FINDS && now >= this.#votesFrom ? choiceOf(number, stand) : null;
    if (find !== null) {
      this.#votesFrom = now + VOTE_PAUSE;
      this.#match?.take(find);
    }
    if (choice !== null) {
      this.#match?.vote(choice);
    }
  }

  /** Lets the player buy with the number keys while there is something to choose from. */
  #shop(now: number): void {
    const soldier = this.#walkingPlayer()?.soldier ?? null;
    const use = this.#controls.takeUse();
    const number = this.#shopper.isOpen ? this.#controls.takeNumber() : null;
    const selfId = this.#match?.playerId ?? -1;
    const visitor = { soldier, night: this.#match?.night ?? null, selfId };
    const secondsUntil = (tick: number): number => this.#match?.secondsUntil(tick, now) ?? 0;
    const { hud, purchase } = this.#shopper.visit(visitor, { use, number }, secondsUntil);
    this.#store = hud;
    if (purchase !== null) {
      this.#match?.buy(purchase);
    }
  }

  /** Whether the player stands where they could take a vehicle. */
  #isAtBase(): boolean {
    const [match, player] = [this.#match, this.#walkingPlayer()];
    // Among the dead there are no bases, and nobody has a map.
    return (
      match !== null &&
      !match.isAgainstTheDead &&
      player !== null &&
      isAtBase(this.#battlefield, match.team, player.soldier.body.feet)
    );
  }

  /** Lets the player turn to the map, and choose with the number keys what to go into battle in. */
  #deploy(now: number): void {
    const match = this.#match;
    const isWaiting = match?.isWaiting === true && !this.#aftermath.isPlaying(now);
    if (this.#controls.takeMap() && match?.night === null) {
      this.#isMapOpen = !(this.#isMapOpen || isWaiting);
    }
    // The server tells what vehicles there are a moment later. They would move what the player is about to click on.
    const isStocked = (match?.stocks.length ?? 0) > 0;
    const canChoose = isStocked && (isWaiting || (this.#isMapOpen && this.#isAtBase()));
    this.#controls.isChoosing = this.#shopper.isOpen || canChoose;
    this.#deployment.offer(canChoose && match !== null ? this.#depotOf(match) : null);
    const mode = this.#mapMode(now);
    this.#pointer.show(mode === MapMode.deployment || mode === MapMode.whole);
    const number = this.#shopper.isOpen ? null : this.#controls.takeNumber();
    if (number !== null) {
      this.deploy(number);
    }
  }

  #depotOf(match: Match): Depot {
    const { zones, strongholds, stocks, team, isBeginning, isWaiting } = match;
    return {
      map: this.#battlefield.map,
      ...{ zones, strongholds, stocks, team, isBeginning, isWaiting },
      book: (arrival) => {
        match.book(arrival);
      },
      comeInAt: (point) => {
        match.comeInAt(point);
      },
    };
  }

  /** Lets the player show their team a place: what the pointer is on while the map is open, or else what they look at. */
  #pointOut(viewpoint: Viewpoint): void {
    if (!this.#controls.takePointingOut() || this.#match === null || this.#match.isOver) {
      return;
    }
    const tip = this.#pointer.isShown ? this.#pointer.tip : null;
    const onMap = tip === null ? null : this.#map.placeAt(tip);
    const seen = this.#pointer.isShown ? null : pointedAt(this.#world, viewpoint);
    const place = onMap === null ? seen : groundedAt(this.#world, onMap);
    if (place !== null) {
      this.#match.pointOut(place);
    }
  }

  #mapMode(now: number): MapMode | null {
    const [match, controls] = [this.#match, this.#controls];
    if (
      match === null ||
      match.player === null ||
      !controls.isSteering ||
      // The standings take the place of any map.
      controls.wantsScores ||
      match.isOver ||
      match.night !== null ||
      this.#aftermath.isPlaying(now)
    ) {
      return null;
    }
    if (this.#deployment.isOffered) {
      return MapMode.deployment;
    }
    return this.#isMapOpen ? MapMode.whole : MapMode.corner;
  }

  #showMap(now: number, seconds: number, eyes: Position): void {
    const match = this.#match;
    if (match === null) {
      return;
    }
    this.#map.show({
      mode: this.#mapMode(now),
      map: this.#battlefield.map,
      hour: this.#battleNight === null ? Hour.day : Hour.night,
      scenery: this.#shown,
      zones: this.#zones,
      roster: match.roster,
      self: {
        id: match.playerId ?? -1,
        team: match.team,
        eyes,
        isAlive: match.player?.soldier.isAlive === true,
        ...this.#look,
      },
      beacons: this.#beacons.shown(now),
      smoke: this.#spectacle.smoke.map(({ middle }) => middle),
      now,
      seconds,
    });
  }

  #self(night: NightState | null): Survivor | undefined {
    return night?.survivors.find(({ playerId }) => playerId === this.#match?.playerId);
  }

  /** What there is to see of a night, null by day. */
  #showNight(now: number, seconds: number, viewpoint: Viewpoint): ShownNight | null {
    if (this.#night === null || this.#match === null) {
      return null;
    }
    const match = this.#match;
    const { eyes } = viewpoint;
    const news = {
      zombies: this.#shown.zombies,
      falls: match.takeFalls(now),
      state: match.night,
      secondsUntil: (tick: number) => match.secondsUntil(tick, now),
    };
    this.#stir(this.#night.advance(news, seconds, this.#hearing()), eyes);
    const bearers = this.#bearers(viewpoint);
    const { torch } = bearers.self;
    return this.#night.shown(eyes, {
      beams: beamsOf(this.#world, eyes, bearers),
      flashes: [...(torch === null ? [] : [spillOf(torch)]), ...this.#spectacle.flashes],
      hasNightEyes: hasDrink(match.player?.soldier.drinks ?? NO_DRINKS, Drink.whiteLady),
    });
  }

  /** The fallen of a last stand, null in any other match. */
  #showFallen(now: number, seconds: number, { eyes }: Viewpoint): ShownFallen | null {
    if (this.#stand === null || this.#match === null) {
      return null;
    }
    const falls = this.#match.takeFalls(now);
    this.#stir(this.#stand.advance(this.#shown.zombies, falls, seconds, this.#hearing()), eyes);
    const timeUntil = (tick: number): number => this.#match?.timeUntil(tick, now) ?? 0;
    this.#stand.ring(this.#match.stand?.devices ?? [], { seconds, timeUntil }, this.#hearing());
    return this.#stand.shown;
  }

  /** The box of supplies that somebody has to fetch in a last stand. */
  #shownDrop(now: number, eyes: Position): ReturnType<typeof shownDrop> | null {
    const [match, drop] = [this.#match, this.#match?.stand?.drop ?? null];
    return match === null || drop === null
      ? null
      : shownDrop(drop, { team: match.team, eyes, secondsToGo: match.timeUntil(drop.landsAt, now) });
  }

  /** Shows what the dead have thrown up, and lets the ground shake. */
  #stir({ bursts, landed }: Stir, eyes: Position): void {
    for (const burst of bursts) {
      this.#view.burst(burst);
    }
    for (const { place, size } of landed) {
      this.#spectacle.tremor.feel(QUAKE_POWER * size, Math.hypot(place[0] - eyes[0], place[2] - eyes[2]));
    }
  }

  /** What there is to see by in a battle by night, null by day. */
  #darkness(
    now: number,
    seconds: number,
    { viewpoint, cockpit }: { viewpoint: Viewpoint; cockpit: Flight | null },
  ): Darkness | null {
    const drop = this.#shownDrop(now, viewpoint.eyes);
    const isDawn = this.#match?.stand?.phase === StandPhase.dawn;
    if (this.#battleNight === null || this.#night !== null || isDawn) {
      return null;
    }
    for (const burst of this.#battleNight.advance(this.#match?.timeLeft(now) ?? 0, seconds)) {
      this.#view.burst(burst);
    }
    const { eyes } = viewpoint;
    const bearers = this.#bearers(viewpoint);
    const { torch } = bearers.self;
    return {
      lights: [
        ...(cockpit === null ? [] : [cockpitLamp(cockpit)]),
        ...(torch === null ? [] : [spillOf(torch)]),
        ...this.#battleNight.lights(this.#spectacle.flashes),
        ...(drop === null ? [] : [drop.light]),
        ...(this.#stand?.lights ?? []),
      ],
      beams: beamsOf(this.#world, eyes, bearers),
      markers: planeMarkers(bearers),
      fog: this.#fogAfter(seconds),
    };
  }

  /** Fog comes up and goes away slowly. */
  #fogAfter(seconds: number): number {
    const isFoggy = this.#match?.stand?.condition === Condition.fog;
    const change = (isFoggy ? seconds : -seconds) / FOG_SECONDS;
    this.#fog = Math.min(1, Math.max(0, this.#fog + change));
    return this.#fog;
  }

  /** Whose lamps are lit, and where the torch of the player is. */
  #bearers(viewpoint: Viewpoint): Bearers {
    const { isLit, lamp } = this.#controls;
    const { eyes, yaw, pitch } = viewpoint;
    const torch = isLit && isTorch(lamp) ? { lamp: this.#view.ownTorch(viewpoint), eyes, yaw, pitch } : null;
    return {
      ...this.#shown,
      self: { id: this.#match?.playerId ?? -1, isLit, torch },
      springs: this.#view.tankSprings,
      torchOf: (id) => this.#view.torchOf(id),
    };
  }

  /** What the player could light now. By day there is nothing to choose. */
  #lampAtHand(): Lamp {
    const seat = this.#ride?.seat;
    if (this.#match?.player?.soldier.isAlive !== true) {
      return Lamp.none;
    }
    if (this.#night !== null) {
      return Lamp.nightTorch;
    }
    if (this.#battleNight === null) {
      return Lamp.none;
    }
    if (seat === Seat.driver || seat === Seat.pilot) {
      return Lamp.headlamps;
    }
    return seat === Seat.gunner ? Lamp.none : Lamp.torch;
  }

  /** The bell tolls when a wave comes, and when the sun rises. */
  #tellNight(night: NightState, before: NightState | null): void {
    const { phase } = night;
    rememberAct(actOf(night.wave));
    this.#tellPoints(this.#self(before), this.#self(night));
    this.#tellDoors(night, before);
    if (before !== null) {
      this.#tellHeat(this.#self(before), this.#self(night));
      this.#tellPolish(this.#self(before), this.#self(night));
      this.#tellOmens(night, before);
      this.#tellHeavies(night, before);
      this.#tellBoons(night, before);
      this.#tellEngines(night, before);
    }
    if (before === null || before.phase === phase) {
      return;
    }
    if (phase === NightPhase.wave && night.wave === 1) {
      this.#sounds?.night(NightSound.telephones);
    } else if (phase === NightPhase.wave) {
      this.#sounds?.toll(1);
    } else if (phase === NightPhase.rest && night.wave === firstWaveOf(actOf(night.wave))) {
      this.#sounds?.night(NightSound.act);
    } else if (phase === NightPhase.dawn) {
      this.#sounds?.toll(4);
    }
  }

  /** Lets everybody hear and read what the night does to them. */
  #tellOmens({ omen, phase }: NightState, { omen: before }: NightState): void {
    if (omen.kind === before.kind) {
      return;
    }
    const sound = OMEN_SOUNDS[omen.kind];
    if (sound !== null) {
      this.#sounds?.night(sound);
    }
    // Lamps that go out for a moment are a trick of somebody. Those that stay out are a fuse.
    const isFuse = omen.kind === Omen.darkness && omen.until === 0;
    const isEncore = before.kind === Omen.falseDawn && phase === NightPhase.wave;
    if (isEncore) {
      this.#sounds?.night(NightSound.rewind);
    } else if (isDark(before.kind) && omen.kind === Omen.none && phase === NightPhase.wave) {
      this.#sounds?.night(NightSound.powerOn);
    }
    const usual = isEncore ? ENCORE_HERALD : OMEN_HERALDS[omen.kind];
    const herald = isFuse ? FUSE_HERALD : usual;
    if (herald !== null) {
      this.#events.newsArrived({ kind: HudNewsKind.omen, herald });
    }
  }

  #tellPolish(before: Survivor | undefined, now: Survivor | undefined): void {
    const [last, next] = [before?.polish ?? UNPOLISHED, now?.polish ?? UNPOLISHED];
    if (next.first > last.first || next.second > last.second || next.blade > last.blade) {
      this.#sounds?.night(NightSound.polish);
    }
  }

  #tellHeat(before: Survivor | undefined, now: Survivor | undefined): void {
    const [last, next] = [before?.heat ?? 0, now?.heat ?? 0];
    if (next > last) {
      this.#sounds?.night(NightSound.heat);
    } else if (next === 0 && last > 0) {
      this.#sounds?.night(NightSound.cooled);
    }
  }

  /** Everybody hears when one of the large ones comes, and when one of the great ones is no more. */
  #tellHeavies({ heavies }: NightState, before: NightState): void {
    if (heavies.length > before.heavies.length) {
      this.#sounds?.night(NightSound.herald);
    }
    const countOf = (all: NightState["heavies"]): number => all.filter(({ kind }) => isBoss(kind)).length;
    if (countOf(heavies) < countOf(before.heavies)) {
      this.#sounds?.night(NightSound.triumph);
    }
  }

  /** Something new lies about, or somebody has found it. */
  #tellBoons({ gifts }: NightState, before: NightState): void {
    const isAmong = (all: NightState["gifts"], { kind, until }: Gift): boolean => {
      return all.some((gift) => gift.kind === kind && gift.until === until);
    };
    for (const gift of gifts.filter((one) => !isAmong(before.gifts, one))) {
      this.#sounds?.night(NightSound.gift, gift.place);
    }
    // Whatever nobody has found in time is gone without a word.
    const now = performance.now();
    const found = before.gifts.filter((one) => {
      return !isAmong(gifts, one) && (this.#match?.secondsUntil(one.until, now) ?? 0) > 1;
    });
    for (const { kind } of found) {
      this.#sounds?.night(NightSound.boon);
      this.#events.newsArrived({ kind: HudNewsKind.boon, boon: kind });
    }
  }

  #tellEngines({ engines }: NightState, before: NightState): void {
    const sites = this.#battlefield.map.night?.engines ?? [];
    for (const [engine, { name }] of sites.entries()) {
      const last = before.engines[engine]?.status;
      if (last === EngineStatus.ready && engines[engine]?.status === EngineStatus.works) {
        this.#events.newsArrived({ kind: HudNewsKind.engine, name });
      }
    }
  }

  #tellDoors({ doors }: NightState, before: NightState | null): void {
    const sites = this.#battlefield.map.night?.doors ?? [];
    for (const [door, { name }] of sites.entries()) {
      if (doors[door] === 0 && (before?.doors[door] ?? 0) > 0) {
        this.#events.newsArrived({ kind: HudNewsKind.door, name });
      }
    }
  }

  /** Says what the player has earned, and lets the till ring when they have bought something. */
  #tellPoints(before: Survivor | undefined, now: Survivor | undefined): void {
    const amount = (now?.points ?? 0) - (before?.points ?? now?.points ?? 0);
    if (amount > 0) {
      this.#events.newsArrived({ kind: HudNewsKind.points, amount });
    } else if (amount < 0) {
      this.#sounds?.till();
    }
  }

  #partyOf(id: number): KillParty {
    if (id === DEAD_OF_THE_NIGHT) {
      return { name: "The dead", team: null, isSelf: false };
    }
    const { name, team } = this.#match?.roster.get(id) ?? { name: "Someone", team: Team.allies };
    return { name, team, isSelf: id === this.#match?.playerId };
  }

  /** Radians to the right of where the player looks. */
  #angleTo(place: Position): number {
    const [x, , z] = this.#ownPlace() ?? place;
    return this.#controls.yaw - Math.atan2(x - place[0], z - place[2]);
  }

  /**
   * Marks where the guns of a vehicle point, which is not where its driver or pilot looks until it has
   * turned there, and where a bomb would fall. A cockpit has a gunsight of its own.
   */
  #showMarks(isInCockpit: boolean): void {
    const ride = this.#ride;
    const [tank, plane] = [this.#ownTank(), this.#ownPlane()];
    const inPicture = (place: Position | null) => (place === null ? null : this.#view.inPicture(place));
    let gun: Position | null = null;
    let bomb: Position | null = null;
    if (ride?.seat === Seat.driver && tank !== null) {
      gun = gunMark(this.#world, this.#shown, tank.driverId ?? -1, tank);
    }
    if (ride?.seat === Seat.pilot && plane !== null && !ride.plane.isLost) {
      gun = isInCockpit ? null : noseMark(this.#world, this.#shown, plane.pilotId ?? -1, plane);
      bomb = ride.plane.bombs.reloadTicks > 0 ? null : bombStrike(this.#world, { ...ride.plane, ...plane });
    }
    this.#crosshair.show(this.#spreadInPicture());
    this.#gunMark.show(inPicture(gun), this.#loaded);
    this.#bombMark.show(inPicture(bomb), null);
    // A driver sees it around the mark of their gun.
    const isAtWheel = ride?.seat === Seat.driver;
    this.#reloadRing.show(isAtWheel ? null : this.#loaded);
  }

  /** Lets the player see and hear how badly they are hurt. */
  #bleed(seconds: number): void {
    const { condition = null, player = null, isOver = true } = this.#match ?? {};
    const isPlaying = this.#controls.isSteering && !isOver && player?.soldier.isAlive === true;
    const health = isPlaying ? (condition?.health ?? null) : null;
    this.#blood.show(health);
    const danger = this.#heart.advance(health, seconds);
    if (danger !== null) {
      this.#sounds?.heartbeat(danger);
      this.#blood.pulse();
    }
  }

  /** How far from the middle a shot may go, in shares of the picture's height. Null when nothing is to show that. */
  #spreadInPicture(): number | null {
    const soldier = this.#match?.player?.soldier;
    if (soldier?.isAlive !== true || !this.#controls.isSteering) {
      return null;
    }
    if (this.#ride !== null) {
      return this.#view.offMiddle(MOUNTED_SPREAD);
    }
    if (isSwimming(soldier.body)) {
      return null;
    }
    const { aim } = this.#controls.read();
    // What is held in the hands has sights of its own to aim with.
    return aim && !this.#isReloading() ? null : this.#view.offMiddle(spreadOf(soldier, { aim: false }));
  }

  #showHud(now: number): void {
    const hud = this.#hudState(now);
    const text = JSON.stringify(hud);
    if (text !== this.#hud) {
      this.#hud = text;
      this.#events.hudChanged(hud);
    }
  }

  #hudState(now: number): HudState | null {
    const match = this.#match;
    const actor = match?.player?.actor;
    const condition = match?.condition ?? null;
    if (match === null || actor === undefined || condition === null) {
      return null;
    }
    const { health, respawnTicks, plates } = condition;
    const berth = match.seatInReach;
    const weapon = hudWeapon(weaponOf(actor));
    const { ride, soldier } = actor;
    const isAiming = this.#controls.read().aim && !weapon.isReloading;
    return {
      team: match.team,
      health,
      // Whoever holds the hospital gives their team more than anybody has by themselves.
      fullHealth: Math.max(health, fullHealth(soldier)),
      weapon: hasTrigger(ride) ? weapon : null,
      isAiming,
      isInScope: ride === null && this.#view.isInScope,
      ...hudPosture(actor, isAiming),
      gear: hudGear(actor, plates),
      vehicle: ride === null ? null : hudVehicle(ride, match.vehicles),
      flight: ride?.seat === Seat.pilot ? this.#hudFlight(ride.plane) : null,
      offer: berth === null ? swapHint(soldier, match.weaponInReach) : boardingHint(berth, match.vehicles),
      respawnSeconds: health > 0 ? null : secondsLeft(respawnTicks),
      hasAsked: this.#hasAsked,
      aftermath: match.isOver ? null : this.#aftermath.hud(now),
      deployment: this.#deployment.hud((tick) => match.secondsUntil(tick, now)),
      isAtBase: this.#isAtBase(),
      isMapOpen: this.#isMapOpen,
      unlit: this.#controls.unlit,
      secondsLeft: match.secondsLeft(now),
      night: this.#hudNight(match, now),
      stand: this.#hudStand(match, now),
      zones: hudZones(this.#zones, {
        team: match.team,
        feet: soldier.isAlive && (ride === null || ride.seat === Seat.gun) ? soldier.body.feet : null,
      }),
      medals: this.#medals,
      wantsScores: this.#controls.wantsScores,
    };
  }

  #hudNight(match: Match, now: number): HudNight | null {
    const walker = this.#walkingPlayer();
    const { night } = this.#battlefield.map;
    const soldier = match.player?.soldier;
    return match.night === null || night === null || soldier === undefined
      ? null
      : hudNight(match.night, {
          playerId: match.playerId ?? -1,
          soldier,
          area: night.area,
          store: this.#store,
          feet: walker === null || walker.soldier.isDown ? null : walker.soldier.body.feet,
          poses: this.#shown.poses,
          roster: match.roster,
          secondsUntil: (tick) => match.secondsUntil(tick, now),
        });
  }

  #hudStand(match: Match, now: number): HudStand | null {
    const walker = this.#walkingPlayer();
    const soldier = match.player?.soldier;
    return match.stand === null || this.#stand === null || soldier === undefined
      ? null
      : hudStand(match.stand, {
          playerId: match.playerId ?? -1,
          map: this.#battlefield.map.id,
          ...{ tools: this.#site.tools, device: this.#site.device },
          feet: walker === null || walker.soldier.isDown ? null : walker.soldier.body.feet,
          place: soldier.body.feet,
          path: this.#path.positions,
          yaw: this.#look.yaw,
          poses: this.#shown.poses,
          roster: match.roster,
          secondsUntil: (tick) => match.secondsUntil(tick, now),
        });
  }

  #hudFlight(plane: PlaneState): HudFlight {
    return hudFlight(plane, { isSinking: this.#isDiving(plane), isInCockpit: this.#prefersCockpit });
  }

  /** Whether an aircraft would soon hit something if it went on like this. */
  #isDiving({ place, yaw, pitch, speed }: PlaneState): boolean {
    const ahead = along(place, directionOf(yaw, pitch), speed * PULL_UP_SECONDS);
    return firstObstacle(this.#world, place, ahead) !== null;
  }

  #playerReport(): GameReport["player"] {
    const match = this.#match;
    const player = match?.player ?? null;
    if (match === null || player === null) {
      return null;
    }
    const place = this.#ownPlace() ?? player.soldier.body.feet;
    return { place, corrections: player.corrections, replacedChunks: match.replacedChunks };
  }

  /** The tank of a driver who looks through its sight. A car has none. */
  #tankInSight(): number | null {
    const ride = this.#ride;
    const isInSight = ride?.seat === Seat.driver && ride.tank.kind !== TankKind.car && this.#controls.read().aim;
    return isInSight ? ride.tankId : null;
  }

  /** What the instruments of the player's aircraft tell while they sit in its cockpit, or else null. */
  #cockpit(now: number, seconds: number): Flight | null {
    const [ride, plane] = [this.#ride, this.#ownPlane()];
    const wantsChange = this.#controls.takeViewChange();
    const isFlying = this.#match?.player?.soldier.isAlive === true && !this.#aftermath.isPlaying(now);
    if (ride?.seat !== Seat.pilot || !isFlying) {
      return null;
    }
    this.#prefersCockpit = this.#prefersCockpit !== wantsChange;
    // Whoever has only just come in has an aircraft before it can be shown.
    if (!this.#prefersCockpit || plane === null) {
      return null;
    }
    const { speed, turn, climb, fuel, oil, faults, isLost, bombs } = ride.plane;
    const bombsReady = bombs.reloadTicks > 0 ? 0 : bombs.rounds;
    const { forward: throttle, right: rolls } = this.#controls.read();
    const flight = { ...plane, speed, turn, climb, fuel, oil, faults, isLost, bombsReady, throttle, rolls };
    this.#pilotHead.advance(flight, seconds);
    return flight;
  }

  #viewpoint(now: number, cockpit: Flight | null): Viewpoint {
    if (cockpit !== null) {
      return this.#pilotHead.viewpoint(cockpit, this.#look, this.#controls.read().aim);
    }
    const player = this.#match?.player ?? null;
    if (player !== null) {
      const { soldier, ride } = player.actor;
      this.#lastVehicle.watch(player.actor, this.#shown);
      const view = { look: this.#look, isAiming: this.#controls.read().aim };
      const seated = ride === null ? null : seatViewpoint(this.#world, ride, this.#shown, view);
      const watching = soldier.isAlive ? null : this.#lastVehicle.viewpoint(this.#world, this.#look);
      return (
        this.#aftermath.viewpoint(this.#world, now) ??
        seated ??
        watching ??
        this.#head.moved({ eyes: player.eyes(), ...this.#look })
      );
    }
    const angle = (now / 1000 / FLIGHT.secondsAround) * Math.PI * 2;
    const eyes: Position = [
      FLIGHT.middle[0] + Math.sin(angle) * FLIGHT.radius,
      FLIGHT.height,
      FLIGHT.middle[1] + Math.cos(angle) * FLIGHT.radius,
    ];
    return { eyes, yaw: angle, pitch: FLIGHT.pitch };
  }
}

/** Whether something solid is between two places. What a sound comes from may itself touch the ground or a wall. */
function isWalledOff(world: VoxelWorld, from: Position, to: Position): boolean {
  const hit = firstObstacle(world, from, to);
  const metres = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return hit !== null && (1 - hit.share) * metres > TOUCHING_METRES;
}

/** What somebody has found in a last stand. */
function findsIn({ defenders }: StandState, id: number | null): Finds {
  return defenders.find(({ playerId }) => playerId === id)?.finds ?? NO_FINDS;
}
