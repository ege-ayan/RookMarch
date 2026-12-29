import type { TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import { type Color, type Group, type Material, type Matrix4, Object3D } from "three";

import { Fleet, type FleetPart, type Model } from "../solid/fleet.ts";
import { axlesOf, isTracked, linkOf, type WheelPart, wheelsOf } from "./running-gear.ts";
import type { Suspension } from "./suspension.ts";
import { eachTank } from "./tank-models.ts";
import { TANK_VOXEL_METRES, type TankModel } from "./tank-parts.ts";
import { TrackPath } from "./track-path.ts";

type GearPart = WheelPart | "link";

/** Further away than this nobody sees that a track is made of links, in metres. */
const LINK_METRES = 110;

/** For eight tanks of one model, which no map has, with the most of each part that any of them has. */
const PARTS: readonly FleetPart<GearPart>[] = [
  { part: "roadWheel", capacity: 128 },
  { part: "driveWheel", capacity: 16 },
  { part: "endWheel", capacity: 16 },
  { part: "roller", capacity: 80 },
  { part: "link", capacity: 1024 },
];
const SIDES = [-1, 1] as const;

/** All that turns in the running gear of tanks: wheels, and the links of tracks. */
export class GearView {
  readonly #fleet: Fleet<GearPart>;
  readonly #tank = new Object3D();
  readonly #part = new Object3D();
  readonly #ways = eachTank(({ gear }) => ({
    axles: axlesOf(gear),
    path: isTracked(gear) ? new TrackPath(gear) : null,
  }));

  constructor(material: Material) {
    const partsOf = ({ gear }: TankModel): Model<GearPart> => ({
      ...wheelsOf(gear),
      link: isTracked(gear) ? [linkOf(gear)] : [],
    });
    this.#fleet = new Fleet(eachTank(partsOf), PARTS, material);
    this.#tank.matrixAutoUpdate = false;
    this.#tank.add(this.#part);
  }

  get group(): Group {
    return this.#fleet.group;
  }

  clear(): void {
    this.#fleet.clear();
  }

  /** `at` is where the tank stands on its tracks, in its voxels, and `metres` how far away that is. */
  add(
    tank: TankType,
    { at, metres }: { at: Matrix4; metres: number },
    rolled: Suspension["rolled"],
    tint: Color,
  ): void {
    const { axles, path } = this.#ways[tank.kind][tank.make];
    this.#tank.matrix.copy(at);
    this.#tank.matrixWorld.copy(at);
    const voxelsOn = (side: number): number => (side < 0 ? rolled.left : rolled.right) / TANK_VOXEL_METRES;
    for (const { part, side, at: axle, radius } of axles) {
      this.#part.position.set(axle[0] * side, axle[1], axle[2]);
      // The left ones are the right ones turned around, so they roll the other way.
      this.#part.rotation.set(0, side < 0 ? Math.PI : 0, 0);
      this.#part.rotateX((-voxelsOn(side) / radius) * side);
      this.#put(tank, part, tint);
    }
    if (path !== null && metres < LINK_METRES) {
      this.#addLinks(tank, path, voxelsOn, tint);
    }
  }

  #addLinks(tank: TankType, path: TrackPath, voxelsOn: (side: number) => number, tint: Color): void {
    for (const side of SIDES) {
      const voxels = voxelsOn(side);
      for (let link = 0; link < path.links; link += 1) {
        const { y, z, lean } = path.at(link, voxels);
        this.#part.position.set(0, y, z);
        this.#part.rotation.set(lean + Math.PI, side < 0 ? Math.PI : 0, 0, "XYZ");
        this.#put(tank, "link", tint);
      }
    }
  }

  commit(): void {
    this.#fleet.commit();
  }

  dispose(): void {
    this.#fleet.dispose();
  }

  #put(tank: TankType, part: GearPart, tint: Color): void {
    this.#part.updateMatrix();
    this.#part.matrixWorld.multiplyMatrices(this.#tank.matrixWorld, this.#part.matrix);
    this.#fleet.add(tank, part, this.#part.matrixWorld, tint);
  }
}
