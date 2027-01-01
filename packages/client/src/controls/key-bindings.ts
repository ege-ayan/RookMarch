/** What a key or a button of the mouse can be made to do. Numbers are left out, as they also choose from lists. */
export const Action = {
  forward: "forward",
  back: "back",
  left: "left",
  right: "right",
  sprint: "sprint",
  jump: "jump",
  crouch: "crouch",
  prone: "prone",
  leanLeft: "leanLeft",
  leanRight: "leanRight",
  fire: "fire",
  aim: "aim",
  reload: "reload",
  melee: "melee",
  utility: "utility",
  use: "use",
  pointOut: "pointOut",
  map: "map",
  scores: "scores",
  light: "light",
} as const;
export type Action = (typeof Action)[keyof typeof Action];
export const ACTIONS: readonly Action[] = Object.values(Action);

/** Physical keys, so that they stay in place on every keyboard layout. Buttons of the mouse are named alike. */
export type KeyBindings = Readonly<Record<Action, string>>;

export const USUAL_KEYS: KeyBindings = {
  forward: "KeyW",
  back: "KeyS",
  left: "KeyA",
  right: "KeyD",
  sprint: "ShiftLeft",
  jump: "Space",
  crouch: "KeyC",
  prone: "KeyZ",
  leanLeft: "KeyQ",
  leanRight: "KeyE",
  fire: "Mouse0",
  aim: "Mouse2",
  reload: "KeyR",
  melee: "KeyV",
  utility: "KeyG",
  use: "KeyF",
  pointOut: "KeyT",
  map: "KeyM",
  scores: "Tab",
  light: "KeyL",
};

/**
 * Control and W together close the tab, whatever the page says to that, and so does Meta. The others already mean
 * something to the browser or the game.
 */
const TAKEN = /^(Control|Meta|OS|Escape|Digit|F\d)/;

export function isBindable(code: string): boolean {
  return code.length > 0 && !TAKEN.test(code);
}

export function buttonCode(button: number): string {
  return `Mouse${button}`;
}

/** Gives an action another key. Whatever had that one gets the former, so that nothing is left without any. */
export function rebound(keys: KeyBindings, action: Action, code: string): KeyBindings {
  const other = ACTIONS.find((one) => keys[one] === code);
  return { ...keys, ...(other === undefined ? {} : { [other]: keys[action] }), [action]: code };
}

/** What a browser has kept, and the usual keys where that makes no sense. */
export function parseKeys(text: string): KeyBindings {
  const kept = new Map(parsedEntries(text));
  const keys = Object.fromEntries(ACTIONS.map((action) => [action, kept.get(action)]));
  const codes = Object.values(keys);
  const isWhole = codes.every((code) => typeof code === "string" && isBindable(code));
  return isWhole && new Set(codes).size === ACTIONS.length ? { ...USUAL_KEYS, ...keys } : USUAL_KEYS;
}

function parsedEntries(text: string): [string, unknown][] {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === "object" && value !== null ? Object.entries(value) : [];
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
    return [];
  }
}

const NAMES: Readonly<Record<string, string>> = {
  Mouse0: "Left click",
  Mouse1: "Middle click",
  Mouse2: "Right click",
  ShiftLeft: "Shift",
  AltLeft: "Alt",
};

/** What a key is called on the screen. */
export function keyName(code: string): string {
  const [, letter] = /^Key([A-Z])$/.exec(code) ?? [];
  const [, button] = /^Mouse(\d+)$/.exec(code) ?? [];
  const usual = button === undefined ? code.replaceAll(/(?<=[a-z])(?=[A-Z\d])/g, " ") : `Mouse ${Number(button) + 1}`;
  return NAMES[code] ?? letter ?? usual;
}
