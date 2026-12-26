import { ShaderMaterial } from "three";

import { FINISH_GLSL, type Haze, hazeUniforms } from "../finish.ts";

const VERTEX_SHADER = /* glsl */ `
  out vec3 vColor;
  out float vLight;
  out float vDistance;

  // The sunlight that blocks get, for a surface facing any way.
  float sunlight(vec3 facing) {
    vec3 sun = mix(vec3(0.62, 0.42, 0.54), vec3(0.86, 1.0, 0.76), step(0.0, facing));
    return dot(facing * facing, sun);
  }

  void main() {
    vColor = color;
    #ifdef USE_INSTANCING_COLOR
      vColor *= instanceColor;
    #endif
    #ifdef USE_INSTANCING
      mat4 placed = instanceMatrix;
    #else
      mat4 placed = mat4(1.0);
    #endif
    vLight = sunlight(normalize(mat3(modelMatrix) * mat3(placed) * normal));
    vec4 seen = modelViewMatrix * placed * vec4(position, 1.0);
    vDistance = length(seen.xyz);
    gl_Position = projectionMatrix * seen;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  in vec3 vColor;
  in float vLight;
  in float vDistance;

  ${FINISH_GLSL}

  void main() {
    gl_FragColor = finished(vColor * vLight, vDistance);
  }
`;

/** Draws box models, or instances of them, in the light and haze that blocks have. */
export function solidMaterial(haze: Haze): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: hazeUniforms(haze),
    vertexColors: true,
  });
}
