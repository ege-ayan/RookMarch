const EVERYTHING = "all";

/** Lets the buttons above a list leave only what belongs to one side. */
export function listen(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>("button[data-only]");
  for (const button of buttons) {
    button.closest<HTMLElement>(".filter")?.removeAttribute("hidden");
    button.addEventListener("click", () => {
      const side = button.dataset["only"] ?? EVERYTHING;
      for (const other of buttons) {
        other.setAttribute("aria-pressed", String(other === button));
      }
      showOnly(side);
    });
  }
}

function showOnly(side: string): void {
  for (const card of document.querySelectorAll<HTMLElement>("[data-team]")) {
    card.hidden = side !== EVERYTHING && card.dataset["team"] !== side;
  }
  // A heading over nothing would only confuse.
  for (const shelf of document.querySelectorAll<HTMLElement>(".shelf")) {
    shelf.hidden =
      shelf.querySelector("[data-team]") !== null && shelf.querySelector("[data-team]:not([hidden])") === null;
  }
}
