import { type HandWeapon, type ThrownWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { Trade } from "@rookmarch/shared/combat/loadouts";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { Team } from "@rookmarch/shared/team";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";

/** What something is for, in a word or two, and what there is to know about it. */
export type Story = { role: string; text: string };

export const TRADE_STORIES: Readonly<Record<Trade, Story>> = {
  [Trade.rifleman]: {
    role: "All-rounder",
    text: "A quick rifle, a pistol, a spade and something to throw. At home in any fight that is neither in a cellar nor a kilometre away.",
  },
  [Trade.assault]: {
    role: "Assault",
    text: "A submachine gun for the rooms and smoke for the street in front of them. Deadly up close, wasteful further away.",
  },
  [Trade.shotgunner]: {
    role: "Room clearer",
    text: "Two dozen pellets a shot end any argument across a room, and often across the street. Stay away from open fields.",
  },
  [Trade.gunner]: {
    role: "Machine gunner",
    text: "Holds a street, and keeps friends in ammunition. Hits hard, and best on one knee or behind sandbags.",
  },
  [Trade.tankHunter]: {
    role: "Tank hunter",
    text: "Something large on the shoulder, and a kit that mends what the others have broken. Aim for the rear, where the armour is thin.",
  },
  [Trade.marksman]: {
    role: "Sniper",
    text: "A telescope and patience. Whoever you hold in your sights is marked for your team.",
  },
};

/** What each thing for the G key is good for. */
export const EQUIPMENT_STORIES: Readonly<Record<ThrownWeapon, Story>> = {
  [Weapon.grenade]: {
    role: "Explosive",
    text: "Goes around the corner before you do. Count to three, and do not throw it uphill.",
  },
  [Weapon.smokeGrenade]: {
    role: "Cover",
    text: "A wall that anybody can carry. Nobody sees through it, and no bot shoots into it on purpose.",
  },
  [Weapon.ammoBox]: {
    role: "Supplies",
    text: "Nobody carries more than a few magazines. Put this down, and everybody around it has theirs back.",
  },
  [Weapon.medicineBox]: {
    role: "Supplies",
    text: "Bandages and something brown in a bottle. Whoever rests beside it is soon on their feet again.",
  },
  [Weapon.repairKit]: {
    role: "Tools",
    text: "The only thing that mends a tank, a car or a gun that has been shot to pieces. Hold the key beside it, and hope.",
  },
  [Weapon.sandbags]: {
    role: "Cover",
    text: "Stops bullets, and whoever stands beside it aims with a steadier hand. So do all of their friends.",
  },
  [Weapon.signalSmoke]: {
    role: "Air support",
    text: "Throw it, and leave. Whoever circles above drops a row of bombs on the colour. Only the Allies have the aircraft to spare.",
  },
  [Weapon.bouncingMine]: {
    role: "Trap",
    text: "Dug into a doorway, it waits for as long as it takes, and jumps before it bursts. Only the Axis lays it.",
  },
  [Weapon.molotov]: {
    role: "Fire",
    text: "A bottle that somebody has emptied first. The ground burns for a while, and so does whoever stays on it. Only the Comintern mixes it.",
  },
  [Weapon.alarmClock]: {
    role: "Night Shift only",
    text: "Two bells and three sticks. The dead come to look what rings, and then it stops.",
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
  [Weapon.springfieldScoped]: {
    role: "Sniper rifle",
    text: "The Springfield with a telescope. Useless from the hip, frightening from a church tower, above all for people who queue.",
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
    text: "Slow, hard-hitting, and easy to keep on target. Films give it to everybody.",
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
    text: "No rocket, but five rounds that go through armour, and through everybody in between. It has to be rested on a knee.",
  },
  [Weapon.colt]: { role: "Pistol", text: "Seven rounds that hit harder than any other pistol." },
  [Weapon.luger]: { role: "Pistol", text: "Light, exact, and everybody's favourite souvenir." },
  [Weapon.tokarev]: { role: "Pistol", text: "A fast little round. It carries further than you would think." },
  [Weapon.spade]: { role: "Blade", text: "Digs, chops and settles any quarrel in one blow. Never needs to be loaded." },
  [Weapon.knife]: {
    role: "Blade",
    text: "Quicker than the spade. One stab leaves hardly anything, and one in the back leaves nothing.",
  },
  [Weapon.sten]: {
    role: "Submachine gun",
    text: "A few pipes and a spring, and its magazine on the left. The cheapest gun of the war, and nobody has ever complained twice.",
  },
  [Weapon.greaseGun]: {
    role: "Submachine gun",
    text: "So slow that you can count the rounds. Every one of them counts too.",
  },
  [Weapon.m1Carbine]: {
    role: "Rifle",
    text: "Light, handy, and fifteen rounds long. For whoever wants a rifle and has stairs to climb.",
  },
  [Weapon.stg44]: {
    role: "Assault rifle",
    text: "Half a rifle and half a submachine gun, and better than both. There is nothing that it cannot do.",
  },
  [Weapon.sawnOff]: {
    role: "Shotgun",
    text: "Two barrels and hardly any of either. Whatever stands within arm's reach is gone. Whatever stands further away is not.",
  },
  [Weapon.auto5]: {
    role: "Shotgun",
    text: "Five shots without a pump. It fires as fast as you can be afraid.",
  },
  [Weapon.fg42]: {
    role: "Automatic rifle",
    text: "Made for people who jump out of aeroplanes. Twenty heavy rounds, gone in two seconds.",
  },
  [Weapon.bren]: {
    role: "Machine gun",
    text: "Its magazine sits on top, and hardly a round goes astray. The most exact way to hold a door.",
  },
  [Weapon.browning]: {
    role: "Machine gun",
    text: "Meant for a tripod. A hundred and fifty rounds, and then the longest reload of all.",
  },
  [Weapon.panzerfaust]: {
    role: "Rocket launcher",
    text: "One shot, a large head and a short range. Something heavy is coming? Hand it this.",
  },
  [Weapon.grenadePistol]: {
    role: "Grenade launcher",
    text: "Small grenades out of a large pistol. Never point it at your own feet.",
  },
  [Weapon.webley]: {
    role: "Revolver",
    text: "Six arguments, each of which goes through two of them. Then a long silence.",
  },
  [Weapon.mauserC96]: {
    role: "Machine pistol",
    text: "Twenty rounds, and a trigger that does not know when to stop. Hold it low.",
  },
  [Weapon.axe]: {
    role: "Blade",
    text: "From behind the glass of the fire station. Takes two of them at a time.",
  },
  [Weapon.sabre]: {
    role: "Blade",
    text: "Somebody's grandfather rode with it. Quick and long, and it cuts right through a pair of them.",
  },
  [Weapon.sledgehammer]: {
    role: "Blade",
    text: "Slow to lift. Whoever is still on their feet after it stands somewhere else.",
  },
  [Weapon.owen]: {
    role: "Submachine gun",
    text: "Its magazine stands on top, so the mud of the jungle falls out of it. It never stops, which is more than can be said of its owners.",
  },
  [Weapon.beretta38]: {
    role: "Submachine gun",
    text: "Made with more care than the war had time for. Forty rounds that go where you look, a little further than the others.",
  },
  [Weapon.pps43]: {
    role: "Submachine gun",
    text: "Stamped out of sheet metal in a city under siege. Slower than its big sister, and so much easier to hold.",
  },
  [Weapon.volkssturmgewehr]: {
    role: "Rifle",
    text: "Built in the last months from what was left. Rough, loud, and with thirty rounds in it.",
  },
  [Weapon.avs36]: {
    role: "Automatic rifle",
    text: "A rifle that somebody taught to fire in bursts. The first round hits, the others are for the noise.",
  },
  [Weapon.fedorov]: {
    role: "Assault rifle",
    text: "Older than everybody who carries it. Twenty-five light rounds, thirty years ahead of its time.",
  },
  [Weapon.mg34]: {
    role: "Machine gun",
    text: "Slower than the MG 42 and made far better. Whoever has to hit something at the end of the street takes this one.",
  },
  [Weapon.maximTokarev]: {
    role: "Machine gun",
    text: "The old Maxim without its water and wheels. A belt of a hundred rounds, and all the weight that comes with it.",
  },
  [Weapon.piat]: {
    role: "Bomb launcher",
    text: "A spring, a bomb and a sore shoulder. No smoke gives you away, but the bomb drops like a stone.",
  },
  [Weapon.p38]: { role: "Pistol", text: "Eight rounds, and it works in the cold. The Luger's sober brother." },
  [Weapon.welrod]: {
    role: "Silenced pistol",
    text: "Hardly a click. One round at a time, each worth three of another pistol. Nobody will know where you were.",
  },
  [Weapon.nagant]: {
    role: "Revolver",
    text: "Seven rounds instead of six, and one after the other to load. Officers have been waiting for it since 1895.",
  },
  [Weapon.obrez]: {
    role: "Sawn-off rifle",
    text: "A Mosin with most of it missing. The round is the same, the aim is not. Hold on to it.",
  },
  [Weapon.pitchfork]: {
    role: "Blade",
    text: "The longest reach that a farm has. Keeps them at the other end of the stick.",
  },
  [Weapon.flamethrower]: {
    role: "Wonder",
    text: "A stream of fire that goes through everybody and stays with them. Wet ones and burnt ones do not mind.",
  },
  [Weapon.arcLamp]: {
    role: "Wonder",
    text: "The coil of a tram and a trigger. Its lightning jumps from one of them to the next, and all of them stand still for it.",
  },
  [Weapon.icebox]: {
    role: "Wonder",
    text: "The heart of a cold store. Whoever stands in its wind walks slower, and slower, and then not at all.",
  },
  [Weapon.thunderBell]: {
    role: "Wonder",
    text: "A church bell with a trigger. One stroke empties a whole room, and moves the furniture.",
  },
  [Weapon.nailer]: {
    role: "Wonder",
    text: "Built by carpenters. Its nails hurt, and they fasten feet to the floor.",
  },
  [Weapon.turnipGun]: {
    role: "Wonder",
    text: "Last year's harvest, filled with this year's powder. It bounces around the corner and goes off there.",
  },
  [Weapon.sawmill]: {
    role: "Wonder",
    text: "Throws blades of the mill, which do not stop for the first dozen of them. Line them up.",
  },
  [Weapon.pocket88]: {
    role: "Wonder",
    text: "The gun that everybody was afraid of, sawn down until one person could lift it. Bosses notice.",
  },
  [Weapon.scythe]: {
    role: "Wonder",
    text: "It was somebody's before. One sweep mows down whatever stands in the row. They will want it back.",
  },
  [Weapon.moonbeam]: {
    role: "Wonder",
    text: "A searchlight that has been told what it is looking for. It goes through all of them, and never strays.",
  },
  [Weapon.pocketOrgan]: {
    role: "Wonder",
    text: "Twelve small rockets, which nobody has ever fired singly. It plays only one tune.",
  },
  [Weapon.beehive]: {
    role: "Wonder",
    text: "Nobody has ever looked inside for long. The bees know whom to go for.",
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
  [ZombieKind.creeper]: {
    name: "Creeper",
    role: "From wave 12",
    text: "Runs on all fours, below where everybody aims. Lower your sights, or let the sandbags stop it.",
  },
  [ZombieKind.trencher]: {
    name: "Trencher",
    role: "From wave 18",
    text: "Dug in once and never took off the breastplate. Aim for the head, or for the legs.",
  },
  [ZombieKind.drowned]: {
    name: "Drowned",
    role: "Special, from wave 4",
    text: "Swollen and glowing. It bursts into a puddle that hurts and slows. Shoot it far away, or among its friends.",
  },
  [ZombieKind.howler]: {
    name: "Howler",
    role: "Special, from wave 5",
    text: "An air-raid warden with a siren on the back. If it finishes cranking, more of them come. Interrupt it.",
  },
  [ZombieKind.leaper]: {
    name: "Leaper",
    role: "Special, from wave 6",
    text: "Torn parachute, long jump. It pins one of you until a friend helps, and never comes for someone who plays alone.",
  },
  [ZombieKind.doorman]: {
    name: "Doorman",
    role: "Special, from wave 8",
    text: "Carries a farmhouse door, and a crowd behind it. Go around, aim for the legs, or use a grenade.",
  },
  [ZombieKind.conscript]: {
    name: "Conscript",
    role: "Special, from wave 11",
    text: "Nobody told it to stop firing. Its bullets are slow enough to step aside, and its rifle was never cleaned.",
  },
  [ZombieKind.cinder]: {
    name: "Cinder",
    role: "Special, from wave 13",
    text: "Burns, and does not mind. Where it falls the ground burns too, so do not let it fall at your feet.",
  },
  [ZombieKind.courier]: {
    name: "Courier",
    role: "Special, from wave 16",
    text: "Still has a parcel to deliver. Hit the satchel on its side, and it is delivered early.",
  },
  [ZombieKind.digger]: {
    name: "Digger",
    role: "Special, from wave 21",
    text: "Goes under the ground and comes up beside you. When the earth shakes, take a step back.",
  },
  [ZombieKind.sawbones]: {
    name: "Sawbones",
    role: "Special, from wave 25",
    text: "Sews the others together again while you look elsewhere. Find it behind the crowd, and first.",
  },
  [ZombieKind.drummer]: {
    name: "Drummer",
    role: "Special, from wave 31",
    text: "Whoever hears its drum walks faster. Kill the music, and they remember how tired they are.",
  },
  [ZombieKind.spitter]: {
    name: "Spitter",
    role: "Special, from wave 35",
    text: "Keeps its distance and lobs puddles at your favourite corner. Move, or have a rifle ready.",
  },
  [ZombieKind.frostbite]: {
    name: "Frostbite",
    role: "Special, from wave 41",
    text: "Frozen through. It breaks like glass, and leaves ice on which nobody gets anywhere. Fire suits it badly.",
  },
  [ZombieKind.wireman]: {
    name: "Wireman",
    role: "Special, from wave 51",
    text: "Touched the wrong wire once. Throws lightning around, and takes none itself. Break its line of sight.",
  },
  [ZombieKind.shade]: {
    name: "Shade",
    role: "Special, from wave 61",
    text: "Dark before the dark. Only its eyes give it away, and your torch. Listen for the whispers.",
  },
  [ZombieKind.widow]: {
    name: "Widow",
    role: "Special, from wave 71",
    text: "Sits and weeps. Let her. Whoever shoots at her or comes too close will wish that they had not.",
  },
  [ZombieKind.ox]: {
    name: "The Ox",
    role: "Miniboss of wave 7",
    text: "Charges in a straight line, and straight through brick. Step aside, then shoot the lantern on its back.",
  },
  [ZombieKind.butcher]: {
    name: "The Butcher",
    role: "Miniboss of wave 17",
    text: "Jumps into the room with a cleaver and asks what it may be. Keep moving, and aim for the glow in his belly.",
  },
  [ZombieKind.undertaker]: {
    name: "The Undertaker",
    role: "Miniboss of wave 27",
    text: "Digs up others right where you stand, and leaves through the ground when it gets hot. The coffin is his weak spot.",
  },
  [ZombieKind.stoker]: {
    name: "The Stoker",
    role: "Miniboss of wave 37",
    text: "Breathes fire and shovels more of it across the street. Fight from afar, and get behind the furnace.",
  },
  [ZombieKind.bellringer]: {
    name: "The Bellringer",
    role: "Miniboss of wave 47",
    text: "One stroke of his bell throws everybody on their backs. Be further away than he thinks, or up some stairs.",
  },
  [ZombieKind.sapper]: {
    name: "The Sapper",
    role: "Miniboss of wave 57",
    text: "Throws one satchel after the other from behind steel plates. Two kegs of powder on the back are asking for it.",
  },
  [ZombieKind.matron]: {
    name: "The Matron",
    role: "Miniboss of wave 67",
    text: "Makes all the others whole again, and throws her medicine at you. Aim for the light in her chest before you aim at anybody else.",
  },
  [ZombieKind.hussar]: {
    name: "The Hussar",
    role: "Miniboss of wave 77",
    text: "Has not let go of the merry-go-round, and charges on it again and again. Let the horse pass, then shoot the music box.",
  },
  [ZombieKind.oldIron]: {
    name: "Old Iron",
    role: "Boss of wave 10",
    text: "Something large that wears a burnt-out tank. Blow its plates off, or get behind it and shoot the furnace.",
  },
  [ZombieKind.organist]: {
    name: "The Organist",
    role: "Boss of wave 20",
    text: "Was interrupted during evensong. Every pipe on his back fires, and the choir comes when he calls. Stay behind something thick.",
  },
  [ZombieKind.millpond]: {
    name: "The Millpond",
    role: "Boss of wave 30",
    text: "Everything that ever fell into it, on two legs. Fire goes out on it. It floods the ground, so fight uphill.",
  },
  [ZombieKind.bertha]: {
    name: "Big Bertha",
    role: "Boss of wave 40",
    text: "A siege gun that has learned to walk. Three shells at a time, and no wall lasts. Move from house to house, and shoot the shells on her back.",
  },
  [ZombieKind.baron]: {
    name: "The Baron",
    role: "Boss of wave 50",
    text: "Fell out of the sky, and jumps back into it at midnight. When the propeller howls, leave the spot where you stand.",
  },
  [ZombieKind.boilerman]: {
    name: "The Boilerman",
    role: "Boss of wave 60",
    text: "Forty years under a steam boiler, and now inside it. He turns the whole yard into fire. Rockets open the plates, and fire only feeds him.",
  },
  [ZombieKind.elmo]: {
    name: "Saint Elmo",
    role: "Boss of wave 70",
    text: "Came down from a mast in a storm. Is here, then there, then behind you, and lightning all the while. Aim for the light in his chest.",
  },
  [ZombieKind.colossus]: {
    name: "The Colossus",
    role: "Boss of wave 80",
    text: "There are several people in there, and none of them agree on anything but you. Its fists shake the whole village.",
  },
  [ZombieKind.winter]: {
    name: "General Winter",
    role: "Boss of wave 90",
    text: "Has never lost a war. His breath freezes the ground and whoever stands on it. Break the ice on his chest, and keep moving.",
  },
  [ZombieKind.miller]: {
    name: "The Miller",
    role: "Boss of wave 100",
    text: "It was his mill, and he wants it back. He can do whatever all the others can. Hold out until he falls, and the sun rises.",
  },
};

export const TEAM_STORIES: Readonly<Record<Team, string>> = {
  [Team.allies]: "Olive drab, quick rifles and plenty of everything.",
  [Team.axis]: "Field grey, the fastest machine gun and the heaviest cat.",
  [Team.comintern]: "Khaki, drum magazines and an anti-tank rifle taller than its owner.",
};
