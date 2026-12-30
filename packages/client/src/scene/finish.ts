import type { Color, IUniform, Vector2 } from "three";

import { MOST_BEAMS, MOST_LIGHTS, type NightLight } from "./night/night-light.ts";
import type { Sun } from "./sun/sun.ts";
import { SUNSHINE_GLSL } from "./sun/sunlight.ts";

/**
 * What everything fades into with distance: not at all before the first number of `metres`, fully at the
 * second. Whoever changes these changes them for all that is drawn with this haze.
 */
export type Haze = { color: Color; metres: Vector2; light: NightLight; sun: Sun };

export function finishUniforms({ color, metres, light, sun }: Haze): Record<string, IUniform> {
  return { haze: { value: color }, hazeRange: { value: metres }, ...light.uniforms, ...sun.uniforms };
}

/**
 * `finished` turns a colour in daylight into the pixel to show. `seen` is its place as the camera sees it,
 * and what `shines` by itself needs no other light. For a fragment shader with `finishUniforms`.
 */
export const FINISH_GLSL = /* glsl */ `
  uniform vec3 haze;
  uniform vec2 hazeRange;
  uniform float night;
  uniform float torch;
  uniform vec3 moonlight;
  // Each at its place as the camera sees it, and how far it reaches.
  uniform vec4 lights[${MOST_LIGHTS}];
  uniform vec3 lightColors[${MOST_LIGHTS}];
  // 1 while the lamps that are built of blocks burn.
  uniform float streetLamps;

  // Lamps that shine one way: where they are and how far they reach, that way and the cosine of how wide they are,
  // their colour and how far there is nothing in their way.
  uniform int beamCount;
  uniform vec4 beams[${MOST_BEAMS}];
  uniform vec4 beamWays[${MOST_BEAMS}];
  uniform vec4 beamColors[${MOST_BEAMS}];
  // What the first few of them see, from a place as the camera sees it.
  uniform int shadedBeams;
  uniform mat4 intoLamp;
  uniform highp sampler2DShadow lampShade;

  // The colours of the sky high up and around the sun, and where those are as the camera sees them.
  uniform vec3 zenith;
  uniform vec3 glow;
  uniform vec3 upInView;
  uniform vec3 sunInView;

  ${SUNSHINE_GLSL}

  // Shades per colour channel. Few enough to see, which is the look we want.
  const float SHADES = 28.0;

  const vec3 TORCHLIGHT = vec3(1.15, 1.0, 0.74);

  // An ordered 4x4 pattern from -0.5 to 0.5 that hides the steps between shades.
  float dither(ivec2 pixel) {
    const int PATTERN[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    return (float(PATTERN[(pixel.x & 3) + (pixel.y & 3) * 4]) + 0.5) / 16.0 - 0.5;
  }

  // The lamps of vehicles and the torches of others. They light up only what is turned towards them.
  vec3 beamLight(vec3 seen) {
    vec3 light = vec3(0.0);
    if (beamCount == 0) {
      return light;
    }
    // Everything here has flat sides.
    vec3 facing = normalize(cross(dFdx(seen), dFdy(seen)));
    float open = 1.0;
    if (shadedBeams > 0) {
      vec4 place = intoLamp * vec4(seen + facing * 0.08, 1.0);
      open = place.w > 0.0 ? through(lampShade, place.xyz / place.w, vec2(0.5)) : 0.0;
    }
    for (int index = 0; index < beamCount; index += 1) {
      vec3 way = beams[index].xyz - seen;
      float metres = length(way);
      float ahead = -dot(way, beamWays[index].xyz);
      float edge = beamWays[index].w;
      float inside = smoothstep(edge, mix(edge, 1.0, 0.6), ahead / metres);
      float near = max(0.0, 1.0 - metres / beams[index].w);
      // Even the ground, which they only graze, is seen in their light.
      float turned = clamp(dot(facing, way) / metres * 8.0 + 0.1, 0.0, 1.0);
      bool isShaded = index < shadedBeams;
      float free = isShaded ? open : 1.0 - smoothstep(0.6, 1.6, ahead - beamColors[index].w);
      light += beamColors[index].rgb * inside * near * sqrt(near) * turned * free;
    }
    return light;
  }

  // Everything that shines there at night: the moon, the torch in the hand, and lamps, flashes and fires.
  vec3 nightLight(vec3 seen, float metres) {
    float aside = length(seen.xy + vec2(0.0, 0.1)) / max(-seen.z, 0.01);
    float cone = (1.0 - smoothstep(0.12, 0.5, aside)) * step(seen.z, 0.0);
    vec3 light = moonlight + beamLight(seen) + TORCHLIGHT * torch * cone * (1.0 - smoothstep(3.0, 38.0, metres));
    for (int index = 0; index < ${MOST_LIGHTS}; index += 1) {
      vec4 lamp = lights[index];
      float near = max(0.0, 1.0 - distance(seen, lamp.xyz) / max(lamp.w, 0.01));
      light += lightColors[index] * near * near;
    }
    return min(light, vec3(1.35));
  }

  // The colour of the air that way, which is also what things fade into with distance.
  vec3 air(vec3 way) {
    float height = dot(way, upInView);
    float near = max(0.0, dot(way, sunInView));
    float shine = pow(near, 6.0) * 0.35 + pow(near, 48.0) * 0.5;
    return mix(haze, zenith, smoothstep(0.0, 0.62, height)) + glow * shine;
  }

  // The few shades that a pixel can have.
  vec4 shaded(vec3 color) {
    vec4 shown = linearToOutputTexel(vec4(color, 1.0));
    return vec4(floor(shown.rgb * SHADES + dither(ivec2(gl_FragCoord.xy)) + 0.5) / SHADES, 1.0);
  }

  vec4 finished(vec3 color, vec3 seen, float shines) {
    float metres = length(seen);
    vec3 lit = night > 0.0 ? color * mix(vec3(1.0), nightLight(seen, metres), night * (1.0 - shines)) : color;
    // What shines is seen through the haze from further away.
    float hidden = smoothstep(hazeRange.x, hazeRange.y, metres * (1.0 - 0.45 * night * shines));
    return shaded(hidden > 0.0 ? mix(lit, air(seen / metres), hidden) : lit);
  }
`;
