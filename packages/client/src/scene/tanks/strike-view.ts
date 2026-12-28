import type { Position } from "@rookmarch/shared/movement/collision";
import type { StrikeNews } from "@rookmarch/shared/protocol/server-message";
import { tankBuild } from "@rookmarch/shared/vehicles/tank-builds";
import { organsOf, type Splinter, splintersIn, TankOrgan } from "@rookmarch/shared/vehicles/tank-insides";
import type { TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Vector3,
  type WebGLRenderer,
} from "three";

import { modelGeometry } from "../solid/box-model.ts";
import { runningGear } from "./running-gear.ts";
import { TANK_MODELS } from "./tank-models.ts";
import { TANK_VOXEL_METRES, type TankPart } from "./tank-parts.ts";

const HULL: TankPart = "hull";

/** A part of the picture, in shares of its width and height from the top left. */
export type PictureArea = { left: number; top: number; width: number; height: number };

/** When what happens, in seconds after a hit. */
const TIMES = { arrives: 0.28, bursts: 0.62, over: 4.35 } as const;
/** From how far the shell comes, and how far one goes that glances off, in metres. */
const SHELL = { from: 4.5, away: 4, length: 0.55, width: 0.13 } as const;
const WIDTHS = { path: 0.09, splinter: 0.045 } as const;

const CAMERA = { degrees: 28, metres: 10.6, pitch: 0.42, aside: 0.85, turnPerSecond: 0.12, middle: 1.25 } as const;

const COLORS = {
  paper: new Color("#161812"),
  shell: new Color("#fff0b0"),
  path: new Color("#ffcf5a"),
  splinter: new Color("#ff9540"),
  hit: new Color("#ff3a22"),
  ghost: new Color("#a9c8b4"),
  lost: new Color("#ff7038"),
} as const;
/** What each part of the inside looks like while it works. */
const ORGAN_COLORS: Readonly<Record<TankOrgan, Color>> = {
  [TankOrgan.engine]: new Color("#5d7f8c"),
  [TankOrgan.leftTrack]: new Color("#4a5a50"),
  [TankOrgan.rightTrack]: new Color("#4a5a50"),
  [TankOrgan.ammunition]: new Color("#8c7d45"),
  [TankOrgan.gun]: new Color("#6d8a7a"),
  [TankOrgan.turret]: new Color("#55706a"),
  [TankOrgan.crew]: new Color("#7f9a62"),
};

type Line = { mesh: Mesh; from: Position; to: Position; width: number; startsAt: number; endsAt: number };
type Organ = { material: MeshBasicMaterial; color: Color; hitAt: number | null };
type Picture = { group: Group; lines: Line[]; organs: Organ[]; way: Position; isLost: boolean; age: number };

