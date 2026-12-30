import type { Position } from "@rookmarch/shared/movement/collision";
import type { Team } from "@rookmarch/shared/team";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";

import { EMBLEMS } from "../icons/emblems.ts";
import type { Outline } from "../icons/outline.ts";
import { vehiclePlan } from "../icons/vehicle-outlines.ts";
import { TANK_VOXEL_METRES } from "../scene/tanks/tank-parts.ts";
import { type Blip, Side } from "./blips.ts";
import { AROUND_METRES, AROUND_STEP } from "./paper.ts";

/** What part of the world the paper shows. `turn` is how far it is turned clockwise, in radians. */
export type Framing = { middle: readonly [x: number, z: number]; pixelsPerMetre: number; turn: number };

/** Friends and enemies have the same colours whatever side the player is on. */
const COLORS: Readonly<Record<Side, string>> = {
  [Side.self]: "#ffffff",
  [Side.friend]: "#86cdf5",
  [Side.person]: "#7fe06a",
  [Side.enemy]: "#ff4b2e",
  [Side.nobody]: "#b9b39c",
};
const EDGE = "#15170f";

/** An arrowhead that points to the top. */
const ARROW = new Path2D("M0 -7L5.4 6L0 3L-5.4 6z");
const SQUARE = new Path2D("M-2.5 -2.5h5v5h-5z");

/** Vehicles are never drawn smaller than this, or nobody could tell them apart. In pixels of the page. */
const SMALLEST_VEHICLE = 24;
const EMBLEM = 11;
/** The name over somebody, in pixels of the page. */
const NAME = { above: 15, size: 15 } as const;
const ZONE_PICTURE = 18;
const EDGE_WIDTH = 2.4;
/** How far the player's view is painted on the map, in metres, and how wide, in radians to each side. */
const VIEW = { metres: 46, half: 0.7 } as const;

/** How large the ring of a beacon is, in pixels of the page, and how often it spreads until the beacon goes out. */
const BEACON = { color: "#ffd94a", least: 5, most: 26, rings: 12 } as const;

/** Vehicles are drawn from the same few shapes in every frame. */
const paths = new Map<string, Path2D>();

/** Draws on the paper of the map. Everything is given by where it is in the world. */
export class MapPen {
  readonly #context: CanvasRenderingContext2D;
  readonly #framing: Framing;
  /** Pixels of the canvas for one of the page. */
  readonly #ratio: number;

  constructor(context: CanvasRenderingContext2D, framing: Framing, ratio: number) {
    this.#context = context;
    this.#framing = framing;
    this.#ratio = ratio;
  }

  /** The world of blocks, and the land around it. `ground` is the colour of what lies even further away. */
  terrain(picture: HTMLCanvasElement, around: HTMLCanvasElement, ground: string): void {
    const { width, height } = this.#context.canvas;
    const { middle, pixelsPerMetre, turn } = this.#framing;
    const scale = pixelsPerMetre * BLOCK_METRES;
    this.#context.fillStyle = ground;
    this.#context.fillRect(0, 0, width, height);
    this.#context.save();
    this.#context.translate(width / 2, height / 2);
    this.#context.rotate(turn);
    this.#context.scale(scale, scale);
    this.#context.translate(-middle[0] / BLOCK_METRES, -middle[1] / BLOCK_METRES);
    // The land around is drawn more coarsely, which must not show.
    this.#context.imageSmoothingEnabled = true;
    const [corner, size] = [-AROUND_METRES / BLOCK_METRES, AROUND_STEP / BLOCK_METRES];
    this.#context.drawImage(around, corner, corner, around.width * size, around.height * size);
    this.#context.imageSmoothingEnabled = scale < 1;
    this.#context.drawImage(picture, 0, 0);
    this.#context.restore();
  }

