import { type Color, ShaderMaterial } from "three";

import { FINISH_GLSL, finishUniforms, type Haze } from "../finish.ts";

/** Added to the red of an instance's colour, this tells the shader that it shines by itself. */
const SHINING = 16;

/** The same colour for something that needs no light to be seen at night. */
export function shining(color: Color): Color {
  const { r, g, b } = color;
  return color.clone().setRGB(r + SHINING, g, b);
}

const VERTEX_SHADER = /* glsl */ `
  out vec3 vColor;
  out float vLight;
  out vec3 vSeen;
  flat out float vShines;

  // The sunlight that blocks get, for a surface facing any way.
  float sunlight(vec3 facing) {
    vec3 sun = mix(vec3(0.62, 0.42, 0.54), vec3(0.86, 1.0, 0.76), step(0.0, facing));
    return dot(facing * facing, sun);
  }

  void main() {
    vColor = color;
    vShines = 0.0;
    #ifdef USE_INSTANCING_COLOR
      vShines = step(${SHINING}.0, instanceColor.r);
      vColor *= instanceColor - vec3(vShines * ${SHINING}.0, 0.0, 0.0);
    #endif
    #ifdef USE_INSTANCING
      mat4 placed = instanceMatrix;
    #else
      mat4 placed = mat4(1.0);
    #endif
    vLight = mix(sunlight(normalize(mat3(modelMatrix) * mat3(placed) * normal)), 1.0, vShines);
    vec4 seen = modelViewMatrix * placed * vec4(position, 1.0);
    vSeen = seen.xyz;
    gl_Position = projectionMatrix * seen;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  in vec3 vColor;
  in float vLight;
  in vec3 vSeen;
  flat in float vShines;

  ${FINISH_GLSL}

  void main() {
    gl_FragColor = finished(vColor * vLight, vSeen, vShines);
  }
`;

/** Draws box models, or instances of them, in the light and haze that blocks have. */
export function solidMaterial(haze: Haze): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: finishUniforms(haze),
    vertexColors: true,
  });
}
