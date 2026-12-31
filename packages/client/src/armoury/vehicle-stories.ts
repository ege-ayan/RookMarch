import { Team } from "@rookmarch/shared/team";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";

import type { Story } from "./stories.ts";

type Stories<Kind extends number> = Readonly<Record<Kind, Readonly<Record<Team, Story>>>>;

const TANK_STORIES: Stories<TankKind> = {
  [TankKind.medium]: {
    [Team.allies]: {
      role: "Medium tank",
      text: "Its turret is the quickest and its gun is loaded first, but the shell is weak against thick plates. Get around the side, and shoot twice before they shoot once.",
    },
    [Team.axis]: {
      role: "Medium tank",
      text: "A long gun that beats any other medium tank from afar, behind a front of good steel. Its turret crawls and its sides are thin, so let them come to you.",
    },
    [Team.comintern]: {
      role: "Medium tank",
      text: "The fastest of all, and every plate leans, so that shells glance off its sides. Its gun hardly looks down and loads slowly: never stop on top of a hill.",
    },
  },
  [TankKind.heavy]: {
    [Team.allies]: {
      role: "Heavy tank",
      text: "The nimblest of the heavy tanks: it keeps up with the attack, aims quickly and loads soonest. It holds out for less than the other two, so do not stand and trade shots.",
    },
    [Team.axis]: {
      role: "Heavy tank",
      text: "The thickest armour and the most exact gun on the field. It is also the slowest tank in every way, and its turret takes forever. Show them your front, and never be alone.",
    },
    [Team.comintern]: {
      role: "Heavy tank",
      text: "Its shell of 122 millimetres takes a tank and the house behind it. Then it takes nearly ten seconds to load the next one, so make sure that you hit.",
    },
  },
  [TankKind.flak]: {
    [Team.allies]: {
      role: "Anti-aircraft tank",
      text: "Four light cannons in the quickest turret of all, with walls and magazines to last. The one to take when aircraft come from everywhere.",
    },
    [Team.axis]: {
      role: "Anti-aircraft tank",
      text: "The densest fire on the ground for a few seconds, and then a long pause. Its turret has no roof, so a grenade is as bad as an aircraft.",
    },
    [Team.comintern]: {
      role: "Anti-aircraft tank",
      text: "One barrel of 37 millimetres that fires slowly and reaches furthest. Few hits bring anything down. It is small, fast, and made of tin.",
    },
  },
  [TankKind.car]: {
    [Team.allies]: {
      role: "Light car",
      text: "Four wheels, no doors, and a machine gun between the seats that turns all the way around. The fastest way to the other end of the map.",
    },
    [Team.axis]: {
      role: "Motorcycle and sidecar",
      text: "Three wheels for two people: one steers, the other fires out of the sidecar. The smallest target of all, and the quickest around a corner.",
    },
    [Team.comintern]: {
      role: "Gun lorry",
      text: "Four Maxim guns on the bed of a lorry. It is as large as a barn and burns like one, but nothing on foot and little in the air stays in front of it.",
    },
  },
};

const PLANE_STORIES: Stories<PlaneKind> = {
  [PlaneKind.fighter]: {
    [Team.allies]: {
      role: "Fighter",
      text: "Six machine guns, two bombs, and fuel for twice as long as anyone else. Fast in a dive and in a straight line. Do not turn with a Yak.",
    },
    [Team.axis]: {
      role: "Fighter",
      text: "Climbs like nothing else, and its cannon needs only a few hits. It carries one large bomb and very little fuel: strike while it lasts.",
    },
    [Team.comintern]: {
      role: "Fighter",
      text: "Light, and tighter in a turn than anything in the sky. It is slower and breaks sooner than the others, so drag them down low and around.",
    },
  },
  [PlaneKind.interceptor]: {
    [Team.allies]: {
      role: "Interceptor",
      text: "The fastest of all, with two engines, and all of its guns in the nose, so that nothing strays. Heavy in a turn: pass once, climb, and come back.",
    },
    [Team.axis]: {
      role: "Interceptor",
      text: "Four cannons end a fight in one burst, and nothing holds together better in a dive. It empties its magazines just as quickly.",
    },
    [Team.comintern]: {
      role: "Interceptor",
      text: "Two cannons over a mighty engine: it picks up speed quickest, and turns with the fighters. Slower than the others once they run.",
    },
  },
  [PlaneKind.diveBomber]: {
    [Team.allies]: {
      role: "Dive bomber",
      text: "Its heavy bomb is back in the rack before anyone else has one, and it turns well enough to live through a fight with a careless fighter.",
    },
    [Team.axis]: {
      role: "Dive bomber",
      text: "The largest bomb of the match, and a siren to announce it. Slow, with guns that hardly scratch paint. Dive steeply, let go late, and leave.",
    },
    [Team.comintern]: {
      role: "Attack aircraft",
      text: "A flying tub of armour that shrugs off what brings others down. Two long cannons and four small bombs for columns of tanks. It turns like a barn.",
    },
  },
};

export function vehicleStory(model: VehicleModel): Story {
  return model.type === VehicleKind.tank ? TANK_STORIES[model.kind][model.make] : PLANE_STORIES[model.kind][model.make];
}
