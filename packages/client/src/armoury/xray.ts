import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { Team } from "@rookmarch/shared/team";
import type { ArmourSide } from "@rookmarch/shared/vehicles/armour";
import type { TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";

import { INSIDE_COLORS, Inside } from "../scene/insides/inside.ts";
import { openedTank } from "../scene/insides/open-tank.ts";
import { openedWeapon } from "../scene/insides/open-weapon.ts";
import type { Opened } from "../scene/insides/opened.ts";
import { openedPlane } from "../scene/insides/plane-insides.ts";
import { WEAPON_MODELS } from "../scene/weapons/weapon-models.ts";
import { type Exhibit, ExhibitType } from "./exhibit.ts";
import {
  type Framing,
  framingOf,
  OPEN_CAR_FRAMING,
  OPEN_LORRY_FRAMING,
  OPEN_PLANE_FRAMING,
  OPEN_TANK_FRAMING,
} from "./stage-hands.ts";

/** A side of a tank, how many hits of a common gun it stands there, and the colour that tells so. */
export type Plate = { side: ArmourSide; name: string; hits: number; color: string };

/** Something inside, and what it does there. */
export type InsideStory = { inside: Inside; name: string; text: string; color: string };

/** What rays find in an exhibit. */
export type Xray = {
  /** Null for whatever has no armour. */
  plates: readonly Plate[] | null;
  /** Takes a moment when it is asked for the first time. */
  stories: () => readonly InsideStory[];
  framing: Framing;
  build: () => Opened;
};

const PLATE_NAMES: Readonly<Record<ArmourSide, string>> = { front: "Front", side: "Sides", rear: "Rear", top: "Top" };
const TOP = "top";
const PLATE_SIDES: readonly ArmourSide[] = ["front", "side", "rear", TOP];
/** Every plate is measured by the same gun. */
const MEASURE = ARSENAL[Weapon.shermanGun].blast?.armour ?? { front: 1, side: 1, rear: 1 };
/** From how many hits on what colour it has. */
const PLATE_COLORS = [
  { hits: 4, color: "#4fd08a" },
  { hits: 2.5, color: "#f0c040" },
  { hits: 0, color: "#ff5a40" },
] as const;

type Told = readonly [name: string, text: string];
type Stories = Partial<Readonly<Record<Inside, Told>>>;

/** What happens when a shell gets there, and first whatever hurts most. */
const TANK_STORIES: Stories = {
  [Inside.ammunition]: ["Ammunition", "Goes off, and does far more damage than the hit itself."],
  [Inside.engine]: ["Engine", "Hit, the tank hardly moves for a while."],
  [Inside.crew]: ["Crew", "Loading takes much longer once one of them is hurt."],
  [Inside.gun]: ["Gun", "It cannot fire until the crew has freed it."],
  [Inside.turretRing]: ["Turret ring", "The turret is stuck where it is."],
  [Inside.tracks]: ["Tracks", "It stands where it stands until they are mended."],
  [Inside.gears]: ["Gearbox and brakes", "Braking one track is what turns the tank."],
  [Inside.fuel]: ["Fuel", "Enough for a day, behind a wall of its own."],
  [Inside.cooling]: ["Radiators and fans", "They blow the heat out over the back."],
  [Inside.radio]: ["Radio", "Its aerial stands on the turret."],
  [Inside.controls]: ["Controls", "Levers, pedals and dials of the driver, and the batteries."],
};

/** What makes a car drive, and nothing that would keep a bullet out. */
const CAR_STORIES: Stories = {
  [Inside.engine]: ["Engine", "Small, thirsty for air, and in front of everything else."],
  [Inside.gun]: ["Gun", "Its recoil loads the next round, for as long as there is a belt."],
  [Inside.ammunition]: ["Ammunition", "Belts, boxes and drums, all within reach of the gunner."],
  [Inside.gears]: ["Gearbox and axles", "One shaft to each axle that drives, with a brake at every wheel."],
  [Inside.tracks]: ["Wheels", "Air in rubber. Mud holds them, and so does rubble."],
  [Inside.spring]: ["Springs", "They keep both of them in their seats."],
  [Inside.frame]: ["Frame", "Steel pipes that carry the tub as well."],
  [Inside.fuel]: ["Fuel", "Nothing but tin around it."],
  [Inside.cooling]: ["Radiator", "Water runs through it, and the fan pulls the air."],
  [Inside.controls]: ["Controls", "The wheel, the pedals, the dials and the battery."],
};

/** Most are long and thin, and may come close. */
const WEAPON_ROOM = 1;
const WEAPON_STORIES: Stories = {
  [Inside.ammunition]: ["Ammunition", "All that it holds, with the next one already in place."],
  [Inside.barrel]: ["Barrel", "Grooves make a bullet spin, so that it flies straight. Shot needs none."],
  [Inside.bolt]: ["Bolt", "Shuts the barrel, and pulls out what is left of the last shot."],
  [Inside.spring]: ["Springs", "They push back whatever the shot has thrown out of its place."],
  [Inside.trigger]: ["Trigger", "It pulls away a catch, and the rest happens by itself."],
  [Inside.gas]: ["Gas", "Burning powder that pushes something other than the bullet."],
  [Inside.controls]: ["Battery and wires", "A spark sends the rocket off, so there is no bolt."],
};

const PLANE_STORIES: Stories = {
  [Inside.engine]: ["Engine", "The heaviest thing on board. All the rest is built around it."],
  [Inside.crew]: ["Crew", "Whoever flies it, and in a dive bomber the one who looks back."],
  [Inside.gun]: ["Guns", "They fire where the nose points, so aim with the whole aircraft."],
  [Inside.ammunition]: ["Ammunition", "Folded belts beside the guns, enough for a few long bursts."],
  [Inside.fuel]: ["Fuel", "It only lasts for so long in the air, and full throttle burns it."],
  [Inside.cooling]: ["Radiators", "Water and oil get rid of their heat in the wind."],
  [Inside.controls]: ["Controls", "The stick, the pedals, and the wires to the tail and the wings."],
  [Inside.gears]: ["Landing gear", "Wheels and legs, folded away into the wings."],
  [Inside.radio]: ["Radio and oxygen", "One to talk to the others, and one to breathe high up."],
  [Inside.frame]: ["Skeleton", "Two beams in each wing, and hoops under a skin as thin as a coin."],
};

/** What there is to see inside something. Null for whatever has no inside worth it. */
export function xrayed(exhibit: Exhibit): Xray | null {
  const known = KNOWN.get(exhibit);
  const found = known === undefined ? examined(exhibit) : known;
  KNOWN.set(exhibit, found);
  return found;
}

/** The stage asks again for every frame. */
const KNOWN = new WeakMap<Exhibit, Xray | null>();

function examined(exhibit: Exhibit): Xray | null {
  switch (exhibit.type) {
    case ExhibitType.tank:
      return tankXray(exhibit);
    case ExhibitType.plane:
      return xrayOf(null, PLANE_STORIES, OPEN_PLANE_FRAMING, () => openedPlane(exhibit));
    case ExhibitType.weapon: {
      const build = openedWeapon(exhibit.weapon);
      const framing = framingOf(WEAPON_MODELS[exhibit.weapon], WEAPON_ROOM);
      return build === null ? null : xrayOf(null, WEAPON_STORIES, framing, build);
    }
    case ExhibitType.gun:
    case ExhibitType.equipment:
    case ExhibitType.soldier:
    case ExhibitType.zombie:
      return null;
  }
}

function tankXray(type: TankType): Xray {
  const build = (): Opened => openedTank(type);
  if (!tankTraits(type).isSoft) {
    return xrayOf(platesOf(type), TANK_STORIES, OPEN_TANK_FRAMING, build);
  }
  const framing = type.make === Team.comintern ? OPEN_LORRY_FRAMING : OPEN_CAR_FRAMING;
  return xrayOf(null, CAR_STORIES, framing, build);
}

function xrayOf(plates: Xray["plates"], stories: Stories, framing: Framing, build: () => Opened): Xray {
  let opened: Opened | null = null;
  let told: InsideStory[] | null = null;
  const open = (): Opened => {
    opened ??= build();
    return opened;
  };
  // Only what is really in there has something to tell.
  const tell = (): InsideStory[] => {
    const found = new Set(open().insides.map(({ inside }) => inside));
    return Object.values(Inside).flatMap((inside) => {
      const story = stories[inside];
      return story === undefined || !found.has(inside)
        ? []
        : [{ inside, name: story[0], text: story[1], color: INSIDE_COLORS[inside] }];
    });
  };
  return {
    plates,
    framing,
    build: open,
    stories: () => {
      told ??= tell();
      return told;
    },
  };
}

function platesOf(type: TankType): Plate[] {
  const { health, armour, roof } = tankTraits(type);
  return PLATE_SIDES.map((side) => {
    const taken = side === TOP ? MEASURE.rear * roof : MEASURE[side] * armour[side];
    const hits = health / taken;
    const { color } = PLATE_COLORS.find((one) => hits >= one.hits) ?? PLATE_COLORS[2];
    return { side, name: PLATE_NAMES[side], hits: Math.ceil(hits), color };
  });
}

/** What the numbers of the plates count. */
export const XRAY_MEASURE = "Hits of the Sherman's 75 mm gun that each side stands";
