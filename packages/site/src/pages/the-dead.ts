import { CATALOGUE, type Entry, SectionId } from "@rookmarch/client/armoury/catalogue";
import { TWIST_NAMES } from "@rookmarch/client/hud/night-words";
import {
  blowDamage,
  commonHealth,
  DAWN_WAVE,
  FIRST_CREEPERS,
  FIRST_TRENCHERS,
  FIRST_WAVES,
  heaviesOf,
  NIGHT_PLAYERS,
  onlySpecialOf,
  playerFactor,
  Twist,
  twistOf,
} from "@rookmarch/shared/night/waves";
import { isHeavy, isSpecial, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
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

export const WAVES: readonly number[] = Array.from({ length: DAWN_WAVE }, (_, index) => index + 1);
/** So many waves are shown of those in which one comes. */
const EXAMPLES = 6;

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
      "Weak spots, health per wave and a 3D model.",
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
        ${endurance(kind)}
      </div>
      ${neighbours(SectionId.dead, id)}
    </article>`,
  };
}

/** What it can take and give in some of the waves in which it comes. */
function endurance(kind: ZombieKind): Html {
  const { health, armour, force } = ZOMBIE_TRAITS[kind];
  const plates = armour === 0 ? null : " What it wears or carries comes on top of that.";
  const all = (wave: number, people: number): number =>
    Math.round(commonHealth(wave) * health * (isHeavy(kind) ? playerFactor(people) : 1));
  const heads = isHeavy(kind)
    ? ["Wave", "Health, for one", `Health, for ${counted(NIGHT_PLAYERS)}`, "A blow takes"]
    : ["Wave", "Health", "A blow takes"];
  return html`<section>
          <h2>What it can take</h2>
          <p>In points of health. You have a hundred.${plates}</p>
          ${table(
            heads,
            examplesOf(wavesWith(kind)).map((wave) => {
              const blow = Math.round(blowDamage(wave) * force);
              return isHeavy(kind)
                ? [wave, all(wave, 1), all(wave, NIGHT_PLAYERS), blow]
                : [wave, all(wave, NIGHT_PLAYERS), blow];
            }),
          )}
          ${twistNote(kind)}
        </section>`;
}

/** Some kinds have a sort of wave to themselves. */
function twistNote(kind: ZombieKind): Html | null {
  const twist = Object.values(Twist).find((one) => onlySpecialOf(one) === kind);
  const words = twist === undefined ? null : TWIST_NAMES[twist];
  const waves = WAVES.filter((wave) => twistOf(wave) === twist);
  return words === null
    ? null
    : html`<p>In ${waves.length === 1 ? "wave" : "waves"} ${waves.join(", ")} no other special ones come. The night calls that "${words.name}".</p>`;
}

function withSmallStart(role: string): string {
  return role.charAt(0).toLowerCase() + role.slice(1);
}

/** The ordinary ones, by when they first come. */
export const FIRST_COMMONS: ReadonlyMap<ZombieKind, number> = new Map<ZombieKind, number>([
  [ZombieKind.shambler, 1],
  [ZombieKind.jogger, 2],
  [ZombieKind.sprinter, 4],
  [ZombieKind.creeper, FIRST_CREEPERS],
  [ZombieKind.trencher, FIRST_TRENCHERS],
]);

function wavesWith(kind: ZombieKind): readonly number[] {
  if (isHeavy(kind)) {
    return WAVES.filter((wave) => heaviesOf(wave).includes(kind));
  }
  const first = isSpecial(kind) ? FIRST_WAVES[kind] : (FIRST_COMMONS.get(kind) ?? 1);
  return WAVES.filter((wave) => wave >= first);
}

/** At most so many of them, from the first to the last. */
function examplesOf(waves: readonly number[]): readonly number[] {
  if (waves.length <= EXAMPLES) {
    return waves;
  }
  const steps = Array.from({ length: EXAMPLES }, (_, step) => Math.round((step * (waves.length - 1)) / (EXAMPLES - 1)));
  return steps.flatMap((at) => waves[at] ?? []);
}
