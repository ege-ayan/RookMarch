import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import { ShaderMaterial } from "three";

import { FINISH_GLSL, finishUniforms, type Haze } from "../finish.ts";
import { DAYLIGHT_GLSL } from "../sun/sunlight.ts";
import { BLOCK_PIXELS, blockTextures, type Repaint } from "./block-textures.ts";

const VERTEX_SHADER = /* glsl */ `
  in vec4 corner;
  in vec4 surface;

  out vec2 vTile;
  out vec2 vLight;
  out vec3 vPlace;
  out vec3 vSeen;
  flat out float vLayer;

  ${DAYLIGHT_GLSL}

  // Faces look +x, -x, +y, -y, +z and -z.
  vec3 facingOf(int direction) {
    float sign = (direction & 1) == 0 ? 1.0 : -1.0;
    return direction < 2 ? vec3(sign, 0.0, 0.0) : direction < 4 ? vec3(0.0, sign, 0.0) : vec3(0.0, 0.0, sign);
  }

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
    vec3 facing = facingOf(direction);
    vLight = daylight(facing) * OCCLUSION[int(surface.y)];
    // A little off the surface, which must not shade itself.
    vPlace = (modelMatrix * vec4(corner.xyz, 1.0)).xyz + facing * 0.05;
    vLayer = surface.x;
    vec4 seen = modelViewMatrix * vec4(corner.xyz, 1.0);
    vSeen = seen.xyz;
    vec3 widened = corner.xyz + outward(direction) * OVERLAP * length(vSeen);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(widened, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2DArray blocks;
  in vec2 vTile;
  in vec2 vLight;
  in vec3 vPlace;
  in vec3 vSeen;
  flat in float vLayer;

  ${FINISH_GLSL}

  const float TEXELS_PER_METRE = ${BLOCK_PIXELS / BLOCK_METRES}.0;

  void main() {
    float shines = vLayer == ${Material.lamp}.0 ? streetLamps : 0.0;
    // Shadows have the same pixels as the pictures on the blocks.
    vec3 place = (floor(vPlace * TEXELS_PER_METRE) + 0.5) / TEXELS_PER_METRE;
    vec3 color = texture(blocks, vec3(vTile, vLayer)).rgb * mix(lightAt(place, vLight), vec3(1.0), shines);
    gl_FragColor = finished(color, vSeen, shines);
  }
`;

/** Draws chunk meshes. */
export function blockMaterial(haze: Haze, repaint?: Repaint): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: {
      blocks: { value: blockTextures(repaint) },
      ...finishUniforms(haze),
    },
  });
}
