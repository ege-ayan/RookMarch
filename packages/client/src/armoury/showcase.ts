import type { Position } from "@rookmarch/shared/movement/collision";
import {
  CircleGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Vector2,
  WebGLRenderer,
} from "three";

import type { Haze } from "../scene/finish.ts";
import type { Inside } from "../scene/insides/inside.ts";
import { placeOf } from "../scene/insides/opened.ts";
import { NightLight } from "../scene/night/night-light.ts";
import { Sun } from "../scene/sun/sun.ts";
import { type Callout, Callouts } from "./callouts.ts";
import { type Exhibit, ExhibitType } from "./exhibit.ts";
import {
  equipmentHand,
  type Framing,
  gunHand,
  OnCall,
  planeHand,
  soldierHand,
  tankHand,
  weaponHand,
  zombieHand,
} from "./stage-hands.ts";
import { type InsideStory, xrayed } from "./xray.ts";
import { type XrayHand, xrayHand } from "./xray-hand.ts";

const FIELD_OF_VIEW = 30;
/** The picture is drawn this much coarser than the screen could, like that of the game. */
const COARSENESS = 2;
/** What rays show is too fine for that, and is seen best in the dark. */
const XRAY_COARSENESS = 1;
const XRAY_ROOM = new Color("#0c1513");
/** Radians per second that an exhibit turns by itself, and after how long without a touch. */
const TURNING = 0.45;
const SWING = 0.7;
const TOUCH_SECONDS = 2.5;
/** Radians per pixel of a drag. */
const DRAG = 0.009;
const PITCH = { least: -0.25, most: 1.2, first: 0.2 } as const;
/** From where an exhibit is seen first: its front, a little from the side. */
const FIRST_YAW = Math.PI - 0.6;
/** A weapon says most from the side. */
const FIRST_WEAPON_YAW = Math.PI / 2 + 0.3;
/** A frame that took longer than this was not one. */
const LONGEST_FRAME = 0.1;

