import type { Decal } from "./decal.ts";
import type { Loft, Section } from "./loft.ts";

/** How far paint lies over what it covers, in voxels. */
const LAYER = 0.1;

/** A coat of paint around a loft, between two places along its axis. */
export function bandOn(loft: Loft, [from, to]: readonly [from: number, to: number], color: string): Loft {
  const { along, sections } = loft;
  const between = sections.filter(({ at }) => at > from && at < to);
  const painted = [sectionAt(sections, from), ...between, sectionAt(sections, to)].map((section): Section => {
    const { half } = section;
    return { ...section, half: [half[0] + LAYER, half[1] + LAYER] };
  });
  return { along, sections: painted, color };
}

/** What is painted on top of a wing, `x` from the middle and `z` from there, lies as slanting as the wing does. */
export function onWing(
  wing: Loft,
  [x, z]: readonly [x: number, z: number],
  painted: (at: readonly [x: number, y: number, z: number]) => Decal[],
): Decal[] {
  const heightAt = (place: number): number => {
    const { middle, half } = sectionAt(wing.sections, place);
    return middle[0] + half[0];
  };
  const lean = (heightAt(x + 1) - heightAt(x - 1)) / 2;
  return painted([x, heightAt(x) + LAYER * 2, z]).map((decal) => ({ ...decal, lean: [lean, 0] }));
}

/** What a loft looks like across, somewhere between two of its sections. */
export function sectionAt(sections: readonly Section[], at: number): Section {
  const after = sections.findIndex((section) => section.at >= at);
  const [one, other] = [sections[Math.max(0, after - 1)], sections[after] ?? sections.at(-1)];
  if (one === undefined || other === undefined || one.at === other.at) {
    return { at, middle: [0, 0], half: [0, 0], ...other };
  }
  const share = (at - one.at) / (other.at - one.at);
  const mixed = (from: number, to: number): number => from + (to - from) * share;
  return {
    at,
    middle: [mixed(one.middle[0], other.middle[0]), mixed(one.middle[1], other.middle[1])],
    half: [mixed(one.half[0], other.half[0]), mixed(one.half[1], other.half[1])],
    cut: mixed(one.cut ?? 0, other.cut ?? 0),
  };
}
