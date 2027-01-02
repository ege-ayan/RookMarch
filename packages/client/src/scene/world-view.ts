import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import type { DroppedWeapon } from "@rookmarch/shared/combat/dropped-weapons";
import type { Stage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { CratePose, PlanePose } from "@rookmarch/shared/protocol/poses";
import type { StrikeNews } from "@rookmarch/shared/protocol/server-message";
import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color, MathUtils, type Object3D, PerspectiveCamera, Scene, Vector2, Vector3, WebGLRenderer } from "three";

import { MeshWorkers } from "./chunks/mesh-workers.ts";
import type { NightAir } from "./climates.ts";
import { CockpitView } from "./cockpits/cockpit-view.ts";
import type { Flight } from "./cockpits/flight-readings.ts";
import { CratesView } from "./crates/crates-view.ts";
import { DroppedView } from "./crates/dropped-view.ts";
import { DevicesView, type ShownDevice } from "./devices/devices-view.ts";
import { type Draft, DraftView } from "./devices/draft-view.ts";
import { type Burst, EffectsView, type Streak } from "./effects/effects-view.ts";
import { type SmokeCloud, SmokeView } from "./effects/smoke-view.ts";
import { EnginesView, type ShownEngine } from "./engines/engines-view.ts";
import { FallenView } from "./fallen/fallen-view.ts";
import type { Haze } from "./finish.ts";
import { GunsView, type ShownGun } from "./guns/guns-view.ts";
import { LandView } from "./land/land-view.ts";
import { DeadOfNight, type NightSky } from "./night/dead-of-night.ts";
import { GlaresView } from "./night/glares-view.ts";
import { LampShadow } from "./night/lamp-shadow.ts";
import { type Beam, type Light, type Marker, middleOf, NightLight } from "./night/night-light.ts";
import { PoolsView, type ShownPuddle } from "./night/pools-view.ts";
import { type ShownGift, type ShownToy, TrinketsView } from "./night/trinkets-view.ts";
import { PlanesView } from "./planes/planes-view.ts";
import { CloudsView } from "./sky/clouds-view.ts";
import { SkyDome } from "./sky/sky-dome.ts";
import { type ShownSoldier, SoldiersView } from "./soldiers/soldiers-view.ts";
import { type ShownStore, StoresView } from "./stores/stores-view.ts";
import { Sun } from "./sun/sun.ts";
import { type PictureArea, StrikeView } from "./tanks/strike-view.ts";
import { type ShownTank, TanksView } from "./tanks/tanks-view.ts";
import { type Handling, HeldWeapon } from "./weapons/held-weapon.ts";
import { type ShownPiece, type ShownZombie, ZombiesView } from "./zombies/zombies-view.ts";
import { type ShownZone, ZonesView } from "./zones/zones-view.ts";

/** Where the haze begins and where it hides everything, in metres. It lies low, so that pilots see further. */
type HazeMetres = Readonly<Record<"onTheGround" | "inTheAir" | "ofPlanes", readonly [from: number, to: number]>>;
const HAZE_METRES = {
  day: { onTheGround: [80, 290], inTheAir: [170, 470], ofPlanes: [260, 850] },
  night: { onTheGround: [40, 200], inTheAir: [110, 380], ofPlanes: [160, 600] },
} as const satisfies Record<string, HazeMetres>;
/** In which fog by night hides everything, and where it begins. */
const FOG = { metres: [3, 34], color: "#1c232c" } as const;
/** What is left of the light under water, by day and by night, and how far one sees there. */
const UNDER_WATER = {
  day: { haze: "#1d4542", zenith: "#4f8f86", glow: "#0c1f1d" },
  night: { haze: "#030a0b", zenith: "#0a1c1e", glow: "#000000" },
  metres: [0.2, 7.5],
} as const;
/** Between these heights the haze thins out, in metres. */
const HAZE_TOP = { from: 30, to: 58 } as const;
/** Where the haze is so thick that what it still lets through cannot be told from it, as a share of the way into it. */
const HAZE_HIDES = 0.9;
const FARTHEST_METRES = HAZE_METRES.day.ofPlanes[1] + 10;

/** Upright degrees that are seen. `sprinting` comes on top of what the player has set. */
const FIELD_OF_VIEW = { aimed: 32, inScope: 11, sprinting: 5 } as const;
const WIDE_SCREEN = 16 / 9;

