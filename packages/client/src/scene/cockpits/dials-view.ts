import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial } from "three";

import { FINISH_GLSL, finishUniforms, type Haze } from "../finish.ts";
import { DAYLIGHT_GLSL } from "../sun/sunlight.ts";
import { PANEL_Z } from "./cockpit-model.ts";
import { Dial, type Instrument } from "./cockpit-plans.ts";

/** How the scale of an instrument is divided. */
type Scale = {
  /** Where its needle points at 0, and how far it goes from there, clockwise from the top in turns. */
  from: number;
  sweep: number;
  /** How many long marks there are, and how many steps from one to the next. */
  marks: number;
  steps: number;
  /** The number at the first long mark, and how much more each further one says. Nothing is written with a step of 0. */
  first: number;
  each: number;
  /** From where to where the scale is red, as shares of it. */
  red: number;
  redTo: number;
  /** What is written on the face, as places in `GLYPHS`. */
  name: string;
  /** How high over the middle that stands, as a share of the way to the rim. */
  nameAt: number;
};

const NO_RED = 9;
const GAUGE = {
  from: -0.375,
  sweep: 0.75,
  steps: 5,
  first: 0,
  red: NO_RED,
  redTo: NO_RED,
  name: "",
  nameAt: -0.44,
} as const;

const SCALES: Readonly<Record<Dial, Scale>> = {
  [Dial.airspeed]: { ...GAUGE, marks: 8, each: 5, red: 0.86, name: "KMH" },
  [Dial.altimeter]: { ...GAUGE, from: 0, sweep: 1, marks: 11, each: 1, name: "ALT", nameAt: 0.3 },
  [Dial.horizon]: { ...GAUGE, marks: 0, each: 0 },
  [Dial.compass]: { ...GAUGE, from: 0, sweep: 1, marks: 13, steps: 3, each: 3 },
  [Dial.climb]: { ...GAUGE, from: -0.65, sweep: 0.8, marks: 9, steps: 2, each: 0 },
  [Dial.turn]: { ...GAUGE, from: -0.14, sweep: 0.28, marks: 3, steps: 2, each: 0 },
  [Dial.revolutions]: { ...GAUGE, marks: 7, each: 5, red: 0.92 },
  [Dial.boost]: { ...GAUGE, marks: 6, each: 2, red: 0.9 },
  [Dial.fuel]: { ...GAUGE, from: -0.3, sweep: 0.6, marks: 5, steps: 2, each: 0, red: 0, redTo: 0.13, name: "FUEL" },
  [Dial.oil]: { ...GAUGE, from: -0.3, sweep: 0.6, marks: 5, steps: 2, each: 3, red: 0.74 },
  [Dial.bombs]: { ...GAUGE, marks: 0, each: 0, name: "BOMB" },
};

const DIALS: readonly Dial[] = Object.values(Dial);

/** Each digit and letter is three pixels wide and five high, row by row from the top left. */
const GLYPHS: Readonly<Record<string, number>> = {
  ...{ 0: 0x7b6f, 1: 0x2c97, 2: 0x73e7, 3: 0x73cf, 4: 0x5bc9, 5: 0x79cf, 6: 0x79ef, 7: 0x7249, 8: 0x7bef, 9: 0x7bcf },
  ...{ A: 0x7bed, B: 0x6bae, E: 0x79a7, F: 0x79a4, H: 0x5bed, K: 0x5bad, L: 0x4927, M: 0x5fed, O: 0x7b6f, T: 0x7492 },
  U: 0x5b6f,
};
const LETTERS = Object.keys(GLYPHS);
/** No name is longer. */
const NAME_LETTERS = 4;

const VERTEX_SHADER = /* glsl */ `
  in vec2 face;
  in float dial;
  out vec2 vFace;
  flat out int vDial;
  out vec2 vLight;
  out vec3 vPlace;
  out vec3 vSeen;

  ${DAYLIGHT_GLSL}

  void main() {
    vFace = face;
    vDial = int(dial + 0.5);
    vec4 place = modelMatrix * vec4(position, 1.0);
    vLight = daylight(normalize(mat3(modelMatrix) * vec3(0.0, 0.3, 1.0)));
    vPlace = place.xyz;
    vec4 seen = viewMatrix * place;
    vSeen = seen.xyz;
    gl_Position = projectionMatrix * seen;
  }
`;

