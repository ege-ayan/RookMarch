import { Team } from "@rookmarch/shared/team";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";

import { DAUNTLESS, STUKA } from "./dive-bombers.ts";
import { MESSERSCHMITT, MUSTANG } from "./fighters.ts";
import { FOCKE_WULF, LIGHTNING } from "./interceptors.ts";
import type { PlaneModel } from "./plane-parts.ts";

export const PLANE_MODELS: Readonly<Record<PlaneKind, Readonly<Record<Team, PlaneModel>>>> = {
  [PlaneKind.fighter]: { [Team.allies]: MUSTANG, [Team.axis]: MESSERSCHMITT },
  [PlaneKind.interceptor]: { [Team.allies]: LIGHTNING, [Team.axis]: FOCKE_WULF },
  [PlaneKind.diveBomber]: { [Team.allies]: DAUNTLESS, [Team.axis]: STUKA },
};