/** Looks through the armour of a tank that the player has hit, at the way of the shell and at what it broke. */
export class StrikeView {
  readonly #scene = new Scene();
  readonly #camera = new PerspectiveCamera(CAMERA.degrees, 1, 0.5, 60);
  readonly #cube = new BoxGeometry(1, 1, 1);
  readonly #tint = { value: COLORS.ghost.clone() };
  readonly #armour = armourMaterial(this.#tint);
  readonly #paints = {
    shell: new MeshBasicMaterial({ color: COLORS.shell }),
    path: new MeshBasicMaterial({ color: COLORS.path }),
    splinter: new MeshBasicMaterial({ color: COLORS.splinter }),
  };
  /** By model and part, each made when it is first needed. */
  readonly #shapes = new Map<string, BufferGeometry>();
  #picture: Picture | null = null;

  constructor() {
    this.#scene.background = COLORS.paper;
  }

  get isShown(): boolean {
    return this.#picture !== null;
  }

  show(strike: StrikeNews): void {
    this.hide();
    const { tank, way, isGlancing, organs: hit, health } = strike;
    const group = new Group();
    group.add(...this.#hullOf(tank, strike.turretYaw));
    const organs = organsOf(tank).map(({ organ, box: { from, to }, isInTurret }): Organ => {
      const color = ORGAN_COLORS[organ];
      const material = new MeshBasicMaterial({ color });
      const mesh = new Mesh(this.#cube, material);
      mesh.scale.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
      mesh.position.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
      group.add(isInTurret ? turned(mesh, tank, strike.turretYaw) : mesh);
      return { material, color, hitAt: hit.includes(organ) ? TIMES.bursts : null };
    });
    const ways = isGlancing ? this.#glancing(strike) : splintersIn(tank, strike).map((one) => this.#behind(one, way));
    const lines = [this.#approach(strike), ...ways];
    group.add(...lines.map(({ mesh }) => mesh));
    this.#scene.add(group);
    this.#picture = { group, lines, organs, way, isLost: health === 0, age: 0 };
  }

  hide(): void {
    if (this.#picture !== null) {
      this.#scene.remove(this.#picture.group);
      for (const { material } of this.#picture.organs) {
        material.dispose();
      }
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
    const isBurning = picture.isLost && picture.age > TIMES.bursts;
    this.#tint.value.copy(isBurning ? COLORS.lost : COLORS.ghost);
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
    this.#armour.dispose();
    for (const paint of Object.values(this.#paints)) {
      paint.dispose();
    }
    for (const shape of this.#shapes.values()) {
      shape.dispose();
    }
  }

  /** From the side that the shell comes from, but far enough aside to see its way. */
  #look({ way: [x, , z], age }: Picture): void {
    const yaw = Math.atan2(-x, -z) + CAMERA.aside + age * CAMERA.turnPerSecond;
    const aside = Math.cos(CAMERA.pitch) * CAMERA.metres;
    const up = CAMERA.middle + Math.sin(CAMERA.pitch) * CAMERA.metres;
    this.#camera.position.set(Math.sin(yaw) * aside, up, Math.cos(yaw) * aside);
    this.#camera.lookAt(0, CAMERA.middle, 0);
  }

  #hullOf(type: TankType, turretYaw: number): (Mesh | Group)[] {
    const { gun } = tankBuild(type);
    const [hull, turret, barrel] = (["hull", "turret", "gun"] as const).map((part) => {
      const mesh = new Mesh(this.#shapeOf(type, part), this.#armour);
      mesh.scale.setScalar(TANK_VOXEL_METRES);
      return mesh;
    });
    barrel?.position.set(0, gun.up, -gun.ahead);
    const onRing = [turret, barrel].filter((mesh) => mesh !== undefined);
    return [...(hull === undefined ? [] : [hull]), ...onRing.map((mesh) => turned(mesh, type, turretYaw))];
  }

  #shapeOf({ kind, make }: TankType, part: TankPart): BufferGeometry {
    const name = `${kind} ${make} ${part}`;
    const { gear, ...solids } = TANK_MODELS[kind][make];
    const standing = part === HULL ? runningGear(gear) : [];
    const shape = this.#shapes.get(name) ?? modelGeometry([...solids[part], ...standing]);
    this.#shapes.set(name, shape);
    return shape;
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

/** Moves everything to where it is at this moment. */
function pose({ lines, organs, age }: Picture): void {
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
  for (const { material, color, hitAt } of organs) {
    const isHit = hitAt !== null && age > hitAt;
    const isBright = isHit && (age > hitAt + 0.9 || Math.floor((age - hitAt) * 9) % 2 === 0);
    material.color.copy(isBright ? COLORS.hit : color);
  }
}

/** Puts something on the ring of a turret that has turned. */
function turned(mesh: Mesh, type: TankType, turretYaw: number): Group {
  const turret = new Group();
  turret.position.set(...tankBuild(type).ring);
  turret.rotation.y = turretYaw;
  turret.add(mesh);
  return turret;
}

function isOnWay(from: Position, to: Position, way: Position): boolean {
  const flown = new Vector3(...to).sub(new Vector3(...from));
  return flown.dot(new Vector3(...way)) > flown.length() * 0.999;
}

function along(from: Position, [x, y, z]: Position, metres: number): Position {
  return [from[0] + x * metres, from[1] + y * metres, from[2] + z * metres];
}

/** Clear where it is seen straight on, and bright at its edges, like glass. */
function armourMaterial(tint: { value: Color }): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { tint },
    vertexShader: /* glsl */ `
      out float vEdge;
      void main() {
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        vec3 facing = normalize(normalMatrix * normal);
        vEdge = 1.0 - abs(dot(facing, normalize(seen.xyz)));
        gl_Position = projectionMatrix * seen;
      }
    `,
    fragmentShader: /* glsl */ `
      in float vEdge;
      uniform vec3 tint;
      void main() {
        gl_FragColor = vec4(tint, 0.045 + 0.26 * vEdge * vEdge);
      }
    `,
  });
}
