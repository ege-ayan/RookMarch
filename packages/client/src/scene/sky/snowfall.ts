import { BLOCK_METRES, CHUNK_BLOCKS, chunkPlaceOf, WORLD_METRES } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import {
  BufferGeometry,
  type Camera,
  DataTexture,
  Float32BufferAttribute,
  Points,
  RedFormat,
  ShaderMaterial,
  Vector3,
  type WebGLRenderer,
} from "three";

import { FINISH_GLSL, finishUniforms, type Haze } from "../finish.ts";

const FLAKES = 3400;
/** Flakes fall within a box around the eyes, and those that leave it come back on its other side. In metres. */
const AROUND = [44, 22, 44] as const;
const CHUNK_METRES = CHUNK_BLOCKS * BLOCK_METRES;

const VERTEX_SHADER = /* glsl */ `
  uniform float seconds;
  uniform float pixels;
  uniform vec3 eyes;
  // How high the highest block of each square metre is, in blocks of all that a byte can count.
  uniform sampler2D roofs;

  out vec3 vSeen;

  const vec3 AROUND = vec3(${AROUND.join(".0, ")}.0);

  void main() {
    // Each at its own pace, swaying as it comes down.
    float pace = fract(position.x * 61.7);
    vec3 way = vec3(1.1 + pace * 0.5, -1.5 - pace * 1.1, 0.4) * seconds;
    way.xz += vec2(sin(seconds * 1.3 + position.y * 40.0), cos(seconds * 1.1 + position.z * 40.0)) * 0.35;
    vec3 place = eyes + mod(position * AROUND + way - eyes, AROUND) - AROUND / 2.0;
    vec2 cell = place.xz / vec2(${WORLD_METRES.x}.0, ${WORLD_METRES.z}.0);
    float roof = texture(roofs, cell).r * 255.0 * ${BLOCK_METRES};
    vec4 seen = viewMatrix * vec4(place, 1.0);
    vSeen = seen.xyz;
    // It snows neither in a house nor under a tree.
    gl_Position = place.y < roof ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * seen;
    gl_PointSize = clamp(projectionMatrix[1][1] * pixels * 0.03 / max(-seen.z, 0.1), 1.0, 5.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  in vec3 vSeen;

  ${FINISH_GLSL}

  void main() {
    gl_FragColor = finished(vec3(0.9, 0.94, 0.98), vSeen, 0.0);
  }
`;

/** Snow that falls wherever nothing keeps it off. */
export class Snowfall {
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  readonly #roofs = new Uint8Array(WORLD_METRES.x * WORLD_METRES.z);
  readonly #texture = new DataTexture(this.#roofs, WORLD_METRES.x, WORLD_METRES.z, RedFormat);
  readonly #eyes = new Vector3();
  #world: VoxelWorld;

  constructor(world: VoxelWorld, haze: Haze) {
    this.#world = world;
    const geometry = new BufferGeometry();
    const places = Array.from({ length: FLAKES * 3 }, () => Math.random());
    geometry.setAttribute("position", new Float32BufferAttribute(places, 3));
    const uniforms = {
      seconds: { value: 0 },
      pixels: { value: 1 },
      eyes: { value: this.#eyes },
      roofs: { value: this.#texture },
      ...finishUniforms(haze),
    };
    const material = new ShaderMaterial({ vertexShader: VERTEX_SHADER, fragmentShader: FRAGMENT_SHADER, uniforms });
    this.points = new Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.onBeforeRender = (renderer: WebGLRenderer, _scene: unknown, camera: Camera) => {
      this.#eyes.setFromMatrixPosition(camera.matrixWorld);
      uniforms.seconds.value = performance.now() / 1000;
      uniforms.pixels.value = renderer.domElement.height;
      material.uniformsNeedUpdate = true;
    };
    this.#survey([0, 0], [WORLD_METRES.x, WORLD_METRES.z]);
  }

  /** From now on falls on this world, which must have the same blocks as the one before. */
  follow(world: VoxelWorld): void {
    this.#world = world;
  }

  /** Looks again at how high things are in these chunks. */
  spoil(chunks: Iterable<number>): void {
    for (const chunk of chunks) {
      const [chunkX, , chunkZ] = chunkPlaceOf(chunk);
      const [x, z] = [chunkX * CHUNK_METRES, chunkZ * CHUNK_METRES];
      this.#survey([x, z], [x + CHUNK_METRES, z + CHUNK_METRES]);
    }
  }

  dispose(): void {
    this.points.geometry.dispose();
    this.points.material.dispose();
    this.#texture.dispose();
  }

  #survey([fromX, fromZ]: readonly [number, number], [toX, toZ]: readonly [number, number]): void {
    for (let z = fromZ; z < toZ; z += 1) {
      for (let x = fromX; x < toX; x += 1) {
        this.#roofs[x + z * WORLD_METRES.x] = this.#world.topAt(x / BLOCK_METRES, z / BLOCK_METRES);
      }
    }
    this.#texture.needsUpdate = true;
  }
}
