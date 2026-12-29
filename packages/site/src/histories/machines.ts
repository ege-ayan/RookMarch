import type { History } from "./history.ts";

/** By the name of a tank, an aircraft or a fixed gun in its address. */
export const MACHINE_HISTORIES: Readonly<Record<string, History>> = {
  sherman: {
    fullName: "M4 Sherman",
    article: "M4 Sherman",
    text: "It was not the strongest tank of the war, but it started in the morning, it fitted onto ships, and there was always another one. British crews first took it into battle at El Alamein in 1942. After that it fought on nearly every front, also in the Red Army. Close to 50,000 were built.",
    facts: [
      ["Made in", "United States"],
      ["First battle", "El Alamein, 1942"],
      ["Gun", "75 mm, later 76 mm"],
      ["Crew", "5"],
    ],
  },
  pershing: {
    fullName: "M26 Pershing",
    article: "M26 Pershing",
    text: "The American answer to the Tiger arrived when the war was nearly over. The first twenty reached the front in February 1945. One of them met a Panther below the cathedral of Cologne, and an army cameraman filmed the duel. Its 90 mm gun came from an anti-aircraft gun, just like that of its rival.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1945"],
      ["Gun", "90 mm"],
      ["Crew", "5"],
    ],
  },
  skink: {
    article: "Skink anti-aircraft tank",
    text: "The rarest machine in the game. Canada put four 20 mm guns into a closed turret on its own version of the Sherman. By the time it worked, there were hardly any German aircraft left to shoot at, and only three were built. One toured the Canadian regiments early in 1945 and turned its guns on ground targets instead.",
    facts: [
      ["Made in", "Canada"],
      ["Tried in battle", "February and March 1945"],
      ["Guns", "Four 20 mm Polsten"],
      ["Built", "3"],
    ],
  },
  "panzer-iv": {
    article: "Panzer IV",
    text: "It was planned to support other tanks with a short gun. When the others turned out too weak for the T-34, it got a long one and became the backbone of the German armoured divisions. No other German tank was built throughout the whole war. More than 8,000 left the factories.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1939"],
      ["Gun", "75 mm"],
      ["Crew", "5"],
    ],
  },
  tiger: {
    fullName: "Tiger I",
    article: "Tiger I",
    text: "Ten centimetres of armour at the front and an 88 mm gun: when it appeared in 1942, hardly anything could stop it from ahead. It was also heavy, thirsty and hard to repair, and many were blown up by their own crews after a breakdown. Only about 1,350 were built, but every Allied soldier reported having seen one.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1942"],
      ["Gun", "88 mm"],
      ["Built", "About 1,350"],
    ],
  },
  wirbelwind: {
    article: "Wirbelwind",
    text: "The name means whirlwind. Damaged Panzer IVs came back from the front, lost their turret and got a new one with nine sides, no roof and four 20 mm guns. Around a hundred were converted from 1944 on. They drove with the tanks to keep fighter-bombers away, and were feared by infantry.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1944"],
      ["Guns", "Four 20 mm Flak 38"],
      ["Built", "About 100"],
    ],
  },
  "t-34": {
    article: "T-34",
    text: "Sloping armour, wide tracks and a gun that went through anything Germany had in 1941. It was rough inside and hard to see out of, but it could be built fast, and in Stalingrad tanks were driven from the factory straight to the front. Tens of thousands were made during the war, and later ones carried an 85 mm gun.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1940"],
      ["Gun", "76 mm, later 85 mm"],
      ["Crew", "4, later 5"],
    ],
  },
  "is-2": {
    article: "IS-2",
    text: "IS are the initials of Stalin in Russian. Its 122 mm gun was meant for bunkers as much as for tanks. Shell and charge went in one after the other, so it fired two or three times a minute and had only 28 rounds with it. It led the way into the streets of Berlin.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1944"],
      ["Gun", "122 mm"],
      ["Crew", "4"],
    ],
  },
  "zsu-37": {
    article: "ZSU-37",
    text: "The Red Army wanted an anti-aircraft gun that could keep up with its tanks. It put the 37 mm gun 61-K into an open turret on the hull of the light self-propelled gun SU-76M. Only a few were ready before the war ended. Production went on until 1948 and came to 375.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In production", "1944 to 1948"],
      ["Gun", "37 mm 61-K"],
      ["Built", "375"],
    ],
  },
  mustang: {
    fullName: "P-51 Mustang",
    article: "North American P-51 Mustang",
    text: "Britain ordered it, and its first engine left it short of breath up high. Then somebody tried the Merlin engine of the Spitfire, and it became one of the best fighters of the war. With tanks under its wings it could fly with the bombers to Berlin and back, which no one had thought possible.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1942"],
      ["Guns", "Six .50 machine guns, as the P-51D"],
      ["Built", "More than 15,000"],
    ],
  },
  lightning: {
    fullName: "P-38 Lightning",
    article: "Lockheed P-38 Lightning",
    text: "Two engines, two tails and all guns in the nose, so that they hit at any distance and not only where their lines cross. In the Pacific it was the aircraft of the most successful American pilots. In April 1943 Lightnings flew hundreds of kilometres over the sea to shoot down Admiral Yamamoto.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1941"],
      ["Guns", "One 20 mm cannon, four .50 machine guns"],
      ["Built", "About 10,000"],
    ],
  },
  dauntless: {
    fullName: "SBD Dauntless",
    article: "Douglas SBD Dauntless",
    text: "Slow, and already due for replacement when it won the war's most important battle at sea. At Midway in June 1942 Dauntlesses sank four Japanese carriers, three of them within minutes. The holes in its flaps kept it steady in a dive. Crews said that SBD stood for slow but deadly.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1940"],
      ["Crew", "2"],
      ["Built", "Nearly 6,000"],
    ],
  },
  messerschmitt: {
    fullName: "Messerschmitt Bf 109",
    article: "Messerschmitt Bf 109",
    text: "It flew in Spain in 1937 and was still being built when Germany surrendered. No other fighter has been made in such numbers, about 34,000. The most successful pilots of all time flew it. Its narrow undercarriage was less kind, and many were lost at take-off and landing.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1937"],
      ["Crew", "1"],
      ["Built", "About 34,000"],
    ],
  },
  "focke-wulf": {
    fullName: "Focke-Wulf Fw 190",
    article: "Focke-Wulf Fw 190",
    text: "When it turned up over the Channel in 1941, the British had nothing like it, until a German pilot landed one in Wales by mistake. A broad radial engine made it tough and quick to roll. It carried so many cannons that it was also sent against bombers and tanks.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1941"],
      ["Engine", "BMW 801, 14 cylinders"],
      ["Built", "More than 20,000"],
    ],
  },
  stuka: {
    fullName: "Ju 87 Stuka",
    article: "Junkers Ju 87",
    text: "Stuka is short for the German word for dive bomber. It fell almost straight down on its target, and an automatic system pulled it out in case the pilot had fainted. Sirens on its legs were there to frighten whoever was below. Where the other side had fighters, it was shot down in large numbers.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1936"],
      ["Crew", "2"],
      ["Best known for", "Its sirens"],
    ],
  },
  "yak-9": {
    fullName: "Yakovlev Yak-9",
    article: "Yakovlev Yak-9",
    text: "A small, light fighter that was at its best low above the front, where most of the fighting in the east took place. It first flew missions near Stalingrad late in 1942. Its makers gave it more fuel, larger guns or room for bombs as needed. It became the Soviet fighter built in the largest number.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1942"],
      ["Crew", "1"],
      ["Built", "More than 16,000"],
    ],
  },
  "la-5": {
    fullName: "Lavochkin La-5",
    article: "Lavochkin La-5",
    text: "The aircraft before it was so slow that Semyon Lavochkin was about to lose his design bureau. So he fitted a much stronger radial engine to the same wooden body, and it flew better than anybody had hoped. Ivan Kozhedub, the most successful Allied fighter pilot, won most of his fights in aircraft of this family.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1942"],
      ["Guns", "Two 20 mm cannons"],
      ["Built", "Nearly 10,000"],
    ],
  },
  "il-2": {
    fullName: "Il-2 Sturmovik",
    article: "Ilyushin Il-2",
    text: "Engine and pilot sit in a tub of armour that is part of the body. Stalin wrote to a slow factory that the Red Army needed it like air and like bread. More than 36,000 were built, more than of any other military aircraft. The real one attacked low and flat. In the game it dives, like the Stuka and the Dauntless.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1941"],
      ["Crew", "1, later 2"],
      ["Built", "More than 36,000"],
    ],
  },
  "fixed-bofors-gun": {
    fullName: "Bofors 40 mm gun",
    article: "Bofors 40 mm L/60 gun",
    text: "A Swedish gun that nearly everybody used, some of them on both sides of the same battle. Clips of four shells go in from above, and it fires about two a second. It stood on fields, on trucks and on almost every large Allied ship. Improved versions are still in service.",
    facts: [
      ["Made in", "Sweden, and under licence"],
      ["In service from", "The 1930s"],
      ["Calibre", "40 mm"],
      ["Rate of fire", "About 120 rounds a minute"],
    ],
  },
  "fixed-browning-machine-gun": {
    fullName: "Browning M1919",
    article: "M1919 Browning machine gun",
    text: "The model is the M1919, the air-cooled version of John Browning's machine gun. A jacket with holes keeps hands away from the barrel and lets the air in. It was mounted on tripods, jeeps and in nearly every American tank. It fires slower than its German rival, but it can go on for longer.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1919"],
      ["Cartridge", ".30-06 Springfield"],
      ["Feed", "Belt of 250 rounds"],
    ],
  },
  "fixed-90-mm-gun": {
    fullName: "90 mm gun M1",
    article: "90 mm gun M1/M2/M3",
    text: "It guarded American airfields and ports against high bombers. With radar and shells that sensed their target it later brought down flying bombs on their way to London. Like the German 88 it was also good against tanks, and a version of it went into the Pershing.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1940"],
      ["Calibre", "90 mm"],
      ["Made for", "Aircraft at great height"],
    ],
  },
  "fixed-flak-gun": {
    fullName: "3.7 cm Flak 36",
    article: "3.7 cm Flak 18/36/37",
    text: "Flak is short for the German word for anti-aircraft gun, and has become an English one. The medium guns of 37 mm stood around bridges, airfields and columns on the march. Pilots who flew low feared them more than any fighter.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "The 1930s"],
      ["Calibre", "37 mm"],
      ["Made for", "Aircraft that fly low"],
    ],
  },
  "fixed-mg-42": {
    fullName: "MG 42 on a tripod",
    article: "MG 42",
    text: "On a tripod with springs, the light machine gun of a squad became a heavy one. Whoever fired it could stay below the edge of the trench and aim through a periscope. In Normandy such nests held up whole companies until somebody got around the side. That still works here.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1942"],
      ["Mount", "Lafette 42, with springs"],
      ["Rate of fire", "About 1200 rounds a minute"],
    ],
  },
  "fixed-88-mm-gun": {
    fullName: "8.8 cm Flak 88",
    article: "8.8 cm Flak 18/36/37/41",
    text: "Probably the best-known gun of the war. It was built to reach bombers, but its crews found out in Spain that it goes through tanks just as well. In France and in the desert it was often the only thing that stopped heavy Allied armour. Its shape is large and hard to hide, and that was its weakness.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1933"],
      ["Calibre", "88 mm"],
      ["Rate of fire", "15 to 20 rounds a minute"],
    ],
  },
  "fixed-61-k-gun": {
    fullName: "37 mm 61-K",
    article: "37 mm automatic air defense gun M1939 (61-K)",
    text: "The Soviet gun against low aircraft goes back to the Swedish Bofors, scaled down to 37 mm. Regiments of it covered crossings, stations and tanks. After the war it was sent all over the world, and some armies still have it.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1939"],
      ["Calibre", "37 mm"],
      ["Also carried by", "The ZSU-37"],
    ],
  },
  "fixed-maxim-gun": {
    fullName: "Maxim M1910",
    article: "PM M1910",
    text: "Hiram Maxim built the first real machine gun in 1884, and this is its Russian grandchild. The barrel lies in a jacket of water, so it can fire for as long as there are belts. In winter the crew filled it with snow. On its small iron wheels it weighs more than 60 kilograms.",
    facts: [
      ["Made in", "Russia, then the Soviet Union"],
      ["In service from", "1910"],
      ["Cartridge", "7.62 x 54 mmR"],
      ["Cooling", "Water, or snow"],
    ],
  },
  "fixed-85-mm-gun": {
    fullName: "85 mm 52-K",
    article: "85 mm air defense gun M1939 (52-K)",
    text: "It defended Moscow and Leningrad against bombers, and stopped tanks in 1941 when nothing else could. When the Tiger appeared, Soviet engineers turned to this gun. What they made of it went into the tank destroyer SU-85 and the later T-34.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1939"],
      ["Calibre", "85 mm"],
      ["Made for", "Aircraft at great height"],
    ],
  },
  jeep: {
    fullName: "Willys MB jeep",
    article: "Willys MB",
    text: "The American army asked for a small car with four driven wheels and gave the companies 49 days to build one. More than 600,000 came of it, and they went everywhere: with wounded on the bonnet, with railway wheels, or with a machine gun on a post. Nobody knows for sure where the name comes from.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1941"],
      ["Built", "About 640,000"],
      ["Engine", "60 hp"],
    ],
  },
  sidecar: {
    fullName: "BMW R75 with sidecar",
    article: "BMW R75",
    text: "The wheel of its sidecar is driven as well, and it has a reverse gear, so it gets through sand and mud where other motorcycles are pushed. It was built for North Africa and drove in Russia too. Scouts and messengers rode it, often with a machine gun on the sidecar.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1941"],
      ["Engine", "750 cc, 26 hp"],
      ["Driven wheels", "2 of 3"],
    ],
  },
  "gun-lorry": {
    fullName: "GAZ-AA with four Maxim guns",
    article: "GAZ-AA",
    text: "The lorry was a Ford, built under licence in Gorky, and carried a ton and a half. The four Maxim guns were a mount against low aircraft from 1931, and stood on roofs, trains and lorries like this one. Lorries of this type also crossed the ice of Lake Ladoga with flour for Leningrad.",
    facts: [
      ["Made in", "Soviet Union"],
      ["Lorry built from", "1932"],
      ["Guns", "Four Maxim M1910"],
      ["Load", "1.5 t"],
    ],
  },
};
