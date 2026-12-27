import { documentOf } from "./layout.ts";
import type { Page } from "./page.ts";
import { classPages } from "./pages/classes.ts";
import { homePage } from "./pages/home.ts";
import { manualPage } from "./pages/manual.ts";
import { mapPages } from "./pages/maps.ts";
import { missingPage } from "./pages/missing.ts";
import { nightPages } from "./pages/night-shift.ts";
import { vehiclePages } from "./pages/vehicles.ts";
import { weaponPages } from "./pages/weapons.ts";

/** Every page that can be found, by its address. */
export const PAGES: ReadonlyMap<string, Page> = new Map(
  [homePage(), ...weaponPages(), ...classPages(), ...vehiclePages(), ...mapPages(), ...nightPages(), manualPage()].map(
    (page) => [page.path, page],
  ),
);

/** The files that the site consists of, by where they go. */
export function documents(): Map<string, string> {
  const pages = Array.from(PAGES.values()).map(
    (page) => [`${page.path.slice(1)}index.html`, documentOf(page)] as const,
  );
  return new Map([...pages, ["404.html", documentOf(missingPage())]]);
}
