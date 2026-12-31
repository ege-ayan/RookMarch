import type { History } from "./history.ts";

/** The second half of them, by their name in an address. */
export const FURTHER_WEAPON_HISTORIES: Readonly<Record<string, History>> = {
  "m3-grease-gun": {
    fullName: "M3 submachine gun",
    article: "M3 submachine gun",
    text: "The Thompson was too dear, so the United States asked a maker of car headlamps for something simpler. The Guide Lamp works in Indiana pressed it out of sheet metal, as if it were another lamp. Soldiers thought that it looked like the tool with which one greases a car, and the name stayed. It fires slowly, which is why it stays on target.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1943"],
      ["Cartridge", ".45 ACP"],
      ["Weight", "3.7 kg, empty"],
    ],
  },
  sten: {
    article: "Sten",
    text: "After Dunkirk Britain needed weapons quickly and had no money for beautiful ones. Shepherd and Turpin drew a gun of a few pipes and pressed parts, and the Enfield works gave it the end of its name. A maker of toys was among those who built it. The resistance all over Europe loved it, because it could be taken apart, hidden, and even copied in a cellar.",
    facts: [
      ["Made in", "United Kingdom"],
      ["In service from", "1941"],
      ["Cartridge", "9 x 19 mm Parabellum"],
      ["Built", "About 4 million"],
    ],
  },
  "m1-carbine": {
    article: "M1 carbine",
    text: "Drivers, gunners and cooks needed something better than a pistol and lighter than a rifle. The carbine weighs about half as much as a Garand and shares little with it but the name. More of them were made than of any other American weapon of the war. Those who had to stop somebody far away with one complained about it, and carried it all the same.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1942"],
      ["Cartridge", ".30 Carbine"],
      ["Built", "More than 6 million"],
    ],
  },
  "stg-44": {
    article: "StG 44",
    text: "Most fights happen within a few hundred metres, for which a rifle cartridge is too strong and that of a pistol too weak. This was the first weapon made in numbers for something in between, with a single shot or many at the turn of a lever. Its name means assault rifle, and that is what everybody has called its descendants since.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1944"],
      ["Cartridge", "7.92 x 33 mm Kurz"],
      ["Built", "About 425,000"],
    ],
  },
  "sawn-off": {
    fullName: "sawn-off shotgun",
    article: "Sawed-off shotgun",
    text: "A shotgun with most of its barrels cut away fits under a coat and spreads its shot at once. In Sicily shepherds kept one against wolves, and called it a lupara. Other people had other uses for it, so the United States put a heavy tax on short shotguns in 1934.",
    facts: [
      ["Made in", "Any shed with a saw"],
      ["Good for", "Doorways"],
      ["Bad for", "Everything else"],
    ],
  },
  "browning-auto-5": {
    article: "Browning Auto-5",
    text: "John Browning called it his best achievement. Winchester would not pay him a share of each one sold, and the head of Remington died on the very afternoon that Browning waited to show it to him. So he took it to Belgium, where it was made for most of the next century. It was the first shotgun to load itself that sold in numbers.",
    facts: [
      ["Made in", "Belgium and the United States"],
      ["Designed in", "1898"],
      ["Calibre", "12 gauge"],
      ["Made until", "1998"],
    ],
  },
  "fg-42": {
    article: "FG 42",
    text: "German paratroopers jumped with little more than a pistol, and their rifles came down in boxes somewhere else. After heavy losses on Crete they were given a weapon that was rifle and machine gun at once, and light enough to jump with. It did all that was asked of it. It was also dear and complicated, and only a few thousand were made.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1943"],
      ["Cartridge", "7.92 x 57 mm Mauser"],
      ["Built", "About 7,000"],
    ],
  },
  bren: {
    article: "Bren light machine gun",
    text: "It began as a Czech design. The first half of its name comes from Brno, where it was born, and the second from Enfield, where it was made. Every British section was built around one. The curved magazine stands on top, so that whoever lies behind it can stay low while a friend changes it. Soldiers said that it was almost too exact for a machine gun.",
    facts: [
      ["Made in", "United Kingdom and Canada"],
      ["In service from", "1938"],
      ["Cartridge", ".303 British"],
      ["Magazine", "30 rounds"],
    ],
  },
  "browning-m1919": {
    article: "M1919 Browning machine gun",
    text: "John Browning's machine gun of 1917 was cooled with water. This one has a barrel in a jacket full of holes, and air does the work. It sat on tripods, in tanks and in nearly everything else that the United States sent to the war. Two people carried it: one the gun, and one the tripod that we have left at home.",
    facts: [
      ["Made in", "United States"],
      ["In service from", "1919"],
      ["Cartridge", ".30-06 Springfield"],
      ["Weight", "14 kg, without the tripod"],
    ],
  },
  panzerfaust: {
    article: "Panzerfaust",
    text: "A tube with a sight, a trigger and a head as large as a melon. It could be explained in a minute and was thrown away after its only shot. The head burned through any tank of the war, if somebody dared to wait until it was near enough. The first ones reached thirty metres, later ones sixty and more.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1943"],
      ["Range", "30 to 100 m"],
      ["Built", "More than 6 million"],
    ],
  },
  "grenade-pistol": {
    fullName: "Kampfpistole",
    article: "Kampfpistole",
    text: "Every army had pistols for coloured signals. Germany gave some of its own a rifled barrel and a sight, and made small grenades to go with them. A later one even had a stock and a hollow charge against tanks. None of them impressed anybody much. Against a crowd that walks slowly up the street, we find it very good.",
    facts: [
      ["Made in", "Germany"],
      ["Made from", "A flare pistol"],
      ["Calibre", "26.6 mm"],
    ],
  },
  webley: {
    fullName: "Webley Revolver",
    article: "Webley Revolver",
    text: "It opens in the middle like a book and throws out all six empty cases at once. British officers carried one from the time of Queen Victoria until long after the Second World War. The cartridge is short and slow and as thick as a thumb. Whoever was hit by it did not ask how fast it had been.",
    facts: [
      ["Made in", "United Kingdom"],
      ["In service from", "1887"],
      ["Cartridge", ".455 Webley"],
      ["Weight", "1.1 kg"],
    ],
  },
  "mauser-c96": {
    article: "Mauser C96",
    text: "People call it the broomhandle, after its grip. A young officer by the name of Churchill had one with him in the Sudan in 1898 and thought highly of it. Workshops in Spain and China copied it, and some of the copies fired by themselves for as long as the trigger was held. So Mauser built one that did the same, and nobody could hold it still either.",
    facts: [
      ["Made in", "Germany"],
      ["In service from", "1896"],
      ["Cartridge", "7.63 x 25 mm Mauser"],
      ["Built", "About a million"],
    ],
  },
  "fire-axe": {
    fullName: "axe",
    article: "Axe",
    text: "One of the oldest tools there are, and older than its own handle: the first ones were stones held in a hand. During the war it stood in every fire station, on every ship and beside many a door, to get people out of burning houses. The pick on its back is for roofs and locks.",
    facts: [
      ["Made in", "Every village"],
      ["In service from", "The Stone Age"],
      ["Magazine", "None"],
    ],
  },
  "cavalry-sabre": {
    fullName: "sabre",
    article: "Sabre",
    text: "The war had more horses in it than people think, and some of their riders still had a blade at the saddle. Soviet cavalry rode all the way to Germany. In August 1942 some six hundred Italian horsemen charged with drawn sabres near the Don, and broke through. It was one of the last times that this worked.",
    facts: [
      ["Made in", "Every country with horses"],
      ["Known since", "The 17th century, in the west"],
      ["Good for", "One hand, and the other for the reins"],
    ],
  },
  sledgehammer: {
    article: "Sledgehammer",
    text: "A block of steel on a long handle, for posts, rails and walls. In towns soldiers used whatever they had to get from one house into the next without ever stepping into the street. In 1942 the Allies gave its name to a plan for a landing in France that same year. It was thought better of.",
    facts: [
      ["Made in", "Every forge"],
      ["Weight", "Up to 9 kg"],
      ["Needs", "Two hands and room"],
    ],
  },
  pitchfork: {
    article: "Pitchfork",
    text: "In May 1940 the British government asked on the radio for people to defend their villages. A quarter of a million came within a week, and there were no weapons for them. So they brought shotguns, golf clubs and what stood in the barn. Nobody ever landed, and we will never know how it would have gone.",
    facts: [
      ["Made in", "Every village"],
      ["Made for", "Hay"],
      ["Prongs", "Two to five"],
    ],
  },
};