  /** The part of the map that the player looks at. */
  view(place: Position, yaw: number): void {
    const [x, y] = this.#onPaper(place);
    const reach = VIEW.metres * this.#framing.pixelsPerMetre;
    const ahead = this.#framing.turn - yaw - Math.PI / 2;
    const light = this.#context.createRadialGradient(x, y, 0, x, y, reach);
    light.addColorStop(0, "rgb(255 255 255 / 0.34)");
    light.addColorStop(1, "rgb(255 255 255 / 0)");
    this.#context.fillStyle = light;
    this.#context.beginPath();
    this.#context.moveTo(x, y);
    this.#context.arc(x, y, reach, ahead - VIEW.half, ahead + VIEW.half);
    this.#context.fill();
  }

  blip({ side, name, place, yaw, model, isBeast, freshness }: Blip): void {
    const color = COLORS[side];
    this.#context.globalAlpha = 0.25 + freshness * 0.75;
    if (model === null) {
      const turn = isBeast ? 0 : this.#framing.turn - yaw;
      this.#at(place, turn, this.#ratio, () => {
        this.#fill(isBeast ? SQUARE : ARROW, color, EDGE_WIDTH);
      });
    } else {
      const plan = vehiclePlan(model);
      const length = Math.max(plan.width, plan.height);
      const real = length * TANK_VOXEL_METRES * this.#framing.pixelsPerMetre;
      const scale = Math.max(SMALLEST_VEHICLE * this.#ratio, real) / length;
      this.#at(place, this.#framing.turn - yaw, scale, () => {
        this.#shape(plan, color, scale);
      });
    }
    this.#context.globalAlpha = 1;
    if (name !== null) {
      const [x, y] = this.#onPaper(place);
      this.#write(name, x, y - NAME.above * this.#ratio, { size: NAME.size, color });
    }
  }

  /** Something that stands where it is, upright and `size` pixels of the page high. */
  sign(outline: Outline, place: Position, color: string, size: number): void {
    const scale = (size * this.#ratio) / Math.max(outline.width, outline.height);
    this.#at(place, 0, scale, () => {
      this.#context.translate(-outline.x - outline.width / 2, -outline.y - outline.height / 2);
      this.#shape(outline, color, scale);
    });
  }

  /** Where a team starts. That of the player stays at the edge when it lies beyond it. */
  base(team: Team, place: Position, isOwn: boolean): void {
    const { width, height } = this.#context.canvas;
    const margin = (EMBLEM + 3) * this.#ratio;
    const [x, y] = this.#onPaper(place);
    const spot = isOwn
      ? ([Math.min(width - margin, Math.max(margin, x)), Math.min(height - margin, Math.max(margin, y))] as const)
      : ([x, y] as const);
    this.#on(spot, 0, (EMBLEM / 10) * this.#ratio, () => {
      if (isOwn) {
        this.#context.strokeStyle = COLORS[Side.self];
        this.#context.lineWidth = 2;
        this.#context.beginPath();
        this.#context.arc(0, 0, 11.4, 0, Math.PI * 2);
        this.#context.stroke();
      }
      for (const { path, color } of EMBLEMS[team]) {
        this.#context.fillStyle = color;
        this.#context.fill(pathOf(path));
      }
    });
  }

  /** A place that both teams want. Its letter or its picture stays at the edge when it lies beyond it. */
  zone(sign: string | Outline, place: Position, metres: number, color: string): void {
    const { width, height } = this.#context.canvas;
    const [x, y] = this.#onPaper(place);
    const reach = metres * this.#framing.pixelsPerMetre;
    this.#context.beginPath();
    this.#context.arc(x, y, reach, 0, Math.PI * 2);
    this.#context.fillStyle = color;
    this.#context.globalAlpha = 0.3;
    this.#context.fill();
    this.#context.globalAlpha = 1;
    this.#context.lineWidth = 2 * this.#ratio;
    this.#context.strokeStyle = color;
    this.#context.stroke();
    const margin = 12 * this.#ratio;
    const across = Math.min(width - margin, Math.max(margin, x));
    const down = Math.min(height - margin, Math.max(margin, y));
    if (typeof sign === "string") {
      this.#write(sign, across, down, { size: 22, color });
      return;
    }
    const scale = (ZONE_PICTURE * this.#ratio) / Math.max(sign.width, sign.height);
    this.#on([across, down], 0, scale, () => {
      this.#context.translate(-sign.x - sign.width / 2, -sign.y - sign.height / 2);
      this.#shape(sign, color, scale);
    });
  }

  #write(text: string, x: number, y: number, { size, color }: { size: number; color: string }): void {
    this.#context.font = `${size * this.#ratio}px "Jersey 10", sans-serif`;
    this.#context.textAlign = "center";
    this.#context.textBaseline = "middle";
    this.#context.lineWidth = 3 * this.#ratio;
    this.#context.strokeStyle = EDGE;
    this.#context.fillStyle = color;
    this.#context.strokeText(text, x, y);
    this.#context.fillText(text, x, y);
  }

  /** Something that somebody has pointed out: a ring that spreads again and again. `age` is from 0 to 1. */
  beacon(place: Position, age: number): void {
    const [x, y] = this.#onPaper(place);
    const share = (age * BEACON.rings) % 1;
    this.#context.strokeStyle = BEACON.color;
    this.#context.fillStyle = BEACON.color;
    this.#context.lineWidth = 3 * this.#ratio;
    this.#context.globalAlpha = 1 - share;
    this.#circle(x, y, BEACON.least + (BEACON.most - BEACON.least) * share);
    this.#context.stroke();
    this.#context.globalAlpha = 1;
    this.#context.strokeStyle = EDGE;
    this.#circle(x, y, BEACON.least);
    this.#context.stroke();
    this.#context.fill();
  }

  /** `radius` is in pixels of the page. */
  #circle(x: number, y: number, radius: number): void {
    this.#context.beginPath();
    this.#context.arc(x, y, radius * this.#ratio, 0, Math.PI * 2);
  }

  /** Which way north is, at the edge of a map that turns. */
  north(): void {
    const { width, height } = this.#context.canvas;
    const { turn } = this.#framing;
    const reach = Math.min(width, height) / 2 - 9 * this.#ratio;
    const [aside, up] = [Math.sin(turn), Math.cos(turn)];
    // To the edge of a square and not of a circle.
    const stretch = reach / Math.max(Math.abs(aside), Math.abs(up));
    this.#write("N", width / 2 + aside * stretch, height / 2 - up * stretch, { size: 17, color: COLORS[Side.self] });
  }

  /** `scale` is how many pixels of the canvas a unit of the outline takes. */
  #shape({ layers }: Outline, color: string, scale: number): void {
    for (const { path, isDim } of layers) {
      this.#fill(pathOf(path), color, (EDGE_WIDTH * this.#ratio) / scale);
      if (isDim) {
        this.#context.fillStyle = "rgb(21 23 15 / 0.45)";
        this.#context.fill(pathOf(path));
      }
    }
  }

  #fill(path: Path2D, color: string, edge: number): void {
    this.#context.lineWidth = edge;
    this.#context.lineJoin = "round";
    this.#context.strokeStyle = EDGE;
    this.#context.stroke(path);
    this.#context.fillStyle = color;
    this.#context.fill(path);
  }

  #at(place: Position, turn: number, scale: number, draw: () => void): void {
    this.#on(this.#onPaper(place), turn, scale, draw);
  }

  #on([x, y]: readonly [number, number], turn: number, scale: number, draw: () => void): void {
    this.#context.save();
    this.#context.translate(x, y);
    this.#context.rotate(turn);
    this.#context.scale(scale, scale);
    draw();
    this.#context.restore();
  }

  #onPaper([x, , z]: Position): readonly [x: number, y: number] {
    const { width, height } = this.#context.canvas;
    const { middle, pixelsPerMetre, turn } = this.#framing;
    const [east, south] = [(x - middle[0]) * pixelsPerMetre, (z - middle[1]) * pixelsPerMetre];
    return [
      width / 2 + east * Math.cos(turn) - south * Math.sin(turn),
      height / 2 + east * Math.sin(turn) + south * Math.cos(turn),
    ];
  }
}

function pathOf(path: string): Path2D {
  const known = paths.get(path) ?? new Path2D(path);
  paths.set(path, known);
  return known;
}
