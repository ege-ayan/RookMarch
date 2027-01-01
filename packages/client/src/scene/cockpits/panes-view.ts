import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial, Vector3 } from "three";

import { FINISH_GLSL, finishUniforms, type Haze } from "../finish.ts";
import { hoopCorners, SIGHT_GLASS, SILL } from "./cockpit-model.ts";
import { type CockpitPlan, type Glasshouse, Reticle } from "./cockpit-plans.ts";

type Place = readonly [x: number, y: number, z: number];

const VERTEX_SHADER = /* glsl */ `
  in vec2 pane;
  in float seed;
  out vec2 vPane;
  flat out float vSeed;
  out vec3 vSeen;
  out vec3 vFacing;

  void main() {
    vPane = pane;
    vSeed = seed;
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    vSeen = seen.xyz;
    vFacing = normalMatrix * normal;
    gl_Position = projectionMatrix * seen;
  }
`;

/** Over the front pane the wind blows upwards, and along all others backwards. */
const FRONT_SEED = 1;

/** Clear glass, but for what glints on it, the holes and cracks of an aircraft that has been hit, and its oil. */
const GLASS_SHADER = /* glsl */ `
  in vec2 vPane;
  flat in float vSeed;
  in vec3 vSeen;
  in vec3 vFacing;
  uniform float damage;
  uniform float oil;

  const float FRONT = ${FRONT_SEED}.0;

  ${FINISH_GLSL}

  float random(float seed) {
    return fract(sin(seed * 91.17) * 4375.85);
  }

  // The cracks around one hole: spokes of all lengths, and a few rings between them.
  float cracks(vec2 from, float seed, float blur) {
    float away = length(from);
    float around = atan(from.y, from.x) / 6.2831853 + 0.5;
    float spokes = 11.0;
    float bent = around * spokes + sin(away * 9.0 + seed) * 0.16;
    float spoke = floor(bent);
    float reach = 0.35 + 0.75 * random(seed + spoke);
    float line = abs(fract(bent) - 0.5) / spokes * 6.2831853 * away;
    float shown = (1.0 - smoothstep(0.004, 0.004 + blur, line)) * step(away, reach);
    float ring = abs(away - 0.2 - 0.16 * random(seed + spoke * 3.0));
    shown = max(shown, (1.0 - smoothstep(0.004, 0.004 + blur, ring)) * 0.7);
    return max(shown, 1.0 - smoothstep(0.045, 0.06, away));
  }

  // Streaks that the wind draws along y, and a film where they come from. Both grow with more oil.
  float oilAt(vec2 at, float seed) {
    float film = 1.0 - smoothstep(-0.3, 1.3, at.y + sin(at.x * 4.0 + seed) * 0.25 + sin(at.x * 9.0) * 0.12);
    float shown = film * oil * 0.5;
    for (int layer = 0; layer < 3; layer += 1) {
      float wide = 0.36 / (1.0 + float(layer) * 0.8);
      float lane = at.x / wide + seed * 3.7;
      float own = floor(lane) + float(layer) * 31.0 + seed * 57.0;
      if (random(own) < oil * 0.7) {
        float from = random(own + 1.0) * 2.8 - 0.5;
        float reach = (0.35 + 1.5 * random(own + 2.0)) * oil;
        float along = clamp((at.y - from) / reach, 0.0, 1.0);
        float aside = (fract(lane) - 0.5 + sin(at.y * 4.0 + own) * 0.12) * wide;
        float thick = wide * mix(0.06, 0.2 + 0.2 * random(own + 3.0), along * along);
        float away = length(vec2(aside, at.y - from - along * reach));
        shown = max(shown, 1.0 - smoothstep(thick * 0.6, thick, away));
      }
    }
    return shown;
  }

  void main() {
    vec3 way = normalize(vSeen);
    vec3 facing = normalize(vFacing);
    facing *= -sign(dot(facing, way));
    float grazing = pow(1.0 - abs(dot(facing, way)), 3.0);
    float glint = pow(max(0.0, dot(reflect(way, facing), sunInView)), 40.0);
    float smear = 0.5 + 0.5 * sin(vPane.x * 3.1 + vPane.y * 5.3 + sin(vPane.y * 2.0) * 2.0);
    float light = (1.0 - night) + night * 0.12;
    float alpha = 0.025 + grazing * 0.1 + glint * 0.3 + smear * 0.015;
    vec3 color = mix(haze, vec3(1.0), 0.35 + glint * 0.6) * light;
    float blur = max(fwidth(vPane.x), fwidth(vPane.y)) * 1.2;
    for (int hole = 0; hole < 3; hole += 1) {
      float seed = vSeed * 7.0 + float(hole) * 13.0;
      if (vSeed > 0.0 && damage > 0.2 + 0.7 * random(seed + 5.0)) {
        vec2 middle = vec2(random(seed) * 2.0 - 1.0, 0.4 + random(seed + 1.0) * 2.2);
        float crack = cracks(vPane - middle, seed, blur);
        color = mix(color, vec3(0.86, 0.92, 0.94) * light, crack);
        alpha = max(alpha, crack * 0.72);
      }
    }
    if (oil > 0.0 && vSeed > 0.0) {
      float drop = oilAt(vSeed == FRONT ? vPane : vPane.yx, vSeed);
      color = mix(color, (vec3(0.05, 0.035, 0.02) + glint * 0.25) * light, min(1.0, drop * 3.0));
      alpha = max(alpha, drop * 0.9);
    }
    gl_FragColor = vec4(shaded(color).rgb, alpha);
  }
`;

