/** Lets the light on the wide picture of a page at night follow the mouse. */
export function carryTorch(pictures: Iterable<HTMLElement>): void {
  for (const picture of pictures) {
    picture.addEventListener("pointermove", ({ clientX, clientY }) => {
      const { left, top } = picture.getBoundingClientRect();
      picture.style.setProperty("--torch-x", `${Math.round(clientX - left)}px`);
      picture.style.setProperty("--torch-y", `${Math.round(clientY - top)}px`);
    });
  }
}
