import { TITLE_DEEDS, Title } from "@rookmarch/shared/honours";

import { BROKEN_WALL, CROWN, DUCK, DUEL, EYE, FIGHTER, FLAG, SCOPE, SPADE, TANK } from "../icons/medal-icons.ts";
import type { Outline } from "../icons/outline.ts";
import { BOMB, DEMOLITION, FALLING_AIRCRAFT, SKULL, TRACK_OVER } from "../icons/pixel-icons.ts";

export type TitleLook = { name: string; icon: Outline; deed: string };

/** What a player is called for the rest of a match, and for what. */
export const TITLE_LOOKS: Readonly<Record<Title, TitleLook>> = {
  [Title.tankHunter]: { name: "Tank Hunter", icon: TANK, deed: `${times(Title.tankHunter)} tanks destroyed on foot` },
  [Title.tankAce]: { name: "Tank Ace", icon: DUEL, deed: `${times(Title.tankAce)} tanks destroyed from a tank` },
  [Title.flyingAce]: {
    name: "Flying Ace",
    icon: FIGHTER,
    deed: `${times(Title.flyingAce)} aircraft shot down in the air`,
  },
  [Title.flakMaster]: {
    name: "Flak Master",
    icon: FALLING_AIRCRAFT,
    deed: `${times(Title.flakMaster)} aircraft shot down with a flak gun`,
  },
  [Title.duckHunter]: {
    name: "Duck Hunter",
    icon: DUCK,
    deed: `${times(Title.duckHunter)} aircraft shot down with small guns`,
  },
  [Title.bombardier]: { name: "Bombardier", icon: BOMB, deed: `${times(Title.bombardier)} kills from the air` },
  [Title.sharpshooter]: { name: "Sharpshooter", icon: SCOPE, deed: `${times(Title.sharpshooter)} kills from far away` },
  [Title.headhunter]: { name: "Headhunter", icon: SKULL, deed: `${times(Title.headhunter)} head shots` },
  [Title.gravedigger]: { name: "Gravedigger", icon: SPADE, deed: `${times(Title.gravedigger)} kills at arm's length` },
  [Title.demolitionist]: {
    name: "Demolitionist",
    icon: DEMOLITION,
    deed: `${times(Title.demolitionist)} kills with grenades and rockets`,
  },
  [Title.steamroller]: { name: "Steamroller", icon: TRACK_OVER, deed: `${times(Title.steamroller)} people run over` },
  [Title.wreckingBall]: {
    name: "Wrecking Ball",
    icon: BROKEN_WALL,
    deed: `${times(Title.wreckingBall)} blocks of wall driven through`,
  },
  [Title.flagBearer]: { name: "Flag Bearer", icon: FLAG, deed: `${times(Title.flagBearer)} zones taken` },
  [Title.warHero]: { name: "War Hero", icon: CROWN, deed: `${times(Title.warHero)} kills in one life` },
  [Title.trickster]: {
    name: "Trickster",
    icon: EYE,
    deed: `${times(Title.trickster)} shots that nobody would believe`,
  },
};

function times(title: Title): number {
  return TITLE_DEEDS[title];
}
