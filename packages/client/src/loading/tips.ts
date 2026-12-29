/** What somebody can do with while they wait. Each is one line. */
const TIPS = [
  "Nobody can fire on the run. Let go of Shift first.",
  "Shift and Space together climb over whatever is in the way.",
  "Q and E lean around a corner, and the corner stops the bullets.",
  "F takes the weapon of the fallen. It lies there for half a minute.",
  "Tanks are thin at the back and thick in front.",
  "A shovel or a bayonet is quicker than a reload. Press V.",
  "Boxes of ammunition are marked on the map. Press M.",
  "Two in a tank are worth more than two tanks: one drives, one fires.",
  "Walls do not last. Tanks and explosives open them.",
  "Out of an aircraft in trouble? F bails out, and there is a parachute.",
  "Fixed guns wait for anybody. Some of them reach aircraft.",
  "Machine guns need a rest. Crouch before you aim one.",
] as const;

export function anyTip(): string {
  return TIPS[Math.floor(Math.random() * TIPS.length)] ?? TIPS[0];
}