function floats(values: readonly number[]): string {
  return `float[${values.length}](${values.map((value) => value.toFixed(4)).join(", ")})`;
}

function perDial(name: Exclude<keyof Scale, "name">): string {
  return `const float ${name.toUpperCase()}[${DIALS.length}] = ${floats(DIALS.map((dial) => SCALES[dial][name]))};`;
}

/** The letters of all names, one name after the other, with -1 for none. */
const NAMES = DIALS.flatMap((dial) => {
  return Array.from({ length: NAME_LETTERS }, (_, index) => LETTERS.indexOf(SCALES[dial].name[index] ?? "none"));
});

const FRAGMENT_SHADER = /* glsl */ `
  in vec2 vFace;
  flat in int vDial;
  in vec2 vLight;
  in vec3 vPlace;
  in vec3 vSeen;

  uniform float readings[${DIALS.length}];
  uniform float lean;

  ${FINISH_GLSL}

  const float TURN = 6.2831853;
  ${(["from", "sweep", "marks", "steps", "first", "each", "red", "redTo", "nameAt"] as const).map(perDial).join("\n  ")}
  const int GLYPHS[${LETTERS.length}] = int[${LETTERS.length}](${Object.values(GLYPHS).join(", ")});
  const int NAMES[${NAMES.length}] = int[${NAMES.length}](${NAMES.join(", ")});
  const float NAME_HIGH = 0.17;

  // How much of a pixel lies within so far of a line.
  float drawn(float away, float half_, float blur) {
    return 1.0 - smoothstep(half_ - blur, half_ + blur, away);
  }

  vec2 turned(vec2 place, float turns) {
    float angle = turns * TURN;
    return vec2(place.x * cos(angle) - place.y * sin(angle), place.x * sin(angle) + place.y * cos(angle));
  }

  // One digit or letter. A place is in pixels from its lower left corner.
  float glyph(vec2 at, int index) {
    if (index < 0 || at.x < 0.0 || at.x >= 3.0 || at.y < 0.0 || at.y >= 5.0) {
      return 0.0;
    }
    int bit = 14 - (int(4.999 - at.y) * 3 + int(at.x));
    return float((GLYPHS[index] >> bit) & 1);
  }

  // What a dial measures, around the middle of a place.
  float named(vec2 place) {
    int first = vDial * ${NAME_LETTERS};
    float letters = NAMES[first + ${NAME_LETTERS - 1}] < 0 ? 3.0 : 4.0;
    vec2 at = place / (NAME_HIGH / 5.0) + vec2(letters * 2.0 - 0.5, 2.5);
    int letter = int(floor(at.x / 4.0));
    if (letter < 0 || letter >= ${NAME_LETTERS}) {
      return 0.0;
    }
    return glyph(vec2(at.x - float(letter) * 4.0, at.y), NAMES[first + letter]);
  }

  // A number around the middle of a place, whose digits are so high.
  float written(vec2 place, int number, float high) {
    float pixel_ = high / 5.0;
    bool isLong = number > 9;
    vec2 at = place / pixel_ + vec2(isLong ? 3.5 : 1.5, 2.5);
    int digit = isLong ? (at.x < 4.0 ? number / 10 : number % 10) : number;
    float column = isLong && at.x >= 4.0 ? at.x - 4.0 : at.x;
    return glyph(vec2(column, at.y), digit);
  }

  // A needle that points up, from behind the middle to its tip.
  float needle(vec2 place, float longest, float wide, float blur) {
    float along = step(-0.2, place.y) * step(place.y, longest);
    return drawn(abs(place.x), wide * (1.0 - 0.6 * max(0.0, place.y / longest)), blur) * along;
  }

  void main() {
    float away = length(vFace);
    if (away > 1.0) {
      discard;
    }
    float blur = max(fwidth(vFace.x), 0.012) * 0.7;
    vec3 color = vec3(0.012, 0.014, 0.015);
    // What was painted with radium shines in the dark.
    float paint = 0.0;
    vec3 ink = vec3(0.78, 0.8, 0.66);
    float value = readings[vDial];

    if (vDial == ${Dial.horizon}) {
      vec2 level = turned(vFace, lean / TURN);
      float over = level.y + value * TURN * 0.9;
      color = over > 0.0 ? vec3(0.13, 0.27, 0.36) : vec3(0.16, 0.1, 0.055);
      paint = drawn(abs(over), 0.03, blur);
      for (int step_ = -2; step_ <= 2; step_ += 1) {
        float mark = drawn(abs(over - float(step_) * 0.24), 0.018, blur) * step(abs(level.x), 0.2);
        paint = max(paint, mark * 0.6);
      }
      float wings = drawn(abs(vFace.y), 0.045, blur) * step(0.22, abs(vFace.x)) * step(abs(vFace.x), 0.68);
      float body = drawn(away, 0.08, blur);
      ink = mix(ink, vec3(0.95, 0.62, 0.12), max(wings, body));
      paint = max(paint, max(wings, body));
    } else if (vDial == ${Dial.bombs}) {
      // A counter behind a small window, and a lamp that is green while there is something to drop.
      int left = int(value + 0.5);
      vec2 window = abs(vFace - vec2(0.0, 0.1)) - vec2(0.27, 0.36);
      color = mix(color, vec3(0.05, 0.055, 0.05), step(max(window.x, window.y), 0.0));
      paint = drawn(abs(max(window.x, window.y)), 0.025, blur) * 0.5;
      paint = max(paint, written(vFace - vec2(0.0, 0.1), left, 0.5));
      float lamp = drawn(length(vFace - vec2(0.0, 0.7)), 0.12, blur);
      ink = mix(ink, left > 0 ? vec3(0.2, 0.85, 0.3) : vec3(0.35, 0.04, 0.03), lamp);
      paint = max(paint, lamp);
    } else {
      bool isCompass = vDial == ${Dial.compass};
      // The card of a compass turns, and the needle of everything else.
      vec2 card = isCompass ? turned(vFace, value) : vFace;
      float around = atan(card.x, card.y) / TURN;
      float share = fract(around - FROM[vDial] + 0.0001) / SWEEP[vDial];
      float marks = MARKS[vDial] - 1.0;
      float near = fract(share * marks + 0.5) - 0.5;
      float small = fract(share * marks * STEPS[vDial] + 0.5) - 0.5;
      float arc = SWEEP[vDial] * TURN * away;
      bool isOnScale = share <= 1.0 + 0.5 / (marks * STEPS[vDial]);
      if (isOnScale) {
        paint = drawn(abs(near) / marks * arc, 0.028, blur) * step(0.76, away) * step(away, 0.95);
        paint = max(paint, drawn(abs(small) / (marks * STEPS[vDial]) * arc, 0.014, blur) * step(0.85, away) * step(away, 0.95) * 0.8);
        if (share >= RED[vDial] && share <= REDTO[vDial] && away > 0.88) {
          color = vec3(0.62, 0.05, 0.03);
        }
      }
      int count = int(marks + 0.5) + (SWEEP[vDial] < 1.0 ? 1 : 0);
      for (int mark = 0; mark < count && EACH[vDial] > 0.0; mark += 1) {
        float turns = FROM[vDial] + SWEEP[vDial] * float(mark) / marks;
        // Only on the card of a compass the numbers stand on their heads now and then.
        vec2 from = isCompass ? turned(card, turns) - vec2(0.0, 0.56) : card - turned(vec2(0.0, 0.56), -turns);
        paint = max(paint, written(from, int(FIRST[vDial] + EACH[vDial] * float(mark) + 0.5), 0.2));
      }
      float hand;
      if (isCompass) {
        hand = needle(vec2(vFace.x, vFace.y - 0.1), 0.85, 0.05, blur) * step(0.72, vFace.y);
        hand = max(hand, drawn(abs(vFace.x), 0.025, blur) * step(abs(vFace.y), 0.3));
      } else {
        float points = FROM[vDial] + SWEEP[vDial] * value;
        hand = needle(turned(vFace, points), 0.8, 0.055, blur);
        if (vDial == ${Dial.altimeter}) {
          hand = max(hand, needle(turned(vFace, points / 10.0), 0.46, 0.09, blur));
        }
        if (vDial == ${Dial.turn}) {
          // The ball in its bent tube rolls to where the turn throws it.
          vec2 tube_ = vFace - vec2(0.0, 0.62);
          float bent = abs(length(tube_) - 1.02);
          color = mix(color, vec3(0.3, 0.32, 0.26), drawn(bent, 0.13, blur) * step(vFace.y, -0.1) * step(abs(vFace.x), 0.55));
          float ball = (value - 0.5) * 0.3;
          vec2 at = vec2(sin(ball), -cos(ball)) * 1.02;
          color = mix(color, vec3(0.02), drawn(length(tube_ - at), 0.1, blur));
        }
        color = mix(color, vec3(0.1), drawn(away, 0.12, blur));
      }
      paint = max(paint, hand);
      ink = mix(ink, vec3(0.97, 0.96, 0.88), hand);
    }

    paint = max(paint, named(vFace - vec2(0.0, NAMEAT[vDial])) * 0.8);

    color = mix(color, ink, clamp(paint, 0.0, 1.0));
    // The rim of the case shades its face, and the glass over it catches some of the sky.
    color *= mix(1.0, 0.55, smoothstep(0.86, 1.0, away) * step(0.0, vFace.y + 0.2));
    color += vec3(0.05, 0.06, 0.07) * smoothstep(0.1, 0.9, vFace.y * 0.8 - vFace.x * 0.5) * (1.0 - night);
    float shines = paint * night * 0.42;
    vec3 lit = color * mix(lightAt(vPlace, vLight), vec3(1.0), shines);
    gl_FragColor = finished(mix(lit, lit * vec3(0.62, 1.0, 0.6), shines), vSeen, shines);
  }
`;

