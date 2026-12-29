import { Vector3 } from "three";

/** The way towards the sun. It lights what looks up, east or south, which `DAYLIGHT_GLSL` counts on. */
export const SUNWARD = new Vector3(0.75, 1, 0.45).normalize();

/** How bright a side is in the sun and in the shade. For a vertex shader. */
export const DAYLIGHT_GLSL = /* glsl */ `
  const vec3 SUNWARD = vec3(${SUNWARD.toArray().join(", ")});

  // In the sun and in the shade, for a surface that faces any way. What is turned away gets no sun.
  vec2 daylight(vec3 facing) {
    vec3 share = facing * facing;
    vec3 side = step(0.0, facing);
    float shade = dot(share, mix(vec3(0.5, 0.34, 0.44), vec3(0.46, 0.46, 0.42), side));
    float sun = dot(share, mix(vec3(0.0), vec3(0.46, 0.6, 0.36), side));
    return vec2(shade + sun * smoothstep(0.0, 0.2, dot(facing, SUNWARD)), shade);
  }
`;

/** Which surfaces the sun reaches. For a fragment shader with the uniforms of `Sun`. */
export const SUNSHINE_GLSL = /* glsl */ `
  uniform highp sampler2DShadow landShade;
  uniform highp sampler2DShadow movingShade;
  uniform mat4 landInSun;
  // The map of the land repeats. It is only true around this place in it.
  uniform vec2 landMiddle;
  uniform mat4 movingInSun;
  // How much of the sunlight what stands in its way keeps off: nothing at night or with shadows switched off.
  uniform float landDepth;
  uniform float movingDepth;

  // The light of the sky is cool, and that of the sun warm. Together they are white.
  const vec3 SKYLIGHT = vec3(0.93, 0.985, 1.1);
  const vec3 SUNLIGHT = vec3(1.1, 1.02, 0.86);

  // How much a map of shadows lets through. Nothing beyond its edge casts any.
  float through(highp sampler2DShadow shade, vec3 place, vec2 middle) {
    vec2 inside = step(abs(place.xy - middle), vec2(0.498));
    return mix(1.0, smoothstep(0.25, 0.75, texture(shade, place)), inside.x * inside.y);
  }

  // From 0 to 1, for a place in the world.
  float sunshine(vec3 place) {
    float land = 1.0;
    float moving = 1.0;
    if (landDepth > 0.0) {
      land -= landDepth * (1.0 - through(landShade, (landInSun * vec4(place, 1.0)).xyz, landMiddle));
    }
    if (movingDepth > 0.0) {
      moving -= movingDepth * (1.0 - through(movingShade, (movingInSun * vec4(place, 1.0)).xyz, vec2(0.5)));
    }
    return min(land, moving);
  }

  // The colour of the light at a place, for a surface with this daylight.
  vec3 lightAt(vec3 place, vec2 daylight) {
    return daylight.y * SKYLIGHT + (daylight.x - daylight.y) * SUNLIGHT * sunshine(place);
  }
`;
