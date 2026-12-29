import { type Color, type IUniform, ShaderMaterial, type ShaderMaterialParameters } from "three";

import { FINISH_GLSL, finishUniforms, type Haze } from "../finish.ts";
import { DAYLIGHT_GLSL } from "../sun/sunlight.ts";

/** Added to the red of an instance's colour, this tells the shader that it shines by itself. */
const SHINING = 16;

const GLASS_OPACITY = 0.3;

/** The same colour for something that needs no light to be seen at night. */
export function shining(color: Color): Color {
  const { r, g, b } = color;
  return color.clone().setRGB(r + SHINING, g, b);
}

/** The light that something throws which has a colour that shines. */
export function lightOf(color: Color): Color {
  const { r, g, b } = color;
  return color.clone().setRGB(r >= SHINING ? r - SHINING : r, g, b);
}

const VERTEX_SHADER = /* glsl */ `
  out vec3 vColor;
  out vec2 vLight;
  out vec3 vPlace;
  out vec3 vSeen;
  flat out float vShines;

  ${DAYLIGHT_GLSL}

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
    vec4 place = modelMatrix * placed * vec4(position, 1.0);
    vec3 facing = normalize(mat3(modelMatrix) * mat3(placed) * normal);
    vLight = daylight(facing);
    // A little off the surface, which must not shade itself.
    vPlace = place.xyz + facing * 0.03;
    vec4 seen = viewMatrix * place;
    vSeen = seen.xyz;
    gl_Position = projectionMatrix * seen;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  in vec3 vColor;
  in vec2 vLight;
  in vec3 vPlace;
  in vec3 vSeen;
  flat in float vShines;

  uniform float opacity;

  ${FINISH_GLSL}

  void main() {
    gl_FragColor = finished(vColor * mix(lightAt(vPlace, vLight), vec3(1.0), vShines), vSeen, vShines);
    gl_FragColor.a = opacity;
  }
`;

/** Draws box models, or instances of them, in the light and haze that blocks have. What is held in front of the eyes is `isInHand`. */
export function solidMaterial(haze: Haze, isInHand = false): ShaderMaterial {
  return new ShaderMaterial(shaderOf(haze, 1, isInHand ? haze.sun.uniformsInHand : {}));
}

/** The same for panes, behind which everything can still be seen. */
export function glassMaterial(haze: Haze): ShaderMaterial {
  return new ShaderMaterial({ ...shaderOf(haze, GLASS_OPACITY), transparent: true, depthWrite: false });
}

function shaderOf(haze: Haze, opacity: number, uniforms: Record<string, IUniform> = {}): ShaderMaterialParameters {
  return {
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: { opacity: { value: opacity }, ...finishUniforms(haze), ...uniforms },
    vertexColors: true,
  };
}
