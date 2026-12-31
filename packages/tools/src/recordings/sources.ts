/** The two collections, both given to the public domain (CC0), as items of the Internet Archive. */
export const COLLECTIONS = {
  firearms: {
    name: "The Free Firearm Sound Effects Library, Still North Media",
    item: "the-free-firearm-sound-effects-library-by-still-north-media",
  },
  cinema: {
    name: "USC Sound Effects Library (Gold Tapes, Red Library, Sunset Editorial), USC School of Cinematic Arts",
    item: null,
  },
} as const;

const GUNS = "firearms";
const TANKS = "cinema/GOLD_TAPE_15_Tanks_Bulldozers";
const PLANES = "cinema/GOLD_TAPE_04_Aircraft-WWII_Fighters";
const WAR = "cinema/GOLD_TAPE_33_Explosions_and_War";
const STEPS = "cinema/Red_Library_Footsteps";
const SUNSET = "cinema/SSE_Library";

/** Where each recording is, from the folder that holds both collections. */
export const SOURCES = {
  enfield: `${GUNS}/1917/B_24P.wav`,
  enfieldAfar: `${GUNS}/1917/B_16P.wav`,
  tikka: `${GUNS}/Tikka/W_29P.wav`,
  tikkaAfar: `${GUNS}/Tikka/W_24P.wav`,
  mosin: `${GUNS}/Mosin Nagant/M_21P.wav`,
  mosinAfar: `${GUNS}/Mosin Nagant/M_26P.wav`,
  sks: `${GUNS}/SKS/U_14P.wav`,
  sksAfar: `${GUNS}/SKS/U_19P.wav`,
  colt: `${GUNS}/1911/A_42P.wav`,
  coltAfar: `${GUNS}/1911/A_34P.wav`,
  walther: `${GUNS}/Walther PPQ/X_39P.wav`,
  waltherAfar: `${GUNS}/Walther PPQ/X_31P.wav`,
  revolver: `${GUNS}/Smith & Wesson 642/V_27P.wav`,
  revolverAfar: `${GUNS}/Smith & Wesson 642/V_22P.wav`,
  gustav: `${GUNS}/Carl Gustav M45/G_31P.wav`,
  gustavBurst: `${GUNS}/Carl Gustav M45/G_24P.wav`,
  ppsh: `${GUNS}/PPSh/P_30P.wav`,
  ppshBurst: `${GUNS}/PPSh/P_22P.wav`,
  kalashnikov: `${GUNS}/AK-47/C_28P.wav`,
  kalashnikovBurst: `${GUNS}/AK-47/C_29P.wav`,
  winchester: `${GUNS}/Model 12/K_22P.wav`,
  winchesterAfar: `${GUNS}/Model 12/K_17P.wav`,
  doubleBarrel: `${GUNS}/CD/H_21P.wav`,
  doubleBarrelAfar: `${GUNS}/CD/H_16P.wav`,

  tanks: `${TANKS}/G15-26-Tanks Close Up.wav`,
  sherman: `${TANKS}/G15-24-M-4 Squeaky Pass By.wav`,
  jeep: `${TANKS}/G15-09-Army Jeep.wav`,
  twinEngine: "cinema/GOLD_TAPE_05_06_Aircraft-2_Engine_Props/G05-13_2 Engine Prop Steady Engine Noise.wav",
  fighter: `${PLANES}/G04-08-Fighter Engine Drone.wav`,
  stuka: `${PLANES}/G04-07-WWII Stuka engine drone.wav`,
  siren: "cinema/GOLD_TAPE_44_Sirens/G44-02-Air Raid Siren.wav",

  grenades: `${WAR}/G33-03-Grenades Exploding.wav`,
  largeGun: `${WAR}/G33-05-Large Gun Firing.wav`,
  bombardment: `${WAR}/G33-26-Constant Bombardment.wav`,
  distantBombs: `${WAR}/G33-32-Distant Bomb Explosion.wav`,
  gun75: "cinema/Red_Library_Guns_Artillery/R12-37-75mm Gun Firing.wav",
  artillery: "cinema/Red_Library_Guns_Artillery/R12-07-Artillery Single Shots.wav",
  largeArtillery: "cinema/Red_Library_Guns_Artillery/R12-38-Large Artillery Gun.wav",
  shellsOverhead: "cinema/Red_Library_Guns_Artillery/R18-04-Artillery Shells Fly Overhead.wav",
  gunBattle: "cinema/Red_Library_Guns_Machine/R12-17-Machine Gun Battle.wav",
  distantRifles: "cinema/GOLD_TAPE_35_Gun_Shots/G35-08-Rifle Shots in Distance.wav",
  bazooka: `${SUNSET}_GUNS/GUNArtl_Bazooka shot_CS_USC.wav`,
  shellFalls: `${SUNSET}_GUNS/GUNArtl_Large shells flies overhead_CS_USC.wav`,
  dynamite: `${SUNSET}_EXPLOSIONS/EXPLReal_Dynamite explosion_CS_USC.wav`,
  blastOne: `${SUNSET}_EXPLOSIONS/EXPLReal_Single heavy explosions 1_CS_USC.wav`,
  blastTwo: `${SUNSET}_EXPLOSIONS/EXPLReal_Single heavy explosions 2_CS_USC.wav`,
  blastDebris: `${SUNSET}_EXPLOSIONS/EXPLReal_Explosion with falling debris_CS_USC.wav`,
  dullBlast: `${SUNSET}_EXPLOSIONS/EXPLReal_Dull explosion_CS_USC.wav`,
  flamethrower: `${SUNSET}_FIRE/FIREBrst_Flame thrower_CS_USC.wav`,
  fire: `${SUNSET}_FIRE/FIREBurn_Heavy fire crackle_CS_USC.wav`,

  ricochets: `${SUNSET}_BULLETS/BLLTRico_Rifle ricochets_CS_USC.wav`,
  hitsWater: `${SUNSET}_BULLETS/BLLTImpt_Bullets hitting water_CS_USC.wav`,
  cases: `${SUNSET}_BULLETS/BLLTShel_Ejecting shells from 357 magnum pistol_CS_USC.wav`,
  shovel: `${SUNSET}_DIRT_SAND/DIRTMisc_Digging with shovel; poking ground_CS_USC.wav`,
  shovels: `${SUNSET}_FIGHT/FGHTImpt_Two men fighting with shovels; shovels ring;_CS_USC.wav`,
  bodyFalls: `${SUNSET}_FIGHT/FGHTBf_Body falls on dirt; grunts_CS_USC.wav`,
  sweeteners: "cinema/Red_Library_Impacts/R29-27-Short Impact Sweeteners.wav",
  metal: `${SUNSET}_METAL/METLImpt_Metal hits against metal; foley_CS_USC.wav`,
  ironFalls: `${SUNSET}_METAL/METLCrsh_Heavy metal objets crashing on stone floor;_CS_USC.wav`,
  stones: `${SUNSET}_ROCKS/ROCKCrsh_Heavy stone falling onto stone_CS_USC.wav`,
  woodenHouse: `${SUNSET}_DESTRUCTION/DESTRClpse_Wooden building collapses quickly_CS_USC.wav`,
  tunnel: `${SUNSET}_DESTRUCTION/DESTRClpse_Mine tunnel collapsing; wooden beams_CS_USC.wav`,
  sandbags: "cinema/Red_Library_Impacts/R28-56-Sand Bags Dropped onto Wood Floor.wav",
  glass: `${SUNSET}_GLASS/GLASBrk_Small & medium glass breaking; many takes_CS_USC.wav`,
  heart: `${SUNSET}_HUMAN/HMNHart_Human heartbeat_CS_USC.wav`,

  bolt: `${SUNSET}_GUNS/GUNMech_Cocking bolt action rifle; indoors_CS_USC.wav`,
  clip: `${SUNSET}_GUNS/GUNMech_Loading a clip into a rifle_CS_USC.wav`,
  shells: `${SUNSET}_GUNS/GUNMech_Loading shotgun; indoors_CS_USC.wav`,
  slide: `${SUNSET}_GUNS/GUNMech_Slide breech pistol; indoors_CS_USC.wav`,
  cocking: "cinema/Red_Library_Guns_Misc/R12-24-Rifle Cocking, Close.wav",
  handling: "cinema/Red_Library_Guns_Misc/R12-32-Gun Movement in Room.wav",

  onGravel: `${STEPS}_1/R10-08-Walking Outside on Gravel.wav`,
  onDirt: `${STEPS}_3/R11-11-Running on Dirt.wav`,
  onGround: `${STEPS}_2/R10-48-Light but Quick Steps on Ground.wav`,
  onStone: `${STEPS}_2/R10-50-Footsteps On Hard Stone.wav`,
  onSnow: `${STEPS}_2/R10-35-Footsteps in Deep Snow.wav`,
  inWater: `${STEPS}_2/R10-31-Walking in Water.wav`,
  onWood: `${STEPS}_1/R10-21-Walking with Boots on Wooden Floor.wav`,
  onBoards: `${STEPS}_1/R10-24-Footsteps on Wooden Floor.wav`,
  intoWater: "cinema/Red_Library_Water_2/R23-45-Jumping Into Water.wav",
  runsInWater: `${STEPS}_2/R10-46-Running in Water.wav`,
  wind: `${SUNSET}_WIND/WIND_Jim Cook?s wind; bluster; prairie wind_CS_USC.wav`,
  gustyWind: `${SUNSET}_WIND/WIND_Gusty desert wind_CS_USC.wav`,
} as const;
export type SourceName = keyof typeof SOURCES;
