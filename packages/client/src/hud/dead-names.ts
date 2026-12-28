import { type Heavy, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

/** What the largest of the dead are called, and what to do about them. */
export const HEAVY_NAMES: Readonly<Record<Heavy, { name: string; hint: string }>> = {
  [ZombieKind.ox]: { name: "The Ox", hint: "Step aside when it charges, and shoot the lantern on its back" },
  [ZombieKind.butcher]: { name: "The Butcher", hint: "Keep moving, and aim for the glow in his belly" },
  [ZombieKind.undertaker]: { name: "The Undertaker", hint: "Shoot the coffin on his back before he digs up more" },
  [ZombieKind.stoker]: { name: "The Stoker", hint: "Keep out of his breath, and shoot the furnace on his back" },
  [ZombieKind.bellringer]: { name: "The Bellringer", hint: "Stay far away from the bell, and aim for his chest" },
  [ZombieKind.sapper]: { name: "The Sapper", hint: "Blow the plates off, or shoot the kegs on his back" },
  [ZombieKind.matron]: { name: "The Matron", hint: "She heals the others. Aim for the light in her chest" },
  [ZombieKind.hussar]: { name: "The Hussar", hint: "Let the horse pass, and shoot the music box on his back" },
  [ZombieKind.oldIron]: { name: "Old Iron", hint: "Blow its plates off, or shoot the furnace on its back" },
  [ZombieKind.organist]: { name: "The Organist", hint: "Take cover when the pipes play, and get behind him" },
  [ZombieKind.millpond]: { name: "The Millpond", hint: "Fire does nothing. Aim for the glow in its belly" },
  [ZombieKind.bertha]: { name: "Big Bertha", hint: "Leave the house she aims at, and shoot the shells on her back" },
  [ZombieKind.baron]: { name: "The Baron", hint: "Leave the spot he jumps at, and shoot the engine on his back" },
  [ZombieKind.boilerman]: {
    name: "The Boilerman",
    hint: "Fire does nothing. Break the plates, or shoot his grate from behind",
  },
  [ZombieKind.elmo]: { name: "Saint Elmo", hint: "He is behind you. Aim for the light in his chest" },
  [ZombieKind.colossus]: { name: "The Colossus", hint: "Do not stand near its fists. Aim for the heart in its chest" },
  [ZombieKind.winter]: {
    name: "General Winter",
    hint: "Keep off the ice. Break it on his chest, or shoot the crystal behind",
  },
  [ZombieKind.miller]: { name: "The Miller", hint: "He can do what all the others could. Do not stop now" },
};
