const CLOSE_KEY = "Escape";

/** The list of links in the bar. It opens and closes by itself; this closes it as well for whoever turns to something else. */
export function closeOutside(menu: HTMLDetailsElement): void {
  document.addEventListener("click", ({ target }) => {
    if (target instanceof Node && !menu.contains(target)) {
      menu.open = false;
    }
  });
  menu.addEventListener("focusout", ({ relatedTarget }) => {
    // It is null when the focus goes nowhere, as with a click into the menu itself.
    if (relatedTarget instanceof Node && !menu.contains(relatedTarget)) {
      menu.open = false;
    }
  });
  menu.addEventListener("keydown", ({ key }) => {
    if (key === CLOSE_KEY && menu.open) {
      menu.open = false;
      menu.querySelector("summary")?.focus();
    }
  });
}