/** Shows one exhibit after the other on a canvas, turning until somebody drags it. */
export class Showcase {
  readonly #canvas: HTMLCanvasElement;
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  readonly #camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.05, 100);
  readonly #haze: Haze = {
    color: new Color("#2f3325"),
    metres: new Vector2(90, 100),
    light: new NightLight(),
    sun: new Sun(),
  };
  readonly #soldiers = new OnCall(this.#scene, () => soldierHand(this.#haze));
  readonly #weapons = new OnCall(this.#scene, () => weaponHand(this.#haze));
  readonly #equipment = new OnCall(this.#scene, () => equipmentHand(this.#haze));
  readonly #tanks = new OnCall(this.#scene, () => tankHand(this.#haze));
  readonly #planes = new OnCall(this.#scene, () => planeHand(this.#haze));
  readonly #guns = new OnCall(this.#scene, () => gunHand(this.#haze));
  readonly #zombies = new OnCall(this.#scene, () => zombieHand(this.#haze));
  #xrayHand: XrayHand | null = null;
  readonly #callouts: Callouts | null;
  #pointed: Inside | null = null;
  readonly #floor = new Mesh(new CircleGeometry(1, 40), new MeshBasicMaterial({ color: "#1c1f16" }));
  readonly #ended = new AbortController();
  readonly #resizes: ResizeObserver;
  #exhibit: Exhibit;
  #isXraying = false;
  #yaw: number;
  #pitch: number = PITCH.first;
  #swing = 1;
  #age = 0;
  #touchedAt = Number.NEGATIVE_INFINITY;
  #lastFrameAt = performance.now();
  #nextFrame: number;

  /** The names of what is inside something go into `labels`, which lies over the canvas. */
  constructor(canvas: HTMLCanvasElement, exhibit: Exhibit, labels: HTMLElement | null = null) {
    this.#callouts = labels === null ? null : new Callouts(labels);
    this.#canvas = canvas;
    this.#exhibit = exhibit;
    this.#yaw = firstYaw(exhibit);
    this.#renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true });
    this.#camera.rotation.order = "YXZ";
    this.#floor.rotation.x = -Math.PI / 2;
    this.#scene.add(this.#floor);
    this.#resizes = new ResizeObserver(() => {
      this.#fit();
    });
    this.#resizes.observe(canvas);
    this.#fit();
    this.#listen();
    this.#nextFrame = requestAnimationFrame(this.#frame);
  }

  /** Shows this from now on. */
  show(exhibit: Exhibit): void {
    if (exhibit.type !== this.#exhibit.type) {
      this.#yaw = firstYaw(exhibit);
    }
    this.#exhibit = exhibit;
  }

  /** Looks into whatever has something inside from now on, or no longer. */
  xray(isXraying: boolean): void {
    this.#isXraying = isXraying;
    this.#fit();
  }

  /** Leaves only this bright of all that is inside, or everything for null. */
  point(inside: Inside | null): void {
    this.#pointed = inside;
  }

  /** A picture of this with nothing behind it, as it is seen first or from the side. */
  still(exhibit: Exhibit, isFromTheSide = false): string {
    this.#exhibit = exhibit;
    this.#yaw = isFromTheSide ? Math.PI / 2 : firstYaw(exhibit);
    this.#pitch = isFromTheSide ? 0 : PITCH.first;
    this.#draw(0);
    return this.#canvas.toDataURL("image/webp", 1);
  }

  dispose(): void {
    cancelAnimationFrame(this.#nextFrame);
    this.#ended.abort();
    this.#resizes.disconnect();
    for (const hand of this.#hands) {
      hand.dispose();
    }
    this.#xrayHand?.dispose();
    this.#floor.geometry.dispose();
    this.#floor.material.dispose();
    this.#renderer.dispose();
    // Browsers allow only so many of these at once, and take their time to notice that one is gone.
    this.#renderer.forceContextLoss();
  }

  get #hands(): { hide: () => void; dispose: () => void }[] {
    return [this.#soldiers, this.#weapons, this.#equipment, this.#tanks, this.#planes, this.#guns, this.#zombies];
  }

  readonly #frame = (now: number): void => {
    this.#nextFrame = requestAnimationFrame(this.#frame);
    const seconds = Math.min(LONGEST_FRAME, (now - this.#lastFrameAt) / 1000);
    this.#lastFrameAt = now;
    this.#age += seconds;
    if (now - this.#touchedAt > TOUCH_SECONDS * 1000) {
      this.#yaw += this.#way() * TURNING * seconds;
    }
    this.#draw(seconds);
  };

  /** Round and round. The inside of a weapon is only to be seen from its sides, so there it swings. */
  #way(): number {
    if (!this.#isXraying || this.#exhibit.type !== ExhibitType.weapon) {
      return 1;
    }
    // How far it is from the nearer one of both sides.
    const off = this.#yaw - Math.PI / 2 - Math.round(this.#yaw / Math.PI - 0.5) * Math.PI;
    if (Math.abs(off) > SWING) {
      this.#swing = -Math.sign(off);
    }
    return this.#swing;
  }

  #draw(seconds: number): void {
    for (const hand of this.#hands) {
      hand.hide();
    }
    const opened = this.#isXraying ? xrayed(this.#exhibit) : null;
    const framing = opened === null ? this.#pose(this.#exhibit, seconds) : this.#open(this.#exhibit, seconds);
    if (this.#xrayHand !== null) {
      this.#xrayHand.group.visible = opened !== null;
    }
    this.#scene.background = opened === null ? null : XRAY_ROOM;
    this.#look(framing);
    this.#floor.visible = framing.floor > 0;
    this.#floor.scale.setScalar(Math.max(0.01, framing.floor));
    this.#renderer.render(this.#scene, this.#camera);
    this.#callouts?.show(opened === null ? [] : this.#named(opened.stories()), seconds);
  }

  #open(exhibit: Exhibit, seconds: number): Framing {
    this.#xrayHand ??= xrayHand();
    this.#scene.add(this.#xrayHand.group);
    this.#xrayHand.point(this.#pointed);
    return this.#xrayHand.show(exhibit, seconds, this.#age);
  }

  /** The names of what is inside, each where the first of its kind is to be seen. */
  #named(stories: readonly InsideStory[]): Callout[] {
    const { clientWidth, clientHeight } = this.#canvas;
    const parts = this.#xrayHand?.shown?.parts ?? [];
    return stories.flatMap(({ inside, name, color }) => {
      const part = parts.find((one) => one.inside === inside);
      if (part === undefined || (this.#pointed !== null && this.#pointed !== inside)) {
        return [];
      }
      const { x, y } = placeOf(part).project(this.#camera);
      return [{ id: inside, name, color, x: ((x + 1) / 2) * clientWidth, y: ((1 - y) / 2) * clientHeight }];
    });
  }

  #pose(exhibit: Exhibit, seconds: number): Framing {
    switch (exhibit.type) {
      case ExhibitType.soldier:
        return this.#soldiers.show(exhibit, seconds, this.#age);
      case ExhibitType.weapon:
        return this.#weapons.show(exhibit.weapon, seconds, this.#age);
      case ExhibitType.equipment:
        return this.#equipment.show(exhibit, seconds, this.#age);
      case ExhibitType.tank:
        return this.#tanks.show(exhibit, seconds, this.#age);
      case ExhibitType.plane:
        return this.#planes.show(exhibit, seconds, this.#age);
      case ExhibitType.gun:
        return this.#guns.show(exhibit, seconds, this.#age);
      case ExhibitType.zombie:
        return this.#zombies.show(exhibit.kind, seconds, this.#age);
    }
  }

  /** Looks at the middle from as far away as it takes to see all of it. */
  #look({ middle: [x, y, z], radius, height }: Framing): void {
    const half = (FIELD_OF_VIEW / 2) * (Math.PI / 180);
    const halfAcross = Math.atan(Math.tan(half) * this.#camera.aspect);
    const ball = radius / Math.sin(half);
    // Something flat fills the width, until it is looked at from above.
    const seenHeight = height * Math.cos(this.#pitch) + radius * Math.sin(Math.abs(this.#pitch));
    const flat = seenHeight / Math.tan(half) + radius * Math.cos(this.#pitch);
    const metres = Math.max(radius / Math.sin(halfAcross), Math.min(ball, flat));
    const aside = Math.cos(this.#pitch) * metres;
    const eyes: Position = [
      x + Math.sin(this.#yaw) * aside,
      y + Math.sin(this.#pitch) * metres,
      z + Math.cos(this.#yaw) * aside,
    ];
    this.#camera.position.set(...eyes);
    this.#camera.rotation.set(-this.#pitch, this.#yaw, 0);
  }

  #fit(): void {
    const { clientWidth, clientHeight } = this.#canvas;
    const [width, height] = [Math.max(1, clientWidth), Math.max(1, clientHeight)];
    const coarseness = this.#isXraying ? XRAY_COARSENESS : COARSENESS;
    this.#renderer.setSize(Math.ceil(width / coarseness), Math.ceil(height / coarseness), false);
    this.#camera.aspect = width / height;
    this.#camera.updateProjectionMatrix();
  }

  #listen(): void {
    const { signal } = this.#ended;
    this.#canvas.addEventListener(
      "pointerdown",
      ({ pointerId }) => {
        this.#canvas.setPointerCapture(pointerId);
      },
      { signal },
    );
    this.#canvas.addEventListener(
      "pointermove",
      ({ pointerId, movementX, movementY }) => {
        if (this.#canvas.hasPointerCapture(pointerId)) {
          this.#touchedAt = performance.now();
          this.#yaw -= movementX * DRAG;
          this.#pitch = Math.min(PITCH.most, Math.max(PITCH.least, this.#pitch + movementY * DRAG));
        }
      },
      { signal },
    );
  }
}

function firstYaw({ type }: Exhibit): number {
  return type === ExhibitType.weapon || type === ExhibitType.equipment ? FIRST_WEAPON_YAW : FIRST_YAW;
}
