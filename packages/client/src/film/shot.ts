import type { Position } from "@rookmarch/shared/movement/collision";
import type { ZombiePose } from "@rookmarch/shared/protocol/night-messages";

import type { Track } from "../audio/tracks.ts";
import type { Hearing } from "../play/spectacle.ts";
import type { Burst } from "../scene/effects/effects-view.ts";
import type { Light } from "../scene/night/night-light.ts";
import type { Viewpoint } from "../scene/world-view.ts";
import type { Role } from "./figure-models.ts";
import type { Pose } from "./figure-pose.ts";
import type { ShownProp, WornProp } from "./film-view.ts";

/** Whoever says something without being seen, or without being alive. */
export const OffStage = { frontDesk: "frontDesk", dead: "dead" } as const;
export type OffStage = (typeof OffStage)[keyof typeof OffStage];
export type Speaker = Role | OffStage;

/** One line of somebody. Seconds count from the start of its shot, as everywhere in a shot. */
export type Speech = {
  at: number;
  seconds: number;
  who: Speaker;
  text: string;
  /** Comes out of a telephone. */
  isOnTelephone?: boolean;
  /** Nobody hears it: the subtitle is all there is. */
  isSilent?: boolean;
};

/** Somebody in a picture. What they do with their eyes, mouths and lungs comes by itself. */
export type Player = {
  role: Role;
  place: Position;
  yaw: number;
  size?: number;
  pose: Pose;
  looksAt?: Position;
  wears?: readonly WornProp[];
};

export type Picture = {
  view: Viewpoint;
  cast?: readonly Player[];
  props?: readonly ShownProp[];
  dead?: readonly ZombiePose[];
  /** Besides the lamps of the house. */
  lights?: readonly Light[];
  /** No lamp burns. */
  isDark?: boolean;
};

export const TitleKind = {
  /** White on black, in the middle. */
  card: "card",
  /** Where and when. */
  place: "place",
  /** Who somebody is. The first line is the name. */
  person: "person",
  /** What is written on something. */
  label: "label",
  /** The name of it all. */
  name: "name",
} as const;
export type TitleKind = (typeof TitleKind)[keyof typeof TitleKind];
export type Title = { at: number; until: number; kind: TitleKind; lines: readonly string[] };

/** Something that happens once. */
export type Cue = { at: number; does: (hearing: Hearing & { burst: (burst: Burst) => void }) => void };
export type Score = { track: Track; loudness: number; from?: number } | null;

export type Shot = {
  seconds: number;
  /** Nothing but black if there is none. */
  picture?: (seconds: number) => Picture;
  speeches?: readonly Speech[];
  titles?: readonly Title[];
  cues?: readonly Cue[];
  /** The music from here on. Left out, it goes on as before. */
  score?: Score;
  /** From here on the door behind the table is one that can turn, and not part of the house. */
  opensDoor?: boolean;
};
