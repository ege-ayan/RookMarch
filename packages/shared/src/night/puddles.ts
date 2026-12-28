/** What can lie on the ground that nobody should walk through. */
export const PuddleKind = {
  /** Of a drowned one. */
  bile: 0,
  /** Fire that the dead have laid. */
  fire: 1,
  /** Ice on which people hardly get on. */
  frost: 2,
  /** Fire that people have laid. The dead burn in it. */
  blaze: 3,
} as const;
export type PuddleKind = (typeof PuddleKind)[keyof typeof PuddleKind];
export const PUDDLE_KINDS: readonly PuddleKind[] = Object.values(PuddleKind);

/** How far each reaches from its middle, in metres. */
export const PUDDLE_METRES: Readonly<Record<PuddleKind, number>> = {
  [PuddleKind.bile]: 2.8,
  [PuddleKind.fire]: 2.6,
  [PuddleKind.frost]: 3.4,
  [PuddleKind.blaze]: 3.6,
};
