import { Action } from "../controls/key-bindings.ts";

type Tip = (key: (action: Action) => string) => string;

/** What somebody can do with while they wait. Each is one line. */
const TIPS: readonly Tip[] = [
  (key) => `Nobody can fire on the run. Let go of ${key(Action.sprint)} first.`,
  (key) => `${key(Action.sprint)} and ${key(Action.jump)} together climb over whatever is in the way.`,
  (key) =>
    `${key(Action.leanLeft)} and ${key(Action.leanRight)} lean around a corner, and the corner stops the bullets.`,
  (key) => `${key(Action.use)} takes the weapon of the fallen. It lies there for half a minute.`,
  () => "Tanks are thin at the back and thick in front.",
  (key) => `A spade or a knife is quicker than a reload. Press ${key(Action.melee)}.`,
  (key) => `Boxes of ammunition are marked on the map. Press ${key(Action.map)}.`,
  () => "Two in a tank are worth more than two tanks: one drives, one fires.",
  () => "Walls do not last. Tanks and explosives open them.",
  (key) => `Out of an aircraft in trouble? ${key(Action.use)} bails out, and there is a parachute.`,
  () => "Fixed guns wait for anybody. Some of them reach aircraft.",
  (key) => `At night a light shows you the way, and shows you to everybody else. ${key(Action.light)} puts it out.`,
  (key) => `${key(Action.pointOut)} shows your team a place. Bots listen, too, if they are near.`,
  () => "Hold a zone, and you can come back right beside it. Click on it on the map.",
  (key) => `In an aircraft, ${key(Action.melee)} takes you into the cockpit and back out again.`,
  (key) => `Rivers can be swum, but nobody fires from the water. ${key(Action.crouch)} dives for ten seconds.`,
  () => "Machine guns need a rest. Crouch or lie down before you aim one.",
];

export function anyTip(): Tip {
  return TIPS[Math.floor(Math.random() * TIPS.length)] ?? (() => "");
}
