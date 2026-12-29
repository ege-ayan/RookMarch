import { CATALOGUE, type Entry, type SectionId } from "@rookmarch/client/armoury/catalogue";
import type { Trait } from "@rookmarch/client/armoury/traits";
import { XRAY_MEASURE, type Xray, xrayed } from "@rookmarch/client/armoury/xray";
import { TEAM_CLASSES, TEAM_NAMES } from "@rookmarch/client/hud/team-names";
import type { Team } from "@rookmarch/shared/team";

import { GAME, pathOf, pictureOf, scene } from "./addresses.ts";
import { articleUrl } from "./discovery/structured-data.ts";
import type { History } from "./histories/history.ts";
import { type Html, html } from "./html.ts";
import type { Crumb } from "./page.ts";
import { sizeOf } from "./picture-size.ts";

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
  const picture = pictureOf(section, id);
  const { width, height } = sizeOf(picture);
  return html`<img class="portrait" src="${picture}" width="${width}" height="${height}" loading="lazy" alt="${name}" />`;
}

/** The way back from a page to those above it. */
export function trail(parents: readonly Crumb[], name: string): Html {
  return html`<nav class="trail" aria-label="Where you are">${parents.map((parent) => html`<a href="${parent.path}">${parent.name}</a> / `)}${name}</nav>`;
}

/** What the thing was that something in the game is modelled on. */
export function historySection(name: string, history: History): Html {
  return html`<section class="broad history">
      <h2>The real ${history.fullName ?? name}</h2>
      <p>${history.text}</p>
      <dl class="terms">${history.facts.map(([label, value]) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`)}</dl>
      <p><a href="${articleUrl(history)}">${history.article} on Wikipedia</a></p>
    </section>`;
}

/** What something can do, with a bar for all that can be compared. */
export function traitList(traits: readonly Trait[]): Html {
  return html`<dl class="traits">${traits.map(
    ({ label, value, share }) =>
      html`<div><dt>${label}</dt><dd>${value}</dd>${
        share === null ? null : html`<dd class="share"><span style="width: ${Math.round(share * 100)}%"></span></dd>`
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
 * other things that it can show instead. One further down on a page `isBelow`, and its picture waits.
 */
export function viewer(
  section: SectionId,
  entry: Entry,
  choices: readonly (readonly [text: string, section: SectionId, id: string])[] = [],
  isBelow = false,
): Html {
  const xray = xrayed(entry.exhibit);
  return html`<div class="viewer" data-entry="${section}/${entry.id}">
      <div class="stage">${isBelow ? portrait(section, entry) : likeness(section, entry)}${xray === null ? null : XRAY_BUTTON}</div>
      <p class="hint" hidden>Drag to turn it</p>
      ${xray === null ? null : legendOf(xray)}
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

/** Looks inside. The script shows it, and the legend with it. */
const XRAY_BUTTON = html`<button type="button" class="xray" aria-pressed="false" hidden>X-ray</button>`;

/** What the colours mean of what is inside. */
function legendOf({ plates, stories }: Xray): Html {
  const swatch = (color: string): Html => html`<i style="background: ${color}"></i>`;
  return html`<div class="xray-legend" hidden>
        ${
          plates === null
            ? null
            : html`<p>${XRAY_MEASURE}</p>
        <ul class="plates">${plates.map(({ name, hits, color }) => html`<li>${swatch(color)}${name} <strong>${hits}</strong></li>`)}</ul>`
        }
        <ul>${stories().map(({ inside, name, text, color }) => html`<li data-inside="${inside}">${swatch(color)}<span>${name} <small>${text}</small></span></li>`)}</ul>
      </div>`;
}

/** The picture that a page is about, which therefore does not wait. */
function likeness(section: SectionId, { id, name, role }: Entry): Html {
  const picture = pictureOf(section, id);
  const { width, height } = sizeOf(picture);
  return html`<img class="portrait" src="${picture}" width="${width}" height="${height}" fetchpriority="high" alt="${name}, ${role.toLowerCase()}, as the voxel model from Rookmarch" />`;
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

/** A small number as a word, as it is written in a sentence. */
export function counted(count: number): string {
  const words = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  return words[count] ?? String(count);
}

export function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
