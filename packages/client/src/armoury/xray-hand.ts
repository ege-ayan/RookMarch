import type { HitBox } from "@rookmarch/shared/combat/boxes";
import type { ArmourSide } from "@rookmarch/shared/vehicles/armour";
import { tankBuild } from "@rookmarch/shared/vehicles/tank-builds";
import { organsOf } from "@rookmarch/shared/vehicles/tank-insides";
import type { TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import { BoxGeometry, Color, DoubleSide, Group, MeshBasicMaterial } from "three";

import { GlassTank, organMesh } from "../scene/tanks/glass-tank.ts";
import { type StageHand, TANK_FRAMING } from "./stage-hands.ts";
import { INSIDES, platesOf } from "./xray.ts";

const GLASS = new Color("#b9d6c2");
/** How thick the coloured plates are, in metres, and how much of what is behind them they hide. */
const PLATE = { metres: 0.03, opacity: 0.3 } as const;

/** Shows the armour of a tank by how weak it is, and what is behind it. */
export function xrayHand(): StageHand<TankType> {
  const group = new Group();
  const cube = new BoxGeometry(1, 1, 1);
  const glass = new GlassTank(GLASS);
  const materials = new Map<string, MeshBasicMaterial>();
  const built = new Map<string, Group>();
  const paint = (color: string, isPlate: boolean): MeshBasicMaterial => {
    const name = `${color} ${isPlate}`;
    const look = isPlate ? { transparent: true, opacity: PLATE.opacity, depthWrite: false, side: DoubleSide } : {};
    const material = materials.get(name) ?? new MeshBasicMaterial({ color, ...look });
    materials.set(name, material);
    return material;
  };
  const build = (type: TankType): Group => {
    const tank = new Group();
    const pose = { tank: type, turretYaw: 0 };
    tank.add(...glass.build(type, 0));
    for (const organ of organsOf(type)) {
      const inside = INSIDES.find(({ organs }) => organs.includes(organ.organ));
      tank.add(organMesh(pose, organ, cube, paint(inside?.color ?? "#ffffff", false)));
    }
    const { hull, turret } = tankBuild(type);
    const plates = platesOf(type);
    for (const [box, isInTurret] of [[hull, false] as const, [turret, true] as const]) {
      for (const { side, plate } of platesAround(box)) {
        const color = plates.find((one) => one.side === side)?.color ?? "#ffffff";
        tank.add(organMesh(pose, { box: plate, isInTurret }, cube, paint(color, true)));
      }
    }
    group.add(tank);
    return tank;
  };
  return {
    group,
    show: (type) => {
      const name = `${type.kind} ${type.make}`;
      const shown = built.get(name) ?? build(type);
      built.set(name, shown);
      for (const tank of built.values()) {
        tank.visible = tank === shown;
      }
      return TANK_FRAMING;
    },
    dispose: () => {
      glass.dispose();
      cube.dispose();
      for (const material of materials.values()) {
        material.dispose();
      }
    },
  };
}

function platesAround({ from: [left, low, front], to: [right, high, back] }: HitBox): {
  side: ArmourSide;
  plate: HitBox;
}[] {
  const thick = PLATE.metres;
  return [
    { side: "front", plate: { from: [left, low, front - thick], to: [right, high, front] } },
    { side: "rear", plate: { from: [left, low, back], to: [right, high, back + thick] } },
    { side: "side", plate: { from: [left - thick, low, front], to: [left, high, back] } },
    { side: "side", plate: { from: [right, low, front], to: [right + thick, high, back] } },
    { side: "top", plate: { from: [left, high, front], to: [right, high + thick, back] } },
  ];
}
