import type { Area, FlatPlace, GameMap } from "@rookmarch/shared/maps/game-map";
import type { Hour } from "@rookmarch/shared/maps/hour";
import type { Position } from "@rookmarch/shared/movement/collision";
import { CrateKind } from "@rookmarch/shared/protocol/poses";
import { GUN_TRAITS } from "@rookmarch/shared/vehicles/fixed-gun";
import { WORLD_METRES } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { ZONE_METRES } from "@rookmarch/shared/zones";

import { STRONGHOLDS } from "../hud/stronghold-looks.ts";
import type { Outline } from "../icons/outline.ts";
import { AMMO_BOX, BANDAGE, MINE } from "../icons/pixel-icons.ts";
import { weaponOutline } from "../icons/weapon-outlines.ts";
import type { ShownBeacon } from "../play/beacons.ts";
import type { Roster } from "../play/cast.ts";
import { planeOf, type Scenery, tankOf } from "../play/scenery.ts";
import { colorOf } from "../scene/chunks/block-textures.ts";
import { HOLDER_COLORS } from "../scene/zones/holder.ts";
import type { ShownZone } from "../scene/zones/zones-view.ts";
import { baseOf } from "./bases.ts";
import { enemiesOf, friendsOf, type Self, seenEnemies, selfOn, watchersOf } from "./blips.ts";
import { Lookout } from "./lookout.ts";
import { type Framing, MapPen } from "./map-pen.ts";
import { AROUND_PIXELS, type Paper } from "./paper.ts";
import { Terrain } from "./terrain.ts";

/** How the map is shown, which is also the class of its canvas. */
export const MapMode = { corner: "corner", whole: "whole", deployment: "deployment" } as const;
export type MapMode = (typeof MapMode)[keyof typeof MapMode];

export type MapFrame = {
  /** Null while there is none. */
  mode: MapMode | null;
  map: GameMap;
  /** Whether this is a night of the dead. */
  isNight: boolean;
  hour: Hour;
  scenery: Scenery;
  /** What the match is about, if it is about zones. */
  zones: readonly ShownZone[];
  roster: Roster;
  self: Self;
  beacons: readonly ShownBeacon[];
  /** The middles of all clouds of smoke. */
  smoke: readonly Position[];
  now: number;
  seconds: number;
};

/** How many metres the small map shows to each side of the player. */
const RANGE = { onFoot: 62, atNight: 40, driving: 105, flying: 210 } as const;
/** How quickly the small map gets to another range: this share is left after a second. */
const RANGE_LEFT_PER_SECOND = 0.02;
/** What is shown around the part of a map that a night takes place in, in metres. */
const NIGHT_MARGIN = 6;
/** Screens finer than this are not worth the work. */
const FINEST = 2;
const SIGNS = { gun: 20, crate: 14 } as const;
const SIGN_COLOR = "#e8dcb5";
const CRATE_SIGNS: Readonly<Record<CrateKind, Outline>> = {
  [CrateKind.ammunition]: AMMO_BOX,
  [CrateKind.medicine]: BANDAGE,
  [CrateKind.mine]: MINE,
};

/** The map of the battle, in the corner of the picture or as large as that. It knows only what the team sees. */
export class BattleMap {
  readonly #canvas: HTMLCanvasElement;
  readonly #terrain: Terrain;
  /** The land around the world of blocks, where nothing ever changes. */
  readonly #around = document.createElement("canvas");
  readonly #world: VoxelWorld;
  #isDrawn = false;
  readonly #lookout: Lookout;
  readonly #resizes: ResizeObserver;
  #range: number = RANGE.onFoot;
  #mode: MapMode | null = null;
  /** Pixels of the canvas for one of the page. */
  #ratio = 1;
  /** What the last frame showed, null for no map. */
  #framing: Framing | null = null;

