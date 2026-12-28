import { EngineKind } from "#/night/engines.ts";
import { StoreKind } from "#/night/stores.ts";

import type { EngineSite, StoreSite } from "../game-map.ts";
import { sitesFrom } from "../kit/night-sites.ts";
import { Heading } from "../layout.ts";
import { GATE_WARD, MIDDLE_WARD, UPPER_WARD } from "./castle.ts";

const { north, east, south, west } = Heading;
const gate = sitesFrom(GATE_WARD);
const middle = sitesFrom(MIDDLE_WARD);
const upper = sitesFrom(UPPER_WARD);

/** What each ward sells. The higher it lies, the more it takes to get there, and the more it has. */
export const STORES: readonly StoreSite[] = [
  // In the gate ward.
  gate.store(StoreKind.ammunition, [38, 80], east),
  gate.store(StoreKind.guns, [58, 80], west),
  gate.store(StoreKind.mason, [22, 67.5], south),
  // In the kitchen court.
  middle.store(StoreKind.rations, [27, 47.8], south),
  middle.store(StoreKind.ammunition, [32.6, 50], west),
  middle.store(StoreKind.blades, [6, 40], east),
  middle.store(StoreKind.crate, [4, 52.5], east),
  // In the great hall.
  middle.store(StoreKind.armourer, [54, 61.5], north),
  middle.store(StoreKind.ammunition, [37, 53], east),
  // In the armoury court.
  middle.store(StoreKind.quartermaster, [82, 45], west),
  middle.store(StoreKind.ammunition, [86, 53.5], south),
  middle.store(StoreKind.guns, [64, 55], east),
  middle.store(StoreKind.crate, [92, 62], north),
  // In the garden of the chapel.
  upper.store(StoreKind.rations, [30, 16], south),
  upper.store(StoreKind.ammunition, [9, 30], north),
  upper.store(StoreKind.crate, [42, 30], north),
  // Around the keep.
  upper.store(StoreKind.inventor, [70, 14.5], north),
  upper.store(StoreKind.telephone, [87, 9], south),
  upper.store(StoreKind.ammunition, [54, 30], north),
  upper.store(StoreKind.crate, [91, 25], west),
];

/** Every way that people have to hold has a trap in it. */
export const ENGINES: readonly EngineSite[] = [
  // In the gate ward.
  gate.engine({
    kind: EngineKind.burner,
    name: "Main gate burner",
    at: [43.6, 89.8],
    yaw: north,
    reach: [
      [45, 90],
      [51, 91.2],
    ],
  }),
  gate.engine({ kind: EngineKind.cannon, name: "Main gate cannon", at: [48, 81.5], yaw: south }),
  gate.engine({ kind: EngineKind.well, name: "Castle well", at: [34, 77], yaw: south }),
  gate.engine({ kind: EngineKind.gunner, name: "Gate ward gunner", at: [62, 81], yaw: south }),
  gate.engine({
    kind: EngineKind.fence,
    name: "Armoury ramp wires",
    at: [74, 72],
    yaw: south,
    reach: [
      [76, 71],
      [82, 72.2],
    ],
  }),
  // In the kitchen court.
  middle.engine({
    kind: EngineKind.saw,
    name: "Kitchen gate saws",
    at: [12, 61.6],
    yaw: north,
    reach: [
      [14, 61.4],
      [18, 62.6],
    ],
  }),
  middle.engine({ kind: EngineKind.gunner, name: "Kitchen gunner", at: [20.5, 50], yaw: south }),
  // In the great hall.
  middle.engine({ kind: EngineKind.generator, name: "Generator", at: [47.5, 35.5], yaw: south }),
  middle.engine({
    kind: EngineKind.fence,
    name: "Hall door wires",
    at: [37, 61.6],
    yaw: north,
    reach: [
      [36, 56],
      [37.2, 60],
    ],
  }),
  middle.engine({
    kind: EngineKind.saw,
    name: "Knights' door saws",
    at: [59.4, 48.4],
    yaw: west,
    reach: [
      [58.8, 50],
      [60, 54],
    ],
  }),
  // In the armoury court.
  middle.engine({ kind: EngineKind.cannon, name: "Armoury cannon", at: [79, 47], yaw: south }),
  middle.engine({ kind: EngineKind.well, name: "Armoury pump", at: [92, 57], yaw: west }),
  // In the garden of the chapel.
  upper.engine({ kind: EngineKind.organ, name: "Chapel organ", at: [22.5, 9.5], yaw: west }),
  upper.engine({ kind: EngineKind.bell, name: "Chapel bell", at: [4, 15.5], yaw: south }),
  upper.engine({ kind: EngineKind.gunner, name: "Garden gunner", at: [26, 22], yaw: south }),
  upper.engine({
    kind: EngineKind.burner,
    name: "Chapel gate burner",
    at: [12, 29],
    yaw: north,
    reach: [
      [14, 29.4],
      [18, 30.6],
    ],
  }),
  // Around the keep.
  upper.engine({
    kind: EngineKind.fence,
    name: "Cloister wires",
    at: [50.4, 14.6],
    yaw: east,
    reach: [
      [49.8, 17],
      [51, 21],
    ],
  }),
  upper.engine({
    kind: EngineKind.saw,
    name: "Keep gate saws",
    at: [75, 30],
    yaw: north,
    reach: [
      [77, 29.4],
      [81, 30.6],
    ],
  }),
  upper.engine({ kind: EngineKind.well, name: "Keep well", at: [56, 11], yaw: south }),
  upper.engine({ kind: EngineKind.gunner, name: "Keep roof gunner", at: [75.5, 13], up: 24, yaw: south }),
  upper.engine({ kind: EngineKind.cart, name: "Chute to the gate", at: [58, 24], yaw: north, exit: [48, -9.8, 76] }),
];