/** The faces of all instruments on a panel, with needles that move. Units are voxels from the eyes. */
export class DialsView {
  readonly mesh: Mesh;
  readonly #material: ShaderMaterial;
  readonly #readings = DIALS.map(() => 0);

  constructor(haze: Haze) {
    this.#material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        ...finishUniforms(haze),
        ...haze.sun.uniformsInHand,
        readings: { value: this.#readings },
        lean: { value: 0 },
      },
    });
    this.mesh = new Mesh(new BufferGeometry(), this.#material);
    this.mesh.frustumCulled = false;
  }

  /** Puts these instruments on the panel. */
  fit(instruments: readonly Instrument[]): void {
    this.mesh.geometry.dispose();
    this.mesh.geometry = facesOf(instruments);
  }

  /** `lean` is how far the right wing is raised, in radians. */
  show(readings: Readonly<Record<Dial, number>>, lean: number): void {
    for (const dial of DIALS) {
      this.#readings[dial] = readings[dial];
    }
    const { lean: shown } = this.#material.uniforms;
    if (shown !== undefined) {
      shown.value = lean;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.#material.dispose();
  }
}

/** Two triangles for each. */
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, -1],
  [1, 1],
  [-1, 1],
] as const;

function facesOf(instruments: readonly Instrument[]): BufferGeometry {
  const each = <Item>(make: (instrument: Instrument, corner: readonly [number, number]) => Item[]): Float32Array => {
    return Float32Array.from(instruments.flatMap((one) => CORNERS.flatMap((corner) => make(one, corner))).map(Number));
  };
  const geometry = new BufferGeometry();
  const places = each(({ x, y, radius }, [right, up]) => [x + right * radius, y + up * radius, PANEL_Z + 0.12]);
  geometry.setAttribute("position", new BufferAttribute(places, 3));
  geometry.setAttribute(
    "face",
    new BufferAttribute(
      each((_, corner) => [...corner]),
      2,
    ),
  );
  geometry.setAttribute(
    "dial",
    new BufferAttribute(
      each(({ dial }) => [dial]),
      1,
    ),
  );
  return geometry;
}
