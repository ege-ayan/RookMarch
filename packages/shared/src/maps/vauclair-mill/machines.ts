import { EngineKind } from "#/night/engines.ts";
import { StoreKind } from "#/night/stores.ts";

import type { EngineSite, StoreSite } from "../game-map.ts";
import { sitesFrom } from "../kit/night-sites.ts";
import { Heading } from "../layout.ts";
import { ORIGIN } from "./village.ts";

const { north, east, south, west } = Heading;
const { store, engine } = sitesFrom(ORIGIN);

/** What each quarter sells. The best is behind the doors that cost the most. */
export const STORES: readonly StoreSite[] = [
  // On the farm.
  store(StoreKind.ammunition, [21, 75], east),
  store(StoreKind.guns, [66, 87], south),
  store(StoreKind.mason, [31, 70.6], south),
  // In the street.
  store(StoreKind.rations, [19, 60.5], east),
  store(StoreKind.ammunition, [42, 67], north),
  store(StoreKind.crate, [43.5, 60], west),
  // In the workshop.
  store(StoreKind.armourer, [57.5, 63], east),
  store(StoreKind.ammunition, [80, 66.5], south),
  store(StoreKind.blades, [52, 60.5], east),
  store(StoreKind.quartermaster, [80.5, 61.5], west),
  store(StoreKind.inventor, [68, 50.5], west),
  // In the churchyard.
  store(StoreKind.rations, [31, 15.5], south),
  store(StoreKind.ammunition, [40, 32], north),
  store(StoreKind.crate, [45, 20], west),
  // On the hill.
  store(StoreKind.guns, [57, 31.5], north),
  store(StoreKind.ammunition, [84, 27], west),
  store(StoreKind.telephone, [88.5, 28.6], north),
  store(StoreKind.crate, [70, 28], north),
];

/** Traps lie on the side of a gate that people have to hold once it is open. */
export const ENGINES: readonly EngineSite[] = [
  // On the farm.
  engine({ kind: EngineKind.well, name: "Farm well", at: [41, 80.2], yaw: south }),
  engine({ kind: EngineKind.cannon, name: "Gateway cannon", at: [27, 88], yaw: south }),
  engine({
    kind: EngineKind.burner,
    name: "Gateway burner",
    at: [25.4, 92.8],
    yaw: north,
    reach: [
      [27, 93.4],
      [33, 94.6],
    ],
  }),
  engine({ kind: EngineKind.gunner, name: "Paddock gunner", at: [55, 83], yaw: south }),
  // In the street.
  engine({
    kind: EngineKind.fence,
    name: "Street gate wires",
    at: [17.8, 66.6],
    yaw: north,
    reach: [
      [20, 66.2],
      [24, 67.4],
    ],
  }),
  engine({ kind: EngineKind.organ, name: "Street organ", at: [35.5, 57], yaw: south }),
  // In the workshop.
  engine({ kind: EngineKind.generator, name: "Generator", at: [73.5, 56], yaw: west }),
  engine({
    kind: EngineKind.saw,
    name: "Mill gate saws",
    at: [49, 52.6],
    yaw: east,
    reach: [
      [47.8, 54],
      [49, 58],
    ],
  }),
  engine({
    kind: EngineKind.fence,
    name: "Yard gate wires",
    at: [77, 66.6],
    yaw: north,
    reach: [
      [71, 66.2],
      [75, 67.4],
    ],
  }),
  engine({ kind: EngineKind.well, name: "Mill pump", at: [60, 37.5], yaw: south }),
  // In the churchyard.
  engine({
    kind: EngineKind.burner,
    name: "Churchyard burner",
    at: [27, 31.4],
    yaw: north,
    reach: [
      [29, 31.2],
      [33, 32.4],
    ],
  }),
  engine({
    kind: EngineKind.saw,
    name: "Orchard gate saws",
    at: [47.6, 27.6],
    yaw: west,
    reach: [
      [48, 22],
      [49.2, 26],
    ],
  }),
  engine({ kind: EngineKind.bell, name: "Churchyard bell", at: [36.5, 27], yaw: south }),
  engine({ kind: EngineKind.gunner, name: "Churchyard gunner", at: [46.5, 14], yaw: west }),
  // On the hill.
  engine({ kind: EngineKind.gunner, name: "Hilltop gunner", at: [68, 17], yaw: south }),
  engine({ kind: EngineKind.cart, name: "Cart to the farm", at: [91, 15.5], yaw: west, exit: [51, 0.2, 84] }),
];
