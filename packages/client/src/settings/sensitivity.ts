/** How far the view turns for each step that a mouse tells of, at a sensitivity of 1. */
export const RADIANS_PER_STEP = 0.0022;

/**
 * Mice tell of 400 to 26,000 steps an inch, and browsers pass these on as they are. So what suits one of them is a
 * hundred times too much for another.
 */
export const SENSITIVITY = { min: 0.01, max: 3 } as const;
/** As a share of the usual one while the player aims. */
export const AIM_SENSITIVITY = { min: 0.2, max: 2, step: 0.05 } as const;

/** Mice of games are common on Windows and tell of more steps than others. */
const USUAL = { windows: 0.35, others: 1 } as const;
/** The position of a slider, which has as many steps for the low values as for the high ones. */
export const SLIDER = { min: 0, max: 200, step: 1 } as const;

/** What Counter-Strike turns for each step, in degrees. */
const COUNTER_STRIKE_DEGREES = 0.022;

export function usualSensitivity(userAgent: string): number {
  return userAgent.includes("Windows") ? USUAL.windows : USUAL.others;
}

export function isSensitivity(value: number): boolean {
  return value >= SENSITIVITY.min && value <= SENSITIVITY.max;
}

export function sliderOf(sensitivity: number): number {
  const { min, max } = SENSITIVITY;
  return Math.round((Math.log(sensitivity / min) / Math.log(max / min)) * SLIDER.max);
}

export function sensitivityAt(slider: number): number {
  const { min, max } = SENSITIVITY;
  const exact = min * (max / min) ** (slider / SLIDER.max);
  return Math.min(max, Math.max(min, Number(exact.toPrecision(2))));
}

/** The sensitivity that turns as far in Counter-Strike, which many players know theirs of by heart. */
export function asInCounterStrike(sensitivity: number): number {
  return (sensitivity * RADIANS_PER_STEP * 180) / Math.PI / COUNTER_STRIKE_DEGREES;
}
