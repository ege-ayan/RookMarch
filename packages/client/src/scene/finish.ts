import type { Color, IUniform, Vector2 } from "three";

/**
 * What everything fades into with distance: not at all before the first number of `metres`, fully at the
 * second. Whoever changes these changes them for all that is drawn with this haze.
 */
export type Haze = { color: Color; metres: Vector2 };

export function hazeUniforms({ color, metres }: Haze): Record<string, IUniform> {
  return { haze: { value: color }, hazeRange: { value: metres } };
}

/** `finished` turns a lit colour into the pixel to show. For a fragment shader with `hazeUniforms`. */
export const FINISH_GLSL = /* glsl */ `
  uniform vec3 haze;
  uniform vec2 hazeRange;

  // Shades per colour channel. Few enough to see, which is the look we want.
  const float SHADES = 28.0;

  // An ordered 4x4 pattern from -0.5 to 0.5 that hides the steps between shades.
  float dither(ivec2 pixel) {
    const int PATTERN[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    return (float(PATTERN[(pixel.x & 3) + (pixel.y & 3) * 4]) + 0.5) / 16.0 - 0.5;
  }

  vec4 finished(vec3 color, float metres) {
    vec3 hazy = mix(color, haze, smoothstep(hazeRange.x, hazeRange.y, metres));
    vec4 shown = linearToOutputTexel(vec4(hazy, 1.0));
    return vec4(floor(shown.rgb * SHADES + dither(ivec2(gl_FragCoord.xy)) + 0.5) / SHADES, 1.0);
  }
`;
