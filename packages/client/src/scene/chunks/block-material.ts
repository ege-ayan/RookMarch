import { type Color, ShaderMaterial } from "three";

import { blockTextures } from "./block-textures.ts";

const VERTEX_SHADER = /* glsl */ `
  in vec4 corner;
  in vec4 surface;

  out vec2 vTile;
  out float vLight;
  out float vDistance;
  flat out float vLayer;

  // Sunlight on faces looking +x, -x, +y, -y, +z and -z.
  const float SUN[6] = float[6](0.86, 0.62, 1.0, 0.42, 0.76, 0.54);
  // Light in a corner between two, one and no other blocks.
  const float OCCLUSION[4] = float[4](0.5, 0.7, 0.86, 1.0);

  // Rectangles that meet along part of a side leave gaps a fraction of a pixel wide, so each is drawn
  // larger by about that much.
  const float OVERLAP = 0.0004;

  // The way out of a rectangle at this vertex. Its sides run along y and z, z and x, or x and y.
  vec3 outward(int direction) {
    vec2 end = surface.zw * 2.0 - 1.0;
    return direction < 2 ? vec3(0.0, end) : direction < 4 ? vec3(end.y, 0.0, end.x) : vec3(end, 0.0);
  }

  void main() {
    int direction = int(corner.w);
    vTile = direction < 2 ? corner.zy : direction < 4 ? corner.xz : corner.xy;
    vLight = SUN[direction] * OCCLUSION[int(surface.y)];
    vLayer = surface.x;
    vec4 seen = modelViewMatrix * vec4(corner.xyz, 1.0);
    vDistance = length(seen.xyz);
    vec3 widened = corner.xyz + outward(direction) * OVERLAP * vDistance;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(widened, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2DArray blocks;
  uniform vec3 haze;
  uniform vec2 hazeRange;

  in vec2 vTile;
  in float vLight;
  in float vDistance;
  flat in float vLayer;

  // Shades per colour channel. Few enough to see, which is the look we want.
  const float SHADES = 28.0;

  // An ordered 4x4 pattern from -0.5 to 0.5 that hides the steps between shades.
  float dither(ivec2 pixel) {
    const int PATTERN[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    return (float(PATTERN[(pixel.x & 3) + (pixel.y & 3) * 4]) + 0.5) / 16.0 - 0.5;
  }

  void main() {
    vec3 color = texture(blocks, vec3(vTile, vLayer)).rgb * vLight;
    color = mix(color, haze, smoothstep(hazeRange.x, hazeRange.y, vDistance));
    vec4 shown = linearToOutputTexel(vec4(color, 1.0));
    gl_FragColor = vec4(floor(shown.rgb * SHADES + dither(ivec2(gl_FragCoord.xy)) + 0.5) / SHADES, 1.0);
  }
`;

/** Draws chunk meshes. Beyond `hazeRange` metres they fade into the haze. */
export function blockMaterial(haze: Color, hazeRange: readonly [from: number, to: number]): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: {
      blocks: { value: blockTextures() },
      haze: { value: haze },
      hazeRange: { value: hazeRange },
    },
  });
}
