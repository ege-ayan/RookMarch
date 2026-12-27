import { Team } from "@rookmarch/shared/team";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";

import { DAUNTLESS, IL_2, STUKA } from "./dive-bombers.ts";
import { MESSERSCHMITT, MUSTANG, YAK_9 } from "./fighters.ts";
import { FOCKE_WULF, LA_5, LIGHTNING } from "./interceptors.ts";
import type { PlaneModel } from "./plane-parts.ts";

export const PLANE_MODELS: Readonly<Record<PlaneKind, Readonly<Record<Team, PlaneModel>>>> = {
  [PlaneKind.fighter]: { [Team.allies]: MUSTANG, [Team.axis]: MESSERSCHMITT, [Team.comintern]: YAK_9 },
  [PlaneKind.interceptor]: { [Team.allies]: LIGHTNING, [Team.axis]: FOCKE_WULF, [Team.comintern]: LA_5 },
  [PlaneKind.diveBomber]: { [Team.allies]: DAUNTLESS, [Team.axis]: STUKA, [Team.comintern]: IL_2 },
};
