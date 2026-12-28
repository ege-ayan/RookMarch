import type { Position } from "@rookmarch/shared/movement/collision";
import {
  type Camera,
  Color,
  type IUniform,
  MathUtils,
  Matrix4,
  type Object3D,
  type Scene,
  type ShaderMaterial,
  Vector3,
  type WebGLRenderer,
} from "three";

import { blockCaster, solidCaster } from "./caster-materials.ts";
import { ShadowMap } from "./shadow-map.ts";
import { SUNWARD } from "./sunlight.ts";

/** What casts shadows: blocks, which are drawn anew only when they change, and all that moves. */
const Layer = { land: 1, moving: 2 } as const;

/** A pixel of these maps is less than a seventh of a metre for blocks and less than half of that for what moves. */
const PIXELS = { land: [4096, 4096], moving: [1024, 1024] } as const;

/** Shadows of blocks are seen so far around, in metres. */
const LAND_AROUND = 270;
/** They are drawn anew when the eyes have moved this far. */
const LAND_STEP = 36;

/** How far the shadows of moving things are seen around a place ahead of the eyes, in metres, low and high up. */
const AROUND = { low: 30, high: 75 } as const;
const HEIGHT = { low: 32, high: 70 } as const;
/** So far towards the sun and away from it something is looked for that casts them. */
const REACH = 160;
/** About how high the ground lies, in metres. */
const GROUND = 20;

/** What the air looks like away from the horizon. `glow` is the colour of the light around the sun. */
export type Air = { zenith: string; glow: string; shade: number };

/** The sun and the sky above a map. Everything that is drawn shares its uniforms. */
export class Sun {
  readonly #zenith = new Color("#000000");
  readonly #glow = new Color("#000000");
  readonly #upInView = new Vector3(0, 1, 0);
  readonly #sunInView = new Vector3(0, 1, 0);
  readonly #landInSun: IUniform<Matrix4> = { value: new Matrix4() };
  readonly #movingInSun: IUniform<Matrix4> = { value: new Matrix4() };
  readonly #landShade: IUniform = { value: null };
  readonly #movingShade: IUniform = { value: null };
  readonly #landDepth: IUniform<number> = { value: 0 };
  readonly #movingDepth: IUniform<number> = { value: 0 };
  readonly uniforms: Readonly<Record<string, IUniform>> = {
    zenith: { value: this.#zenith },
    glow: { value: this.#glow },
    upInView: { value: this.#upInView },
    sunInView: { value: this.#sunInView },
    landShade: this.#landShade,
    movingShade: this.#movingShade,
    landInSun: this.#landInSun,
    movingInSun: this.#movingInSun,
    landDepth: this.#landDepth,
    movingDepth: this.#movingDepth,
  };
  /** For what is held in front of the eyes: the shadow of whoever holds it does not fall on it. */
  readonly uniformsInHand: Readonly<Record<string, IUniform>> = { ...this.uniforms, movingDepth: { value: 0 } };
  #maps: Maps | null = null;
  /** The blocks have changed since they were drawn. */
  #isLandStale = true;
  /** Where they were drawn around. */
  readonly #landMiddle = new Vector3();

  static castFromLand(meshes: Iterable<Object3D>): void {
    for (const mesh of meshes) {
      mesh.layers.enable(Layer.land);
    }
  }

  static castFrom(moving: Object3D): void {
    moving.traverse((part) => {
      part.layers.enable(Layer.moving);
    });
  }

  /** Lets something cast a shadow without being seen itself. */
  static castOnlyFrom(moving: Object3D): void {
    moving.traverse((part) => {
      part.layers.set(Layer.moving);
    });
  }

  /** The blocks have changed. */
  spoil(): void {
    this.#isLandStale = true;
  }

  /** Whether the shadows of blocks are drawn anew when it is seen from there. */
  isStaleAt([x, , z]: Position): boolean {
    return this.#isLandStale || Math.hypot(x - this.#landMiddle.x, z - this.#landMiddle.z) > LAND_STEP;
  }

  colour(zenith: Color, glow: Color): void {
    this.#zenith.copy(zenith);
    this.#glow.copy(glow);
  }

  /** Where the sky and the sun are for this camera. */
  show(camera: Camera): void {
    this.#upInView.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    this.#sunInView.copy(SUNWARD).transformDirection(camera.matrixWorldInverse);
  }

  /** Lets everything shine as if nothing stood in its way. */
  withoutShadows(): void {
    this.#landDepth.value = 0;
    this.#movingDepth.value = 0;
    if (this.#maps !== null) {
      this.#maps.dispose();
      this.#maps = null;
      this.#landShade.value = null;
      this.#movingShade.value = null;
      this.#isLandStale = true;
    }
  }

  /** Finds out what is in the shade, for eyes that look along `ahead`. `depth` is how dark shadows are, up to 1. */
  cast(
    renderer: WebGLRenderer,
    scene: Scene,
    { eyes, ahead, depth }: { eyes: Position; ahead: Vector3; depth: number },
  ) {
    this.#maps ??= new Maps();
    const { land, moving } = this.#maps;
    if (this.isStaleAt(eyes)) {
      this.#isLandStale = false;
      this.#landMiddle.set(eyes[0], GROUND, eyes[2]);
      land.follow(this.#landMiddle, LAND_AROUND, LAND_AROUND * 2);
      this.#maps.draw(renderer, scene, land);
      this.#landInSun.value = land.intoMap;
      this.#landShade.value = land.depths;
    }
    const height = MathUtils.smoothstep(eyes[1], HEIGHT.low, HEIGHT.high);
    const half = MathUtils.lerp(AROUND.low, AROUND.high, height);
    const middle = new Vector3(...eyes).addScaledVector(ahead, half * 0.8);
    moving.follow(middle, half, REACH);
    this.#maps.draw(renderer, scene, moving);
    this.#movingInSun.value = moving.intoMap;
    this.#movingShade.value = moving.depths;
    this.#landDepth.value = depth;
    this.#movingDepth.value = depth;
  }

  dispose(): void {
    this.#maps?.dispose();
  }
}

/** The maps of shadows and what they are drawn with. */
class Maps {
  readonly land = new ShadowMap(...PIXELS.land);
  readonly moving = new ShadowMap(...PIXELS.moving);
  readonly #casters: ReadonlyMap<ShadowMap, ShaderMaterial>;

  constructor() {
    this.land.layer = Layer.land;
    this.moving.layer = Layer.moving;
    this.#casters = new Map([
      [this.land, blockCaster()],
      [this.moving, solidCaster()],
    ]);
  }

  draw(renderer: WebGLRenderer, scene: Scene, map: ShadowMap): void {
    scene.overrideMaterial = this.#casters.get(map) ?? null;
    map.draw(renderer, scene);
    scene.overrideMaterial = null;
  }

  dispose(): void {
    this.land.dispose();
    this.moving.dispose();
    for (const material of this.#casters.values()) {
      material.dispose();
    }
  }
}
