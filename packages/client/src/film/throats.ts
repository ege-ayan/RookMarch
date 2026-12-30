import type { Throat } from "../audio/mumble.ts";
import { Role } from "./figure-models.ts";
import { OffStage, type Speaker } from "./shot.ts";

type Voice = { name: string; color: string; throat: Throat };

const driver: Voice = {
  name: "Driver",
  color: "#c9c2a4",
  throat: { pitch: 128, melody: 0.7, size: 1.02, breath: 0.12, volume: 0.5 },
};
const porter: Voice = {
  name: "Night porter",
  color: "#d98a94",
  throat: { pitch: 118, melody: 0.55, size: 1.08, breath: 0.5, volume: 0.5 },
};

/** Who is who in the subtitles, and what they sound like. */
export const VOICES: Readonly<Record<Speaker, Voice>> = {
  [Role.harlan]: {
    name: "Harlan",
    color: "#a9c46c",
    throat: { pitch: 92, melody: 0.8, size: 0.94, breath: 0.16, volume: 0.6 },
  },
  [Role.thistlewood]: {
    name: "Thistlewood",
    color: "#e2c07a",
    throat: { pitch: 142, melody: 1.35, size: 1.06, breath: 0.08, volume: 0.5 },
  },
  [Role.volkonin]: {
    name: "Volkonin",
    color: "#f0a04a",
    throat: { pitch: 68, melody: 0.5, size: 0.86, breath: 0.22, volume: 0.75 },
  },
  [Role.hohenlaun]: {
    name: "Hohenlaun",
    color: "#e58f6b",
    throat: { pitch: 164, melody: 0.9, size: 1.12, breath: 0.2, volume: 0.45 },
  },
  [Role.porter]: porter,
  [Role.driverOne]: driver,
  [Role.driverTwo]: driver,
  [Role.driverThree]: driver,
  [Role.driverFour]: driver,
  [OffStage.frontDesk]: { ...porter, name: "Front desk" },
  [OffStage.dead]: { ...porter, name: "Drawer 6", color: "#9fb58a" },
};
