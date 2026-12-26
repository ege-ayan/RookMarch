import { buildVillage, VILLAGE_SPAWN } from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import { BLOCK_METRES, WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { Controls } from "../controls/controls.ts";
import { type Viewpoint, WorldView } from "../scene/world-view.ts";
import type { Settings } from "../settings.ts";
import { FrameMeter, type FrameReport } from "./frame-meter.ts";
import { LocalPlayer } from "./local-player.ts";

export type GameReport = FrameReport & { feet: Position | null };

export type GameEvents = {
  /** The mouse steers the player, or it is free again. */
  lockChanged: (isLocked: boolean) => void;
  /** Called twice a second. */
  reported: (report: GameReport) => void;
};

const CENTRE_METRES = (WORLD_BLOCKS.x * BLOCK_METRES) / 2;
const FLIGHT = { radius: 62, height: 36, secondsAround: 150, pitch: -0.36 } as const;

/** Runs on a canvas from construction until `dispose`. Circles above the map while nobody plays. */
export class Game {
  readonly #world = new VoxelWorld();
  readonly #view: WorldView;
  readonly #controls: Controls;
  readonly #events: GameEvents;
  readonly #meter = new FrameMeter();
  #player: LocalPlayer | null = null;
  #lastFrameAt = performance.now();
  #nextFrame: number;

  constructor(canvas: HTMLCanvasElement, settings: Settings, events: GameEvents) {
    buildVillage(this.#world);
    this.#events = events;
    this.#view = new WorldView(canvas, this.#world, settings.renderHeight);
    this.#controls = new Controls(canvas, VILLAGE_SPAWN.yaw, settings.sensitivity, events.lockChanged);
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

  /** Puts a player on the map. */
  enter(): void {
    this.#controls.yaw = VILLAGE_SPAWN.yaw;
    this.#controls.pitch = 0;
    this.#player = new LocalPlayer(this.#world, VILLAGE_SPAWN.feet);
  }

  leave(): void {
    this.#controls.unlock();
    this.#player = null;
  }

  /** Lets the mouse and keyboard steer. Must follow a click or a key press. */
  takeControl(): Promise<void> {
    return this.#controls.lock();
  }

  dispose(): void {
    cancelAnimationFrame(this.#nextFrame);
    this.#controls.dispose();
    this.#view.dispose();
  }

  readonly #frame = (now: number): void => {
    this.#nextFrame = requestAnimationFrame(this.#frame);
    this.#player?.advance((now - this.#lastFrameAt) / 1000, this.#controls.read());
    this.#lastFrameAt = now;
    const cost = this.#view.draw(this.#viewpoint(now));
    const report = this.#meter.count(now, cost);
    if (report !== null) {
      this.#events.reported({ ...report, feet: this.#player?.state.feet ?? null });
    }
  };

  #viewpoint(now: number): Viewpoint {
    if (this.#player !== null) {
      return { eyes: this.#player.eyes(), yaw: this.#controls.yaw, pitch: this.#controls.pitch };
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
