/** Below so much health there is blood on the picture, and with none left it covers this share of the way inwards. */
const SEEN_BELOW = 75;
const MOST_COVER = 0.62;
/** It is painted with so many pixels, as coarse as all the rest. */
const SIZE = { across: 128, down: 72 } as const;
/** How uneven its edge is, as a share of the way from the middle to the corner. */
const ROUGHNESS = { splashes: 0.34, grain: 0.16 } as const;
const SPLASH_PIXELS = 9;
/** It is painted anew in so many steps. */
const STEPS = 24;
const COLORS = { fresh: [150, 14, 10], dry: [78, 6, 6] } as const;
const OPACITY = { edge: 60, core: 205 } as const;
const PULSE: Keyframe[] = [{ opacity: 1 }, { opacity: 0.55, offset: 0.35 }, { opacity: 1 }];
const PULSE_MS = 420;

/** Closes in on the picture from its edges, the more the less health is left. */
export class Blood {
  readonly #canvas: HTMLCanvasElement;
  /** From how much cover on there is blood on each pixel. */
  readonly #thresholds: readonly number[] = thresholds();
  #step = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.#canvas = canvas;
    canvas.width = SIZE.across;
    canvas.height = SIZE.down;
  }

  /** `health` is null for whoever is not in the battle. */
  show(health: number | null): void {
    const loss = health === null ? 0 : Math.max(0, 1 - health / SEEN_BELOW);
    const step = Math.ceil(loss * STEPS);
    if (step !== this.#step) {
      this.#step = step;
      this.#canvas.hidden = step === 0;
      this.#paint((step / STEPS) * MOST_COVER);
    }
  }

  /** The heart beats, and the picture with it. */
  pulse(): void {
    this.#canvas.animate(PULSE, PULSE_MS);
  }

  #paint(cover: number): void {
    const image = new ImageData(SIZE.across, SIZE.down);
    for (const [index, threshold] of this.#thresholds.entries()) {
      const depth = cover - threshold;
      if (depth > 0) {
        const share = Math.min(1, depth * 2.4);
        const [red, green, blue] = share > 0.55 ? COLORS.dry : COLORS.fresh;
        const alpha = OPACITY.edge + (OPACITY.core - OPACITY.edge) * share;
        image.data.set([red, green, blue, alpha], index * 4);
      }
    }
    this.#canvas.getContext("2d")?.putImageData(image, 0, 0);
  }
}

function thresholds(): number[] {
  const [columns, rows] = [Math.ceil(SIZE.across / SPLASH_PIXELS) + 2, Math.ceil(SIZE.down / SPLASH_PIXELS) + 2];
  const splashes = Array.from({ length: columns * rows }, () => Math.random());
  const splashAt = (x: number, y: number): number => {
    const [column, row] = [Math.floor(x), Math.floor(y)];
    const [right, down] = [smooth(x - column), smooth(y - row)];
    const at = (across: number, below: number): number => splashes[(row + below) * columns + column + across] ?? 0;
    const above = at(0, 0) + (at(1, 0) - at(0, 0)) * right;
    const beneath = at(0, 1) + (at(1, 1) - at(0, 1)) * right;
    return above + (beneath - above) * down;
  };
  return Array.from({ length: SIZE.across * SIZE.down }, (_, index) => {
    const [x, y] = [index % SIZE.across, Math.floor(index / SIZE.across)];
    const [across, down] = [Math.abs((x + 0.5) / SIZE.across - 0.5) * 2, Math.abs((y + 0.5) / SIZE.down - 0.5) * 2];
    const inwards = 1 - Math.hypot(across ** 2.2, down ** 2.2);
    const splash = splashAt(x / SPLASH_PIXELS, y / SPLASH_PIXELS) - 0.5;
    return inwards + splash * ROUGHNESS.splashes * 2 + (Math.random() - 0.5) * ROUGHNESS.grain;
  });
}

function smooth(share: number): number {
  return share * share * (3 - 2 * share);
}
