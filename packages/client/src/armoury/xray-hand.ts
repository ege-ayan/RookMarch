import type { ArmourSide } from "@rookmarch/shared/vehicles/armour";
import { Color, Group } from "three";

import type { Inside } from "../scene/insides/inside.ts";
import { OpenedView } from "../scene/insides/opened.ts";
import { SCANNED, type SideColors, type XrayLight, xrayLight } from "../scene/insides/xray-materials.ts";
import type { Exhibit } from "./exhibit.ts";
import type { Framing, StageHand } from "./stage-hands.ts";
import { type Plate, xrayed } from "./xray.ts";

const GLASS = new Color("#8fd6c8");
/** How long the rays take from the front to the back, in seconds. */
const SCAN_SECONDS = 1.5;
/** Nobody has looked for so long that the rays begin anew. */
const FORGOTTEN_SECONDS = 0.3;
/** While something is pointed at, the rest is this dark. */
const SHINE = { pointed: 1.35, other: 0.2, perSecond: 9 } as const;

/** Lets rays go through an exhibit, and shows what they find. */
export type XrayHand = StageHand<Exhibit> & {
  /** The view of what is shown. */
  readonly shown: OpenedView | null;
  /** Leaves only this bright, or everything for null. */
  point: (inside: Inside | null) => void;
};

export function xrayHand(): XrayHand {
  const group = new Group();
  const rays = xrayLight(GLASS);
  const built = new Map<string, { view: OpenedView; framing: Framing }>();
  let shownName = "";
  let shown: OpenedView | null = null;
  let pointed: Inside | null = null;
  let begunAt = 0;
  let seenAt = Number.NEGATIVE_INFINITY;
  const build = (exhibit: Exhibit): { view: OpenedView; framing: Framing } | null => {
    const opened = xrayed(exhibit);
    if (opened === null) {
      return null;
    }
    const view = new OpenedView(opened.build(), rays, opened.plates === null ? null : colorsOf(opened.plates));
    group.add(view.group);
    return { view, framing: opened.framing };
  };
  return {
    group,
    get shown() {
      return shown;
    },
    point: (inside) => {
      pointed = inside;
    },
    show: (exhibit, seconds, age) => {
      const name = JSON.stringify(exhibit);
      const found = built.get(name) ?? build(exhibit);
      if (found === null) {
        return { middle: [0, 0, 0], radius: 1, height: 1, floor: 0 };
      }
      const { view, framing } = found;
      built.set(name, found);
      if (name !== shownName || age - seenAt > FORGOTTEN_SECONDS) {
        begunAt = age;
      }
      [shownName, shown, seenAt] = [name, view, age];
      for (const other of built.values()) {
        other.view.group.visible = other === found;
      }
      view.turn(Math.sin(age * 0.5) * 0.4);
      sweep(rays, framing, age - begunAt);
      view.settle(framing.middle[2] + framing.radius * 1.6);
      light(view, pointed, seconds);
      return { ...framing, floor: 0 };
    },
    dispose: () => {
      for (const { view } of built.values()) {
        view.dispose();
      }
    },
  };
}

/** Lets the light move on to what is pointed at. */
function light({ parts }: OpenedView, pointed: Inside | null, seconds: number): void {
  for (const { inside, look } of parts) {
    const alone = inside === pointed ? SHINE.pointed : SHINE.other;
    const wanted = pointed === null ? 1 : alone;
    look.shine.value += (wanted - look.shine.value) * Math.min(1, seconds * SHINE.perSecond);
  }
}

function sweep({ scan, edge }: XrayLight, { middle, radius }: Framing, seconds: number): void {
  const share = seconds / SCAN_SECONDS;
  edge.value = radius * 0.02;
  scan.value = share >= 1 ? SCANNED : middle[2] + radius * 1.4 * (share * 2 - 1);
}

function colorsOf(plates: readonly Plate[]): SideColors {
  const of = (side: ArmourSide): Color => new Color(plates.find((one) => one.side === side)?.color ?? GLASS);
  return { front: of("front"), side: of("side"), rear: of("rear"), top: of("top") };
}
