import type { Stage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { CratePose, PlanePose } from "@rookmarch/shared/protocol/poses";
import type { StrikeNews } from "@rookmarch/shared/protocol/server-message";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color, MathUtils, PerspectiveCamera, Scene, Vector2, Vector3, WebGLRenderer } from "three";

import { MeshWorkers } from "./chunks/mesh-workers.ts";
import { CratesView } from "./crates/crates-view.ts";
import { type Burst, EffectsView, type Streak } from "./effects/effects-view.ts";
import { type SmokeCloud, SmokeView } from "./effects/smoke-view.ts";
import type { Haze } from "./finish.ts";
import { GunsView, type ShownGun } from "./guns/guns-view.ts";
import { LandView } from "./land/land-view.ts";
import { type Light, NightLight } from "./night/night-light.ts";
import { PoolsView } from "./night/pools-view.ts";
import { PlanesView } from "./planes/planes-view.ts";
import { CloudsView } from "./sky/clouds-view.ts";
import { type ShownSoldier, SoldiersView } from "./soldiers/soldiers-view.ts";
import { type ShownStore, StoresView } from "./stores/stores-view.ts";
import { type PictureArea, StrikeView } from "./tanks/strike-view.ts";
import { type ShownTank, TanksView } from "./tanks/tanks-view.ts";
import { type Handling, HeldWeapon } from "./weapons/held-weapon.ts";
import { type ShownPiece, type ShownZombie, ZombiesView } from "./zombies/zombies-view.ts";
import { type ShownZone, ZonesView } from "./zones/zones-view.ts";

/** Where the haze begins and where it hides everything, in metres. It lies low, so that pilots see further. */
const NIGHT_HAZE = { color: new Color("#141a26"), metres: [14, 66] } as const;
const HAZE_METRES = { onTheGround: [70, 230], inTheAir: [150, 420], ofPlanes: [260, 850] } as const;
/** Between these heights the haze thins out, in metres. */
const HAZE_TOP = { from: 30, to: 58 } as const;
const FARTHEST_METRES = HAZE_METRES.ofPlanes[1] + 10;

/** Upright degrees that are seen. 50 is about 80 across on a wide screen. */
const FIELD_OF_VIEW = { free: 50, aimed: 32, inScope: 11, sprinting: 55 } as const;

/**
 * Where a frame is seen from. Angles are in radians: `yaw` turns left from -z, `pitch` looks up.
 * `degrees` is how much is seen from top to bottom, if that does not follow from the held weapon.
 */
export type Viewpoint = { eyes: Position; yaw: number; pitch: number; degrees?: number };

/** What there is only at night. `torch` is how bright the one in the player's hand is, from 0 to 1. */
export type ShownNight = {
  zombies: readonly ShownZombie[];
  pieces: readonly ShownPiece[];
  /** The most important ones first. */
  lights: readonly Light[];
  torch: number;
  stores: readonly ShownStore[];
  /** Where a drowned one has burst. */
  pools: readonly Position[];
};

const NO_STORES: readonly ShownStore[] = [];
const NO_POOLS: readonly Position[] = [];

/** What a frame shows. */
export type Frame = {
  viewpoint: Viewpoint;
  soldiers: readonly ShownSoldier[];
  tanks: readonly ShownTank[];
  planes: readonly PlanePose[];
  guns: readonly ShownGun[];
  crates: readonly CratePose[];
  /** None in a match that is not about them. */
  zones: readonly ShownZone[];
  smoke: readonly SmokeCloud[];
  bullets: readonly Streak[];
  /** Null when there is no weapon in front of the eyes. */
  weapon: Handling | null;
  /** Null by day. */
  night: ShownNight | null;
  /** Where the inside of a tank goes that the player has hit, null while there is none. */
  strikeArea: PictureArea | null;
  /** Since the last frame. */
  seconds: number;
};

/** A place in the picture, in shares of its width and height from the top left. */
export type PicturePlace = { x: number; y: number };

/** What the last frame took to draw. */
export type FrameCost = { drawCalls: number; triangles: number };

