import type { Position } from "@rookmarch/shared/movement/collision";
import { Color, type IUniform, type Matrix4, Vector3, Vector4 } from "three";

/** So many lights are drawn at once at most. More would cost too much for every pixel. */
export const MOST_LIGHTS = 14;

const NO_LIGHT = new Color(0, 0, 0);

/** Something that lights up what is around it. `metres` is how far it reaches. */
export type Light = { place: Position; metres: number; color: Color };

/** What there is to see by at night. Everything that is drawn shares it. */
export class NightLight {
  readonly uniforms: Readonly<Record<string, IUniform>>;
  readonly #night: IUniform<number> = { value: 0 };
  readonly #torch: IUniform<number> = { value: 0 };
  readonly #moonlight = new Color(0, 0, 0);
  readonly #lights = Array.from({ length: MOST_LIGHTS }, () => new Vector4());
  readonly #colors = Array.from({ length: MOST_LIGHTS }, () => new Color(0, 0, 0));

  constructor() {
    this.uniforms = {
      night: this.#night,
      torch: this.#torch,
      moonlight: { value: this.#moonlight },
      lights: { value: this.#lights },
      lightColors: { value: this.#colors },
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
}
