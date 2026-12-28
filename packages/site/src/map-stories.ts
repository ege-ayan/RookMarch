import { MapId } from "@rookmarch/shared/maps/game-map";

export type MapStory = {
  /** Where and when, in a line. */
  setting: string;
  text: string;
  /** From the north to the south. */
  lanes: readonly (readonly [name: string, text: string])[];
  moment: string;
  /** Names of scenes, the widest first, and what is to be seen on each. */
  pictures: readonly (readonly [name: string, alt: string])[];
  /** What it owes to the war itself, and the article about that in the English Wikipedia. */
  real?: { article: string; text: string };
};

export const MAP_STORIES: Readonly<Record<MapId, MapStory>> = {
  [MapId.stalingrad]: {
    setting: "Stalingrad, winter 1942",
    text: "Ruined streets between a bare hill and a river that is frozen hard enough for tanks. Every house has been fought over twice, and it is your turn.",
    lanes: [
      [
        "The factories and the hill",
        "Tractor halls with half a roof in the north, and beside them the Mamayev Kurgan with trenches around two water tanks. Whoever is up there sees who comes.",
      ],
      [
        "The square with the fountain",
        "Six stone children dance around a crocodile while the city burns. Tram lines, burnt-out flats on all sides, and one house by the river that would not give in.",
      ],
      [
        "The goods yard and the ravine",
        "Wagons, sheds and wooden houses at the edge of the steppe. Behind them a ravine leads down to the river, and nobody in the streets can see into it.",
      ],
    ],
    moment:
      "A column of T-34s comes over the ice of the Volga, and the only launcher is on the wrong side of the square.",
    pictures: [
      [
        "stalingrad",
        "The snowed-in city from the air, with its goods yard and burnt-out flats, and two aircraft above it.",
      ],
      ["stalingrad-street", "Soviet infantry follow a tank along the tram lines between tall ruins."],
      ["stalingrad-volga", "Two Soviet tanks and infantry cross the frozen Volga towards the city."],
      ["stalingrad-hall", "Two Soviet soldiers run through a factory hall without a roof while snow falls into it."],
      ["stalingrad-night", "Axis soldiers on a snowy street by moonlight, with the lamps still burning."],
    ],
    real: {
      article: "Battle of Stalingrad",
      text: "From the autumn of 1942 the front ran through streets, stairs and factory halls. The fountain, the hill with the tanks for water, the department store in whose cellar the German commander gave himself up in January 1943, and the house that a handful of soldiers held for about two months all stood there. Here they stand closer together. No Tiger ever fought inside the city, but every side should have its heavy tank.",
    },
  },
  [MapId.elGuettar]: {
    setting: "Tunisia, spring 1943",
    text: "A walled town of clay between two ranges of bare hills, a dry river bed and the only water for miles. Tanks see far here, and so does everybody who waits for them.",
    lanes: [
      [
        "The fort and the mine",
        "A fort of the Foreign Legion with four white towers, phosphate sheds along a railway, and gun pits on the slopes above.",
      ],
      [
        "The town",
        "Narrow streets behind a wall, a market under red awnings, and a minaret from which one sees all of it. Each gate lets a tank in, and few let it out again.",
      ],
      [
        "The oasis",
        "Palms, garden walls and shade along the wadi. South of it lie the ruins of a Roman theatre, in which an army can hide.",
      ],
    ],
    moment: "A dive bomber comes out of the sun, and one tank fewer is on the road to the fort.",
    pictures: [
      ["guettar", "A Lightning banks over a walled desert town with a white minaret, palms and a Roman aqueduct."],
      ["guettar-market", "Three Axis soldiers cross the market square in front of the mosque."],
      ["guettar-fort", "Two Shermans roll past a wrecked lorry towards a desert fort with white towers."],
      ["guettar-oasis", "Allied infantry run along garden walls towards the palms of the oasis."],
      ["guettar-night", "An Allied soldier crosses the market by moonlight, in front of the minaret."],
      ["dogfight", "A Lightning chases a Messerschmitt above the town."],
    ],
    real: {
      article: "Battle of El Guettar",
      text: "On 23 March 1943 tanks of the 10th Panzer Division came down the valley of El Guettar and ran into mines and American guns. It was the first time that American troops beat experienced German tank units, a month after the defeat at the Kasserine Pass. The hills, the oasis and the road are real. The wall around the town, the fort and the theatre are not, or not there: Tunisia has better ones a little further on.",
    },
  },
  [MapId.berlin]: {
    setting: "Berlin, April 1945",
    text: "The last days. A burnt parliament, a gate with five ways through, and what four winters and a month of shells have left of a park.",
    lanes: [
      [
        "The river and the parliament",
        "Bridges over the Spree, a ministry around a court, and a hall with the ribs of a dome over it. The square before it is cut in two by a flooded ditch.",
      ],
      [
        "The park and the great axis",
        "Stumps, craters and a column with an angel of gold. A road wide enough for aircraft runs through it, straight to the gate.",
      ],
      [
        "The city",
        "Courtyards behind courtyards, barricades of trams and rubble, and a tower of concrete that no shell gets through.",
      ],
    ],
    moment: "Somebody has climbed what is left of the dome, and the whole square looks up.",
    pictures: [
      ["berlin", "Ruined streets, the park and the burnt parliament from the air, with a Soviet fighter above them."],
      ["berlin-gate", "Soviet infantry and a heavy tank in front of a tall gate with columns and four copper horses."],
      ["berlin-reichstag", "Soviet soldiers run across a torn-up square towards the parliament."],
      ["berlin-column", "A Tiger and an Axis soldier wait at the foot of the column in the park."],
      ["berlin-night", "A Soviet tank drives towards the gate with its lamps on, under a sky that glows red."],
    ],
    real: {
      article: "Battle of Berlin",
      text: "On 30 April 1945 Soviet soldiers stormed the Reichstag, which had hardly been used since it burned in 1933. The fight for its rooms went on until the city surrendered on 2 May. The gate, the column, the flak tower in the park and the road on which aircraft landed at the end are all where you would look for them, only nearer. Whatever hung on these walls in 1945, we have left it out.",
    },
  },
  [MapId.mortain]: {
    setting: "Normandy, August 1944",
    text: "A town of granite on a slope, with an abbey, a river and small fields behind high hedges. And a hill that sees all of it.",
    lanes: [
      [
        "The abbey and the hill",
        "A waterfall, a cloister and a road that winds up through the woods to a chapel among rocks. From up there you see every road, and everybody on them wants you gone.",
      ],
      [
        "The town",
        "Stone houses around a church, and windows that look down on all of the square. Every road ends here.",
      ],
      [
        "The station and the hedgerows",
        "Orchards, farms and sunken lanes. A tank sees nothing in here until it is much too close.",
      ],
    ],
    moment: "The church tower comes down, and a sniper with it.",
    pictures: [
      ["mortain", "A Norman town from the air, with a river beside it and a Lightning above it."],
      ["mortain-square", "Axis soldiers on the cobbles in front of the church."],
      ["mortain-hill", "Two Allied soldiers behind sandbags beside the chapel on the hill."],
      ["mortain-fields", "A Sherman and infantry on the yard of the station."],
      ["mortain-night", "Allied soldiers walk up a cobbled street towards the church at night."],
      ["drop", "Allied parachutists come down over the church while a fighter turns above them."],
    ],
    real: {
      article: "Operation Lüttich",
      text: "In the night of 7 August 1944 German tanks attacked through Mortain to cut off the armies that had broken out of Normandy. An American battalion was surrounded on the hill above the town. For five days its observers called down artillery on every road that they could see, and the attack failed. About half of them came down again unhurt. The chapel, the abbey, the waterfall and the station are real, too.",
    },
  },
  [MapId.prokhorovka]: {
    setting: "South of Kursk, July 1943",
    text: "Ripe corn from one end to the other, a railway on a bank and hundreds of tanks. It is the map with the longest views, and the one with the most to burn.",
    lanes: [
      [
        "The railway",
        "A bank as high as a house, with a road under it here and there. The station, the brickworks and an armoured train that got no further.",
      ],
      [
        "The collective farm",
        "Stables, a barn as long as a street and a workshop for tractors, with trenches and ditches against tanks on every side.",
      ],
      [
        "The river and its villages",
        "Fords, log bridges, windmills and gardens. A gully that the melting snow has washed out leads around everything, if you do not mind the mud.",
      ],
    ],
    moment: "Two columns of tanks see each other over the sunflowers at the same moment.",
    pictures: [
      [
        "prokhorovka",
        "Three Soviet tanks drive through ripe corn towards an explosion, with a windmill on the horizon.",
      ],
      ["prokhorovka-air", "Two aircraft above fields of corn and sunflowers, a trench and a collective farm."],
      ["prokhorovka-farm", "Axis infantry and a Tiger on the muddy road of the collective farm."],
      ["prokhorovka-night", "A Tiger lights up a barn with its lamps at night."],
      ["column", "Soviet tanks on the road to the farm while a ground-attack aircraft crosses above them."],
    ],
    real: {
      article: "Battle of Prokhorovka",
      text: "On 12 July 1943 the Soviet 5th Guards Tank Army drove straight at a German tank corps between a railway and the river Psel. Hundreds of tanks fought in clouds of dust, some of them close enough to ram each other. The Soviets lost far more of them that day, and still the German offensive was over within days. The corn stood ready to be cut.",
    },
  },
  [MapId.trieste]: {
    setting: "On the Adriatic, 1946",
    text: "The war is over, and two of those who won it fight for a harbour. A white square that is open to the sea, a canal, a castle on a hill, and ships to shoot from.",
    lanes: [
      [
        "The castle and the hills",
        "Walls that you can walk on, three round towers and a breach. Vineyards and stony hills around it, with room for tanks.",
      ],
      [
        "The canal and the old town",
        "A church with a green dome at the end of the water, three bridges, and tall bright houses with a café in every other one.",
      ],
      [
        "The waterfront",
        "Freighters with their gangways down, cranes, sheds and a shipyard. On one headland stands a lighthouse, on the other a white castle.",
      ],
    ],
    moment: "Somebody has carried a machine gun up onto a freighter, and the whole square has a problem.",
    pictures: [
      ["trieste", "A harbour town with red roofs around a wide bay, with ships at its moles and a Lightning above it."],
      [
        "trieste-piazza",
        "Allied infantry run across a wide white square towards the town hall, and a Soviet tank stands in their way.",
      ],
      ["trieste-canal", "A Soviet soldier on the bridge over the canal, with a domed church at its end."],
      ["trieste-castle", "The castle on its hill above the roofs of the old town, among pines."],
      ["trieste-lighthouse", "A red and white lighthouse on a green headland."],
      ["trieste-night", "An Allied soldier on the bridge over the canal at night, in the light of two lamps."],
    ],
    real: {
      article: "Free Territory of Trieste",
      text: "Partisans of Yugoslavia reached Trieste on 1 May 1945, and soldiers from New Zealand a day later. For weeks both held the town with the safety catches off. Churchill named it in 1946 as the southern end of the iron curtain, and until 1954 it belonged to no country at all. It never came to a battle. The square, the canal, the castle and the lighthouse are real.",
    },
  },
  [MapId.vauclairMill]: {
    setting: "In the north of France, at night",
    text: "A walled village with a mill, a church and six closed doors. You start on the farm, and every door that you pay for makes it larger. It belongs to somebody, by the way.",
    lanes: [
      ["The street", "A bakery with rations and an inn with a view. The cheapest way out of the farm."],
      [
        "The mill and its workshops",
        "The armourer has his forge here, the inventor his bench, and the generator its shed. The stream behind it slows you down, and the dead too.",
      ],
      [
        "The churchyard",
        "Rations, graves, a bell that calls them all, and a tower that you can climb. There is one ladder, and Leapers do not need it.",
      ],
      [
        "The flak hill",
        "An orchard with a gun on top that was made for aircraft. The dead do not mind what it was made for.",
      ],
    ],
    moment: "Everybody has put in their last points, the gate falls, and somebody has been waiting behind it.",
    pictures: [
      ["mill-wheel", "The dead wade along the stream past a large wooden mill wheel at night."],
      ["mill-street", "The dead between a bakery and an inn, in the light of a lamp."],
      ["mill-church", "The dead come out of a graveyard beside a stone church."],
      ["mill-farm", "Two soldiers hold the yard of the farm against a crowd at its wall."],
      ["mill-yard", "The Miller stands in front of his mill, with sails on his back and a scythe in his hand."],
      ["mill-guns", "The Stoker climbs over sandbags in the farmyard, in front of somebody with a Thunder Bell."],
    ],
  },
  [MapId.hollenfels]: {
    setting: "In the mountains, in the deepest winter",
    text: "A castle on three terraces, with a frozen moat before it and a mountain behind. You begin at the bottom. The best things are at the top, and so are the best places to die.",
    lanes: [
      [
        "The kitchen court",
        "Rations, blades and a crate, behind the cheapest gate. Saws come out of the ramp if you ask them to.",
      ],
      [
        "The great hall",
        "Long tables under half a roof, the armourer by the fire, and the generator that wakes everything else up.",
      ],
      ["The armoury court", "The quartermaster, a cannon and two ways in. Hold the ramp, and it is yours."],
      [
        "The chapel garden",
        "Snowed-in hedges, a bell that calls them, and an organ that makes them dance. The windows are large. That works both ways.",
      ],
      [
        "The keep",
        "The inventor lives here, next to a telephone. There is a gunner on the roof, and a chute down to the gate for whoever has to leave quickly.",
      ],
    ],
    moment: "The generator starts, every lamp in the castle comes on, and now you see how many there are.",
    pictures: [
      ["hollenfels", "General Winter and his followers on the road below a castle gate with two snowed-in towers."],
      ["hollenfels-yard", "The Butcher crosses the snowy yard of the castle towards somebody with an Arc Lamp."],
      ["hollenfels-hall", "The Colossus fills the great hall, between long tables and under a broken roof."],
      ["hollenfels-garden", "The Undertaker, a Widow and a crowd of the dead beside the chapel."],
      ["hollenfels-keep", "General Winter in front of the keep, whose roof is covered with snow."],
      ["night-trap", "The dead burn in the main gate, where flames come out of pipes in the ground."],
    ],
  },
  [MapId.saltgrave]: {
    setting: "An island in the North Sea, at low tide",
    text: "A fishing port that nobody has sailed to for a while. The sea has gone out, and what lay at its bottom comes up the slipway. Walls stand on both sides of you, so you know where they come from. At first.",
    lanes: [
      [
        "The cannery",
        "Brick, belts and the generator, with the armourer in the corner. From its gangway one can see the ship.",
      ],
      ["The freighter", "It lies out in the mud with a crate in its hold. You can wade there. So can everybody else."],
      ["The boatyard", "The quartermaster between two hulls, and room to run in circles."],
      [
        "The village",
        "A tavern with rations, a green with small houses around it, and a street organ that still plays for whoever has power.",
      ],
      [
        "The lighthouse",
        "The inventor, the telephone, and a ladder to the top. The view is worth it. The dead can climb it, too.",
      ],
    ],
    moment: "Something large walks out of the sea, and the water runs off it for a long time.",
    pictures: [
      ["saltgrave", "The Millpond and a few of the Drowned come over the sand towards the slipway of a small port."],
      ["saltgrave-quay", "The dead climb onto the fish quay in front of somebody with a flamethrower."],
      ["saltgrave-village", "The Bellringer in front of a white tavern, beside a colourful street organ."],
      ["saltgrave-rock", "Saint Elmo and three Wiremen on the rock below a red and white lighthouse."],
      ["saltgrave-ship", "The dead wade through shallow water in front of a stranded freighter and a brick cannery."],
    ],
  },
  [MapId.crossroads]: {
    setting: "Somewhere in France, any year",
    text: "A few houses, a church and two roads. Small enough for four friends to find each other. The dead know the way too, if you ask for them.",
    lanes: [
      ["The gardens", "Hedges and low walls behind the northern houses."],
      ["The main street", "From one end to the other in twenty seconds, if nobody minds."],
      ["The meadow", "Grass, a bunker, and nothing to hide behind."],
    ],
    moment: "The lamps go out, and somebody says that they heard something.",
    pictures: [
      ["crossroads-street", "An Allied soldier with a shotgun runs up the main street towards a flak tank."],
      ["night", "The dead come up the same street at night."],
    ],
  },
};