/** Draws the world onto a canvas, a frame each time it is asked to. */
export class WorldView {
  readonly #canvas: HTMLCanvasElement;
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  /** What is held close to the eyes. Drawn over the world, so that it never sticks into a wall. */
  readonly #foreground = new Scene();
  readonly #camera = new PerspectiveCamera(FIELD_OF_VIEW.free, 1, 0.05, FARTHEST_METRES);
  /** Of whatever land is shown. All that fades into it shares this one object. */
  readonly #hazeColor = new Color();
  readonly #light = new NightLight();
  readonly #haze: Haze = {
    color: this.#hazeColor,
    metres: new Vector2(...HAZE_METRES.onTheGround),
    light: this.#light,
  };
  /** Aircraft and smoke stand out against the sky from further away than things on the ground. */
  readonly #skyHaze: Haze = {
    color: this.#hazeColor,
    metres: new Vector2(...HAZE_METRES.ofPlanes),
    light: this.#light,
  };
  readonly #workers = new MeshWorkers();
  #land: LandView;
  /** That of the next match, which is built before it begins. */
  #comingLand: LandView | null = null;
  readonly #soldiers = new SoldiersView(this.#haze);
  readonly #zombies = new ZombiesView(this.#haze);
  readonly #pools = new PoolsView(this.#haze);
  readonly #stores = new StoresView(this.#haze);
  readonly #tanks = new TanksView(this.#haze);
  readonly #planes = new PlanesView(this.#skyHaze);
  readonly #guns = new GunsView(this.#haze);
  readonly #clouds = new CloudsView(this.#skyHaze);
  readonly #effects = new EffectsView(this.#skyHaze);
  readonly #smoke = new SmokeView(this.#skyHaze);
  readonly #crates = new CratesView(this.#haze);
  readonly #zones = new ZonesView(this.#haze);
  readonly #weapon = new HeldWeapon(this.#haze);
  readonly #strike = new StrikeView();
  readonly #resizes: ResizeObserver;
  #renderHeight: number;

  /** The scene is drawn `renderHeight` pixels high and scaled up unsmoothed: the pixelated look. */
  constructor(canvas: HTMLCanvasElement, stage: Stage, renderHeight: number) {
    this.#canvas = canvas;
    this.#renderHeight = renderHeight;
    this.#renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.#renderer.autoClear = false;
    this.#renderer.info.autoReset = false;
    this.#scene.background = this.#hazeColor;
    this.#land = new LandView(stage, this.#haze, this.#workers);
    this.#scene.add(this.#zombies.group, this.#pools.mesh, this.#stores.group);
    this.#scene.add(this.#land.group, this.#clouds.mesh, this.#effects.mesh);
    this.#dyeClouds();
    this.#scene.add(this.#soldiers.group, this.#tanks.group, this.#planes.group, this.#guns.group);
    this.#scene.add(this.#crates.group, this.#zones.group, this.#smoke.mesh);
    this.#foreground.add(this.#weapon.group);
    this.#camera.rotation.order = "YXZ";
    this.#resizes = new ResizeObserver(() => {
      this.#fit();
    });
    this.#resizes.observe(canvas);
    this.#fit();
  }

  /** How much larger things are seen than without aiming. */
  get zoom(): number {
    const halfHeightAt = (degrees: number): number => Math.tan(MathUtils.degToRad(degrees) / 2);
    return halfHeightAt(FIELD_OF_VIEW.free) / halfHeightAt(this.#camera.fov);
  }

  /** Whether the player looks through a telescope. */
  get isInScope(): boolean {
    return this.#weapon.isInScope;
  }

  /** How far from the middle of the picture something lies that is `radians` away from it, in shares of its height. */
  offMiddle(radians: number): number {
    return Math.tan(radians) / (2 * Math.tan(MathUtils.degToRad(this.#camera.fov) / 2));
  }

  /** Settles once the whole world is shown. */
  complete(): Promise<void> {
    return this.#land.complete();
  }

  /** Begins to build the land of another map, out of sight. */
  prepare(stage: Stage): void {
    this.#comingLand?.dispose();
    this.#comingLand = new LandView(stage, this.#haze, this.#workers);
  }

  /** Shows the land that was prepared. From then on it follows `world`, which must have become just like it. */
  enter(world: VoxelWorld): void {
    if (this.#comingLand !== null) {
      this.#scene.remove(this.#land.group);
      this.#land.dispose();
      this.#land = this.#comingLand;
      this.#comingLand = null;
      this.#land.follow(world);
      this.#scene.add(this.#land.group);
      this.#dyeClouds();
    }
  }

  setRenderHeight(pixels: number): void {
    this.#renderHeight = pixels;
    this.#fit();
  }

  /** Shows these chunks as they are now. */
  spoil(chunks: Iterable<number>): void {
    this.#land.spoil(chunks);
  }

  burst(burst: Burst): void {
    this.#effects.burst(burst);
  }

  /** Lets the weapon in front of the eyes kick. */
  fireWeapon(): void {
    this.#weapon.fire();
  }

  /** Lets a soldier strike with what is in their hands. */
  strike(soldierId: number): void {
    this.#soldiers.strike(soldierId);
  }

  /** Lets the main gun of a tank kick. `strength` is 1 for a cannon. */
  fireTank(tankId: number, strength: number): void {
    this.#tanks.fire(tankId, strength);
  }

  /** Looks into a tank that the player has hit, for a few seconds. */
  showStrike(strike: StrikeNews): void {
    this.#strike.show(strike);
  }

  hideStrike(): void {
    this.#strike.hide();
  }

  /** Whether the inside of a tank is shown. It is then drawn into the `strikeArea` of each frame. */
  get showsStrike(): boolean {
    return this.#strike.isShown;
  }

  draw(frame: Frame): FrameCost {
    const { eyes, yaw, pitch } = frame.viewpoint;
    this.#show(frame);
    this.#camera.position.set(...eyes);
    this.#camera.rotation.set(pitch, yaw, 0);
    const aimed = this.#weapon.hasScope ? FIELD_OF_VIEW.inScope : FIELD_OF_VIEW.aimed;
    const unaimed = MathUtils.lerp(FIELD_OF_VIEW.free, FIELD_OF_VIEW.sprinting, this.#weapon.sprint);
    this.#camera.fov = frame.viewpoint.degrees ?? MathUtils.lerp(unaimed, aimed, this.#weapon.aim);
    this.#camera.updateProjectionMatrix();
    this.#weapon.follow(this.#camera);
    this.#illuminate(frame.night);
    this.#clear(eyes, frame.night !== null);
    this.#renderer.info.reset();
    this.#renderer.clear();
    this.#renderer.render(this.#scene, this.#camera);
    this.#renderer.clearDepth();
    this.#renderer.render(this.#foreground, this.#camera);
    if (frame.strikeArea !== null) {
      this.#strike.draw(this.#renderer, frame.strikeArea, frame.seconds);
    }
    const { calls, triangles } = this.#renderer.info.render;
    return { drawCalls: calls, triangles };
  }

  /** Where a place in the world lies in the last frame, or null when it is outside of it. */
  inPicture(place: Position): PicturePlace | null {
    const { x, y, z } = new Vector3(...place).project(this.#camera);
    const isInside = Math.abs(x) <= 1 && Math.abs(y) <= 1 && Math.abs(z) <= 1;
    return isInside ? { x: (1 + x) / 2, y: (1 - y) / 2 } : null;
  }

  dispose(): void {
    this.#resizes.disconnect();
    this.#weapon.dispose();
    this.#strike.dispose();
    this.#effects.dispose();
    this.#smoke.dispose();
    this.#crates.dispose();
    this.#zones.dispose();
    this.#tanks.dispose();
    this.#planes.dispose();
    this.#guns.dispose();
    this.#clouds.dispose();
    this.#soldiers.dispose();
    this.#zombies.dispose();
    this.#pools.dispose();
    this.#stores.dispose();
    this.#land.dispose();
    this.#comingLand?.dispose();
    this.#workers.dispose();
    this.#renderer.dispose();
  }

  #dyeClouds(): void {
    this.#clouds.dye(this.#land.look.clouds ?? "#ffffff");
  }

  #show({ soldiers, tanks, planes, guns, crates, zones, smoke, bullets, weapon, night, seconds }: Frame): void {
    this.#land.refresh();
    this.#comingLand?.refresh();
    this.#soldiers.show(soldiers, seconds);
    this.#zombies.show(night?.zombies ?? [], night?.pieces ?? []);
    this.#stores.show(night?.stores ?? NO_STORES);
    this.#pools.show(night?.pools ?? NO_POOLS);
    this.#tanks.show(tanks, seconds);
    this.#planes.show(planes, seconds);
    this.#guns.show(guns);
    this.#crates.show(crates);
    this.#zones.show(zones, seconds);
    this.#smoke.show(smoke);
    this.#effects.show(bullets, seconds);
    this.#weapon.show(weapon, seconds);
  }

  /** Lights up a night, or lets the sun shine. */
  #illuminate(night: ShownNight | null): void {
    this.#light.isNight = night !== null;
    this.#clouds.mesh.visible = night === null;
    this.#hazeColor.set(night === null ? this.#land.look.haze : NIGHT_HAZE.color);
    if (night !== null) {
      this.#camera.updateMatrixWorld();
      this.#light.torch = night.torch;
      this.#light.show(night.lights, this.#camera.matrixWorldInverse);
    }
  }

  /** Sets the haze for whoever sees from there, and leaves out what it hides. */
  #clear(eyes: Position, isNight: boolean): void {
    if (isNight) {
      for (const { metres } of [this.#haze, this.#skyHaze]) {
        metres.set(...NIGHT_HAZE.metres);
      }
      this.#land.hideBeyond(eyes, NIGHT_HAZE.metres[1]);
      return;
    }
    this.#skyHaze.metres.set(...HAZE_METRES.ofPlanes);
    const { onTheGround, inTheAir } = HAZE_METRES;
    const height = MathUtils.smoothstep(eyes[1], HAZE_TOP.from, HAZE_TOP.to);
    const [from, to] = [0, 1].map((end) => MathUtils.lerp(onTheGround[end] ?? 0, inTheAir[end] ?? 0, height));
    this.#haze.metres.set(from ?? 0, to ?? 0);
    this.#land.hideBeyond(eyes, this.#haze.metres.y);
  }

  #fit(): void {
    const { clientWidth, clientHeight } = this.#canvas;
    if (clientWidth === 0 || clientHeight === 0) {
      return;
    }
    this.#camera.aspect = clientWidth / clientHeight;
    this.#renderer.setSize(Math.round(this.#renderHeight * this.#camera.aspect), this.#renderHeight, false);
  }
}
