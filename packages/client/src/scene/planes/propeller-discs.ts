import { CircleGeometry, DoubleSide, InstancedMesh, type Matrix4, ShaderMaterial } from "three";

import { finishUniforms, type Haze } from "../finish.ts";

const VERTEX_SHADER = /* glsl */ `
  out vec2 vPlace;
  out float vDistance;

  void main() {
    vPlace = position.xy;
    vec4 seen = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vDistance = length(seen.xyz);
    gl_Position = projectionMatrix * seen;
  }
`;

/** Darker towards the hub, where the blades cover more of the circle, with the yellow ring of their tips. */
const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 haze;
  uniform vec2 hazeRange;
  uniform float turn;
  uniform float night;
  in vec2 vPlace;
  in float vDistance;

  void main() {
    float away = length(vPlace);
    float isTip = smoothstep(0.9, 0.93, away);
    // A faint gleam that wanders slowly round, as on a film.
    float gleam = pow(abs(cos(atan(vPlace.y, vPlace.x) - turn)), 12.0) * 0.1;
    vec3 color = mix(vec3(0.05), vec3(0.62, 0.48, 0.12), isTip);
    color *= 1.0 - 0.88 * night;
    float alpha = mix(0.3, 0.12, away) + gleam + isTip * 0.06;
    // A pilot looks right through it.
    alpha *= mix(0.45, 1.0, smoothstep(4.5, 9.0, vDistance));
    float hidden = smoothstep(hazeRange.x, hazeRange.y, vDistance);
    gl_FragColor = linearToOutputTexel(vec4(mix(color, haze, hidden), alpha * (1.0 - hidden)));
  }
`;

/** Radians per second. */
const GLEAM_SPEED = 2.2;

/** Propellers at full speed: nobody sees their blades any more, but a smooth disc. */
export class PropellerDiscs {
  readonly mesh: InstancedMesh;
  readonly #material: ShaderMaterial;

  constructor(haze: Haze, capacity: number) {
    this.#material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { ...finishUniforms(haze), turn: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    this.mesh = new InstancedMesh(new CircleGeometry(1, 32), this.#material, capacity);
    this.mesh.frustumCulled = false;
  }

  clear(seconds: number): void {
    this.mesh.count = 0;
    const { turn } = this.#material.uniforms;
    if (turn !== undefined) {
      turn.value = (Number(turn.value) + GLEAM_SPEED * seconds) % (Math.PI * 2);
    }
  }

  /** `at` makes a circle of the radius 1 as large as the propeller. */
  add(at: Matrix4): void {
    this.mesh.setMatrixAt(this.mesh.count, at);
    this.mesh.count += 1;
  }

  commit(): void {
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
    this.#material.dispose();
  }
}
