import { buildVillage, VILLAGE_SPAWN_YAW } from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import { CROUCHED, STANDING } from "@rookmarch/shared/movement/player";
import type { PlayerPose } from "@rookmarch/shared/protocol/server-message";
import { BLOCK_METRES, WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { Controls } from "../controls/controls.ts";
import { type NetworkConditions, networkConditions } from "../network/simulated-network.ts";
import { type Viewpoint, WorldView } from "../scene/world-view.ts";
import type { Settings } from "../settings.ts";
import { FrameMeter, type FrameReport } from "./frame-meter.ts";
import { Match, type RoomState, type Visit } from "./match.ts";
import { type NameTag, NameTags } from "./name-tags.ts";

export type GameReport = FrameReport & {
  /** Null while nobody plays. */
  player: { feet: Position; corrections: number } | null;
};

export type GameEvents = {
  /** The mouse steers the player, or it is free again. */
  lockChanged: (isLocked: boolean) => void;
  /** Called twice a second. */
  reported: (report: GameReport) => void;
  roomChanged: (room: RoomState) => void;
  /** The connection to the room ended without `leave`. */
  closed: (closeCode: number) => void;
};

/** What the game draws to: the scene, and the names over it. */
export type GameSurface = { canvas: HTMLCanvasElement; nameTags: HTMLElement };

const CENTRE_METRES = (WORLD_BLOCKS.x * BLOCK_METRES) / 2;
const FLIGHT = { radius: 62, height: 36, secondsAround: 150, pitch: -0.36 } as const;

const NAME_TAG = { aboveHead: 0.25, visibleMetres: 60 } as const;

/** Runs on a surface from construction until `dispose`. Circles above the map while nobody plays. */
export class Game {
  readonly #world = new VoxelWorld();
  readonly #view: WorldView;
  readonly #nameTags: NameTags;
  readonly #controls: Controls;
  readonly #events: GameEvents;
  readonly #meter = new FrameMeter();
  readonly #conditions: NetworkConditions | null;
  #match: Match | null = null;
  #lastFrameAt = performance.now();
  #nextFrame: number;

  constructor({ canvas, nameTags }: GameSurface, settings: Settings, events: GameEvents) {
    buildVillage(this.#world);
    this.#events = events;
    this.#conditions = networkConditions(location.search);
    this.#view = new WorldView(canvas, this.#world, settings.renderHeight);
    this.#nameTags = new NameTags(nameTags);
    this.#controls = new Controls(canvas, VILLAGE_SPAWN_YAW, settings.sensitivity, events.lockChanged);
    this.#nextFrame = requestAnimationFrame(this.#frame);
  }

  /** Settles once the whole map is shown. */
  loaded(): Promise<void> {
    return this.#view.complete();
  }

  apply({ renderHeight, sensitivity }: Settings): void {
    this.#view.setRenderHeight(renderHeight);
    this.#controls.sensitivity = sensitivity;
  }

  /** Joins the match in a room. */
  enter(visit: Visit): void {
    this.#match = new Match(this.#world, visit, this.#conditions, {
      roomChanged: this.#events.roomChanged,
      closed: this.#events.closed,
      spawned: (yaw) => {
        this.#controls.yaw = yaw;
        this.#controls.pitch = 0;
      },
    });
  }

  leave(): void {
    this.#controls.unlock();
    this.#match?.leave();
    this.#match = null;
  }

  /** Lets the mouse and keyboard steer. Must follow a click or a key press. */
  takeControl(): Promise<void> {
    return this.#controls.lock();
  }

  dispose(): void {
    cancelAnimationFrame(this.#nextFrame);
    this.leave();
    this.#controls.dispose();
    this.#view.dispose();
  }

  readonly #frame = (now: number): void => {
    this.#nextFrame = requestAnimationFrame(this.#frame);
    const seconds = (now - this.#lastFrameAt) / 1000;
    this.#lastFrameAt = now;
    this.#match?.advance(seconds, this.#controls.read());
    const others = this.#match?.othersAt(now) ?? [];
    const viewpoint = this.#viewpoint(now);
    const cost = this.#view.draw(viewpoint, others, seconds);
    this.#nameTags.show(this.#tagsOf(others, viewpoint.eyes));
    const report = this.#meter.count(now, cost);
    if (report !== null) {
      this.#events.reported({ ...report, player: this.#playerReport() });
    }
  };

  #playerReport(): GameReport["player"] {
    const player = this.#match?.player ?? null;
    return player === null ? null : { feet: player.state.feet, corrections: player.corrections };
  }

  #tagsOf(others: readonly PlayerPose[], eyes: Position): NameTag[] {
    const names = this.#match?.names ?? new Map<number, string>();
    return others.flatMap(({ id, feet: [x, y, z], isCrouched }) => {
      const head: Position = [x, y + (isCrouched ? CROUCHED : STANDING).height + NAME_TAG.aboveHead, z];
      const isNear = Math.hypot(x - eyes[0], y - eyes[1], z - eyes[2]) < NAME_TAG.visibleMetres;
      const place = isNear ? this.#view.inPicture(head) : null;
      const name = names.get(id);
      return place === null || name === undefined ? [] : [{ id, name, place }];
    });
  }

  #viewpoint(now: number): Viewpoint {
    const player = this.#match?.player ?? null;
    if (player !== null) {
      return { eyes: player.eyes(), yaw: this.#controls.yaw, pitch: this.#controls.pitch };
    }
    const angle = (now / 1000 / FLIGHT.secondsAround) * Math.PI * 2;
    const eyes: Position = [
      CENTRE_METRES + Math.sin(angle) * FLIGHT.radius,
      FLIGHT.height,
      CENTRE_METRES + Math.cos(angle) * FLIGHT.radius,
    ];
    return { eyes, yaw: angle, pitch: FLIGHT.pitch };
  }
}
