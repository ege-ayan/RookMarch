import type { ArmourSide } from "@rookmarch/shared/vehicles/armour";
import type { BufferGeometry } from "three";
import { AdditiveBlending, Color, DoubleSide, LineSegments, ShaderMaterial } from "three";

/** What everything that is looked through has in common. */
export type XrayLight = {
  /** How far the rays have come from the front, and how wide their edge is, in metres. */
  scan: { value: number };
  edge: { value: number };
  /** The colour of the glass, where it says nothing else. */
  tint: { value: Color };
};

export type SideColors = Readonly<Record<ArmourSide, Color>>;

/** How something inside looks at this moment. */
export type InsideLook = {
  readonly material: ShaderMaterial;
  /** 1 as it is, less while something else is pointed at, and more while this is. */
  readonly shine: { value: number };
  /** From 0 to 1: how much of it is the red of what has been hit. */
  readonly hit: { value: number };
};

/** All is seen from the start. */
export const SCANNED = 1e6;

export function xrayLight(tint: Color, edge = 0.09): XrayLight {
  return { scan: { value: SCANNED }, edge: { value: edge }, tint: { value: tint.clone() } };
}

const VERTEX_SHADER = /* glsl */ `
  out vec3 vColor;
  out vec3 vFacing;
  out vec3 vSide;
  out vec3 vSeen;
  out float vAlong;
  void main() {
    vColor = color;
    vSide = normal;
    vFacing = normalize(normalMatrix * normal);
    vAlong = (modelMatrix * vec4(position, 1.0)).z;
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    vSeen = seen.xyz;
    gl_Position = projectionMatrix * seen;
  }
`;

/** A lamp over the left shoulder of whoever looks, and a little light from everywhere. */
const LIT_GLSL = /* glsl */ `
  const vec3 LAMP = vec3(-0.41, 0.73, 0.55);
  float litBy(vec3 facing) {
    return 0.36 + 0.8 * max(0.0, dot(facing, LAMP)) + 0.12 * facing.y;
  }
  // What adds to the picture is made weaker after it is a colour of the screen, or faint things would glow.
  vec4 glow(vec3 color, float strength) {
    return vec4(linearToOutputTexel(vec4(color, 1.0)).rgb * strength, 1.0);
  }
  float rimOf(vec3 facing, vec3 seen) {
    return 1.0 - abs(dot(facing, normalize(seen)));
  }
`;

export function insideLook(color: string, { scan }: XrayLight, isClear = false): InsideLook {
  const shine = { value: 1 };
  const hit = { value: 0 };
  const material = new ShaderMaterial({
    vertexColors: true,
    ...(isClear ? { transparent: true, depthWrite: false, blending: AdditiveBlending } : {}),
    uniforms: { scan, shine, hit, isClear: { value: isClear }, tint: { value: new Color(color) } },
    vertexShader: VERTEX_SHADER,
    fragmentShader: /* glsl */ `
      in vec3 vColor;
      in vec3 vFacing;
      in vec3 vSeen;
      in float vAlong;
      uniform float scan;
      uniform float shine;
      uniform float hit;
      uniform bool isClear;
      uniform vec3 tint;
      ${LIT_GLSL}
      void main() {
        if (vAlong > scan) {
          discard;
        }
        float bright = dot(vColor, vec3(0.3, 0.6, 0.1));
        // Half its own colour, and half the one that says what it is.
        vec3 paint = mix(vColor, tint * (0.16 + 1.25 * bright), 0.52);
        vec3 lit = paint * litBy(vFacing) + tint * pow(rimOf(vFacing, vSeen), 3.0) * 0.4;
        lit = mix(lit, vec3(1.0, 0.07, 0.02) * (0.3 + 0.9 * bright) * litBy(vFacing) * 1.5, hit);
        // What can be looked through is no more than a glow, and brightest where its edges are.
        float share = 0.1 + 0.26 * rimOf(vFacing, vSeen) + hit * 0.35;
        gl_FragColor = isClear ? glow(lit, shine * share) : linearToOutputTexel(vec4(lit * shine, 1.0));
      }
    `,
  });
  return { material, shine, hit };
}

