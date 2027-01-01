import { Arena } from "@rookmarch/server/match/arena";
import { Room } from "@rookmarch/server/match/room";
import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { type LoadoutSet, PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { MUSTANG_BOMB } from "@rookmarch/shared/combat/plane-arms";
import { idle } from "@rookmarch/shared/combat/soldier";
import { shatter } from "@rookmarch/shared/destruction/shatter";
import { Hour } from "@rookmarch/shared/maps/hour";
import { buildStage } from "@rookmarch/shared/maps/stage";
import { type PlayerInput, Slot } from "@rookmarch/shared/movement/player";
import {
  encodeArrival,
  encodeChunkRequest,
  encodeCommands,
  encodeHello,
  encodeLoadout,
  encodeRespawn,
} from "@rookmarch/shared/protocol/client-message";
import { hullsAsSent } from "@rookmarch/shared/protocol/poses";
import { decodeServerMessage, type ServerMessage, ServerMessageType } from "@rookmarch/shared/protocol/server-message";
import { USUAL_LENGTH } from "@rookmarch/shared/room-plan";
import { Mode } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import type { Arrival } from "@rookmarch/shared/vehicles/arrival";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { Seat, VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { ArrivalTimes, type NetworkConditions, networkConditions } from "#/network/simulated-network.ts";
import { LocalPlayer } from "#/play/local-player.ts";
import { Others } from "#/play/others.ts";
import { Ruins } from "#/play/ruins.ts";

const TICK_MS = 1000 / 60;
const FRAME_MS = 1000 / 144;

const stage = buildStage(VILLAGE);
const arena = new Arena(stage);

function village(): VoxelWorld {
  return arena.open().world;
}

function openRoom(): Room {
  return new Room({
    hasHost: false,
    settings: {
      mode: Mode.battle,
      map: VILLAGE.id,
      hour: Hour.day,
      nightAct: 1,
      hasFriendlyFire: false,
      ...USUAL_LENGTH,
      isOpen: true,
    },
    bots: [],
    arenaOf: () => arena,
    random: Math.random,
    visited: () => undefined,
  });
}

/** The same numbers from 0 to 1 every time. */
function repeatable(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

/** Packets on their way in one direction, by a clock that the test moves. */
class Wire {
  readonly #arrivals: ArrivalTimes;
  #underway: { packet: Uint8Array; at: number }[] = [];

  constructor(conditions: NetworkConditions, seed: number) {
    this.#arrivals = new ArrivalTimes(conditions, repeatable(seed));
  }

  send(packet: Uint8Array, now: number): void {
    this.#underway.push({ packet, at: this.#arrivals.next(now) });
  }

  arrived(now: number): Uint8Array[] {
    const due = this.#underway.filter(({ at }) => at <= now);
    this.#underway = this.#underway.filter(({ at }) => at > now);
    return due.map(({ packet }) => packet);
  }
}

/** Someone with a computer and a line of their own. */
class RemotePlayer {
  local: LocalPlayer | null = null;
  readonly world = village();
  bursts = 0;
  /** How many blocks people have put up or taken away. */
  built = 0;
  /** How many blocks their own tank has driven through. */
  crushed = 0;
  readonly ruins = new Ruins(this.world, {
    replaced: () => undefined,
    isAstray: (chunk) => {
      this.#up.send(encodeChunkRequest(chunk), this.#now);
    },
    foreseen: ({ broken }) => {
      this.crushed += broken.length;
    },
    mistaken: () => undefined,
  });
  readonly others = new Others();
  readonly #up: Wire;
  readonly #down: Wire;
  readonly #connection = {
    send: (packet: Uint8Array): void => {
      this.#down.send(packet, this.#now);
    },
    close: (code: number): void => {
      throw new Error(`The server closed the connection with ${code}.`);
    },
  };
  #now = 0;

  /** `arrival` is what they come into the battle in. */
  constructor(conditions: NetworkConditions, seed: number, arrival: Arrival = null) {
    this.#up = new Wire(conditions, seed);
    this.#down = new Wire(conditions, seed + 1);
    this.#up.send(encodeHello("Ege", PRESETS[Trade.rifleman]), 0);
    this.#up.send(encodeArrival(arrival), 0);
    this.#up.send(encodeRespawn(), 0);
  }

  deliverTo(room: Room, now: number): void {
    this.#now = now;
    for (const packet of this.#up.arrived(now)) {
      room.receive(this.#connection, packet);
    }
  }

  frame(now: number, input: PlayerInput, milliseconds = FRAME_MS): void {
    this.receive(now);
    const { commands } = this.local?.advance(milliseconds / 1000, input) ?? { commands: [] };
    if (commands.length > 0) {
      this.#up.send(encodeCommands({ seenTick: this.others.tickAt(now), commands }), now);
    }
  }

  receive(now: number): void {
    for (const packet of this.#down.arrived(now)) {
      const message = decodeServerMessage(packet);
      if (message.type === ServerMessageType.welcome) {
        this.local = new LocalPlayer(this.world, this.ruins, { ...message, id: message.playerId });
      } else if (message.type === ServerMessageType.snapshot) {
        if (this.local !== null) {
          this.local.hulls = hullsAsSent(message.vehicles.tanks);
          this.local.reconcile(message.lastCommand, message.self);
        }
        if (message.health === 0) {
          this.#up.send(encodeRespawn(), now);
        }
        this.others.heard(message.tick, { ...message.vehicles, poses: message.others, crates: message.crates }, now);
      } else {
        this.#change(message);
      }
    }
  }

  /** Takes in what is said of the world's blocks. */
  #change(message: ServerMessage): void {
    if (message.type === ServerMessageType.burst) {
      this.bursts += 1;
      this.ruins.burst(message);
    } else if (message.type === ServerMessageType.crush) {
      this.ruins.crush(message);
    } else if (message.type === ServerMessageType.blocks) {
      this.built += message.blocks.length;
      this.ruins.build(message.blocks);
    } else if (message.type === ServerMessageType.chunkChanges) {
      this.ruins.replace(message);
    } else if (message.type === ServerMessageType.chunkChecksum) {
      this.ruins.check(message);
    }
  }
}

const REARMING_TICKS = 400;
const ASKING_TICKS = 60;

/** Someone of whom only the noise matters: fires rockets all over the village, or puts up sandbags in it. */
class Rocketeer {
  readonly #connection = { send: () => undefined, close: () => undefined };
  readonly #seed: number;
  readonly #isBuilder: boolean;
  #sequence = 0;

  constructor(room: Room, seed: number) {
    this.#seed = seed;
    this.#isBuilder = seed % 7 === 0;
    room.receive(this.#connection, encodeHello(`Rocketeer ${seed}`, this.#loadouts));
  }

  get #loadouts(): LoadoutSet {
    const { [Team.allies]: allied, [Team.axis]: german, ...others } = PRESETS[Trade.tankHunter];
    const utility = this.#isBuilder ? Weapon.sandbags : Weapon.grenade;
    return { ...others, [Team.allies]: { ...allied, utility }, [Team.axis]: { ...german, utility } };
  }

  play(room: Room, tick: number): void {
    this.#sequence += 1;
    if (tick % ASKING_TICKS === 0) {
      room.receive(this.#connection, encodeRespawn());
    }
    if (tick % REARMING_TICKS === 0) {
      // Whoever changes what they carry at their base gets new rockets.
      room.receive(this.#connection, encodeLoadout(PRESETS[Trade.rifleman]));
      room.receive(this.#connection, encodeLoadout(this.#loadouts));
    }
    const eastOrWest = this.#seed % 2 === 0 ? -Math.PI / 2 : Math.PI / 2;
    const yaw = eastOrWest + Math.sin(tick * 0.013 + this.#seed) * 0.7;
    const pitch = Math.sin(tick * 0.031 + this.#seed * 2) * 0.12;
    // Nobody may build where soldiers start.
    const forward = this.#isBuilder ? 1 : 0;
    const utility = tick % (this.#isBuilder ? 90 : 40) < 2;
    const input = { ...still, forward, yaw, pitch, slot: Slot.first, fire: tick % 2 === 0, utility };
    room.receive(this.#connection, encodeCommands({ seenTick: tick, commands: [{ sequence: this.#sequence, input }] }));
  }
}

/** Runs about like someone in a fight: turning, jumping, crouching and changing direction. */
function restless(now: number): PlayerInput {
  const seconds = now / 1000;
  return {
    forward: seconds % 7 < 6 ? 1 : -1,
    right: Math.round(Math.sin(seconds * 1.7)),
    yaw: -Math.PI / 2 + Math.sin(seconds * 0.9) * 1.5,
    pitch: Math.sin(seconds) * 0.4,
    jump: seconds % 3 < 0.2,
    sprint: seconds % 5 < 3,
    crouch: seconds % 11 > 10,
    prone: seconds % 19 > 16,
    fire: seconds % 0.5 < 0.2,
    aim: seconds % 13 > 10,
    reload: seconds % 17 < 0.1,
    use: false,
    light: false,
    utility: seconds % 9 < 0.4,
    melee: seconds % 8 < 0.1,
    lean: Math.round(Math.sin(seconds * 0.6)),
    slot: seconds % 23 < 0.1 ? Slot.second : Slot.first,
  };
}

/** Drives about without rest. */
function driver(now: number): PlayerInput {
  const seconds = now / 1000;
  return {
    ...still,
    forward: seconds % 9 < 7 ? 1 : -1,
    right: Math.round(Math.sin(seconds * 0.8) * 1.2),
    yaw: Math.sin(seconds * 0.5) * 3,
    pitch: Math.sin(seconds) * 0.2,
    fire: seconds % 3 < 0.5,
  };
}

/** Throws an aircraft about high up, rolling, shooting and bombing. */
function pilot(player: RemotePlayer, now: number): PlayerInput {
  const { actor } = player.local ?? { actor: null };
  const seconds = now / 1000;
  const isLow = actor?.ride?.seat === Seat.pilot && actor.ride.plane.place[1] < 91;
  return {
    ...still,
    forward: Math.round(Math.sin(seconds * 0.4)),
    right: Math.round(Math.sin(seconds * 1.3)),
    yaw: Math.sin(seconds * 0.23) * 3,
    pitch: isLow ? 0.6 : Math.sin(seconds * 0.7) * 0.8,
    fire: seconds % 3 < 1,
    jump: seconds % 6 < 0.5,
  };
}

const still = idle({ yaw: 0, pitch: 0 }, { isCrouched: false });

/** How something moved from one frame to the next. */
class Motion {
  frames = 0;
  frozenFrames = 0;
  /** Metres per second. */
  fastest = 0;
  #last: readonly number[] | null = null;

  add(place: readonly number[] | null): void {
    if (place !== null && this.#last !== null) {
      const moved = distance(place, this.#last);
      this.frames += 1;
      this.frozenFrames += moved === 0 ? 1 : 0;
      this.fastest = Math.max(this.fastest, moved / (FRAME_MS / 1000));
    }
    this.#last = place;
  }
}

/** Calls `frame` 144 times a second for a minute, with the ticks of the match in between. */
function playMinute(players: readonly RemotePlayer[], frame: (now: number) => void): void {
  const room = openRoom();
  let ticks = 0;
  for (let now = 0; now < 60_000; now += FRAME_MS) {
    for (; (ticks + 1) * TICK_MS <= now; ticks += 1) {
      for (const player of players) {
        player.deliverTo(room, now);
      }
      room.step();
    }
    frame(now);
  }
}

describe("a match over a bad network", () => {
  it.each([11, 501, 9001])("stays smooth at 150 ms and 2%% loss (losses %d)", (seed) => {
    const conditions = { lag: 150, loss: 0.02 };
    const runner = new RemotePlayer(conditions, seed);
    const watcher = new RemotePlayer(conditions, seed + 66);
    const eyes = new Motion();
    const seen = new Motion();
    playMinute([runner, watcher], (now) => {
      runner.frame(now, restless(now));
      watcher.frame(now, still);
      // It may blow itself up, and starts again elsewhere.
      eyes.add(runner.local?.soldier.isAlive === true ? runner.local.eyes() : null);
      const [pose] = watcher.others.at(now).poses;
      seen.add(pose?.isAlive === true ? pose.feet : null);
    });
    expect(runner.local?.corrections).toBe(0);
    // Sprinting downwards while standing up is quick, but nowhere near a jump of the view.
    expect(eyes.fastest).toBeLessThan(20);
    expect(eyes.frozenFrames / eyes.frames).toBeLessThan(0.1);
    // Another player may skip a little when two packets in a row are held up.
    expect(seen.fastest * (FRAME_MS / 1000)).toBeLessThan(1.3);
    // All of the minute but the start and the seconds that it may lie dead.
    expect(seen.frames).toBeGreaterThan(7000);
    expect(seen.frozenFrames / seen.frames).toBeLessThan(0.3);
  });

  it.each([11, 501, 9001])("drives a tank smoothly at 150 ms and 2%% loss (losses %d)", (seed) => {
    const conditions = { lag: 150, loss: 0.02 };
    const crew = new RemotePlayer(conditions, seed, { type: VehicleKind.tank, kind: TankKind.medium });
    const watcher = new RemotePlayer(conditions, seed + 66);
    const own = new Motion();
    const seen = new Motion();
    playMinute([crew, watcher], (now) => {
      crew.frame(now, driver(now));
      watcher.frame(now, still);
      own.add(crew.local?.tank()?.place ?? null);
      seen.add(watcher.others.at(now).tanks[0]?.place ?? null);
    });
    // The server is the first to know when a shell takes away the wall that the tank leans on.
    expect(crew.local?.corrections).toBeLessThanOrEqual(1);
    // It has broken through walls on its way, and both sides agree on what is left of them.
    expect(crew.crushed).toBeGreaterThan(50);
    expect(crew.ruins.replacements).toBe(0);
    expect(own.frames).toBeGreaterThan(7000);
    // Full speed is 9 m/s, and a little more downhill.
    expect(own.fastest).toBeLessThan(11);
    // Two packets lost in a row hold up a tank at full speed for more than a metre.
    expect(seen.fastest * (FRAME_MS / 1000)).toBeLessThan(1.5);
  });

  it.each([11, 501, 9001])("flies smoothly at 150 ms and 2%% loss (losses %d)", (seed) => {
    const conditions = { lag: 150, loss: 0.02 };
    const flyer = new RemotePlayer(conditions, seed, { type: VehicleKind.plane, kind: PlaneKind.fighter });
    const watcher = new RemotePlayer(conditions, seed + 66);
    const own = new Motion();
    const seen = new Motion();
    playMinute([flyer, watcher], (now) => {
      flyer.frame(now, pilot(flyer, now));
      watcher.frame(now, still);
      own.add(flyer.local?.plane()?.place ?? null);
      const [plane] = watcher.others.at(now).planes;
      seen.add(plane?.place ?? null);
    });
    expect(flyer.local?.corrections).toBe(0);
    expect(flyer.local?.actor.ride?.seat).toBe(Seat.pilot);
    expect(own.frames).toBeGreaterThan(7000);
    // No aircraft gets faster than 72 m/s.
    expect(own.fastest).toBeLessThan(80);
    // It hangs there for the one frame before its pilot's first command.
    expect(own.frozenFrames).toBeLessThanOrEqual(1);
    // Whoever watches sees it skip by a few metres at most when packets are held up.
    expect(seen.fastest * (FRAME_MS / 1000)).toBeLessThan(9);
  });

  it("leaves everyone with the same blocks after 200 bursts, even who joins late", () => {
    const room = openRoom();
    const conditions = { lag: 150, loss: 0.02 };
    const early = new RemotePlayer(conditions, 11);
    const late = new RemotePlayer(conditions, 501);
    // Whoever has other blocks than the server, for whatever reason, is put right.
    const astray = new RemotePlayer(conditions, 9001);
    const rocketeers = Array.from({ length: 21 }, (_, seed) => new Rocketeer(room, seed));
    // The first of them has started the match.
    const world = room.match?.world ?? village();
    const watchers = [early, astray];
    let tick = 0;
    const pass = (ticks: number, shooting: readonly Rocketeer[]): void => {
      for (const end = tick + ticks; tick < end; tick += 1) {
        for (const player of watchers) {
          player.deliverTo(room, tick * TICK_MS);
          player.frame(tick * TICK_MS, still, TICK_MS);
        }
        for (const rocketeer of shooting) {
          rocketeer.play(room, tick);
        }
        room.step();
      }
    };
    pass(1200, rocketeers);
    watchers.push(late);
    pass(1200, rocketeers);
    // In a chunk that the server has damaged too, as it compares no others.
    shatter(astray.world, [264, 20, 152], MUSTANG_BOMB.blast.power);
    pass(1500, rocketeers);
    // Until nothing is in the air any more, and every damaged chunk has been compared.
    pass(600 + world.changedChunks.length * 15, []);
    expect(early.bursts).toBeGreaterThanOrEqual(200);
    expect(late.bursts).toBeLessThan(early.bursts);
    expect(early.built).toBeGreaterThan(20);
    for (const player of watchers) {
      expect(player.world.changedChunks.toSorted(byNumber)).toEqual(world.changedChunks.toSorted(byNumber));
      for (const chunk of world.changedChunks) {
        expect(player.world.checksum(chunk)).toBe(world.checksum(chunk));
      }
    }
    expect([early, late].map(({ ruins }) => ruins.replacements)).toEqual([0, 0]);
    expect(astray.ruins.replacements).toBeGreaterThan(0);
  });

  it("keeps packets in order and holds up what follows a lost one", () => {
    const lost = [false, true, false, false];
    const arrivals = new ArrivalTimes({ lag: 100, loss: 0.5 }, () => (lost.shift() === true ? 0 : 1));
    expect([0, 10, 20, 300].map((sentAt) => arrivals.next(sentAt))).toEqual([50, 260, 260, 350]);
  });

  it("reads the conditions from the address", () => {
    expect(networkConditions("?lag=150&loss=2")).toEqual({ lag: 150, loss: 0.02 });
    expect(networkConditions("?lag=-5&loss=many")).toBeNull();
    expect(networkConditions("")).toBeNull();
  });
});

function byNumber(one: number, other: number): number {
  return one - other;
}

function distance(one: readonly number[], other: readonly number[]): number {
  return Math.hypot(...one.map((value, axis) => value - (other[axis] ?? 0)));
}
