import {
  AdditiveBlending,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";

import type { Beam } from "./night-light.ts";

const CAPACITY = 96;
/** How many flat sides the cone of light in the air has. */
const SIDES = 20;
/** Dust and damp show a beam in the air only so far, as a share of how far it lights up the ground. */
const SHAFT_SHARE = 0.55;
const AHEAD = new Vector3(0, 0, -1);

/** A lamp dazzles whoever it points at, and is a mere spark from the side. */
const GLARE_VERTEX_SHADER = /* glsl */ `
  in vec3 place;
  in vec3 way;
  in vec3 color;

  out vec2 vAcross;
  out vec3 vColor;

  void main() {
    vec4 seen = viewMatrix * vec4(place, 1.0);
    float metres = length(seen.xyz);
    vec3 towardsEyes = -seen.xyz / metres;
    float facing = max(0.0, dot((viewMatrix * vec4(way, 0.0)).xyz, towardsEyes));
    float dazzle = facing * facing * facing;
    vAcross = position.xy;
    vColor = color * (0.12 + 0.88 * dazzle) * (1.0 - smoothstep(260.0, 420.0, metres));
    // Never less than a few pixels, or nobody would see it from afar.
    float radius = 0.16 + 0.75 * dazzle + metres * (0.004 + 0.012 * dazzle);
    // In front of the lamp and not inside of it.
    seen.xyz += towardsEyes * min(0.3, metres * 0.5);
    seen.xy += position.xy * radius;
    gl_Position = projectionMatrix * seen;
  }
`;

const GLARE_FRAGMENT_SHADER = /* glsl */ `
  in vec2 vAcross;
  in vec3 vColor;

  void main() {
    float away = length(vAcross);
    float halo = max(0.0, 1.0 - away);
    gl_FragColor = vec4(vColor * (smoothstep(0.34, 0.2, away) + halo * halo * 0.55), 1.0);
  }
`;

const SHAFT_VERTEX_SHADER = /* glsl */ `
  in vec3 place;
  in vec4 turn;
  in vec3 color;
  // How far it is seen, and how wide it is there.
  in vec2 size;

  out float vAway;
  out vec3 vSeen;
  out vec3 vFacing;
  out vec3 vColor;

  vec3 turned(vec3 at) {
    return at + 2.0 * cross(turn.xyz, cross(turn.xyz, at) + turn.w * at);
  }

  void main() {
    vec3 at = vec3(position.xy * size.y, position.z * size.x);
    vec4 seen = viewMatrix * vec4(place + turned(at), 1.0);
    vAway = -position.z;
    vSeen = seen.xyz;
    vFacing = (viewMatrix * vec4(turned(vec3(normal.xy, normal.z * size.y / size.x)), 0.0)).xyz;
    vColor = color;
    gl_Position = projectionMatrix * seen;
  }
`;

const SHAFT_FRAGMENT_SHADER = /* glsl */ `
  in float vAway;
  in vec3 vSeen;
  in vec3 vFacing;
  in vec3 vColor;

  void main() {
    // The edge of a cone is thin, and there is nothing to see of it right in front of the eyes.
    float thick = abs(dot(normalize(vFacing), normalize(vSeen)));
    float left = 1.0 - vAway;
    float near = smoothstep(0.5, 6.0, length(vSeen));
    gl_FragColor = vec4(vColor * 0.085 * left * left * thick * thick * near, 1.0);
  }
`;

/** What is seen of lamps and torches themselves: their glare, and their light in the air. */
export class GlaresView {
  readonly group = new Group();
  readonly #glares = instancesOf(quad(), { place: 3, way: 3, color: 3 });
  readonly #shafts = instancesOf(cone(), { place: 3, turn: 4, color: 3, size: 2 });
  readonly #materials = [
    additive(GLARE_VERTEX_SHADER, GLARE_FRAGMENT_SHADER),
    additive(SHAFT_VERTEX_SHADER, SHAFT_FRAGMENT_SHADER),
  ] as const;

  constructor() {
    for (const [index, geometry] of [this.#glares, this.#shafts].entries()) {
      const mesh = new Mesh(geometry, this.#materials[index]);
      mesh.frustumCulled = false;
      // After everything that they could shine in front of.
      mesh.renderOrder = 5;
      this.group.add(mesh);
    }
  }

  show(beams: readonly Beam[]): void {
    let count = 0;
    for (const { lamps, towards, metres, freeMetres, spread, color, isOwn } of beams) {
      const turn = new Quaternion().setFromUnitVectors(AHEAD, new Vector3(...towards));
      const length = Math.min(metres * SHAFT_SHARE, freeMetres);
      for (const lamp of lamps.slice(0, CAPACITY - count)) {
        const shown = isOwn ? 0.4 : 1;
        write(this.#glares, count, { place: lamp, way: towards, color: color.toArray() });
        write(this.#shafts, count, {
          place: lamp,
          turn: turn.toArray(),
          color: color.clone().multiplyScalar(shown).toArray(),
          size: [length, Math.tan(spread * 0.8) * length],
        });
        count += 1;
      }
    }
    for (const geometry of [this.#glares, this.#shafts]) {
      geometry.instanceCount = count;
      for (const attribute of Object.values(geometry.attributes)) {
        attribute.needsUpdate ||= attribute instanceof InstancedBufferAttribute;
      }
    }
  }

  dispose(): void {
    this.#glares.dispose();
    this.#shafts.dispose();
    for (const material of this.#materials) {
      material.dispose();
    }
  }
}

function additive(vertexShader: string, fragmentShader: string): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  });
}

function instancesOf(shape: BufferGeometry, sizes: Readonly<Record<string, number>>): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  geometry.index = shape.index;
  for (const [name, attribute] of Object.entries(shape.attributes)) {
    geometry.setAttribute(name, attribute);
  }
  for (const [name, size] of Object.entries(sizes)) {
    geometry.setAttribute(name, new InstancedBufferAttribute(new Float32Array(CAPACITY * size), size));
  }
  geometry.instanceCount = 0;
  return geometry;
}

function write(geometry: BufferGeometry, index: number, values: Readonly<Record<string, readonly number[]>>): void {
  for (const [name, numbers] of Object.entries(values)) {
    const attribute = geometry.getAttribute(name);
    attribute.array.set(numbers, index * attribute.itemSize);
  }
}

function quad(): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
}

/** From its tip along -z, one long and one wide at its open end. */
function cone(): BufferGeometry {
  const places: number[] = [];
  const normals: number[] = [];
  const corner = (index: number, z: number): void => {
    const angle = (index / SIDES) * Math.PI * 2;
    places.push(Math.cos(angle) * -z, Math.sin(angle) * -z, z);
    normals.push(Math.cos(angle), Math.sin(angle), 1);
  };
  for (let side = 0; side < SIDES; side += 1) {
    corner(side + 0.5, 0);
    corner(side, -1);
    corner(side + 1, -1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(places, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  return geometry;
}
