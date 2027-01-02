import type { Position } from "@rookmarch/shared/movement/collision";
import type { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

/** What is left of one of the dead. */
export type Body = { hasHead: boolean; hasLeftArm: boolean; hasRightArm: boolean; hasLegs: boolean };

/** How one of the dead stands or lies. */
export type Stance = {
  feet: Position;
  yaw: number;
  kind: ZombieKind;
  action: ZombieAction;
  /** How long it has been busy with that, in seconds. */
  age: number;
  /** In radians. Goes on with every step. */
  stride: number;
  /** 0 is standing and 1 is as fast as it goes. */
  effort: number;
  /** 0 is up, 1 is on its back and -1 on its face. */
  fall: number;
  /** From 0 to 1. Makes each a little different. */
  luck: number;
};

/** One of the dead, whether it is up or lies still. */
export type ShownZombie = { stance: Stance; body: Body; hasHelmet: boolean; isBurning: boolean };

/** Something that has come off and flies about. */
export type ShownPiece = {
  part: "head" | "helmet" | "arm" | "thigh" | "shin";
  /** Of whom it is. */
  kind: ZombieKind;
  place: Position;
  turn: Position;
  luck: number;
  /** Next to the same part of a soldier. */
  size: number;
};
