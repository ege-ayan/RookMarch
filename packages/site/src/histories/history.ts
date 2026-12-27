/** What is known about the real thing that something in the game is modelled on. */
export type History = {
  /** What people call it when the name in the game is too short to find it by. */
  fullName?: string;
  /** The name of its article in the English Wikipedia. */
  article: string;
  text: string;
  facts: readonly (readonly [label: string, value: string])[];
};
