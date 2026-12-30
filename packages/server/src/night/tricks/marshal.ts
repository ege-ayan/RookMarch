import { Omen, SUITS, type Suit } from "@rookmarch/shared/night/omens";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { begin, type Zombie } from "../zombie.ts";
import { concentrate, isDisturbed } from "./memory.ts";
import { MoveKind } from "./moves.ts";
import { force, isEnraged, playMoves } from "./play-moves.ts";
import { BUSY, type Deed, DeedKind, type Surroundings, type Turn } from "./trick.ts";

/** He shows the card for so long before it counts. */
const DEALING_TICKS = Math.round(TICKS_PER_SECOND * 1.3);
/** From one card to the next, and once he has little left to lose. */
const DEALS_EVERY = { calm: TICKS_PER_SECOND * 11, enraged: TICKS_PER_SECOND * 6 } as const;
const SHOWN_TICKS = TICKS_PER_SECOND * 7;
const DIGGERS = 2;
const HEARTS = { ticks: Math.round(TICKS_PER_SECOND * 2.6), share: 0.1, stopsAt: 0.025 } as const;
/** What diamonds put on his chest, as a share of his health. */
const DIAMONDS = 0.07;

/** The last hand of the night. Each suit does something else, and everybody can see which one he holds. */
export function playMarshal(zombie: Zombie, surroundings: Surroundings): Turn {
  zombie.timer = Math.max(0, zombie.timer - 1);
  const { settle, nearest, face, random } = surroundings;
  if (zombie.action === ZombieAction.deal) {
    settle();
    if (nearest !== null) {
      face(nearest.prey.feet);
    }
    return zombie.actionTicks < DEALING_TICKS ? BUSY : { deeds: play(zombie), isBusy: true };
  }
  if (zombie.action === ZombieAction.cast) {
    settle();
    if (!isDisturbed(zombie, HEARTS.stopsAt) && zombie.actionTicks >= HEARTS.ticks) {
      zombie.health = Math.min(zombie.fullHealth, zombie.health + zombie.fullHealth * HEARTS.share);
      begin(zombie, ZombieAction.walk);
    }
    return BUSY;
  }
  if (zombie.timer === 0 && zombie.action === ZombieAction.walk && nearest !== null) {
    zombie.timer = isEnraged(zombie) ? DEALS_EVERY.enraged : DEALS_EVERY.calm;
    // Never the same card twice in a row.
    zombie.tricks = (zombie.tricks + 1 + Math.floor(random() * (SUITS.length - 1))) % SUITS.length;
    begin(zombie, ZombieAction.deal);
    return { deeds: [{ kind: DeedKind.omen, zombie, omen: suitOf(zombie), ticks: SHOWN_TICKS }], isBusy: true };
  }
  return playMoves(zombie, surroundings);
}

function suitOf({ tricks }: Zombie): Suit {
  return SUITS[tricks] ?? Omen.spades;
}

/** Lets a card do what it does. */
function play(zombie: Zombie): Deed[] {
  begin(zombie, ZombieAction.walk);
  switch (suitOf(zombie)) {
    case Omen.spades:
      return [{ kind: DeedKind.summon, zombie, count: DIGGERS, of: ZombieKind.digger }];
    case Omen.clubs:
      force(zombie, MoveKind.quake);
      return [];
    case Omen.hearts:
      concentrate(zombie, ZombieAction.cast);
      return [];
    case Omen.diamonds:
      zombie.armour = zombie.fullHealth * DIAMONDS;
      zombie.hasHelmet = true;
      return [];
  }
}
