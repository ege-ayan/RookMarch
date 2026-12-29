const CLOSE_KEY = "Escape";

/** The links in a narrow bar open and close by themselves. This closes them as well for whoever turns to something else. */
export function closeOutside(bar: HTMLElement): void {
  const opener = bar.querySelector("details");
  if (opener === null) {
    return;
  }
  document.addEventListener("click", ({ target }) => {
    if (target instanceof Node && !bar.contains(target)) {
      opener.open = false;
    }
  });
  bar.addEventListener("focusout", ({ relatedTarget }) => {
    // It is null when the focus goes nowhere, as with a click between the links.
    if (relatedTarget instanceof Node && !bar.contains(relatedTarget)) {
      opener.open = false;
    }
  });
  bar.addEventListener("keydown", ({ key }) => {
    if (key === CLOSE_KEY && opener.open) {
      opener.open = false;
      opener.querySelector("summary")?.focus();
    }
  });
}
