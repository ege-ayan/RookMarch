import type { Position } from "@rookmarch/shared/movement/collision";
import { Color, type IUniform, Matrix4, Vector3, Vector4 } from "three";

/** So many lights are drawn at once at most. More would cost too much for every pixel. */
export const MOST_LIGHTS = 14;
/** The same for the lamps of vehicles and the torches of others. */
export const MOST_BEAMS = 8;

const NO_LIGHT = new Color(0, 0, 0);
/** The two lamps of a vehicle further away than this are drawn as one. */
const PAIRED_METRES = 40;

/** Something that lights up what is around it. `metres` is how far it reaches. */
export type Light = { place: Position; metres: number; color: Color };

/** What shines one way: the lamps of a vehicle, or a torch. */
export type Beam = {
  lamps: readonly Position[];
  /** One metre along it. */
  towards: Position;
  metres: number;
  /** How far there is nothing in its way, in metres. */
  freeMetres: number;
  /** The angle between its middle and its edge, in radians. */
  spread: number;
  color: Color;
  /** How wide the glass of each lamp is from its middle, in metres. */
  glass: number;
  /** It belongs to the player at this computer. */
  isOwn: boolean;
};

/** A small light that only shows where something is. It is seen best from where it points. */
export type Marker = { place: Position; towards: Position; color: Color };

/** What the light of one lamp needs in the shader. */
type Lamp = Beam & { place: Position };

/** What there is to see by at night. Everything that is drawn shares it. */
export class NightLight {
  readonly uniforms: Readonly<Record<string, IUniform>>;
  readonly #night: IUniform<number> = { value: 0 };
  readonly #torch: IUniform<number> = { value: 0 };
  readonly #streetLamps: IUniform<number> = { value: 1 };
  readonly #moonlight = new Color(0, 0, 0);
  readonly #lights = Array.from({ length: MOST_LIGHTS }, () => new Vector4());
  readonly #colors = Array.from({ length: MOST_LIGHTS }, () => new Color(0, 0, 0));
  readonly #beamCount: IUniform<number> = { value: 0 };
  readonly #beams = Array.from({ length: MOST_BEAMS }, () => new Vector4());
  readonly #beamWays = Array.from({ length: MOST_BEAMS }, () => new Vector4());
  readonly #beamColors = Array.from({ length: MOST_BEAMS }, () => new Vector4());
  /** For the first beams only, which are those that the shadows are drawn for. */
  readonly #shadedBeams: IUniform<number> = { value: 0 };
  readonly intoLamp: IUniform<Matrix4> = { value: new Matrix4() };
  readonly lampShade: IUniform = { value: null };

  constructor() {
    this.uniforms = {
      night: this.#night,
      torch: this.#torch,
      streetLamps: this.#streetLamps,
      moonlight: { value: this.#moonlight },
      lights: { value: this.#lights },
      lightColors: { value: this.#colors },
      beamCount: this.#beamCount,
      beams: { value: this.#beams },
      beamWays: { value: this.#beamWays },
      beamColors: { value: this.#beamColors },
      shadedBeams: this.#shadedBeams,
      intoLamp: this.intoLamp,
      lampShade: this.lampShade,
    };
  }

  /** The light of the moon, or null by day. */
  set moonlight(color: Color | null) {
    this.#night.value = color === null ? 0 : 1;
    this.#moonlight.copy(color ?? NO_LIGHT);
  }

  /** From 0 to 1. */
  set torch(strength: number) {
    this.#torch.value = strength;
  }

  /** Whether the lamps that are built of blocks burn. */
  set hasStreetLamps(areLit: boolean) {
    this.#streetLamps.value = Number(areLit);
  }

  /** Shows these lights to a camera, the first ones if there are too many. */
  show(lights: readonly Light[], intoView: Matrix4): void {
    for (let index = 0; index < MOST_LIGHTS; index += 1) {
      const light = lights[index];
      if (light === undefined) {
        this.#lights[index]?.set(0, 0, 0, 0);
        this.#colors[index]?.setRGB(0, 0, 0);
      } else {
        const { x, y, z } = new Vector3(...light.place).applyMatrix4(intoView);
        this.#lights[index]?.set(x, y, z, light.metres);
        this.#colors[index]?.copy(light.color);
      }
    }
  }

  /** Shows these beams, the first ones if there are too many. `isFirstShaded` is whether its shadows are drawn. */
  showBeams(beams: readonly Beam[], eyes: Position, intoView: Matrix4, isFirstShaded: boolean): void {
    const [first] = beams;
    const lamps = beams.flatMap((beam) => lampsOf(beam, eyes)).slice(0, MOST_BEAMS);
    this.#beamCount.value = lamps.length;
    this.#shadedBeams.value = isFirstShaded && first !== undefined ? lampsOf(first, eyes).length : 0;
    for (const [index, { place, towards, metres, freeMetres, spread, color }] of lamps.entries()) {
      const { x, y, z } = new Vector3(...place).applyMatrix4(intoView);
      this.#beams[index]?.set(x, y, z, metres);
      const way = new Vector3(...towards).transformDirection(intoView);
      this.#beamWays[index]?.set(way.x, way.y, way.z, Math.cos(spread));
      this.#beamColors[index]?.set(color.r, color.g, color.b, freeMetres);
    }
  }
}

/** Where a beam starts as it is seen from there. Further away, one lamp stands for both, as bright as they are. */
function lampsOf(beam: Beam, eyes: Position): Lamp[] {
  const middle = middleOf(beam.lamps);
  const isPaired = Math.hypot(middle[0] - eyes[0], middle[1] - eyes[1], middle[2] - eyes[2]) > PAIRED_METRES;
  return isPaired
    ? [{ ...beam, place: middle, color: beam.color.clone().multiplyScalar(beam.lamps.length) }]
    : beam.lamps.map((place) => ({ ...beam, place }));
}

/** The place between all lamps of a beam. */
export function middleOf(lamps: readonly Position[]): Position {
  const mean = (axis: 0 | 1 | 2): number =>
    lamps.reduce((sum, lamp) => sum + lamp[axis], 0) / Math.max(1, lamps.length);
  return [mean(0), mean(1), mean(2)];
}
