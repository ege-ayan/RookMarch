import { EngineKind } from "#/night/engines.ts";
import { StoreKind } from "#/night/stores.ts";

import type { EngineSite, StoreSite } from "../game-map.ts";
import { sitesFrom } from "../kit/night-sites.ts";
import { Heading } from "../layout.ts";
import { CHANDELIER } from "./ballroom.ts";
import { CELLAR, GROUND, STOREY, UPPER } from "./plan.ts";

const { north, east, south, west } = Heading;
const cellar = sitesFrom(CELLAR);
const ground = sitesFrom(GROUND);
const upper = sitesFrom(UPPER);

/** What each part of the house sells. Whoever goes further finds stranger things. */
export const STORES: readonly StoreSite[] = [
  // The lobby and its gallery.
  ground.store(StoreKind.ammunition, [22.8, 29.5], east),
  ground.store(StoreKind.guns, [41.2, 35.2], west),
  ground.store(StoreKind.telephone, [22.8, 41], east),
  upper.store(StoreKind.blades, [22.8, 32], east),
  upper.store(StoreKind.crate, [41.2, 34], west),
  // The bar and the card room.
  ground.store(StoreKind.bar, [57.3, 38.5], west),
  ground.store(StoreKind.ammunition, [45, 39], east),
  ground.store(StoreKind.crate, [60.8, 28.5], west),
  // The ballroom.
  ground.store(StoreKind.quartermaster, [19.2, 39.5], west),
  ground.store(StoreKind.ammunition, [3, 27.5], east),
  ground.store(StoreKind.crate, [4.5, 42.5], north),
  // The luggage room.
  ground.store(StoreKind.mason, [12.5, 6.2], south),
  ground.store(StoreKind.ammunition, [19.2, 4], west),
  // The winter garden.
  ground.store(StoreKind.guns, [23, 20], north),
  ground.store(StoreKind.ammunition, [41, 18.5], west),
  ground.store(StoreKind.crate, [30, 3], south),
  // The kitchen.
  ground.store(StoreKind.blades, [51, 3], south),
  ground.store(StoreKind.ammunition, [46.5, 21], north),
  // The forecourt.
  ground.store(StoreKind.ammunition, [38, 47], south),
  ground.store(StoreKind.crate, [15, 47], south),
  // The Office of Night Work.
  cellar.store(StoreKind.polisher, [32, 3.2], south),
  cellar.store(StoreKind.ammunition, [41, 9], west),
  cellar.store(StoreKind.inventor, [23, 13], east),
  // The rooms.
  upper.store(StoreKind.bar, [59.5, 36.2], north),
  upper.store(StoreKind.inventor, [58.6, 15.5], west),
  upper.store(StoreKind.ammunition, [44.8, 11], east),
  upper.store(StoreKind.crate, [53.5, 43], north),
];

export const ENGINES: readonly EngineSite[] = [
  cellar.engine({ kind: EngineKind.generator, name: "Generator", at: [40, 36.5], yaw: west }),
  ground.engine({ kind: EngineKind.bell, name: "Reception bell", at: [27, 41.5], yaw: east }),
  ground.engine({
    kind: EngineKind.fence,
    name: "Bar door wires",
    at: [45, 36],
    yaw: east,
    reach: [
      [44.2, 37],
      [45.4, 41],
    ],
  }),
  ground.engine({
    kind: EngineKind.chandelier,
    name: "Chandelier",
    at: [19.2, 32],
    yaw: west,
    reach: [CHANDELIER.from, CHANDELIER.to],
  }),
  ground.engine({ kind: EngineKind.organ, name: "Dance organ", at: [7, 15.2], yaw: south, up: 2 }),
  ground.engine({
    kind: EngineKind.fence,
    name: "Ballroom wires",
    at: [19.2, 37.5],
    yaw: west,
    reach: [
      [18.6, 33],
      [19.8, 37],
    ],
  }),
  ground.engine({
    kind: EngineKind.burner,
    name: "Oven doors",
    at: [49, 21],
    yaw: north,
    reach: [
      [50, 20.4],
      [54, 21.6],
    ],
  }),
  ground.engine({ kind: EngineKind.lift, name: "Dumb waiter", at: [58.5, 21], yaw: north, exit: [55, STOREY, 35] }),
  ground.engine({ kind: EngineKind.well, name: "Winter garden pump", at: [36, 14.5], yaw: west }),
  ground.engine({ kind: EngineKind.gunner, name: "Winter garden gunner", at: [28, 11], yaw: east }),
  ground.engine({ kind: EngineKind.gunner, name: "Forecourt gunner", at: [32, 56], yaw: south }),
  ground.engine({ kind: EngineKind.well, name: "Yard pump", at: [47, 48.5], yaw: south }),
  upper.engine({ kind: EngineKind.gunner, name: "Gallery gunner", at: [34, 25], yaw: south }),
  upper.engine({
    kind: EngineKind.fence,
    name: "Corridor wires",
    at: [44.8, 23],
    yaw: east,
    reach: [
      [44, 20.4],
      [47, 21.6],
    ],
  }),
];