/**
 * What a gunsight throws onto its glass seems as far away as what is aimed at. Wherever the head is, it lies on what
 * the guns point at.
 */
const SIGHT_SHADER = /* glsl */ `
  in vec3 vSeen;
  uniform vec3 ahead;
  uniform vec3 toTheRight;
  uniform vec3 upwards;
  uniform int reticle;

  ${FINISH_GLSL}

  void main() {
    float far = dot(vSeen, ahead);
    vec2 off = vec2(dot(vSeen, toTheRight), dot(vSeen, upwards)) / far;
    float blur = fwidth(off.y);
    float away = length(off);
    float wide = blur * 0.45;
    float shown = 1.0 - smoothstep(wide, wide + blur, abs(away - 0.062));
    shown = max(shown, 1.0 - smoothstep(0.0024, 0.0024 + blur, away));
    vec2 line = 1.0 - smoothstep(vec2(wide * 0.6), vec2(wide * 0.6 + blur), abs(off));
    if (reticle == ${Reticle.crossedRing}) {
      float isOutside = step(0.018, away) * step(away, 0.09);
      shown = max(shown, max(line.x, line.y) * isOutside * 0.85);
    } else if (reticle == ${Reticle.tickedRing}) {
      float isTick = step(0.044, away) * step(away, 0.08);
      shown = max(shown, max(line.x, line.y) * isTick);
      shown = max(shown, line.y * step(away, 0.02));
    }
    vec3 light = vec3(1.0, 0.56, 0.16) * mix(1.25, 0.7, night);
    float tint = 0.05 * (1.0 - night * 0.8);
    gl_FragColor = vec4(shaded(mix(vec3(0.55, 0.7, 0.72), light, shown)).rgb, max(tint, shown * 0.95));
  }
`;

/** All glass of a cockpit. Units are voxels from the eyes. */
export class PanesView {
  readonly glass: Mesh;
  readonly sight: Mesh;
  readonly #glass: ShaderMaterial;
  readonly #sight: ShaderMaterial;
  readonly #damage = { value: 0 };
  readonly #oil = { value: 0 };
  readonly #reticle = { value: 0 };
  readonly #axes = {
    ahead: { value: new Vector3() },
    toTheRight: { value: new Vector3() },
    upwards: { value: new Vector3() },
  };

  constructor(haze: Haze) {
    const looks = { vertexShader: VERTEX_SHADER, transparent: true, depthWrite: false } as const;
    this.#glass = new ShaderMaterial({
      ...looks,
      // The panes on the left turn their backs to the pilot.
      side: DoubleSide,
      fragmentShader: GLASS_SHADER,
      uniforms: { ...finishUniforms(haze), damage: this.#damage, oil: this.#oil },
    });
    this.#sight = new ShaderMaterial({
      ...looks,
      fragmentShader: SIGHT_SHADER,
      uniforms: { ...finishUniforms(haze), ...this.#axes, reticle: this.#reticle },
    });
    this.glass = new Mesh(new BufferGeometry(), this.#glass);
    this.sight = new Mesh(new BufferGeometry(), this.#sight);
    for (const mesh of [this.glass, this.sight]) {
      mesh.frustumCulled = false;
    }
    this.sight.renderOrder = 1;
    this.sight.onBeforeRender = (_renderer, _scene, camera) => {
      const intoView = camera.matrixWorldInverse.clone().multiply(this.sight.matrixWorld);
      this.#axes.ahead.value.set(0, 0, -1).transformDirection(intoView);
      this.#axes.toTheRight.value.set(1, 0, 0).transformDirection(intoView);
      this.#axes.upwards.value.set(0, 1, 0).transformDirection(intoView);
    };
  }

  /** Puts the glass of such a cockpit in place. */
  fit({ glass, reticle }: CockpitPlan): void {
    this.glass.geometry.dispose();
    this.glass.geometry = geometryOf(panesOf(glass));
    this.sight.geometry.dispose();
    this.sight.geometry = geometryOf([{ corners: sightCorners(), seed: 0 }]);
    this.#reticle.value = reticle;
  }

  /** Both go from 0 to 1. */
  show({ damage, oil }: { damage: number; oil: number }): void {
    this.#damage.value = damage;
    this.#oil.value = oil;
  }

  dispose(): void {
    this.glass.geometry.dispose();
    this.sight.geometry.dispose();
    this.#glass.dispose();
    this.#sight.dispose();
  }
}

