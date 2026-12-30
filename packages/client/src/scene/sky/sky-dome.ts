import { BackSide, BoxGeometry, Mesh, ShaderMaterial } from "three";

import { FINISH_GLSL, finishUniforms, type Haze } from "../finish.ts";

const VERTEX_SHADER = /* glsl */ `
  out vec3 vSeen;
  out vec3 vWay;

  void main() {
    vWay = position;
    vSeen = mat3(viewMatrix) * position;
    vec4 place = projectionMatrix * vec4(vSeen, 1.0);
    // Behind everything else.
    gl_Position = place.xyww;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  in vec3 vSeen;
  in vec3 vWay;

  ${FINISH_GLSL}

  // Stars are bright cells of a grid laid over a cube around the eyes.
  float stars(vec3 way) {
    vec3 sides = abs(way);
    float longest = max(sides.x, max(sides.y, sides.z));
    vec3 cell = floor(way / longest * 260.0 + 0.5);
    float chance = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    return step(0.9975, chance) * (0.12 + 0.88 * pow(fract(chance * 7919.0), 3.0)) * smoothstep(0.05, 0.35, way.y / longest);
  }

  void main() {
    vec3 way = normalize(vSeen);
    vec3 sky = air(way);
    sky += glow * 3.0 * smoothstep(0.9991, 0.9993, dot(way, sunInView));
    sky += vec3(0.5, 0.56, 0.66) * night * stars(vWay);
    gl_FragColor = shaded(sky);
  }
`;

/** What is seen where there is nothing else: the sky, and the sun or the stars in it. */
export class SkyDome {
  readonly mesh: Mesh<BoxGeometry, ShaderMaterial>;

  constructor(haze: Haze) {
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: finishUniforms(haze),
      side: BackSide,
      depthWrite: false,
    });
    this.mesh = new Mesh(new BoxGeometry(2, 2, 2), material);
    this.mesh.frustumCulled = false;
    // Drawn last, so that only what is left of the picture costs anything.
    this.mesh.renderOrder = 1;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
