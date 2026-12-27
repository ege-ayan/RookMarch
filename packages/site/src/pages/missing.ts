import { scene } from "../addresses.ts";
import { html } from "../html.ts";
import type { Page } from "../page.ts";
import { opening, playLink } from "../pieces.ts";

/** For addresses where there is nothing. */
export function missingPage(): Page {
  return {
    path: "/404/",
    name: "Nothing here",
    parents: [],
    share: { picture: scene("foundry-yard"), alt: "Wagons and ruins in a rail yard.", line: "" },
    subject: {},
    title: "Nothing here: Rookmarch",
    description: "This page does not exist, or somebody has blown it up.",
    body: html`${opening(
      "Nothing here",
      "There may have been a page at this address before somebody brought a rocket.",
      "foundry-yard",
      "Wagons and ruins in a rail yard.",
    )}
    <section class="moment"><p>Try <a href="/">the front door</a>, or go straight into the fight.</p>${playLink()}</section>`,
  };
}
