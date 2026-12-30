import { CATALOGUE, type Entry, SectionId } from "@rookmarch/client/armoury/catalogue";
import { NIGHT_PLAYERS, playerFactor } from "@rookmarch/shared/night/waves";
import { isHeavy, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";

import { pictureOf } from "../addresses.ts";
import { DEAD_ADVICE } from "../dead-advice.ts";
import { kindOf } from "../dead-entries.ts";
import { described, titled } from "../discovery/search-texts.ts";
import { thingOf } from "../discovery/structured-data.ts";
import { type Html, html } from "../html.ts";
import type { Page } from "../page.ts";
import { counted, neighbours, table, trail, traitList, viewer } from "../pieces.ts";

const PARENTS = [{ name: "Night Shift", path: "/night-shift/" }] as const;

/** A page for each of them. */
export function deadPages(): Page[] {
  return CATALOGUE.dead.map(deadPage);
}

function deadPage(entry: Entry): Page {
  const { id, name, role, text, traits } = entry;
  const kind = kindOf(entry);
  return {
    path: `/night-shift/${id}/`,
    name,
    parents: PARENTS,
    title: titled(`${name}: how to beat this WW2 zombie${isHeavy(kind) ? " boss" : ""}`),
    description: described(`${name}, a zombie of the Night Shift (${withSmallStart(role)}).`, text, [
      "Weak spots, health, speed and a 3D model.",
      "From the free browser FPS Rookmarch.",
    ]),
    share: { picture: pictureOf(SectionId.dead, id), alt: `${name}, a voxel zombie from Rookmarch.`, line: role },
    subject: thingOf(name, text),
    isAtNight: true,
    body: html`<article class="exhibit">
      ${trail(PARENTS, name)}
      ${viewer(SectionId.dead, entry)}
      <div class="about">
        <p class="role">${role}</p>
        <h1>${name}</h1>
        <p class="lead">${text}</p>
        ${traitList(traits)}
      </div>
      <div class="facts">
        <section>
          <h2>How to survive ${isHeavy(kind) ? "the fight" : "it"}</h2>
          <ul class="advice">${DEAD_ADVICE[kind].map((line) => html`<li>${line}</li>`)}</ul>
        </section>
        ${endurance(kind, name)}
      </div>
      ${neighbours(SectionId.dead, id)}
    </article>`,
  };
}

/** What it can take and do, next to the most ordinary of them. */
function endurance(kind: ZombieKind, name: string): Html {
  const { health, armour, speed, force } = ZOMBIE_TRAITS[kind];
  const usual = ZOMBIE_TRAITS[ZombieKind.guest];
  const plates = armour === 0 ? [] : [["What it carries in front", percent(armour), "-"]];
  const together = isHeavy(kind)
    ? [[`Health, for ${counted(NIGHT_PLAYERS)} of you`, percent(health * playerFactor(NIGHT_PLAYERS)), percent(1)]]
    : [];
  return html`<section>
          <h2>What it can take</h2>
          <p>All of them get stronger as the night goes on, so this is ${kind === ZombieKind.guest ? "what the others are measured by" : "how it compares with a Night Guest, whatever the time is"}.</p>
          ${table(
            ["", name, "Night Guest"],
            [
              [isHeavy(kind) ? "Health, for one of you" : "Health", percent(health), percent(1)],
              ...together,
              ...plates,
              ["A blow", percent(force), percent(1)],
              ["Metres a second", speed, usual.speed],
            ],
          )}
        </section>`;
}

function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

function withSmallStart(role: string): string {
  return role.charAt(0).toLowerCase() + role.slice(1);
}
