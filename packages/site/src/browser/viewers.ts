import type { Entry } from "@rookmarch/client/armoury/catalogue";
import type { Showcase } from "@rookmarch/client/armoury/showcase";

export const VIEWERS = ".viewer[data-entry]";

/** Puts a model that can be turned in the place of each picture, once somebody gets near it. */
export function watch(viewers: Iterable<HTMLElement>): void {
  const observer = new IntersectionObserver(
    (sightings) => {
      for (const { isIntersecting, target } of sightings) {
        if (isIntersecting && target instanceof HTMLElement) {
          observer.unobserve(target);
          open(target).catch((error: unknown) => {
            // Without a graphics card the picture stays.
            console.warn(error);
          });
        }
      }
    },
    { rootMargin: "200px" },
  );
  for (const viewer of viewers) {
    observer.observe(viewer);
  }
}

async function open(viewer: HTMLElement): Promise<void> {
  // Most of what the site weighs, and only for this.
  const [{ CATALOGUE, SECTION_IDS }, stagecraft] = await Promise.all([
    import("@rookmarch/client/armoury/catalogue"),
    import("@rookmarch/client/armoury/showcase"),
  ]);
  const entries = new Map(SECTION_IDS.flatMap((id) => CATALOGUE[id].map((entry) => [`${id}/${entry.id}`, entry])));
  const first = entries.get(viewer.dataset["entry"] ?? "");
  const stage = viewer.querySelector(".stage");
  if (first === undefined || stage === null) {
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", first.name);
  stage.append(canvas);
  const showcase = new stagecraft.Showcase(canvas, first.exhibit);
  stage.querySelector("img")?.remove();
  viewer.querySelector(".hint")?.removeAttribute("hidden");
  listen(viewer, (name) => {
    showTraits(name);
    const entry = entries.get(name);
    if (entry !== undefined) {
      show(showcase, canvas, entry);
    }
  });
}

function listen(viewer: HTMLElement, choose: (name: string) => void): void {
  const buttons = viewer.querySelectorAll<HTMLButtonElement>("button[data-show]");
  viewer.querySelector(".choices")?.removeAttribute("hidden");
  for (const button of buttons) {
    button.addEventListener("click", () => {
      for (const other of buttons) {
        other.setAttribute("aria-pressed", String(other === button));
      }
      choose(button.dataset["show"] ?? "");
    });
  }
}

/** A page that has the numbers of every choice shows those of the one on the stage. */
function showTraits(name: string): void {
  for (const traits of document.querySelectorAll<HTMLElement>("[data-traits]")) {
    traits.hidden = traits.dataset["traits"] !== name;
  }
}

function show(showcase: Showcase, canvas: HTMLCanvasElement, { name, exhibit }: Entry): void {
  showcase.show(exhibit);
  canvas.setAttribute("aria-label", name);
}
