import { FURTHER_WEAPON_HISTORIES } from "./further-weapons.ts";
import type { History } from "./history.ts";

/** By the name of a weapon in its address. */
export const WEAPON_HISTORIES: Readonly<Record<string, History>> = {
  ...FURTHER_WEAPON_HISTORIES,
  "m1-garand": {
    article: "M1 Garand",
    text: "John Garand worked on it for more than a decade at the Springfield Armory. In 1936 the United States made it the first self-loading rifle that a whole army was given as its standard weapon. It is loaded with a clip of eight, which flies out with a ringing sound after the last shot. Everybody else still had to work a bolt.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1936"],
      ["Cartridge", ".30-06 Springfield"],
      ["Weight", "4.3 kg"],
    ],
  },
  "gewehr-43": {
    article: "Gewehr 43",
    text: "Germany came late to self-loading rifles. An earlier attempt, the Gewehr 41, was heavy and clogged up quickly. Walther then took over the gas system of captured Soviet SVT-40 rifles, and that worked. About 400,000 were made until the end of the war, too few to replace the Kar98k.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1943"],
      ["Cartridge", "7.92 x 57 mm Mauser"],
      ["Built", "About 400,000"],
    ],
  },
  "svt-40": {
    article: "SVT-40",
    text: "Fedor Tokarev's rifle was meant to replace the Mosin-Nagant in the whole Red Army. Then came the summer of 1941: many were lost, new soldiers had no time to learn how to look after it, and the older rifle was far cheaper to build. German soldiers were glad of every one that they captured.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1940"],
      ["Cartridge", "7.62 x 54 mmR"],
      ["Magazine", "10 rounds"],
    ],
  },
  thompson: {
    fullName: "Thompson M1A1",
    article: "Thompson submachine gun",
    text: "General John T. Thompson wanted a broom to sweep trenches with, but it was ready only after the First World War had ended. Gangsters and police made it famous instead. The army bought it in large numbers from 1940 on, and simplified it until it could be made quickly. It weighs more than most rifles, which keeps it calm when it fires.",
    facts: [
      ["Made in", "United States"],
      ["Designed in", "1918 to 1920"],
      ["Cartridge", ".45 ACP"],
      ["Weight", "4.8 kg, as the M1A1"],
    ],
  },
  "mp-40": {
    article: "MP 40",
    text: "It was built from pressed steel and plastic, without any wood, and its stock folds away for paratroopers and tank crews. The Allies called it the Schmeisser, although Hugo Schmeisser had not designed it. Films give one to every German soldier. In truth it was mostly squad leaders who had one.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1940"],
      ["Cartridge", "9 x 19 mm Parabellum"],
      ["Built", "About 1.1 million"],
    ],
  },
  "ppsh-41": {
    article: "PPSh-41",
    text: "Georgy Shpagin designed it so that any workshop with a metal press could build one. Around six million came out of the war, and whole Soviet companies were armed with nothing else. The drum holds 71 rounds, and the gun needs less than five seconds for all of them.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1941"],
      ["Cartridge", "7.62 x 25 mm Tokarev"],
      ["Built", "About 6 million"],
    ],
  },
  "trench-gun": {
    fullName: "Winchester M1897 trench gun",
    article: "Winchester Model 1897",
    text: "The model for it is the Winchester 1897, a pump-action shotgun by John Browning. For the trenches of 1917 it was given a shorter barrel, a heat shield and a bayonet. Germany protested in 1918 that it broke the laws of war, and was turned down. In the next war it guarded prisoners and cleared bunkers in the Pacific.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1917, as a trench gun"],
      ["Gauge", "12"],
      ["Action", "Pump"],
    ],
  },
  drilling: {
    fullName: "M30 Luftwaffe Drilling",
    article: "M30 Luftwaffe Drilling",
    text: "A Drilling is a hunting gun with three barrels. The Luftwaffe gave this one, made by Sauer & Sohn, to crews who flew over North Africa, so that they could feed and defend themselves after a crash. It came in an aluminium chest: two shotgun barrels above, one for a heavy rifle cartridge below. In the game it has only the two.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1941"],
      ["Gauge", "12, and 9.3 x 74 mmR below"],
      ["Made for", "Air crews who had come down"],
    ],
  },
  "toz-b": {
    article: "TOZ-B",
    text: "A double-barrelled hunting gun from the arms factory of Tula, in production since 1902. No army ever ordered it. But there was one over the stove in many Russian villages, and when the front came through, partisans took what was there. Production stopped in 1941 and went on after the war until 1956.",
    facts: [
      ["Made in", "Tula, Russia"],
      ["Designed in", "1902"],
      ["Gauge", "Mostly 16"],
      ["Made for", "Birds and small game"],
    ],
  },
  bar: {
    fullName: "BAR M1918",
    article: "M1918 Browning automatic rifle",
    text: "John Browning built it for attackers who fire from the hip while they walk through no man's land. Nobody fought like that by 1941, so the BAR got a bipod and became the machine gun of the American squad. With twenty rounds and a barrel that cannot be changed it was never quite one, but it was trusted.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1918"],
      ["Cartridge", ".30-06 Springfield"],
      ["Weight", "8.8 kg, as the M1918A2"],
    ],
  },
  "mg-42": {
    article: "MG 42",
    text: "It fires so fast that single shots cannot be heard, only a tearing noise. American soldiers were shown a training film so that the sound would not frighten them. It was pressed from sheet steel and cheap to make, and its barrel can be changed in seconds. Its descendant, the MG 3, served in the German army for decades after the war.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1942"],
      ["Rate of fire", "About 1200 rounds a minute"],
      ["Weight", "11.6 kg"],
    ],
  },
  "dp-27": {
    fullName: "Degtyaryov DP-27",
    article: "Degtyaryov machine gun",
    text: "Soldiers called it the record player, after the flat pan that turns on top while it fires. Vasily Degtyaryov's gun had very few moving parts and went on working in sand and snow. Its weakness was that pan: 47 rounds, slow to fill, and awkward to carry.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1928"],
      ["Cartridge", "7.62 x 54 mmR"],
      ["Magazine", "47 rounds, in a pan"],
    ],
  },
  "scoped-springfield": {
    fullName: "M1903A4 Springfield",
    article: "M1903 Springfield",
    text: "The sniper's version is called M1903A4. Remington picked the best rifles from its production and mounted a small Weaver telescope that had been sold to hunters. It sits so low that the ordinary sights had to go, and so close to the bolt that rounds go in one by one.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1943"],
      ["Telescope", "Weaver 330, under 3 x"],
      ["Cartridge", ".30-06 Springfield"],
    ],
  },
  "scoped-kar98k": {
    article: "Karabiner 98k",
    text: "Rifles that shot unusually well in the factory were set aside and given a telescope. Many of those enlarged four times and came from makers such as Zeiss. A smaller one, the ZF41, enlarged one and a half times and was so far from the eye that few people liked it.",
    facts: [
      ["Made in", "Germany"],
      ["Telescope", "Mostly 4 x"],
      ["Cartridge", "7.92 x 57 mm Mauser"],
      ["Magazine", "5 rounds"],
    ],
  },
  "scoped-mosin-nagant": {
    article: "Mosin–Nagant",
    text: "The Soviet Union trained snipers by the thousand, women among them. Vasily Zaitsev became famous with this rifle in the ruins of Stalingrad. Its PU telescope enlarges three and a half times and is short, light and hard to break. The bolt handle was bent downwards to clear it.",
    facts: [
      ["Made in", "Soviet Union"],
      ["Telescope", "PU, 3.5 x"],
      ["Cartridge", "7.62 x 54 mmR"],
      ["Magazine", "5 rounds"],
    ],
  },
  bazooka: {
    fullName: "M1 Bazooka",
    article: "Bazooka",
    text: "The first rocket launcher that one soldier could fire at a tank. It got its name from an instrument that the comedian Bob Burns had made out of gas pipe. It reached North Africa in 1942, and some were captured almost at once. Against the front of a Tiger it could do nothing, so its crews learned to wait for the side.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1942"],
      ["Calibre", "60 mm"],
      ["Crew", "2, one to load"],
    ],
  },
  panzerschreck: {
    article: "Panzerschreck",
    text: "German engineers looked at captured Bazookas and built a larger one. Its 88 mm rocket went through nearly any tank of the war. It burned on for a moment after it had left the tube, so the first crews wore gas masks. Later ones got a shield with a small window. The smoke told everybody where the shot had come from.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1943"],
      ["Calibre", "88 mm"],
      ["Name", "Tank terror"],
    ],
  },
  "ptrs-41": {
    article: "PTRS-41",
    text: "In 1941 the Red Army needed something against tanks at once, and got two rifles as long as a grown person. Sergei Simonov's is the one that loads itself, with five rounds of 14.5 mm. When German armour got too thick for it, its crews aimed at tracks, vision slits, trucks and machine-gun nests.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1941"],
      ["Cartridge", "14.5 x 114 mm"],
      ["Magazine", "5 rounds"],
    ],
  },
  "colt-m1911": {
    article: "M1911 pistol",
    text: "Another design of John Browning. The army had asked for a pistol that stops somebody with one hit, and took the .45. It remained the standard sidearm of the United States from 1911 to 1985, through two world wars, Korea and Vietnam. Pistols are still built the way it was.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1911"],
      ["Cartridge", ".45 ACP"],
      ["Magazine", "7 rounds"],
    ],
  },
  luger: {
    fullName: "Luger P08",
    article: "Luger pistol",
    text: "The joint on top bends like a knee with each shot. Georg Luger's pistol needs careful fitting and clean hands, but it points by itself. The 9 mm Parabellum cartridge was made for it, and is the most common pistol cartridge in the world today. No other souvenir was so popular with Allied soldiers.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1908, in the German army"],
      ["Cartridge", "9 x 19 mm Parabellum"],
      ["Magazine", "8 rounds"],
    ],
  },
  "tt-33": {
    fullName: "Tokarev TT-33",
    article: "TT pistol",
    text: "TT stands for Tula and Tokarev, the factory and the designer. It takes much from Browning's pistols and leaves out what can be left out, even the safety catch. Its small cartridge is very fast and goes through things that stop a slower bullet. The PPSh-41 fires the same one.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1933"],
      ["Cartridge", "7.62 x 25 mm Tokarev"],
      ["Magazine", "8 rounds"],
    ],
  },
  spade: {
    fullName: "Entrenching spade",
    article: "MPL-50",
    text: "Every infantry soldier of the war had a small spade, because a hole in the ground saves more lives than a helmet. The best known is fifty centimetres long and was invented by the Danish officer Mads Linnemann in 1869. It served as an oar, a ruler and a frying pan. With a sharpened edge it was also what people reached for in a trench.",
    facts: [
      ["Invented by", "Mads Linnemann, Denmark"],
      ["In", "1869"],
      ["Length", "50 cm"],
      ["Made for", "Digging"],
    ],
  },
  "combat-knife": {
    article: "Combat knife",
    text: "Knives for fighting came back with the trenches of the First World War. In the Second, paratroopers and raiders were the first to get one of their own, such as the American M3 of 1943. Most of them spent the war opening tins and cutting rope.",
    facts: [
      ["Carried by", "All sides"],
      ["Best known", "American M3, British Fairbairn-Sykes"],
      ["Mostly used for", "Tins, rope and crates"],
    ],
  },
  volkssturmgewehr: {
    article: "Volkssturmgewehr",
    text: "In the last months of the war Germany armed old men and boys, and there was hardly anything left to arm them with. Several factories designed rifles that needed few tools and less steel. The best known came from the Gustloff works and used the magazine of the StG 44. It was hardly finished anywhere before the war was.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1945"],
      ["Cartridge", "7.92 x 33 mm Kurz"],
      ["Magazine", "30 rounds, from the StG 44"],
    ],
  },
  "avs-36": {
    article: "AVS-36",
    text: "Sergei Simonov's rifle could fire in bursts, years before anybody else gave such a thing to ordinary soldiers. With a full-size cartridge those bursts went everywhere, and its many fine parts did not like dirt. The Red Army replaced it with the simpler SVT and handed out the rest when every rifle counted.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1936"],
      ["Cartridge", "7.62 x 54 mmR"],
      ["Magazine", "15 rounds"],
    ],
  },
  "fedorov-avtomat": {
    article: "Fedorov Avtomat",
    text: "Vladimir Fyodorov built it in the middle of the First World War, for a light Japanese cartridge of which Russia had plenty. About 3,200 were made, most of them after the revolution. The army put them away again, and took them out of storage for the Winter War against Finland. Some call it the ancestor of all assault rifles.",
    facts: [
      ["Made in", "Russia, then the Soviet Union"],
      ["Designed in", "1915"],
      ["Cartridge", "6.5 x 50 mm Arisaka"],
      ["Magazine", "25 rounds"],
    ],
  },
  owen: {
    fullName: "Owen gun",
    article: "Owen gun",
    text: "Evelyn Owen was a young Australian who built submachine guns as a hobby. The army was not interested, until a neighbour who ran a steel works took a look at one. Its magazine stands on top, which looks wrong and works well, as mud and water fall out below. In the jungle of New Guinea nobody wanted to swap it for anything else.",
    facts: [
      ["Made in", "Australia"],
      ["In service from", "1942"],
      ["Cartridge", "9 x 19 mm Parabellum"],
      ["Magazine", "33 rounds, on top"],
    ],
  },
  "beretta-m38": {
    fullName: "Beretta Model 38",
    article: "Beretta Model 38",
    text: "Tullio Marengoni designed it for Beretta, with a wooden stock and parts as well made as those of a hunting rifle. It has two triggers: one for single shots and one for bursts. Italian paratroopers and police had it first. After 1943 German troops ordered it for themselves, and partisans took it from both.",
    facts: [
      ["Made in", "Italy"],
      ["In service from", "1938"],
      ["Cartridge", "9 x 19 mm Parabellum"],
      ["Triggers", "2"],
    ],
  },
  "pps-43": {
    fullName: "PPS-43",
    article: "PPS submachine gun",
    text: "Alexei Sudayev developed it in Leningrad while the city was under siege, from pressed steel and with very few machines. It went from the workshop to the front line in the same city. It needed about half as much steel as a PPSh-41, and its stock folds over the top, which tank crews and scouts were glad of.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1943"],
      ["Cartridge", "7.62 x 25 mm Tokarev"],
      ["Magazine", "35 rounds"],
    ],
  },
  "mg-34": {
    article: "MG 34",
    text: "It was the first machine gun that was meant for everything: on two legs for a squad, on a tripod for a company, on a ring against aircraft and in the hull of a tank. All of it was milled from solid steel, which took far too long. The MG 42 was built to replace it and never quite did, as the older gun fitted better into tanks.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1936"],
      ["Cartridge", "7.92 x 57 mm Mauser"],
      ["Rate of fire", "Up to 900 rounds a minute"],
    ],
  },
  "maxim-tokarev": {
    article: "Maxim–Tokarev",
    text: "The Red Army wanted a machine gun that one person can carry. Fedor Tokarev took the heavy Maxim, left out the water and the wheels, and gave it a stock. It still weighed about thirteen kilograms. The Degtyaryov gun replaced it within a few years, and many were sent to Spain and to China.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1925"],
      ["Cartridge", "7.62 x 54 mmR"],
      ["Fed by", "Belt"],
    ],
  },
  piat: {
    article: "PIAT",
    text: "Its name stands for Projector, Infantry, Anti Tank. A strong spring throws a rod into the tail of the bomb and sets off a small charge there. That leaves no smoke and no flash, so it could be fired from inside a room. Whoever has cocked the spring lying down remembers it for a long time.",
    facts: [
      ["Made in", "United Kingdom"],
      ["In service from", "1943"],
      ["Bomb", "1.1 kg, shaped charge"],
      ["Range against tanks", "About 105 m"],
    ],
  },
  "walther-p38": {
    article: "Walther P38",
    text: "It was meant to replace the Luger, which was beautiful and far too expensive. A round could stay in the chamber with the hammer down, and the first pull of the trigger cocked it. Most pistols work like that today. The West German army took it up again after the war, under another name.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1940"],
      ["Cartridge", "9 x 19 mm Parabellum"],
      ["Magazine", "8 rounds"],
    ],
  },
  "nagant-m1895": {
    article: "Nagant M1895",
    text: "Léon Nagant from Belgium designed it for the Russian Empire. When it is cocked, the cylinder moves forward and closes the gap to the barrel. So no gas gets out, and it is one of the few revolvers that a silencer works on. It was made for half a century, in two very different countries of the same place.",
    facts: [
      ["Made in", "Belgium, Russia and the Soviet Union"],
      ["In service from", "1895"],
      ["Cartridge", "7.62 x 38 mmR"],
      ["Cylinder", "7 rounds"],
    ],
  },
  welrod: {
    article: "Welrod",
    text: "British engineers at a secret workshop in Welwyn built it for agents and resistance groups. It has no name and no maker's mark on it, and without its grip, which is also the magazine, it looks like a piece of pipe. The bolt is worked by hand, so that nothing but the shot itself makes a sound, and hardly that.",
    facts: [
      ["Made in", "United Kingdom"],
      ["In service from", "1942"],
      ["Cartridge", ".32 ACP or 9 mm"],
      ["Built in the war", "About 2,800"],
    ],
  },
  obrez: {
    article: "Mosin–Nagant",
    text: "Obrez means cut down. In the years of revolution and civil war, people sawed off the barrel and most of the stock of an army rifle, so that it fitted under a coat. What is left fires a full rifle cartridge with a huge flash and hits little. No army ever ordered one, but partisans were not picky.",
    facts: [
      ["Made in", "Sheds and barns"],
      ["Common from", "1917"],
      ["Cartridge", "7.62 x 54 mmR"],
      ["Magazine", "5 rounds"],
    ],
  },
};
