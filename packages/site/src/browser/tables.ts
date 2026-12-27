const FALLING = "descending";

/** Lets a table be sorted by a click on any of its headings, and the other way round by a second one. */
export function sortable(table: HTMLTableElement): void {
  const heads = Array.from(table.querySelectorAll<HTMLTableCellElement>("thead th"));
  const [body] = table.tBodies;
  if (body === undefined || body.rows.length < 3) {
    return;
  }
  for (const [column, head] of heads.entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.append(...head.childNodes);
    head.append(button);
    button.addEventListener("click", () => {
      const isFalling = head.ariaSort !== FALLING;
      for (const other of heads) {
        other.ariaSort = null;
      }
      head.ariaSort = isFalling ? FALLING : "ascending";
      const rows = Array.from(body.rows).toSorted((one, other) => compared(one, other, column) * (isFalling ? -1 : 1));
      body.append(...rows);
    });
  }
}

/** Numbers by their size, everything else by the alphabet. */
function compared(one: HTMLTableRowElement, other: HTMLTableRowElement, column: number): number {
  const [text, otherText] = [one, other].map((row) => row.cells[column]?.textContent ?? "");
  const [size, otherSize] = [Number.parseFloat(text ?? ""), Number.parseFloat(otherText ?? "")];
  return Number.isNaN(size) || Number.isNaN(otherSize) ? (text ?? "").localeCompare(otherText ?? "") : size - otherSize;
}
