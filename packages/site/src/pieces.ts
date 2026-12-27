import { CATALOGUE, type Entry, SECTION_IDS, type SectionId } from "@rookmarch/client/armoury/catalogue";
import type { Trait } from "@rookmarch/client/armoury/traits";
import { TEAM_CLASSES, TEAM_NAMES } from "@rookmarch/client/hud/team-names";
import type { Team } from "@rookmarch/shared/team";

import { GAME, pathOf, pictureOf, scene } from "./addresses.ts";
import { type Html, html } from "./html.ts";

/** What several pages are put together from. */

export function playLink(text = "Play now"): Html {
  return html`<a class="play" href="${GAME}">${text}</a>`;
}

/** The top of every page but the first: a wide picture with the title in front of it. */
export function opening(title: string, text: string, picture: string, alt: string): Html {
  return html`<header class="opening">
      <img src="${scene(picture)}" width="1280" height="720" alt="${alt}" fetchpriority="high" />
      <div><h1>${title}</h1><p>${text}</p></div>
    </header>`;
}

export function photo(name: string, alt: string, caption: Html | string | null = null): Html {
  return html`<figure class="photo">
      <img src="${scene(name)}" width="1280" height="720" loading="lazy" alt="${alt}" />
      ${caption === null ? null : html`<figcaption>${caption}</figcaption>`}
    </figure>`;
}

export function portrait(section: SectionId, { id, name }: Pick<Entry, "id" | "name">): Html {
  return html`<img class="portrait" src="${pictureOf(section, id)}" loading="lazy" alt="${name}" />`;
}

/** What something can do, with a bar for all that can be compared. */
export function traitList(traits: readonly Trait[]): Html {
  return html`<dl class="traits">${traits.map(
    ({ label, value, share }) =>
      html`<div><dt>${label}</dt><dd>${value}</dd>${
        share === null
          ? null
          : html`<span class="share"><span style="width: ${Math.round(share * 100)}%"></span></span>`
      }</div>`,
  )}</dl>`;
}

/** A link with a picture to the page of an entry. `traits` is how many of its numbers it shows. */
export function card(section: SectionId, entry: Entry, traits = 3): Html {
  const { id, name, team, role, text } = entry;
  const compared = entry.traits.filter(({ share }) => share !== null).slice(0, traits);
  return html`<li class="card"${teamData(team)}>
      <a href="${pathOf(section, id)}">
        <span class="stand">${portrait(section, entry)}</span>
        <span class="role ${classOf(team)}">${role}</span>
        <strong>${name}</strong>
      </a>
      <p>${text}</p>
      ${traitList(compared)}
    </li>`;
}

export function classOf(team: Team | null): string {
  return team === null ? "everybody" : TEAM_CLASSES[team];
}

export function teamName(team: Team | null): string {
  return team === null ? "Everybody" : TEAM_NAMES[team];
}

/** For the buttons that show only what belongs to one side. */
export function teamData(team: Team | null): Html {
  return html` data-team="${classOf(team)}"`;
}

/** Buttons that leave only one side's things on a page. They need a script, which shows them. */
export function teamFilter(): Html {
  const sides = [["all", "All sides"], ...Object.entries(TEAM_CLASSES).map(([, name]) => [name, capitalized(name)])];
  return html`<div class="filter" role="group" aria-label="Whose" hidden>${sides.map(
    ([name = "", text = ""], index) =>
      html`<button type="button" data-only="${name}" aria-pressed="${String(index === 0)}">${text}</button>`,
  )}</div>`;
}

/**
 * Something to turn around. Without a script, or a graphics card, its picture stays. `choices` are
 * other things that it can show instead.
 */
export function viewer(
  section: SectionId,
  entry: Entry,
  choices: readonly (readonly [text: string, section: SectionId, id: string])[] = [],
): Html {
  return html`<div class="viewer" data-entry="${section}/${entry.id}">
      <div class="stage">${portrait(section, entry)}</div>
      <p class="hint" hidden>Drag to turn it</p>
      ${
        choices.length === 0
          ? null
          : html`<div class="choices" role="group" aria-label="What to look at" hidden>${choices.map(
              ([text, of, id]) =>
                html`<button type="button" data-show="${of}/${id}" aria-pressed="${String(id === entry.id && of === section)}">${text}</button>`,
            )}</div>`
      }
    </div>`;
}

/** The entry of the armoury with this name in its address. */
export function entryOf(section: SectionId, id: string): Entry {
  const found = CATALOGUE[section].find((entry) => entry.id === id);
  if (found === undefined) {
    throw new Error(`There is no ${id} among the ${section}.`);
  }
  return found;
}

export function link(section: SectionId, { id, name }: Pick<Entry, "id" | "name">): Html {
  return html`<a href="${pathOf(section, id)}">${name}</a>`;
}

/** Entries before and after one, for whoever wants to see them all. */
export function neighbours(section: SectionId, id: string): Html {
  const entries = CATALOGUE[section];
  const at = entries.findIndex((entry) => entry.id === id);
  const [before, after] = [entries.at(at - 1), entries[(at + 1) % entries.length]];
  return html`<nav class="neighbours" aria-label="More of these">
      ${before === undefined ? null : html`<a href="${pathOf(section, before.id)}" rel="prev">${portrait(section, before)}<span>Before</span>${before.name}</a>`}
      ${after === undefined ? null : html`<a href="${pathOf(section, after.id)}" rel="next">${portrait(section, after)}<span>Next</span>${after.name}</a>`}
    </nav>`;
}

/** A table whose rows can be sorted by any column, given a script. */
export function table(heads: readonly string[], rows: readonly (readonly (Html | string | number)[])[]): Html {
  return html`<div class="scroll"><table data-sortable>
      <thead><tr>${heads.map((head) => html`<th scope="col">${head}</th>`)}</tr></thead>
      <tbody>${rows.map(
        ([first = "", ...cells]) =>
          html`<tr><th scope="row">${first}</th>${cells.map((cell) => html`<td>${cell}</td>`)}</tr>`,
      )}</tbody>
    </table></div>`;
}

export function countOfEntries(): number {
  return SECTION_IDS.reduce((sum, id) => sum + CATALOGUE[id].length, 0);
}

/** A small number as a word, as it is written in a sentence. */
export function counted(count: number): string {
  return ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][count] ?? String(count);
}

export function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