/** Clear where it is seen straight on, and bright at its edges. Armour has the colour of how strong it is there. */
export function glassMaterial({ scan, edge, tint }: XrayLight, sides: SideColors | null): ShaderMaterial {
  const plain = tint.value;
  const { front, side, rear, top } = sides ?? { front: plain, side: plain, rear: plain, top: plain };
  return new ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: { scan, edge, tint, sides: { value: [front, side, rear, top] }, isPlated: { value: sides !== null } },
    vertexShader: VERTEX_SHADER,
    fragmentShader: /* glsl */ `
      in vec3 vColor;
      in vec3 vFacing;
      in vec3 vSide;
      in vec3 vSeen;
      in float vAlong;
      uniform float scan;
      uniform float edge;
      uniform vec3 tint;
      uniform vec3 sides[4];
      uniform bool isPlated;
      ${LIT_GLSL}
      void main() {
        if (vAlong > scan) {
          discard;
        }
        vec3 way = abs(vSide);
        vec3 plate = way.y > 0.72 ? sides[3] : way.x > way.z ? sides[1] : vSide.z < 0.0 ? sides[0] : sides[2];
        vec3 color = isPlated ? mix(tint, plate, 0.75) : tint;
        float rim = rimOf(vFacing, vSeen);
        float fresh = 1.0 - smoothstep(0.0, edge * 9.0, scan - vAlong);
        gl_FragColor = glow(color, 0.12 + 0.3 * rim * rim + fresh * 0.4);
      }
    `,
  });
}

/** Only the glass that is nearest to the eyes is to be seen. Draw with this before it. */
export function glassDepth({ scan }: XrayLight): ShaderMaterial {
  return new ShaderMaterial({
    vertexColors: true,
    colorWrite: false,
    transparent: true,
    side: DoubleSide,
    uniforms: { scan },
    vertexShader: VERTEX_SHADER,
    fragmentShader: /* glsl */ `
      in float vAlong;
      uniform float scan;
      void main() {
        if (vAlong > scan) {
          discard;
        }
        gl_FragColor = vec4(1.0);
      }
    `,
  });
}

/** The outside where the rays have not come yet, with their bright edge on it. */
export function skinMaterial({ scan, edge, tint }: XrayLight): ShaderMaterial {
  return new ShaderMaterial({
    vertexColors: true,
    side: DoubleSide,
    uniforms: { scan, edge, tint },
    vertexShader: VERTEX_SHADER,
    fragmentShader: /* glsl */ `
      in vec3 vColor;
      in vec3 vFacing;
      in float vAlong;
      uniform float scan;
      uniform float edge;
      uniform vec3 tint;
      ${LIT_GLSL}
      void main() {
        if (vAlong <= scan) {
          discard;
        }
        float near = 1.0 - smoothstep(0.0, edge, vAlong - scan);
        gl_FragColor = linearToOutputTexel(vec4(mix(vColor * litBy(vFacing), tint * 1.6, near), 1.0));
      }
    `,
  });
}

/** The lines of a drawing. */
export function drawnLines(
  geometry: BufferGeometry,
  { scan }: XrayLight,
  color: Color,
  strength: number,
): LineSegments<BufferGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { scan, color: { value: color }, strength: { value: strength } },
    vertexShader: /* glsl */ `
      out float vAlong;
      void main() {
        vAlong = (modelMatrix * vec4(position, 1.0)).z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      in float vAlong;
      uniform float scan;
      uniform vec3 color;
      uniform float strength;
      ${LIT_GLSL}
      void main() {
        if (vAlong > scan) {
          discard;
        }
        gl_FragColor = glow(color, strength);
      }
    `,
  });
  return new LineSegments(geometry, material);
}
