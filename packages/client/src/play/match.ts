import type { Beacon } from "@rookmarch/shared/beacons";
import { type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { type Bullet, bulletAlong } from "@rookmarch/shared/combat/bullet";
import { type DroppedWeapon, droppedInReach } from "@rookmarch/shared/combat/dropped-weapons";
import type { LoadoutSet } from "@rookmarch/shared/combat/loadouts";
import type { Breach } from "@rookmarch/shared/destruction/shatter";
import type { FootballState, GoalNews } from "@rookmarch/shared/football/football-state";
import type { Medal } from "@rookmarch/shared/honours";
import type { Find } from "@rookmarch/shared/last-stand/finds";
import type { BuildOrder } from "@rookmarch/shared/last-stand/placing";
import type { Defender, StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { MapId } from "@rookmarch/shared/maps/game-map";
import type { Hour } from "@rookmarch/shared/maps/hour";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import type { FallNews } from "@rookmarch/shared/protocol/horde-messages";
import { hullsAsSent, NO_VEHICLES, type TankPose, type VehiclePoses } from "@rookmarch/shared/protocol/poses";
import type { PlanNews, RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import type {
  FootballNews,
  HitNews,
  KillNews,
  RosterEntry,
  ShotNews,
  StrikeNews,
  WreckNews,
} from "@rookmarch/shared/protocol/server-message";
import { Mode, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Standings } from "@rookmarch/shared/standings";
import { Team } from "@rookmarch/shared/team";
import type { Arrival, Stock } from "@rookmarch/shared/vehicles/arrival";
import { seatInReach } from "@rookmarch/shared/vehicles/boarding";
import { FOOTBALL_ENGINE, STOCK_ENGINE } from "@rookmarch/shared/vehicles/engine";
import { type Berth, Seat } from "@rookmarch/shared/vehicles/seats";
import type { Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import type { ZoneState } from "@rookmarch/shared/zones";

import type { NetworkConditions } from "../network/simulated-network.ts";
import { HordePlayback } from "../night/horde-playback.ts";
import { type Entrant, RoomConnection } from "../room/room-connection.ts";
import { BallInPlay, type Pusher } from "./ball-in-play.ts";
import type { Ending } from "./bullets-in-flight.ts";
import { LocalPlayer } from "./local-player.ts";
import { Others } from "./others.ts";
import { Ruins } from "./ruins.ts";
import type { Scenery } from "./scenery.ts";

/** The last tick that could ever be told. */
const NEVER_TICK = 0xff_ff_ff_ff;

/** A room and the name to play under in it. `isEager` is whoever goes right on with a match that they were in. */
export type Visit = { code: string; name: string; isEager: boolean };

/** Who takes part in a match, and where. */
export type Lineup = {
  mode: Mode;
  /** Where it takes place, which also tells who fights whom. */
  map: MapId;
  hour: Hour;
  playerId: number;
  players: readonly RosterEntry[];
};

/** What a player inside a room knows of it. */
export type RoomState = {
  plan: PlanNews;
  /** Null until the host starts a match, or while it is still on its way. */
  lineup: Lineup | null;
  /** Milliseconds to the server and back, null until measured. */
  latency: number | null;
};

export type MatchEvents = {
  roomChanged: (room: RoomState) => void;
  /** The match that begins now, or has begun already, is on this map. Settles once the world is that map. */
  mapEntered: (map: MapId, hour: Hour) => Promise<void>;
  /** The host has ended the match, or none has begun yet. */
  gathered: () => void;
  nextMapKnown: (map: MapId) => void;
  /** This computer's player starts or comes back, looking towards `yaw`. */
  spawned: (yaw: number) => void;
  /** Someone fires one shot, this computer's player included. */
  fired: (shooterId: number, bullets: readonly Bullet[]) => void;
  /** This computer's player has hit someone. */
  hit: (news: HitNews) => void;
  /** This computer's player was hit by someone who fired from there. */
  hurt: (from: Position) => void;
  killed: (news: KillNews) => void;
  wrecked: (news: WreckNews) => void;
  /** Something bursts. The world has broken there already. */
  burst: (ending: Ending) => void;
  /** A tank is seen to break through something. The world has broken there already. */
  crushed: (breach: Breach) => void;
  /** These blocks were not broken after all. */
  restored: (blocks: readonly Block[]) => void;
  /** A shot of this computer's player has hit a tank. */
  struck: (news: StrikeNews) => void;
  /** This computer's player is praised. */
  honoured: (medals: readonly Medal[]) => void;
  /** These blocks were put up or taken away. */
  built: (blocks: readonly Block[]) => void;
  /** These chunks are not what they were. */
  chunksReplaced: (chunks: readonly number[]) => void;
  standingsChanged: (standings: Standings) => void;
  /** `before` is null at first. */
  standChanged: (state: StandState, before: StandState | null) => void;
  zonesChanged: (zones: readonly ZoneState[], before: readonly ZoneState[]) => void;
  strongholdsChanged: (strongholds: readonly ZoneState[], before: readonly ZoneState[]) => void;
  /** Somebody has scored in a match of football. */
  scored: (news: GoalNews) => void;
  /** Somebody of the team has pointed something out, the player included. */
  pointedOut: (beacon: Beacon) => void;
  /** Nothing is left of the last match. */
  restarted: () => void;
  /** The connection ended without `leave`. */
  closed: (closeCode: number) => void;
};

/** What the server alone decides about this computer's player. */
export type Condition = { health: number; respawnTicks: number; plates: number };

/** The match in one room, from joining until `leave`. */
export class Match {
  readonly #connection: RoomConnection;
  readonly #events: MatchEvents;
  #others = new Others();
  #ball = new BallInPlay();
  /** What was heard of the bomb, until the tanks of the same tick are known. Or else one would be ahead of the other. */
  #comingBall: FootballNews | null = null;
  readonly #horde = new HordePlayback();
  #stand: StandState | null = null;
  /** None in a match that is not about them. */
  #zones: readonly ZoneState[] = [];
  /** In the order in which the map names them. */
  #strongholds: readonly ZoneState[] = [];
  #droppedWeapons: readonly DroppedWeapon[] = [];
  #player: LocalPlayer | null = null;
  /** All vehicles by the newest word of the server. */
  #vehicles: VehiclePoses = NO_VEHICLES;
  /** Null until the server has said how the player is. */
  #condition: Condition | null = null;
  #room: RoomState | null = null;
  /** Shots of others, who are shown a little in the past and so have not fired yet. */
  #comingShots: ShotNews[] = [];
  /** How those shots end. */
  #comingEndings: (Ending & { tick: number })[] = [];
  /** What the tanks of others are not seen to have broken through yet. */
  #comingBreaches: { tick: number; breach: Breach }[] = [];
  #standings: Standings | null = null;
  #stocks: readonly Stock[] = [];
  /** Whether the player has been in the battle since it began for them. */
  #hasLived = false;
  readonly #ruins: Ruins;

  constructor(
    world: VoxelWorld,
    { code, ...entrant }: Pick<Visit, "code"> & Entrant,
    conditions: NetworkConditions | null,
    events: MatchEvents,
  ) {
    this.#events = events;
    this.#ruins = new Ruins(world, {
      replaced: events.chunksReplaced,
      isAstray: (chunk) => {
        this.#connection.requestChunk(chunk);
      },
      foreseen: events.crushed,
      mistaken: events.restored,
    });
    this.#connection = new RoomConnection(code, entrant, conditions, {
      planChanged: (plan) => {
        if (!plan.isPlaying) {
          this.#gather(plan.firstMap, plan.firstHour);
        }
        const { lineup, latency } = this.#room ?? { lineup: null, latency: null };
        this.#show({ plan, lineup: plan.isPlaying ? lineup : null, latency });
      },
      welcomed: async ({ mode, map, hour, playerId, loadout, feet, yaw }) => {
        await events.mapEntered(map, hour);
        this.#others = new Others();
        this.#ball = new BallInPlay();
        this.#ruins.rebuild();
        const engine = mode === Mode.football ? FOOTBALL_ENGINE : STOCK_ENGINE;
        this.#player = new LocalPlayer(world, this.#ruins, { id: playerId, feet, loadout, engine });
        this.#hasLived = false;
        events.spawned(yaw);
        this.#update({ lineup: { mode, map, hour, playerId, players: [] } });
      },
      rosterChanged: (players) => {
        this.#line({ players });
      },
      latencyMeasured: (latency) => {
        this.#update({ latency });
      },
      snapshotArrived: ({ tick, lastCommand, self, others, vehicles, crates, ...condition }) => {
        if (this.#player !== null) {
          this.#player.hulls = hullsAsSent(vehicles.tanks);
          this.#player.reconcile(lastCommand, self);
        }
        if (this.#comingBall !== null) {
          this.#ball.heard(this.#comingBall);
          this.#comingBall = null;
        }
        this.#vehicles = vehicles;
        this.#condition = condition;
        this.#hasLived ||= condition.health > 0;
        this.#others.heard(tick, { ...vehicles, poses: others, crates }, performance.now());
      },
      othersFired: (shot) => {
        this.#comingShots.push(shot);
      },
      hit: events.hit,
      hurt: events.hurt,
      killed: events.killed,
      wrecked: events.wrecked,
      burst: (news) => {
        this.#end({ ...news, breach: this.#ruins.burst(news) });
      },
      crushed: ({ tick, tankId, places }) => {
        const breach = this.#ruins.crush({ places });
        const ride = this.#player?.actor.ride ?? null;
        if (ride?.seat === Seat.driver && ride.tankId === tankId) {
          // What the player drives is shown in the present.
          events.crushed(breach);
        } else {
          this.#comingBreaches.push({ tick, breach });
        }
      },
      struck: events.struck,
      honoured: events.honoured,
      built: (blocks) => {
        this.#ruins.build(blocks);
        events.built(blocks);
      },
      chunkChanged: (changes) => {
        this.#ruins.replace(changes);
      },
      chunkChecked: (checksum) => {
        this.#ruins.check(checksum);
      },
      spawned: events.spawned,
      standingsChanged: (standings) => {
        this.#standings = standings;
        events.standingsChanged(standings);
      },
      hordeMoved: ({ tick, zombies }) => {
        this.#horde.heard(tick, zombies);
      },
      zombieFell: (news) => {
        this.#horde.fell(news);
      },
      standChanged: (state) => {
        const before = this.#stand;
        this.#stand = state;
        events.standChanged(state, before);
      },
      zonesChanged: (zones) => {
        const before = this.#zones;
        this.#zones = zones;
        events.zonesChanged(zones, before);
      },
      strongholdsChanged: (strongholds) => {
        const before = this.#strongholds;
        this.#strongholds = strongholds;
        events.strongholdsChanged(strongholds, before);
      },
      footballMoved: (news) => {
        this.#comingBall = news;
      },
      scored: events.scored,
      weaponsDropped: (weapons) => {
        this.#droppedWeapons = weapons;
      },
      stockChanged: (stocks) => {
        this.#stocks = stocks;
      },
      pointedOut: events.pointedOut,
      nextMapKnown: events.nextMapKnown,
      restarted: async (map, hour) => {
        events.restarted();
        this.#horde.forget();
        this.#ball = new BallInPlay();
        this.#comingBall = null;
        await events.mapEntered(map, hour);
        this.#ruins.rebuild();
        this.#line({ map, hour });
        // What was still to be shown belongs to the last match.
        this.#comingShots = [];
        this.#comingEndings = [];
        this.#comingBreaches = [];
        this.#hasLived = false;
      },
      closed: events.closed,
    });
  }

  /** The player at this computer, null until the room has let them in. */
  get player(): LocalPlayer | null {
    return this.#player;
  }

  /** How many chunks turned out to differ from the server's. */
  get replacedChunks(): number {
    return this.#ruins.replacements;
  }

  get condition(): Condition | null {
    return this.#condition;
  }

  /** By which the others know the player in this match, null outside of one. */
  get playerId(): number | null {
    return this.#room?.lineup?.playerId ?? null;
  }

  /** Whether this is a match of football, which is known before the first word of the bomb. */
  get isFootball(): boolean {
    return this.#room?.lineup?.mode === Mode.football;
  }

  get zones(): readonly ZoneState[] {
    return this.#zones;
  }

  get strongholds(): readonly ZoneState[] {
    return this.#strongholds;
  }

  /** How a match of football stands by the newest word of the server, null in any other match. */
  get football(): FootballState | null {
    return this.#ball.newest;
  }

  /** What lies on the ground for anybody to take. */
  get droppedWeapons(): readonly DroppedWeapon[] {
    return this.#droppedWeapons;
  }

  /** How a last stand goes, null in any other match. */
  get stand(): StandState | null {
    return this.#stand;
  }

  /** Whether everybody fights the dead, and nobody has anything to choose before they come back. */
  get isAgainstTheDead(): boolean {
    return this.#stand !== null;
  }

  /** The dead that have fallen by now, each only once. */
  takeFalls(now: number): FallNews[] {
    return this.#horde.takeFalls(this.#others.tickAt(now));
  }

  /** Everyone in the room by their ids. */
  get roster(): ReadonlyMap<number, RosterEntry> {
    return new Map(this.#room?.lineup?.players.map((entry) => [entry.id, entry]));
  }

  /** The side that the player is on. */
  get team(): Team {
    return this.roster.get(this.playerId ?? -1)?.team ?? Team.allies;
  }

  /** Seconds until the match ends, or until the next one once it is over. Null before the first word of it. */
  secondsLeft(now: number): number | null {
    return this.#standings === null ? null : this.secondsUntil(this.#standings.endsAt, now);
  }

  /** The same to a fraction of a second, 0 before the first word of it. A last stand has no end that is known. */
  timeLeft(now: number): number {
    if (this.#stand !== null) {
      return this.timeUntil(NEVER_TICK, now);
    }
    return this.#standings === null ? 0 : this.timeUntil(this.#standings.endsAt, now);
  }

  secondsUntil(tick: number, now: number): number {
    return Math.ceil(this.timeUntil(tick, now));
  }

  /** To a fraction of a second. */
  timeUntil(tick: number, now: number): number {
    return Math.max(0, (tick - this.#others.tickAt(now)) / TICKS_PER_SECOND);
  }

  /** Lets time pass. True when the input was played, false when too little time has passed for that. */
  advance(now: number, seconds: number, input: PlayerInput): boolean {
    const shownTick = this.#others.tickAt(now);
    const due = this.#comingShots.filter(({ tick }) => tick <= shownTick);
    this.#comingShots = this.#comingShots.filter(({ tick }) => tick > shownTick);
    for (const { shooterId, weapon, from, yaw, pitch, speed } of due) {
      this.#events.fired(shooterId, [bulletAlong(weapon, from, directionOf(yaw, pitch), speed)]);
    }
    const endings = this.#comingEndings.filter(({ tick }) => tick <= shownTick);
    this.#comingEndings = this.#comingEndings.filter(({ tick }) => tick > shownTick);
    for (const ending of endings) {
      this.#events.burst(ending);
    }
    const breaches = this.#comingBreaches.filter(({ tick }) => tick <= shownTick);
    this.#comingBreaches = this.#comingBreaches.filter(({ tick }) => tick > shownTick);
    for (const { breach } of breaches) {
      this.#events.crushed(breach);
    }
    const { commands, shots } = this.#player?.advance(seconds, input, this.#ownTankAt(now)) ?? {
      commands: [],
      shots: [],
    };
    if (commands.length > 0) {
      this.#connection.play({ seenTick: shownTick, commands });
    }
    for (const bullets of shots) {
      this.#events.fired(this.playerId ?? 0, bullets);
    }
    return commands.length > 0;
  }

  /** Everyone else and all vehicles as they are to be shown. What the player steers is up to date. */
  shownAt(now: number): Scenery {
    const tick = this.#others.tickAt(now);
    const ball = this.#ball.at(now, tick, this.#pusher());
    const scenery = { ...this.#others.at(now), zombies: this.#horde.at(tick), ball };
    const ride = this.#player?.actor.ride ?? null;
    if (ride?.seat === Seat.driver) {
      const driven = this.#player?.tank();
      return {
        ...scenery,
        tanks: scenery.tanks.map((tank) => (tank.id === ride.tankId ? { ...tank, ...driven } : tank)),
      };
    }
    if (ride?.seat === Seat.pilot) {
      // What breaks is foreseen, too, or a wing would stay in the wall that has torn it off until the server says so.
      const flown = { ...this.#player?.plane(), faults: ride.plane.faults };
      return {
        ...scenery,
        planes: scenery.planes.map((plane) => (plane.id === ride.planeId ? { ...plane, ...flown } : plane)),
      };
    }
    const footing = this.#player?.footing() ?? null;
    if (footing !== null) {
      const { tankId, place, yaw } = footing;
      return { ...scenery, tanks: scenery.tanks.map((tank) => (tank.id === tankId ? { ...tank, place, yaw } : tank)) };
    }
    return scenery;
  }

  /** Null for whoever has no tank to push the bomb with. */
  #pusher(): Pusher | null {
    const player = this.#player;
    const tank = player?.tank() ?? null;
    return player === null || tank === null ? null : { place: tank.place, foresee: (ball) => player.foreseen(ball) };
  }

  /** The free seat that the player could take now, or null. */
  get seatInReach(): Berth | null {
    const { soldier, ride } = this.#player?.actor ?? { soldier: null, ride: null };
    const isOnFoot = soldier?.isAlive === true && ride === null;
    return isOnFoot ? seatInReach(this.team, soldier.body.feet, this.#vehicles) : null;
  }

  /** The weapon on the ground that the player could take now, or null. A free seat comes first. */
  get weaponInReach(): HandWeapon | null {
    const { soldier, ride } = this.#player?.actor ?? { soldier: null, ride: null };
    if (soldier?.isAlive !== true || ride !== null || this.seatInReach !== null) {
      return null;
    }
    return droppedInReach(soldier.body.feet, this.#droppedWeapons)?.weapon ?? null;
  }

  /** All vehicles by the newest word of the server. */
  get vehicles(): VehiclePoses {
    return this.#vehicles;
  }

  /** What the player's team has of its vehicles. */
  get stocks(): readonly Stock[] {
    return this.#stocks;
  }

  /** Whether the player is not in the battle, but on the way into it. */
  get isWaiting(): boolean {
    return !this.isAgainstTheDead && this.#condition?.health === 0;
  }

  /** Whether the result is shown, until the next match begins. */
  get isOver(): boolean {
    return this.#standings?.isOver === true;
  }

  /** Whether the player still has to choose how to begin. */
  get isBeginning(): boolean {
    return !this.#hasLived;
  }

  /** Asks to set something up. */
  build(order: BuildOrder): void {
    this.#connection.build(order);
  }

  /** Takes one of the finds that are offered to the player. */
  take(find: Find): void {
    this.#connection.take(find);
  }

  /** What is told of the player in a last stand, null in any other match. */
  get defender(): Defender | null {
    return this.#stand?.defenders.find(({ playerId }) => playerId === this.playerId) ?? null;
  }

  /** Says where the player wants to go from a position that has held. */
  vote(choice: number): void {
    this.#connection.vote(choice);
  }

  /** Asks to carry something else, which comes at the base or with the next life. */
  choose(loadouts: LoadoutSet): void {
    this.#connection.choose(loadouts);
  }

  /** Asks to come in as soon as that is allowed. */
  respawn(): void {
    this.#connection.respawn();
  }

  /** Asks to come back in a vehicle, or on foot. */
  book(arrival: Arrival): void {
    this.#connection.book(arrival);
  }

  /** Asks to come back at one of the points of the map. */
  comeInAt(point: number): void {
    this.#connection.comeInAt(point);
  }

  /** Shows a place to the whole team. */
  pointOut(place: Position): void {
    this.#connection.pointOut(place);
  }

  /** Asks for a change to the room, which comes as a new plan. */
  order(order: RoomOrder): void {
    this.#connection.order(order);
  }

  leave(): void {
    this.#connection.leave();
  }

  /** Forgets the last match and shows where the next one will be. */
  #gather(map: MapId, hour: Hour): void {
    this.#ruins.rebuild();
    this.#player = null;
    this.#stand = null;
    this.#zones = [];
    this.#strongholds = [];
    this.#droppedWeapons = [];
    this.#standings = null;
    this.#vehicles = NO_VEHICLES;
    this.#condition = null;
    this.#stocks = [];
    this.#others = new Others();
    this.#ball = new BallInPlay();
    this.#horde.forget();
    this.#comingShots = [];
    this.#comingEndings = [];
    this.#comingBreaches = [];
    this.#events.gathered();
    // Nobody plays, so nothing has to wait for the map.
    void this.#events.mapEntered(map, hour);
  }

  /** What the player fired is shown in the present already, unlike the shots of others. */
  #end(ending: Ending & { tick: number }): void {
    // The bomb of a match of football goes off where it is shown, whoever has touched it last.
    if (ending.shooterId === this.playerId && ending.weapon !== Weapon.dud) {
      this.#events.burst(ending);
    } else {
      this.#comingEndings.push(ending);
    }
  }

  /** The tank under a gunner as it is shown, null in any other seat. */
  #ownTankAt(now: number): TankPose | null {
    const ride = this.#player?.actor.ride ?? null;
    return ride?.seat === Seat.gunner ? (this.shownAt(now).tanks.find(({ id }) => id === ride.tankId) ?? null) : null;
  }

  #line(change: Partial<Lineup>): void {
    const lineup = this.#room?.lineup ?? null;
    if (lineup !== null) {
      this.#update({ lineup: { ...lineup, ...change } });
    }
  }

  /** The server says nothing about the room before its plan. */
  #update(change: Partial<RoomState>): void {
    if (this.#room !== null) {
      this.#show({ ...this.#room, ...change });
    }
  }

  #show(room: RoomState): void {
    this.#room = room;
    this.#events.roomChanged(room);
  }
}
