import {
  AdditiveBlending,
  BufferGeometry,
  type Color,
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

import type { Beam, Marker } from "./night-light.ts";

const CAPACITY = 96;
/** How many flat sides the cone of light in the air has. */
const SIDES = 20;
/** Dust and damp show a beam in the air only so far, as a share of how far it lights up the ground. */
const SHAFT_SHARE = 0.55;
const AHEAD = new Vector3(0, 0, -1);
/** How bright a lamp is from the side, next to how it is from ahead. A marker is made to be seen from all over. */
const FROM_THE_SIDE = { lamp: 0.12, marker: 0.85 } as const;
/** How wide the glass of a marker is from its middle, in metres. */
const MARKER_GLASS = 0.05;

/**
 * A lamp is a bright point for whoever looks into it, and never hides who carries it: what is seen of it is hardly
 * larger than its glass. From the side it is a mere spark, and from behind nothing.
 */
const GLARE_VERTEX_SHADER = /* glsl */ `
  in vec3 place;
  in vec3 way;
  in vec3 color;
  // How wide its glass is, and how bright it is from the side.
  in vec2 glass;

  out vec2 vAcross;
  out vec3 vColor;

  void main() {
    vec4 seen = viewMatrix * vec4(place, 1.0);
    float metres = length(seen.xyz);
    vec3 towardsEyes = -seen.xyz / metres;
    float facing = dot((viewMatrix * vec4(way, 0.0)).xyz, towardsEyes);
    float inside = pow(max(0.0, facing), 6.0);
    vAcross = position.xy;
    float bright = mix(glass.y, 1.0, inside) * smoothstep(-0.3, 0.15, facing);
    vColor = color * bright * (1.0 - smoothstep(260.0, 420.0, metres));
    // Never less than a few pixels, or nobody would see it from afar.
    float radius = glass.x * (1.8 + 1.4 * inside) + metres * (0.0036 + 0.0018 * inside);
    seen.xy += position.xy * radius;
    gl_Position = projectionMatrix * seen;
    // What the lamp is set into does not cut its light in half.
    vec4 nearer = projectionMatrix * vec4(seen.xyz + towardsEyes * min(0.25, metres * 0.5), 1.0);
    gl_Position.z = nearer.z / nearer.w * gl_Position.w;
  }
`;

const GLARE_FRAGMENT_SHADER = /* glsl */ `
  in vec2 vAcross;
  in vec3 vColor;

  void main() {
    float away = length(vAcross);
    float halo = max(0.0, 1.0 - away);
    gl_FragColor = vec4(vColor * (smoothstep(0.44, 0.26, away) * 0.9 + halo * halo * 0.32), 1.0);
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
    // Whoever stands in a beam sees the lamp, and not the air in front of their own eyes shine.
    vec3 fromLamp = normalize(cameraPosition - place);
    float within = dot(turned(vec3(0.0, 0.0, -1.0)), fromLamp);
    vColor = color * (1.0 - 0.85 * smoothstep(0.55, 0.92, within));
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
  readonly #glares = instancesOf(quad(), { place: 3, way: 3, color: 3, glass: 2 });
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

  show(beams: readonly Beam[], markers: readonly Marker[]): void {
    const lamps = beams.flatMap((beam) => beam.lamps.map((place) => ({ ...beam, place }))).slice(0, CAPACITY);
    for (const [index, { place, towards, metres, freeMetres, spread, color, isOwn }] of lamps.entries()) {
      const turn = new Quaternion().setFromUnitVectors(AHEAD, new Vector3(...towards));
      const length = Math.min(metres * SHAFT_SHARE, freeMetres);
      write(this.#shafts, index, {
        place,
        turn: turn.toArray(),
        color: hueOf(color).map((channel) => channel * (isOwn ? 0.4 : 1)),
        size: [length, Math.tan(spread * 0.8) * length],
      });
    }
    const shining = [
      ...lamps.map(({ glass, ...lamp }) => ({ ...lamp, glass: [glass, FROM_THE_SIDE.lamp] })),
      ...markers.map((marker) => ({ ...marker, glass: [MARKER_GLASS, FROM_THE_SIDE.marker] })),
    ].slice(0, CAPACITY);
    for (const [index, { place, towards, color, glass }] of shining.entries()) {
      write(this.#glares, index, { place, way: towards, color: hueOf(color), glass });
    }
    commit(this.#shafts, lamps.length);
    commit(this.#glares, shining.length);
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

/** A colour as bright as it can be without turning white. */
function hueOf({ r, g, b }: Color): number[] {
  const brightest = Math.max(r, g, b);
  return [r / brightest, g / brightest, b / brightest];
}

function commit(geometry: InstancedBufferGeometry, count: number): void {
  geometry.instanceCount = count;
  for (const attribute of Object.values(geometry.attributes)) {
    attribute.needsUpdate ||= attribute instanceof InstancedBufferAttribute;
  }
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