/**
 * Where a frame is seen from. Angles are in radians: `yaw` turns left from -z, `pitch` looks up.
 * `roll` leans to the left, and `degrees` is how much is seen from top to bottom, if that does not follow from the held weapon.
 */
export type Viewpoint = { eyes: Position; yaw: number; pitch: number; roll?: number; degrees?: number };

/**
 * How finely the scene is drawn, in pixels from top to bottom, whether things cast shadows, and how many degrees are
 * seen from left to right on a wide screen.
 */
export type PictureQuality = { renderHeight: number; hasShadows: boolean; fieldOfView: number };

/** The fallen of a battle who are up again, and what is left of them. */
export type ShownFallen = { zombies: readonly ShownZombie[]; pieces: readonly ShownPiece[] };

/** What there is only in a night among the dead. */
export type ShownNight = {
  zombies: readonly ShownZombie[];
  pieces: readonly ShownPiece[];
  /** The most important ones first. */
  lights: readonly Light[];
  /** The torches of everybody, that of the player first. */
  beams: readonly Beam[];
  stores: readonly ShownStore[];
  engines: readonly ShownEngine[];
  puddles: readonly ShownPuddle[];
  gifts: readonly ShownGift[];
  toys: readonly ShownToy[];
  sky: NightSky;
  /** No lamp burns, not even as a glow in its glass. */
  areLampsOut: boolean;
};

/** What the air is like, which colours the light and hides what is far away. */
type Weather = Omit<NightAir, "moonlight"> & {
  /** Null while the sun shines. */
  moonlight: string | null;
  metres: HazeMetres;
};

/** What shines in a battle by night, the most important first. */
export type Darkness = {
  lights: readonly Light[];
  beams: readonly Beam[];
  markers: readonly Marker[];
  /** How thick the fog is, from 0 to 1. */
  fog: number;
};

const NO_STORES: readonly ShownStore[] = [];
const NO_LIGHTS: readonly Light[] = [];
const NO_BEAMS: readonly Beam[] = [];
const NO_MARKERS: readonly Marker[] = [];
/** Shadows are drawn for the nearest lamps, if these are no further away than so many metres. */
const SHADED_METRES = 70;
const NO_PUDDLES: readonly ShownPuddle[] = [];

/** What a frame shows. */
export type Frame = {
  viewpoint: Viewpoint;
  /** The eyes are below the surface of the water. */
  isUnderWater: boolean;
  soldiers: readonly ShownSoldier[];
  /** The player on their feet, whose shadow alone is seen. */
  self: ShownSoldier | null;
  tanks: readonly ShownTank[];
  planes: readonly PlanePose[];
  guns: readonly ShownGun[];
  crates: readonly CratePose[];
  devices: readonly ShownDevice[];
  /** What the player is about to set up. */
  draft: Draft | null;
  droppedWeapons: readonly DroppedWeapon[];
  /** None in a match that is not about them. */
  zones: readonly ShownZone[];
  smoke: readonly SmokeCloud[];
  bullets: readonly Streak[];
  /** Null when there is no weapon in front of the eyes. */
  weapon: Handling | null;
  /** The aircraft that the player flies while they look out of its cockpit, or else null. */
  cockpit: Flight | null;
  /** Null while nobody fights the dead. */
  night: ShownNight | null;
  /** Null in everything but a last stand. */
  fallen: ShownFallen | null;
  /** What there is to see by in a battle by night, null by day. */
  darkness: Darkness | null;
  /** Where the inside of a tank goes that the player has hit, null while there is none. */
  strikeArea: PictureArea | null;
  /** Since the last frame. */
  seconds: number;
};

/** A place in the picture, in shares of its width and height from the top left. */
export type PicturePlace = { x: number; y: number };

/** How far signs for what is out of sight stay from the edges, in the same shares. */
const EDGE = { across: 0.05, above: 0.16, below: 0.2 } as const;

/** What the last frame took to draw. */
export type FrameCost = { drawCalls: number; triangles: number };

