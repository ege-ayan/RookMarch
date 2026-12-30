const KEY = "rookmarch.film";
const SEEN = "seen";

/** Whether somebody at this browser has watched the film, or did not care to. */
export function hasSeenFilm(): boolean {
  return localStorage.getItem(KEY) === SEEN;
}

export function rememberFilm(): void {
  localStorage.setItem(KEY, SEEN);
}
