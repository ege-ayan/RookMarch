const KEY = "rookmarch.name";

/** The name last played with in this browser, or nothing. */
export function rememberedName(): string {
  return localStorage.getItem(KEY) ?? "";
}

export function rememberName(name: string): void {
  localStorage.setItem(KEY, name);
}
