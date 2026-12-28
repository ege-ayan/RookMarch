import type { History } from "./history.ts";

/** Those that only the Night Shift has, by their name in an address. An invention has what it was made of. */
export const NIGHT_WEAPON_HISTORIES: Readonly<Record<string, History>> = {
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
  dragon: {
    fullName: "flamethrower",
    article: "Flamethrower",
    text: "A tank of fuel, a tank of pressed gas, a hose and a small flame at the end. A German engineer built the first modern one shortly after 1900. In the Second World War nearly everybody had them, against bunkers above all. They were empty after a few seconds, and whoever carried one was the first to be aimed at. Ours is made of a garden sprayer and a kitchen boiler.",
    facts: [
      ["Known since", "1901"],
      ["Range", "20 to 40 m"],
      ["Lasts", "About ten seconds"],
    ],
  },
  "arc-lamp": {
    fullName: "Tesla coil",
    article: "Tesla coil",
    text: "Nikola Tesla built his coil in 1891. It turns ordinary current into a voltage so high that it leaps through the air, and he liked to stand beside it and let people watch. It lit lamps that no wire led to. For a while every radio station had something like it. It was never a weapon, whatever the newspapers wrote.",
    facts: [
      ["Invented in", "1891"],
      ["Invented by", "Nikola Tesla"],
      ["Used for", "Radio, medicine and amazement"],
    ],
  },
  icebox: {
    article: "Icebox",
    text: "Before every kitchen had a refrigerator, it had a cupboard lined with cork or tin and a block of ice in it, which somebody brought to the door. The ice was cut from lakes in winter and kept in straw until summer. In 1833 a merchant shipped some from Boston to Calcutta, and enough of it arrived to be sold.",
    facts: [
      ["Common until", "The 1930s"],
      ["Kept cold by", "A block of ice"],
      ["Brought by", "The iceman"],
    ],
  },
  "thunder-bell": {
    fullName: "church bell",
    article: "Church bell",
    text: "Bronze was wanted for the war, and so Germany took about 175,000 bells from the towers of Europe. Most of them never came back. In Britain all bells fell silent in June 1940, because they were to ring only if an enemy landed. When they rang again in November 1942, it was for the victory at El Alamein.",
    facts: [
      ["Made of", "Bronze"],
      ["Heard for", "Several kilometres"],
      ["Not meant to be", "Carried"],
    ],
  },
  nailer: {
    fullName: "nail gun",
    article: "Nail gun",
    text: "Until the middle of the century every nail was driven by hand. The story goes that the first gun for them was thought up for the largest wooden aircraft ever built, the flying boat of Howard Hughes, which flew exactly once. In shops there were none before 1950. Ours came a few years early.",
    facts: [
      ["In shops from", "1950"],
      ["Driven by", "Pressed air"],
      ["Meant for", "Wood"],
    ],
  },
  "turnip-gun": {
    fullName: "turnip winter",
    article: "Turnip Winter",
    text: "In the winter of 1916 the potatoes rotted in German fields, and there was nothing left to eat but turnips: as soup, as bread, as jam and as coffee. People who had lived through it would not touch another for the rest of their lives. We have found a use for them.",
    facts: [
      ["When", "1916 to 1917"],
      ["Eaten as", "Everything"],
      ["Bounces", "Better than one would think"],
    ],
  },
  sawmill: {
    article: "Sawmill",
    text: "Water has cut wood and stone since Roman times: a stone relief from the third century shows a wheel that drives two saws. Round blades came much later. They turn faster, never have to go back, and are the reason why old millers count to eight on their hands.",
    facts: [
      ["Known since", "The 3rd century"],
      ["Driven by", "Water, later steam"],
      ["Blades", "Best left where they are"],
    ],
  },
  "pocket-88": {
    fullName: "8.8 cm Flak",
    article: "8.8 cm Flak 18/36/37/41",
    text: "It was built against aircraft, and could throw a shell to a height of ten kilometres. Then somebody lowered the barrel, and tank crews on every front learned its name. In action it weighed about five tonnes and took a crew of ten or so. Somebody here has sawn it down to what fits on a shoulder, and has not been seen since the first shot.",
    facts: [
      ["Made in", "Germany"],
      ["Muzzle speed", "About 820 m a second"],
      ["Weight in action", "About 5 tonnes"],
      ["In your pocket", "Rather less"],
    ],
  },
  "the-scythe": {
    fullName: "scythe",
    article: "Scythe",
    text: "For hundreds of years it brought in the hay of Europe, and paintings gave it to Death because everybody knew what it did to a meadow. Polish farmers turned the blades upright in 1794 and took Russian guns with them at Racławice. It has to be sharpened all day long. This one does not.",
    facts: [
      ["Made for", "Grass and corn"],
      ["Sharpened", "Every few minutes"],
      ["Former owner", "Tall, says little"],
    ],
  },
  moonbeam: {
    fullName: "searchlight",
    article: "Searchlight",
    text: "A carbon arc burned in front of a mirror as wide as a person is tall, and the beam stood in the sky for miles. In 1944 British crews pointed theirs at the clouds, and the light that came back lit the whole battlefield. Soldiers called it artificial moonlight. We have only made it narrower.",
    facts: [
      ["Light from", "A carbon arc"],
      ["Mirror", "Up to 2 m across"],
      ["Also used as", "Moonlight"],
    ],
  },
  "pocket-organ": {
    fullName: "Katyusha",
    article: "Katyusha rocket launcher",
    text: "Rails on a lorry, sixteen rockets, and all of them gone within ten seconds. The Soviets first used them in July 1941, and named them after a girl in a song. On the other side people heard them howl, looked at the pipes and called them Stalin's organ. Ours is a child's version, and just as hard to keep in tune.",
    facts: [
      ["Made in", "Soviet Union"],
      ["In service from", "1941"],
      ["Rockets", "16 on the usual lorry"],
    ],
  },
  beehive: {
    article: "Beehive",
    text: "Hives were thrown over walls long before there was powder. In November 1914 British and Indian soldiers landed at Tanga in East Africa, and in the middle of the battle swarms of angry bees fell upon both sides. The British went back to their ships. It has been called the battle of the bees ever since.",
    facts: [
      ["Lives in one", "Up to 60,000 bees"],
      ["Tame", "With smoke"],
      ["Aims", "By itself"],
    ],
  },
};