  constructor(canvas: HTMLCanvasElement, world: VoxelWorld) {
    this.#canvas = canvas;
    this.#terrain = new Terrain(world);
    this.#world = world;
    this.#around.width = AROUND_PIXELS.width;
    this.#around.height = AROUND_PIXELS.height;
    this.#lookout = new Lookout(world);
    this.#resizes = new ResizeObserver(() => {
      this.#fit();
    });
    this.#resizes.observe(canvas);
  }

  /** Whether there is a picture of the place that the battle is at. */
  get isDrawn(): boolean {
    return this.#isDrawn;
  }

  /** The battle moves to another place. */
  forget(): void {
    this.#isDrawn = false;
    this.#terrain.forget();
    this.#lookout.forget();
  }

  /** Takes the pictures of that place. */
  unfold({ terrain, around }: Paper): void {
    this.#terrain.show(terrain);
    this.#around.getContext("2d")?.putImageData(new ImageData(around, AROUND_PIXELS.width), 0, 0);
    this.#isDrawn = true;
  }

  /** The world has changed in these chunks. */
  spoil(chunks: Iterable<number>): void {
    this.#terrain.spoil(chunks);
  }

  dispose(): void {
    this.#resizes.disconnect();
  }

  /** What lies there on the map that is shown, in pixels of the page. Null beside it. */
  placeAt({ x, y }: { x: number; y: number }): FlatPlace | null {
    const { left, top } = this.#canvas.getBoundingClientRect();
    const { clientLeft, clientTop, clientWidth, clientHeight } = this.#canvas;
    const [right, down] = [x - left - clientLeft, y - top - clientTop];
    if (this.#framing === null || right < 0 || down < 0 || right > clientWidth || down > clientHeight) {
      return null;
    }
    const { middle, pixelsPerMetre, turn } = this.#framing;
    const scale = this.#ratio / pixelsPerMetre;
    const [aside, below] = [(right - clientWidth / 2) * scale, (down - clientHeight / 2) * scale];
    const east = middle[0] + aside * Math.cos(turn) + below * Math.sin(turn);
    const south = middle[1] + below * Math.cos(turn) - aside * Math.sin(turn);
    const isInWorld = east >= 0 && south >= 0 && east < WORLD_METRES.x && south < WORLD_METRES.z;
    return isInWorld ? [east, south] : null;
  }

  /** Call once a frame. */
  show(frame: MapFrame): void {
    const { mode, hour, scenery, zones, roster, self, smoke, beacons, now } = frame;
    this.#terrain.refresh();
    const enemies = enemiesOf(scenery, roster, { team: self.team, hour });
    const quarries = enemies.map(({ quarry }) => quarry);
    this.#lookout.watch({ now, watchers: watchersOf(scenery, roster, self), quarries, smoke });
    this.#appear(mode);
    const context = this.#canvas.getContext("2d");
    if (mode === null || context === null) {
      this.#framing = null;
      return;
    }
    this.#framing = this.#framingOf(mode, frame);
    const pen = new MapPen(context, this.#framing, this.#ratio);
    const [red, green, blue] = colorOf(this.#world.surface);
    pen.terrain(this.#terrain.picture, this.#around, `rgb(${red} ${green} ${blue})`);
    for (const { name, kind, place, holder } of zones) {
      const color = HOLDER_COLORS[holder];
      pen.zone(kind === null ? name : STRONGHOLDS[kind].icon, place, ZONE_METRES.across, color);
    }
    this.#showPlaces(pen, frame);
    const player = selfOn(scenery, self);
    if (player !== null) {
      pen.view(player.place, self.yaw);
    }
    for (const blip of [...friendsOf(scenery, roster, self), ...seenEnemies(enemies, scenery, this.#lookout, now)]) {
      pen.blip(blip);
    }
    if (player !== null) {
      pen.blip(player);
    }
    for (const { place, age } of beacons) {
      pen.beacon(place, age);
    }
    if (mode === MapMode.corner) {
      pen.north();
    }
  }

  #appear(mode: MapMode | null): void {
    if (mode !== this.#mode) {
      this.#mode = mode;
      this.#canvas.hidden = mode === null;
      this.#canvas.className = `map ${mode ?? ""}`;
      this.#fit();
    }
  }

  /** Gives the canvas as many pixels as it takes on the screen, which also wipes it. */
  #fit(): void {
    const { clientWidth, clientHeight } = this.#canvas;
    this.#ratio = Math.min(FINEST, devicePixelRatio);
    const [width, height] = [Math.round(clientWidth * this.#ratio), Math.round(clientHeight * this.#ratio)];
    if (width !== this.#canvas.width || height !== this.#canvas.height) {
      this.#canvas.width = width;
      this.#canvas.height = height;
    }
  }

  #showPlaces(pen: MapPen, { map, isNight, scenery: { guns, crates }, self }: MapFrame): void {
    for (const { kind, place } of guns.filter(({ health }) => health > 0)) {
      pen.sign(weaponOutline(GUN_TRAITS[kind].weapon), place, SIGN_COLOR, SIGNS.gun);
    }
    for (const { kind, place, team } of crates) {
      if (team === self.team) {
        pen.sign(CRATE_SIGNS[kind], place, SIGN_COLOR, SIGNS.crate);
      }
    }
    if (!isNight) {
      for (const { team } of map.sides) {
        const [x, z] = baseOf(map, team);
        pen.base(team, [x, 0, z], team === self.team);
      }
    }
  }

  /** The small map turns with the player, and the large one has north at the top. */
  #framingOf(mode: MapMode, { map, isNight, scenery, self, seconds }: MapFrame): Framing {
    const { width, height } = this.#canvas;
    if (mode === MapMode.corner) {
      const wanted = rangeFor(scenery, self.id, isNight);
      this.#range = wanted + (this.#range - wanted) * RANGE_LEFT_PER_SECOND ** seconds;
      const [x, , z] = selfOn(scenery, self)?.place ?? self.eyes;
      return { middle: [x, z], pixelsPerMetre: width / (this.#range * 2), turn: self.yaw };
    }
    const area = isNight ? nightAreaOf(map) : EVERYTHING;
    return {
      middle: [area.x + area.width / 2, area.z + area.depth / 2],
      pixelsPerMetre: Math.min(width / area.width, height / area.depth),
      turn: 0,
    };
  }
}

const EVERYTHING: Area = { x: 0, z: 0, width: WORLD_METRES.x, depth: WORLD_METRES.z };

function nightAreaOf({ night }: GameMap): Area {
  const { x, z, width, depth } = night?.area ?? EVERYTHING;
  const both = NIGHT_MARGIN * 2;
  return { x: x - NIGHT_MARGIN, z: z - NIGHT_MARGIN, width: width + both, depth: depth + both };
}

function rangeFor({ tanks, planes }: Scenery, id: number, isNight: boolean): number {
  if (planeOf(id, planes) !== null) {
    return RANGE.flying;
  }
  if (tankOf(id, tanks) !== null) {
    return RANGE.driving;
  }
  return isNight ? RANGE.atNight : RANGE.onFoot;
}
