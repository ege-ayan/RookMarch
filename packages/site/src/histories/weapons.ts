import type { History } from "./history.ts";

/** By the name of a weapon in its address. */
export const WEAPON_HISTORIES: Readonly<Record<string, History>> = {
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
  springfield: {
    fullName: "M1903 Springfield",
    article: "M1903 Springfield",
    text: "The American rifle of the First World War borrowed so much from Mauser that the United States had to pay for it. By 1941 the Garand was taking its place, but there were not enough of those, and the Marines still landed on Guadalcanal with the Springfield. It stayed on until the end as a sniper's rifle and for firing grenades.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1903"],
      ["Cartridge", ".30-06 Springfield"],
      ["Magazine", "5 rounds"],
    ],
  },
  kar98k: {
    fullName: "Karabiner 98k (Kar98k)",
    article: "Karabiner 98k",
    text: "The name means short carbine 98, after the Mauser action of 1898 inside it. That action was so sound that hunting rifles are still built around it. More than 14 million were made, and it remained the ordinary rifle of the German infantry from the first day of the war to the last.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1935"],
      ["Cartridge", "7.92 x 57 mm Mauser"],
      ["Built", "More than 14 million"],
    ],
  },
  "mosin-nagant": {
    article: "Mosin–Nagant",
    text: "A Russian officer and a Belgian gunmaker both had a hand in this rifle of 1891. It was simple, it did not mind mud or frost, and some 37 million were made. The version of the Second World War is the M1891/30, a little shorter than what the soldiers of the Tsar had carried.",
    facts: [
      ["Made in", "Russia, then the Soviet Union"],
      ["In service from", "1891"],
      ["Cartridge", "7.62 x 54 mmR"],
      ["Built", "About 37 million"],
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
};
