import type { Position } from "@rookmarch/shared/movement/collision";
import type { StrikeNews } from "@rookmarch/shared/protocol/server-message";
import { type Splinter, splintersIn, type TankOrgan } from "@rookmarch/shared/vehicles/tank-insides";
import type { TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import {
  BoxGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
  type WebGLRenderer,
} from "three";

import { openedTank } from "../insides/open-tank.ts";
import { OpenedView } from "../insides/opened.ts";
import { xrayLight } from "../insides/xray-materials.ts";

/** A part of the picture, in shares of its width and height from the top left. */
export type PictureArea = { left: number; top: number; width: number; height: number };

/** When what happens, in seconds after a hit. */
const TIMES = { arrives: 0.28, bursts: 0.62, over: 4.35 } as const;
/** From how far the shell comes, and how far one goes that glances off, in metres. */
const SHELL = { from: 4.5, away: 4, length: 0.55, width: 0.13 } as const;
const WIDTHS = { path: 0.09, splinter: 0.045 } as const;

const CAMERA = { degrees: 28, metres: 10.6, pitch: 0.42, aside: 0.85, turnPerSecond: 0.12, middle: 1.25 } as const;

/** How bright everything is that was not hit. */
const REST = 0.45;

const COLORS = {
  paper: new Color("#0c1513"),
  shell: new Color("#fff0b0"),
  path: new Color("#ffcf5a"),
  splinter: new Color("#ff9540"),
  ghost: new Color("#8fd6c8"),
  lost: new Color("#ff7038"),
} as const;

type Line = { mesh: Mesh; from: Position; to: Position; width: number; startsAt: number; endsAt: number };
type Picture = {
  group: Group;
  lines: Line[];
  tank: OpenedView;
  hit: readonly TankOrgan[];
  way: Position;
  isLost: boolean;
  age: number;
};

/** Looks through the armour of a tank that the player has hit, at the way of the shell and at what it broke. */
export class StrikeView {
  readonly #scene = new Scene();
  readonly #camera = new PerspectiveCamera(CAMERA.degrees, 1, 0.5, 60);
  readonly #cube = new BoxGeometry(1, 1, 1);
  readonly #light = xrayLight(COLORS.ghost);
  /** By model, each made when it is first needed. */
  readonly #tanks = new Map<string, OpenedView>();
  readonly #paints = {
    shell: new MeshBasicMaterial({ color: COLORS.shell }),
    path: new MeshBasicMaterial({ color: COLORS.path }),
    splinter: new MeshBasicMaterial({ color: COLORS.splinter }),
  };
  #picture: Picture | null = null;

  constructor() {
    this.#scene.background = COLORS.paper;
  }

  get isShown(): boolean {
    return this.#picture !== null;
  }

  /** Builds a tank as soon as there is one on the field, as nobody has time to wait for that after a hit. */
  expect(types: readonly TankType[], renderer: WebGLRenderer): void {
    const missing = types.find((type) => !(this.#tanks.has(nameOf(type)) || tankTraits(type).isSoft));
    if (missing !== undefined) {
      renderer.compile(this.#opened(missing).group, this.#camera, this.#scene);
    }
  }

  show(strike: StrikeNews): void {
    this.hide();
    const { way, isGlancing, organs: hit, health } = strike;
    const group = new Group();
    const tank = this.#opened(strike.tank);
    tank.turn(strike.turretYaw);
    group.add(tank.group);
    const ways = isGlancing
      ? this.#glancing(strike)
      : splintersIn(strike.tank, strike).map((one) => this.#behind(one, way));
    const lines = [this.#approach(strike), ...ways];
    group.add(...lines.map(({ mesh }) => mesh));
    this.#scene.add(group);
    this.#picture = { group, lines, tank, hit, way, isLost: health === 0, age: 0 };
  }

  hide(): void {
    if (this.#picture !== null) {
      this.#scene.remove(this.#picture.group);
      this.#picture = null;
    }
  }

  /** Draws into a part of the picture, `seconds` after the last time. */
  draw(renderer: WebGLRenderer, area: PictureArea, seconds: number): void {
    const picture = this.#picture;
    if (picture === null) {
      return;
    }
    picture.age += seconds;
    if (picture.age > TIMES.over) {
      this.hide();
      return;
    }
    pose(picture);
    light(picture);
    const isBurning = picture.isLost && picture.age > TIMES.bursts;
    this.#light.tint.value.copy(isBurning ? COLORS.lost : COLORS.ghost);
    this.#look(picture);
    const { width, height } = renderer.domElement;
    const [left, bottom] = [Math.round(area.left * width), Math.round((1 - area.top - area.height) * height)];
    const [across, up] = [Math.round(area.width * width), Math.round(area.height * height)];
    this.#camera.aspect = across / Math.max(1, up);
    this.#camera.updateProjectionMatrix();
    renderer.setViewport(left, bottom, across, up);
    renderer.setScissor(left, bottom, across, up);
    renderer.setScissorTest(true);
    renderer.clear();
    renderer.render(this.#scene, this.#camera);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, height);
  }

  dispose(): void {
    this.hide();
    this.#cube.dispose();
    for (const tank of this.#tanks.values()) {
      tank.dispose();
    }
    for (const paint of Object.values(this.#paints)) {
      paint.dispose();
    }
  }

  #opened(type: TankType): OpenedView {
    const name = nameOf(type);
    const view = this.#tanks.get(name) ?? new OpenedView(openedTank(type), this.#light, null);
    this.#tanks.set(name, view);
    view.settle(0);
    return view;
  }

  /** From the side that the shell comes from, but far enough aside to see its way. */
  #look({ way: [x, , z], age }: Picture): void {
    const yaw = Math.atan2(-x, -z) + CAMERA.aside + age * CAMERA.turnPerSecond;
    const aside = Math.cos(CAMERA.pitch) * CAMERA.metres;
    const up = CAMERA.middle + Math.sin(CAMERA.pitch) * CAMERA.metres;
    this.#camera.position.set(Math.sin(yaw) * aside, up, Math.cos(yaw) * aside);
    this.#camera.lookAt(0, CAMERA.middle, 0);
  }

  #approach({ place, way }: StrikeNews): Line {
    const mesh = new Mesh(this.#cube, this.#paints.shell);
    return {
      mesh,
      from: along(place, way, -SHELL.from),
      to: place,
      width: SHELL.width,
      startsAt: 0,
      endsAt: TIMES.arrives,
    };
  }

  /** It leaves the armour as flat as it came. */
  #glancing({ place, way: [x, y, z] }: StrikeNews): Line[] {
    const mesh = new Mesh(this.#cube, this.#paints.path);
    const to = along(place, [x * 0.8, Math.abs(y) + 0.45, z * 0.8], SHELL.away);
    return [{ mesh, from: place, to, width: WIDTHS.path, startsAt: TIMES.arrives, endsAt: TIMES.bursts }];
  }

  #behind({ from, to }: Splinter, way: Position): Line {
    const isShell = isOnWay(from, to, way);
    const mesh = new Mesh(this.#cube, isShell ? this.#paints.path : this.#paints.splinter);
    const width = isShell ? WIDTHS.path : WIDTHS.splinter;
    return { mesh, from, to, width, startsAt: TIMES.arrives, endsAt: TIMES.bursts };
  }
}

function nameOf({ kind, make }: TankType): string {
  return `${kind} ${make}`;
}

/** Moves everything to where it is at this moment. */
function pose({ lines, age }: Picture): void {
  for (const [index, { mesh, from, to, width, startsAt, endsAt }] of lines.entries()) {
    const share = Math.min(1, Math.max(0, (age - startsAt) / (endsAt - startsAt)));
    // The first one is the shell itself. All others stay as the ways that something has taken.
    const isShell = index === 0;
    mesh.visible = share > 0 && !(isShell && share === 1);
    if (mesh.visible) {
      const end = new Vector3(...from).lerp(new Vector3(...to), share);
      const start = new Vector3(...from);
      if (isShell) {
        start.copy(end).add(new Vector3(...from).sub(new Vector3(...to)).setLength(SHELL.length));
      }
      mesh.position.copy(start).lerp(end, 0.5);
      mesh.lookAt(end);
      mesh.scale.set(width, width, Math.max(0.01, start.distanceTo(end)));
    }
  }
}

/** What is hit flickers at first, and stays red. All that still works steps back. */
function light({ tank, hit, age }: Picture): void {
  const since = age - TIMES.bursts;
  const isRed = since > 0.9 || (since > 0 && Math.floor(since * 9) % 2 === 0);
  for (const { organ, look } of tank.parts) {
    const isHit = organ !== null && hit.includes(organ);
    look.hit.value = isHit && isRed ? 1 : 0;
    look.shine.value = isHit || since < 0 || hit.length === 0 ? 1 : REST;
  }
}

function isOnWay(from: Position, to: Position, way: Position): boolean {
  const flown = new Vector3(...to).sub(new Vector3(...from));
  return flown.dot(new Vector3(...way)) > flown.length() * 0.999;
}

function along(from: Position, [x, y, z]: Position, metres: number): Position {
  return [from[0] + x * metres, from[1] + y * metres, from[2] + z * metres];
}
