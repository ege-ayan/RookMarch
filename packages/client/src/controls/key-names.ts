import { createContext } from "preact";
import { useContext } from "preact/hooks";

import { type Action, type KeyBindings, keyName, USUAL_KEYS } from "./key-bindings.ts";

/** The keys of the player, for everything that names one of them. */
export const Keys = createContext<KeyBindings>(USUAL_KEYS);

/** Tells what the key for something is called. */
export function useKeyNames(): (action: Action) => string {
  const keys = useContext(Keys);
  return (action) => keyName(keys[action]);
}
