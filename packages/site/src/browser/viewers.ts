import type { Entry } from "@rookmarch/client/armoury/catalogue";
import type { Showcase } from "@rookmarch/client/armoury/showcase";
import { Inside } from "@rookmarch/client/scene/insides/inside";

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
  const labels = document.createElement("div");
  labels.className = "callouts";
  labels.setAttribute("aria-hidden", "true");
  stage.append(canvas, labels);
  const showcase = new stagecraft.Showcase(canvas, first.exhibit, labels);
  stage.querySelector("img")?.remove();
  viewer.querySelector(".hint")?.removeAttribute("hidden");
  const xray = xraying(viewer, showcase);
  xray.offerFor(first);
  listen(viewer, (name) => {
    showTraits(name);
    const entry = entries.get(name);
    if (entry !== undefined) {
      show(showcase, canvas, entry);
      xray.offerFor(entry);
    }
  });
}

/** Lets the button look inside. Only a page about something that has an inside has one. */
function xraying(viewer: HTMLElement, showcase: Showcase): { offerFor: (entry: Entry) => void } {
  const button = viewer.querySelector<HTMLButtonElement>("button.xray");
  const legend = viewer.querySelector<HTMLElement>(".xray-legend");
  if (button === null || legend === null) {
    return { offerFor: () => undefined };
  }
  const isOn = (): boolean => button.ariaPressed === String(true);
  button.addEventListener("click", () => {
    button.ariaPressed = String(!isOn());
    legend.hidden = !isOn();
    showcase.xray(isOn());
  });
  pointAt(legend, showcase);
  const own = viewer.dataset["entry"] ?? "";
  return {
    offerFor: ({ id }) => {
      // The legend is that of what the page came with.
      const isOwn = own.endsWith(`/${id}`);
      button.hidden = !isOwn;
      legend.hidden = !(isOwn && isOn());
    },
  };
}

/** Whatever is pointed at in the legend stays bright, and all the rest is dimmed. */
function pointAt(legend: HTMLElement, showcase: Showcase): void {
  const isInside = (name: string | undefined): name is Inside => name !== undefined && name in Inside;
  for (const item of legend.querySelectorAll<HTMLElement>("[data-inside]")) {
    const { inside } = item.dataset;
    if (isInside(inside)) {
      item.addEventListener("pointerenter", () => {
        showcase.point(inside);
      });
      item.addEventListener("pointerleave", () => {
        showcase.point(null);
      });
    }
  }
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
