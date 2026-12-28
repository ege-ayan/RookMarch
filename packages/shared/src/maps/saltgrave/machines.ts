import { EngineKind } from "#/night/engines.ts";
import { StoreKind } from "#/night/stores.ts";

import type { EngineSite, StoreSite } from "../game-map.ts";
import { sitesFrom } from "../kit/night-sites.ts";
import { Heading } from "../layout.ts";
import { ORIGIN } from "./island.ts";

const { north, east, south, west } = Heading;
const { store, engine } = sitesFrom(ORIGIN);

export const STORES: readonly StoreSite[] = [
  // On the fish quay.
  store(StoreKind.ammunition, [38.5, 48], east),
  store(StoreKind.guns, [45, 48], west),
  store(StoreKind.mason, [63.5, 53], west),
  // In the cannery.
  store(StoreKind.ammunition, [24, 67], north),
  store(StoreKind.blades, [17, 48.5], east),
  store(StoreKind.armourer, [24, 50], south),
  store(StoreKind.crate, [30, 70], west),
  // In the hold of the freighter, for whoever wades out to it.
  store(StoreKind.crate, [-6, 43], north),
  store(StoreKind.ammunition, [-6, 35.5], south),
  // In the boatyard.
  store(StoreKind.quartermaster, [88, 47], west),
  store(StoreKind.ammunition, [70.5, 66], north),
  store(StoreKind.crate, [94, 58], west),
  // In the village.
  store(StoreKind.rations, [38, 19], south),
  store(StoreKind.ammunition, [54, 35.5], north),
  store(StoreKind.guns, [58, 16.8], south),
  store(StoreKind.crate, [7.5, 23], east),
  // On the rock.
  store(StoreKind.inventor, [78, 7], south),
  store(StoreKind.telephone, [94, 16], west),
  store(StoreKind.ammunition, [76, 33], north),
];

export const ENGINES: readonly EngineSite[] = [
  // On the fish quay.
  engine({
    kind: EngineKind.burner,
    name: "Slipway burner",
    at: [44.4, 68.2],
    yaw: north,
    reach: [
      [46, 67],
      [54, 68],
    ],
  }),
  engine({ kind: EngineKind.cannon, name: "Slipway cannon", at: [50, 63], yaw: south }),
  engine({ kind: EngineKind.well, name: "Quay pump", at: [60, 48], yaw: south }),
  engine({ kind: EngineKind.gunner, name: "Fish quay gunner", at: [40, 62], yaw: south }),
  // In the cannery.
  engine({ kind: EngineKind.generator, name: "Generator", at: [17.5, 66.5], yaw: north }),
  engine({
    kind: EngineKind.saw,
    name: "Cannery saws",
    at: [30.6, 54.6],
    yaw: west,
    reach: [
      [30.2, 56],
      [31.4, 60],
    ],
  }),
  engine({
    kind: EngineKind.fence,
    name: "Gangway wires",
    at: [7, 45.4],
    yaw: north,
    reach: [
      [5.8, 40],
      [7, 44],
    ],
  }),
  engine({ kind: EngineKind.gunner, name: "Cannery gunner", at: [17, 57], yaw: east }),
  // In the boatyard.
  engine({
    kind: EngineKind.fence,
    name: "Boatyard wires",
    at: [69.4, 54.6],
    yaw: east,
    reach: [
      [68.6, 56],
      [69.8, 60],
    ],
  }),
  engine({ kind: EngineKind.gunner, name: "Boatyard gunner", at: [80, 67], yaw: south }),
  engine({ kind: EngineKind.cannon, name: "Boatyard cannon", at: [86, 62], yaw: south }),
  // In the village.
  engine({
    kind: EngineKind.saw,
    name: "Market gate saws",
    at: [46.4, 34.2],
    yaw: north,
    reach: [
      [48, 35.8],
      [52, 37],
    ],
  }),
  engine({
    kind: EngineKind.burner,
    name: "Smokehouse burner",
    at: [12.4, 36],
    yaw: north,
    reach: [
      [14, 35.8],
      [18, 37],
    ],
  }),
  engine({ kind: EngineKind.organ, name: "Barrel organ", at: [44, 23.5], yaw: south }),
  engine({ kind: EngineKind.well, name: "Village well", at: [34, 27], yaw: south }),
  engine({ kind: EngineKind.gunner, name: "Village gunner", at: [62, 20], yaw: south }),
  // On the rock.
  engine({
    kind: EngineKind.fence,
    name: "Rock gate wires",
    at: [75, 16.2],
    yaw: east,
    reach: [
      [73.8, 18],
      [75, 22],
    ],
  }),
  engine({ kind: EngineKind.bell, name: "Fog bell", at: [92, 11], yaw: south }),
  engine({ kind: EngineKind.gunner, name: "Lighthouse gunner", at: [79, 30], yaw: south }),
  engine({ kind: EngineKind.cart, name: "Winch to the quay", at: [90, 32], yaw: north, exit: [52, 0.2, 58] }),
];
