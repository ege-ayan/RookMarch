import { type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { Kit } from "@rookmarch/shared/combat/kits";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { Team } from "@rookmarch/shared/team";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";

/** What something is for, in a word or two, and what there is to know about it. */
export type Story = { role: string; text: string };

export const KIT_STORIES: Readonly<Record<Kit, Story>> = {
  [Kit.rifleman]: {
    role: "All-rounder",
    text: "A quick rifle, two grenades and a spade. At home in any fight that is neither in a cellar nor a kilometre away.",
  },
  [Kit.boltRifleman]: {
    role: "Marksman",
    text: "One hit in the chest is enough, but the next shot takes more than a second. For people who do not miss.",
  },
  [Kit.shockTrooper]: {
    role: "Assault",
    text: "A submachine gun for the rooms and smoke for the street in front of them. Deadly up close, wasteful further away.",
  },
  [Kit.shotgunner]: {
    role: "Room clearer",
    text: "Nine pellets a shot end any argument across a table. A knife ends the rest. Stay away from open fields.",
  },
  [Kit.support]: {
    role: "Machine gunner",
    text: "Holds a street from behind their own sandbags, and keeps friends in ammunition. Steady only on one knee.",
  },
  [Kit.antiTank]: {
    role: "Tank hunter",
    text: "Something large on the shoulder and a pistol for everything else. Aim for the rear, where the armour is thin.",
  },
  [Kit.sniper]: {
    role: "Sniper",
    text: "A telescope, one rifle and nothing else. Whoever you hold in your sights is marked for your team. Two per team.",
  },
};

export const WEAPON_STORIES: Readonly<Record<HandWeapon, Story>> = {
  [Weapon.garand]: {
    role: "Rifle",
    text: "Eight rounds as fast as you can pull the trigger. The quickest rifle that anybody is handed.",
  },
  [Weapon.gewehr43]: {
    role: "Rifle",
    text: "Ten rounds in a box magazine. Slower than the Garand, but it lasts longer.",
  },
  [Weapon.svt40]: { role: "Rifle", text: "Ten rounds and a sharp crack. The self-loading rifle of the east." },
  [Weapon.springfield]: {
    role: "Bolt-action rifle",
    text: "Five rounds, each of them enough. Take your time with every one.",
  },
  [Weapon.kar98k]: {
    role: "Bolt-action rifle",
    text: "Five rounds from a stripper clip, and a bolt that rewards a calm hand.",
  },
  [Weapon.mosin]: {
    role: "Bolt-action rifle",
    text: "Older than most people who carry it, and still enough with one hit in the chest.",
  },
  [Weapon.springfieldScoped]: {
    role: "Sniper rifle",
    text: "The Springfield with a telescope. Useless from the hip, frightening from a church tower.",
  },
  [Weapon.kar98kScoped]: {
    role: "Sniper rifle",
    text: "The Kar98k with a telescope. One round, one breath, and then a new hiding place.",
  },
  [Weapon.mosinScoped]: {
    role: "Sniper rifle",
    text: "The Mosin-Nagant with a telescope. Whoever waits longest wins.",
  },
  [Weapon.thompson]: { role: "Submachine gun", text: "Fast, loud and heavy. The first one through the door." },
  [Weapon.mp40]: {
    role: "Submachine gun",
    text: "The slowest of the three, and the hardest-hitting. Easy to keep on target.",
  },
  [Weapon.ppsh]: {
    role: "Submachine gun",
    text: "Seventy-one rounds in a drum. Point it at the doorway and leave it there.",
  },
  [Weapon.trenchGun]: {
    role: "Shotgun",
    text: "Six shots, each of which takes a pull of the pump. For trenches, cellars and stairs.",
  },
  [Weapon.drilling]: {
    role: "Shotgun",
    text: "A hunting gun that has gone to war. Two shots, as quick as you like, and then it is empty.",
  },
  [Weapon.tozB]: { role: "Shotgun", text: "Two barrels side by side. If both of them miss, run." },
  [Weapon.bar]: {
    role: "Automatic rifle",
    text: "Twenty heavy rounds that a single soldier can carry about. Between a rifle and a machine gun.",
  },
  [Weapon.mg42]: {
    role: "Machine gun",
    text: "The fastest gun on foot. Kneel, hold the trigger, and nobody crosses the street.",
  },
  [Weapon.dp27]: {
    role: "Machine gun",
    text: "A flat pan of ammunition on top. Slower than the others, and steadier for it.",
  },
  [Weapon.bazooka]: { role: "Rocket launcher", text: "Opens tanks from the side, and houses from any side." },
  [Weapon.panzerschreck]: {
    role: "Rocket launcher",
    text: "Its rocket is faster than that of the Bazooka, but heavier to load.",
  },
  [Weapon.ptrs]: {
    role: "Anti-tank rifle",
    text: "No rocket, but five rounds that go through armour. It has to be rested on a knee.",
  },
  [Weapon.colt]: { role: "Pistol", text: "Seven rounds that hit harder than any other pistol." },
  [Weapon.luger]: { role: "Pistol", text: "Light, exact, and everybody's favourite souvenir." },
  [Weapon.tokarev]: { role: "Pistol", text: "A fast little round. It carries further than you would think." },
  [Weapon.spade]: { role: "Blade", text: "Digs, chops and settles quarrels in two blows. Never needs to be loaded." },
  [Weapon.knife]: { role: "Blade", text: "One stab in the chest is enough, if you get that close." },
};

export const TANK_STORIES: Readonly<Record<TankKind, Story>> = {
  [TankKind.medium]: {
    role: "Medium tank",
    text: "Good at everything, best at nothing. The one to take when you do not know what is around the corner.",
  },
  [TankKind.heavy]: {
    role: "Heavy tank",
    text: "Slow to come, slow to aim, and hard to stop. Keep its front to the enemy and bring friends.",
  },
  [TankKind.flak]: {
    role: "Anti-aircraft tank",
    text: "Clears the sky and the streets, but has nothing against another tank.",
  },
};

export const PLANE_STORIES: Readonly<Record<PlaneKind, Story>> = {
  [PlaneKind.fighter]: {
    role: "Fighter",
    text: "Machine guns, bombs and enough speed to get away. Strafes whatever is below, and holds its own in the air.",
  },
  [PlaneKind.interceptor]: {
    role: "Interceptor",
    text: "Made to catch other aircraft: the fastest of all, with cannons, and with fuel to wait for them. No bombs.",
  },
  [PlaneKind.diveBomber]: {
    role: "Dive bomber",
    text: "Slow and steady. Its one heavy bomb breaks a tank or a whole house.",
  },
};

export const GUN_STORIES: Readonly<Record<GunKind, Story>> = {
  [GunKind.flak]: {
    role: "Anti-aircraft gun",
    text: "Its shells burst near an aircraft, so close is close enough. Anybody can man it, whoever set it up.",
  },
  [GunKind.machineGun]: {
    role: "Emplaced machine gun",
    text: "Rules a street from behind its sandbags. It turns only so far, so come from the side.",
  },
  [GunKind.heavy]: {
    role: "Heavy gun",
    text: "Breaks any tank from across the map, but whoever fires it stands in the open.",
  },
};

export const DEAD_STORIES: Readonly<Record<ZombieKind, Story & { name: string }>> = {
  [ZombieKind.shambler]: {
    name: "Shambler",
    role: "From wave 1",
    text: "Slow, patient and never alone. Anything stops one. Nothing stops forty.",
  },
  [ZombieKind.jogger]: {
    name: "Jogger",
    role: "From wave 2",
    text: "Arms out, leaning forward, nearly as fast as you walk. Aim for the head.",
  },
  [ZombieKind.sprinter]: {
    name: "Sprinter",
    role: "From wave 4",
    text: "Orange eyes that come around the flank. You cannot walk away from it, and you cannot fire on the run.",
  },
  [ZombieKind.drowned]: {
    name: "Drowned",
    role: "Special",
    text: "Swollen and glowing. It bursts into a puddle that hurts and slows. Shoot it far away, or among its friends.",
  },
  [ZombieKind.howler]: {
    name: "Howler",
    role: "Special",
    text: "An air-raid warden with a siren on the back. If it finishes cranking, more of them come. Interrupt it.",
  },
  [ZombieKind.leaper]: {
    name: "Leaper",
    role: "Special",
    text: "Torn parachute, long jump. It pins whoever has walked off alone until a friend helps.",
  },
  [ZombieKind.doorman]: {
    name: "Doorman",
    role: "Special",
    text: "Carries a farmhouse door, and a crowd behind it. Go around, aim for the legs, or use a grenade.",
  },
  [ZombieKind.ox]: {
    name: "The Ox",
    role: "Miniboss",
    text: "Charges in a straight line, and straight through brick. Step aside, then shoot the lantern on its back.",
  },
  [ZombieKind.oldIron]: {
    name: "Old Iron",
    role: "Boss of wave 10",
    text: "Something large that wears a burnt-out tank. Blow its plates off, or get behind it and shoot the furnace.",
  },
};

export const TEAM_STORIES: Readonly<Record<Team, string>> = {
  [Team.allies]: "Olive drab, quick rifles and plenty of everything.",
  [Team.axis]: "Field grey, the fastest machine gun and the heaviest cat.",
  [Team.comintern]: "Khaki, drum magazines and an anti-tank rifle taller than its owner.",
};
