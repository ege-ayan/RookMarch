import type { Position } from "./collision.ts";

const TURN = Math.PI * 2;

/** The same direction as an angle from -pi to pi. */
export function wrapped(radians: number): number {
  return radians - Math.round(radians / TURN) * TURN;
}

/** Radians to turn from one direction to another, the short way round. */
export function shortestTurn(from: number, to: number): number {
  return wrapped(to - from);
}

/** One metre the way that someone looks. */
export function directionOf(yaw: number, pitch: number): Position {
  return [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
}

/** Which way someone looks to see along a direction of any length. */
export function lookAlong([x, y, z]: Position): { yaw: number; pitch: number } {
  return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) };
}