/** Draws the world onto a canvas, a frame each time it is asked to. */
export class WorldView {
  readonly #canvas: HTMLCanvasElement;
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  /** What is held close to the eyes. Drawn over the world, so that it never sticks into a wall. */
  readonly #foreground = new Scene();
  /** Upright degrees. */
  #freeView: number;
  readonly #camera: PerspectiveCamera;
  /** Of whatever land is shown. All that fades into it shares this one object. */
  readonly #hazeColor = new Color();
  readonly #light = new NightLight();
  readonly #sun = new Sun();
  readonly #haze: Haze = {
    color: this.#hazeColor,
    metres: new Vector2(...HAZE_METRES.day.onTheGround),
    light: this.#light,
    sun: this.#sun,
  };
  /** Aircraft and smoke stand out against the sky from further away than things on the ground. */
  readonly #skyHaze: Haze = {
    color: this.#hazeColor,
    metres: new Vector2(...HAZE_METRES.day.ofPlanes),
    light: this.#light,
    sun: this.#sun,
  };
  readonly #workers = new MeshWorkers();
  #land: LandView;
  /** That of the next match, which is built before it begins. */
  #comingLand: LandView | null = null;
  readonly #soldiers = new SoldiersView(this.#haze);
  /** The player at this computer, of whom only the shadow is seen. */
  readonly #self = new SoldiersView(this.#haze);
  readonly #zombies = new ZombiesView(this.#haze);
  readonly #fallen = new FallenView(this.#haze);
  readonly #pools = new PoolsView(this.#haze);
  readonly #stores = new StoresView(this.#haze);
  readonly #engines = new EnginesView(this.#haze);
  readonly #trinkets = new TrinketsView(this.#haze);
  readonly #deadOfNight = new DeadOfNight();
  readonly #tanks = new TanksView(this.#haze);
  /** To be advanced before each `draw`. */
  readonly tankSprings = this.#tanks.springs;
  readonly #planes = new PlanesView(this.#skyHaze);
  readonly #guns = new GunsView(this.#haze);
  readonly #sky = new SkyDome(this.#haze);
  readonly #clouds = new CloudsView(this.#skyHaze);
  readonly #effects = new EffectsView(this.#skyHaze);
  readonly #smoke = new SmokeView(this.#skyHaze);
  readonly #crates = new CratesView(this.#haze);
  readonly #devices = new DevicesView(this.#haze);
  readonly #draft = new DraftView();
  readonly #dropped = new DroppedView(this.#haze);
  readonly #zones = new ZonesView(this.#haze);
  readonly #weapon = new HeldWeapon(this.#haze);
  readonly #cockpit = new CockpitView(this.#haze);
  readonly #glares = new GlaresView();
  /** Null until the first lamp casts shadows. */
  #lampShadow: LampShadow | null = null;
  readonly #strike = new StrikeView();
  readonly #resizes: ResizeObserver;
  #renderHeight: number;
  #hasShadows: boolean;

  /** The scene is drawn `renderHeight` pixels high and scaled up unsmoothed: the pixelated look. */
  constructor(canvas: HTMLCanvasElement, stage: Stage, { renderHeight, hasShadows, fieldOfView }: PictureQuality) {
    this.#freeView = uprightOf(fieldOfView);
    this.#camera = new PerspectiveCamera(this.#freeView, 1, 0.05, FARTHEST_METRES);
    this.#canvas = canvas;
    this.#renderHeight = renderHeight;
    this.#hasShadows = hasShadows;
    this.#renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.#renderer.autoClear = false;
    this.#renderer.info.autoReset = false;
    this.#land = new LandView(stage, this.#haze, this.#workers);
    this.#scene.add(this.#zombies.group, this.#fallen.group, this.#pools.mesh, this.#stores.group);
    this.#scene.add(this.#engines.group, this.#trinkets.group);
    this.#scene.add(this.#land.group, this.#clouds.mesh, this.#effects.mesh, this.#sky.mesh);
    this.#dyeClouds();
    this.#scene.add(this.#soldiers.group, this.#tanks.group, this.#planes.group, this.#guns.group);
    this.#scene.add(
      this.#crates.group,
      this.#devices.group,
      this.#draft.group,
      this.#dropped.group,
      this.#zones.group,
      this.#smoke.mesh,
    );
    this.#scene.add(this.#glares.group);
    this.#foreground.add(this.#weapon.group, this.#cockpit.group);
    Sun.castFrom(this.#tanks.casters);
    for (const { group } of [this.#soldiers, this.#fallen, this.#planes, this.#guns, this.#crates, this.#zones]) {
      Sun.castFrom(group);
    }
    this.#scene.add(this.#self.group);
    Sun.castOnlyFrom(this.#self.group);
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
    return halfHeightAt(this.#freeView) / halfHeightAt(this.#camera.fov);
  }

  /** Whether the player looks through a telescope. */
  get isInScope(): boolean {
    return this.#weapon.isInScope;
  }

  /** How far from the middle of the picture something lies that is `radians` away from it, in shares of its height. */
  offMiddle(radians: number): number {
    return Math.tan(radians) / (2 * Math.tan(MathUtils.degToRad(this.#camera.fov) / 2));
  }

  /** How much of the land around the eyes is shown, from 0 to 1. */
  get shownShare(): number {
    return this.#land.shownShare;
  }

  /** Has the graphics card get ready for all there is, or the picture would stop when something is first seen. */
  async warmUp(): Promise<void> {
    await Promise.all([this.#scene, this.#foreground].map((scene) => this.#renderer.compileAsync(scene, this.#camera)));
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
      this.#land.takeChanges();
      this.#sun.forgetLand();
      this.#dyeClouds();
    }
  }

  /** Puts something into the world that only its maker moves, in the same light and air as everything else. */
  bring(make: (haze: Haze) => Object3D): void {
    this.#scene.add(make(this.#haze));
  }

  setQuality({ renderHeight, hasShadows, fieldOfView }: PictureQuality): void {
    this.#freeView = uprightOf(fieldOfView);
    this.#renderHeight = renderHeight;
    this.#hasShadows = hasShadows;
    this.#fit();
  }

  /** Shows these chunks as they are now. */
  spoil(chunks: Iterable<number>): void {
    this.#land.spoil(chunks);
  }

  burst(burst: Burst): void {
    this.#effects.burst(burst);
  }

  /** Lets the weapon in front of the eyes kick. `strength` is 1 for a rifle. */
  fireWeapon(strength: number): void {
    this.#weapon.fire(strength);
  }

  /** Lets a soldier strike with what is in their hands. */
  strike(soldierId: number): void {
    this.#soldiers.strike(soldierId);
  }

  /** Lets the weapon of a soldier kick. */
  fireSoldier(soldierId: number): void {
    this.#soldiers.fire(soldierId);
  }

  /** Where the weapon of a soldier ends, null for somebody who is not shown with one. */
  muzzleOf(soldierId: number): Position | null {
    return this.#soldiers.muzzleOf(soldierId);
  }

  /** Where the weapon in front of the player's eyes ends. */
  ownMuzzle(weapon: HandWeapon, { eyes, yaw, pitch, roll = 0 }: Viewpoint): Position {
    return plus(eyes, turnedOut({ yaw, pitch, roll }, this.#weapon.muzzleOf(weapon)));
  }

  /** Where the torch of a soldier shines from, in metres from their feet. Null for somebody who is not shown with one. */
  torchOf(soldierId: number): Position | null {
    return this.#soldiers.torchOf(soldierId);
  }

  /** Where the torch of the player does, in the world. */
  ownTorch({ eyes, yaw, pitch, roll = 0 }: Viewpoint): Position {
    return plus(eyes, turnedOut({ yaw, pitch, roll }, this.#weapon.torch));
  }

  /** Lets whoever is hit at this place wince. */
  wince(place: Position): void {
    this.#soldiers.wince(place);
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
    const { eyes, yaw, pitch, roll = 0 } = frame.viewpoint;
    this.#show(frame);
    this.#camera.position.set(...eyes);
    this.#camera.rotation.set(pitch, yaw, roll);
    const aimed = this.#weapon.hasScope ? FIELD_OF_VIEW.inScope : FIELD_OF_VIEW.aimed;
    const unaimed = this.#freeView + FIELD_OF_VIEW.sprinting * this.#weapon.sprint;
    this.#camera.fov = frame.viewpoint.degrees ?? MathUtils.lerp(unaimed, aimed, this.#weapon.aim);
    this.#camera.updateProjectionMatrix();
    this.#weapon.follow(this.#camera, frame.seconds);
    this.#camera.updateMatrixWorld();
    this.#renderer.info.reset();
    const weather = this.#weatherOf(frame);
    this.#illuminate(frame, weather);
    this.#shine(eyes, weather);
    const { beams } = frame.night ?? frame.darkness ?? { beams: NO_BEAMS };
    this.#glares.show(beams, frame.darkness?.markers ?? NO_MARKERS);
    this.#shineLamps(eyes, beams);
    this.#clear(eyes, weather);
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

  /** The same for a place that is out of sight: at the edge towards it, and on which side of the picture that is. */
  towards(place: Position): PicturePlace & { side: -1 | 0 | 1 } {
    const seen = new Vector3(...place).applyMatrix4(this.#camera.matrixWorldInverse);
    const side = seen.x < 0 ? -1 : 1;
    if (seen.z > -this.#camera.near) {
      return { x: 0.5 + side * (0.5 - EDGE.across), y: 0.5, side };
    }
    const { x, y } = seen.applyMatrix4(this.#camera.projectionMatrix);
    return {
      x: MathUtils.clamp((1 + x) / 2, EDGE.across, 1 - EDGE.across),
      y: MathUtils.clamp((1 - y) / 2, EDGE.above, 1 - EDGE.below),
      side: Math.abs(x) <= 1 ? 0 : side,
    };
  }

  dispose(): void {
    this.#resizes.disconnect();
    this.#weapon.dispose();
    this.#cockpit.dispose();
    this.#strike.dispose();
    this.#effects.dispose();
    this.#smoke.dispose();
    this.#crates.dispose();
    this.#devices.dispose();
    this.#draft.dispose();
    this.#dropped.dispose();
    this.#zones.dispose();
    this.#tanks.dispose();
    this.#planes.dispose();
    this.#guns.dispose();
    this.#clouds.dispose();
    this.#sky.dispose();
    this.#sun.dispose();
    this.#glares.dispose();
    this.#lampShadow?.dispose();
    this.#soldiers.dispose();
    this.#self.dispose();
    this.#zombies.dispose();
    this.#fallen.dispose();
    this.#pools.dispose();
    this.#stores.dispose();
    this.#engines.dispose();
    this.#trinkets.dispose();
    this.#land.dispose();
    this.#comingLand?.dispose();
    this.#workers.dispose();
    this.#renderer.dispose();
  }

  #dyeClouds(): void {
    this.#clouds.dye(this.#land.look.clouds ?? "#ffffff");
  }

  #show({
    viewpoint,
    soldiers,
    self,
    tanks,
    planes,
    guns,
    crates,
    devices,
    draft,
    droppedWeapons,
    zones,
    smoke,
    bullets,
    weapon,
    cockpit,
    night,
    fallen,
    seconds,
  }: Frame): void {
    this.#land.refresh(viewpoint.eyes);
    this.#comingLand?.refresh(viewpoint.eyes);
    this.#soldiers.show(soldiers, seconds);
    this.#self.show(self === null ? [] : [self], seconds);
    this.#zombies.show(night?.zombies ?? [], night?.pieces ?? []);
    this.#fallen.show(fallen?.zombies ?? [], fallen?.pieces ?? []);
    this.#stores.show(night?.stores ?? NO_STORES);
    this.#engines.show(night?.engines ?? [], seconds);
    this.#trinkets.show(night?.gifts ?? [], night?.toys ?? [], seconds);
    this.#pools.show(night?.puddles ?? NO_PUDDLES);
    this.#tanks.show(tanks, viewpoint.eyes, seconds);
    this.#strike.expect(
      tanks.map(({ pose }) => pose),
      this.#renderer,
    );
    this.#planes.show(planes, cockpit?.id ?? null, seconds);
    this.#guns.show(guns);
    this.#crates.show(crates);
    this.#devices.show(devices);
    this.#draft.show(draft);
    this.#dropped.show(droppedWeapons, seconds);
    this.#zones.show(zones, seconds);
    this.#smoke.show(smoke);
    this.#effects.show(bullets, (place) => this.#land.isSolidAt(place), seconds);
    this.#weapon.show(weapon, seconds);
    this.#cockpit.show(cockpit, seconds);
  }

  #weatherOf(frame: Frame): Weather {
    const weather = this.#weatherAbove(frame);
    if (!frame.isUnderWater) {
      return weather;
    }
    const { metres } = UNDER_WATER;
    const { haze, zenith, glow } = weather.moonlight === null ? UNDER_WATER.day : UNDER_WATER.night;
    const air = { ...weather.air, zenith, glow };
    return { ...weather, haze, air, metres: { onTheGround: metres, inTheAir: metres, ofPlanes: metres } };
  }

  #weatherAbove({ night, darkness, seconds }: Frame): Weather {
    const { look } = this.#land;
    if (night !== null) {
      const { metres, ...air } = this.#deadOfNight.advance(night.sky, seconds);
      return { ...air, metres: { onTheGround: metres, inTheAir: metres, ofPlanes: metres } };
    }
    return darkness === null
      ? { haze: look.haze, air: look.air, moonlight: null, metres: HAZE_METRES.day }
      : inFog({ ...look.night, metres: HAZE_METRES.night }, darkness.fog);
  }

  /** Lights up a night, or lets the sun shine. */
  #illuminate({ night, darkness }: Frame, { haze, moonlight }: Weather): void {
    this.#light.moonlight = moonlight === null ? null : new Color(moonlight);
    this.#clouds.mesh.visible = night === null;
    this.#hazeColor.set(haze);
    // In a battle the towns are blacked out.
    this.#light.hasStreetLamps = darkness === null && night?.areLampsOut !== true;
    this.#light.show((night ?? darkness)?.lights ?? NO_LIGHTS, this.#camera.matrixWorldInverse);
  }

  /** Shows what lamps and torches light up, and what the nearest of them leave in the dark. */
  #shineLamps(eyes: Position, beams: readonly Beam[]): void {
    const [first] = beams;
    const [x, y, z] = middleOf(first?.lamps ?? []);
    const isNear = Math.hypot(x - eyes[0], y - eyes[1], z - eyes[2]) < SHADED_METRES;
    const isShaded = this.#hasShadows && first !== undefined && isNear;
    if (isShaded) {
      this.#lampShadow ??= new LampShadow();
      this.#lampShadow.draw(this.#renderer, this.#scene, first);
      this.#light.intoLamp.value = this.#lampShadow.intoMap(this.#camera.matrixWorld);
      this.#light.lampShade.value = this.#lampShadow.depths;
    }
    this.#light.showBeams(beams, eyes, this.#camera.matrixWorldInverse, isShaded);
  }

  /** Colours the sky and casts the shadows of the sun or the moon. */
  #shine(eyes: Position, { air: { zenith, glow, shade } }: Weather): void {
    this.#sun.colour(new Color(zenith), new Color(glow));
    this.#sun.show(this.#camera);
    if (shade === 0 || !this.#hasShadows) {
      this.#sun.withoutShadows();
      return;
    }
    this.#sun.spoilLand(this.#land.takeChanges());
    if (this.#sun.isLandStaleAt(eyes)) {
      this.#land.expose();
    }
    const ahead = this.#camera.getWorldDirection(new Vector3());
    this.#sun.cast(this.#renderer, this.#scene, { eyes, ahead, depth: shade });
  }

  /** Sets the haze for whoever sees from there, and leaves out what it hides. */
  #clear(eyes: Position, { metres: { onTheGround, inTheAir, ofPlanes } }: Weather): void {
    this.#skyHaze.metres.set(...ofPlanes);
    const height = MathUtils.smoothstep(eyes[1], HAZE_TOP.from, HAZE_TOP.to);
    this.#haze.metres.set(
      MathUtils.lerp(onTheGround[0], inTheAir[0], height),
      MathUtils.lerp(onTheGround[1], inTheAir[1], height),
    );
    this.#land.showTo(eyes, MathUtils.lerp(...this.#haze.metres.toArray(), HAZE_HIDES));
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

/** What the weather is like once so much fog has come up, from 0 to 1. */
function inFog(weather: Weather, thickness: number): Weather {
  const { onTheGround, inTheAir, ofPlanes } = weather.metres;
  const nearer = ([from, to]: readonly [number, number]): readonly [number, number] => [
    MathUtils.lerp(from, FOG.metres[0], thickness),
    MathUtils.lerp(to, FOG.metres[1], thickness),
  ];
  return {
    ...weather,
    haze: `#${new Color(weather.haze).lerp(new Color(FOG.color), thickness).getHexString()}`,
    metres: { onTheGround: nearer(onTheGround), inTheAir: nearer(inTheAir), ofPlanes: nearer(ofPlanes) },
  };
}

function uprightOf(across: number): number {
  return MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(across) / 2) / WIDE_SCREEN));
}
