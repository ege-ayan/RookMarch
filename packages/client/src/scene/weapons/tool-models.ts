import { DeviceKind } from "@rookmarch/shared/last-stand/devices";

import type { ModelBox } from "../solid/box-model.ts";

const STEEL = { dark: "#4b5150", light: "#a3aaad", mid: "#7b8386" } as const;
const WOOD = "#76502e";
const GRIP = "#9c3227";

/** An open-ended wrench as long as a forearm. Measured from where it is gripped, in voxels of 2 cm, like a blade. */
const WRENCH: readonly ModelBox[] = [
  { from: [-0.8, -4, -0.4], to: [0.8, 14, 0.4], color: STEEL.mid },
  { from: [-0.35, -3, -0.5], to: [0.35, 13, 0.5], color: STEEL.dark },
  { from: [-1.9, -6, -0.5], to: [1.9, -4, 0.5], color: STEEL.light },
  { from: [-2.4, 13.5, -0.6], to: [2.4, 16.5, 0.6], color: STEEL.light },
  { from: [-2.9, 16, -0.6], to: [-1.1, 20.5, 0.6], color: STEEL.light },
  { from: [1.1, 16, -0.6], to: [2.9, 19.5, 0.6], color: STEEL.light },
];

/** Long pliers, half open. */
const PLIERS: readonly ModelBox[] = [
  { from: [-1.7, -5, -0.5], to: [-0.6, 7, 0.5], color: GRIP },
  { from: [0.6, -5, -0.5], to: [1.7, 7, 0.5], color: GRIP },
  { from: [-1.4, 7, -0.6], to: [1.4, 10.5, 0.6], color: STEEL.dark },
  { from: [-0.5, 8.2, -0.8], to: [0.5, 9.3, 0.8], color: STEEL.light },
  { from: [-1.5, 10.5, -0.5], to: [-0.4, 15.5, 0.5], color: STEEL.light },
  { from: [0.4, 10.5, -0.5], to: [1.5, 15.5, 0.5], color: STEEL.light },
  { from: [-1, 15.5, -0.4], to: [-0.2, 17, 0.4], color: STEEL.mid },
  { from: [0.2, 15.5, -0.4], to: [1, 17, 0.4], color: STEEL.mid },
];

const HAMMER: readonly ModelBox[] = [
  { from: [-0.6, -5, -0.7], to: [0.6, 15, 0.7], color: WOOD },
  { from: [-1, 14, -4.4], to: [1, 17, 3], color: STEEL.dark },
  { from: [-1.3, 13.7, -6], to: [1.3, 17.3, -4.2], color: STEEL.light },
  { from: [-0.9, 14.6, 3], to: [0.9, 16.4, 5.4], color: STEEL.mid },
];

/** What somebody has in their hand while they set each of these up. */
export const TOOL_MODELS: Readonly<Record<DeviceKind, readonly ModelBox[]>> = {
  [DeviceKind.wire]: PLIERS,
  [DeviceKind.machineGun]: WRENCH,
  [DeviceKind.barrel]: WRENCH,
  [DeviceKind.bell]: HAMMER,
};
