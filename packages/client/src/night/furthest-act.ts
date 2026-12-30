const KEY = "rookmarch.act";

/** The last act of a night that somebody at this browser has seen. */
export function furthestAct(): number {
  return Math.max(1, Number(localStorage.getItem(KEY)) || 1);
}

export function rememberAct(act: number): void {
  if (act > furthestAct()) {
    localStorage.setItem(KEY, String(act));
  }
}