/** Four corners, one after the other. Glass with the seed 0 never breaks. */
type Pane = { corners: readonly [Place, Place, Place, Place]; seed: number };

function panesOf(glass: Glasshouse): Pane[] {
  const { pane, ahead, roof, roofHalf, hoops } = glass;
  const { shoulder, shoulderHalf } = hoopCorners(glass);
  const [first = -4] = hoops;
  const [foot, top] = [SILL + 0.5, roof - 0.2];
  const half = 3.1;
  const front: Pane = {
    corners: [
      [-pane[0], foot, ahead[0]],
      [pane[0], foot, ahead[0]],
      [pane[1], top, ahead[1]],
      [-pane[1], top, ahead[1]],
    ],
    seed: FRONT_SEED,
  };
  const sides = [-1, 1].flatMap((side): Pane[] => [
    {
      corners: [
        [side * pane[0], foot, ahead[0]],
        [side * half, SILL, first],
        [side * shoulderHalf, shoulder, first],
        [side * pane[1], top, ahead[1]],
      ],
      seed: side === 1 ? 3 : 2,
    },
    {
      corners: [
        [side * half, SILL, first],
        [side * half, SILL, 3.6],
        [side * shoulderHalf, shoulder, 3.6],
        [side * shoulderHalf, shoulder, first],
      ],
      seed: 5 + side,
    },
  ]);
  const over: Pane = {
    corners: [
      [-roofHalf, roof, first],
      [roofHalf, roof, first],
      [roofHalf, roof, 3.6],
      [-roofHalf, roof, 3.6],
    ],
    seed: 0,
  };
  return [front, ...sides, over];
}

function sightCorners(): Pane["corners"] {
  const { half, foot, head, ahead } = SIGHT_GLASS;
  return [
    [-half, foot, ahead - 0.1],
    [half, foot, ahead - 0.1],
    [half, head, ahead + 0.1],
    [-half, head, ahead + 0.1],
  ];
}

/** Two triangles for each pane. On it, places are measured in voxels from the middle of its first edge. */
function geometryOf(panes: readonly Pane[]): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const places: number[] = [];
  const seeds: number[] = [];
  for (const { corners, seed } of panes) {
    const [first, second, third, fourth] = corners.map((corner) => new Vector3(...corner));
    if (first === undefined || second === undefined || third === undefined || fourth === undefined) {
      continue;
    }
    const across = second.clone().sub(first);
    const middle = first.clone().addScaledVector(across, 0.5);
    across.normalize();
    const facing = across.clone().cross(fourth.clone().sub(first)).normalize();
    const up = facing.clone().cross(across);
    for (const corner of [first, second, third, first, third, fourth]) {
      const from = corner.clone().sub(middle);
      positions.push(...corner.toArray());
      normals.push(...facing.toArray());
      places.push(from.dot(across), from.dot(up));
      seeds.push(seed);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from(positions), 3));
  geometry.setAttribute("normal", new BufferAttribute(Float32Array.from(normals), 3));
  geometry.setAttribute("pane", new BufferAttribute(Float32Array.from(places), 2));
  geometry.setAttribute("seed", new BufferAttribute(Float32Array.from(seeds), 1));
  return geometry;
}
