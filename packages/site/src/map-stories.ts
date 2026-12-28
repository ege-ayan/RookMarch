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
  [MapId.sainteAurore]: {
    setting: "Normandy, 1944",
    text: "A village of slate and tile around a square with a church. You fight for the square and get flanked through the orchard.",
    lanes: [
      [
        "The sunken lane",
        "Hedgerows, orchards and the graveyard behind the church. Tanks seldom come here, and nobody sees far.",
      ],
      ["The square", "Market stalls, a well, and windows on all sides that look down on them. Every road ends here."],
      [
        "The farm road",
        "Wheat, ploughed fields and stone barns. Tanks have it to themselves until somebody brings a Panzerschreck.",
      ],
    ],
    moment: "The church tower comes down, and a sniper with it.",
    pictures: [
      ["aurore", "The village from the air, with the church at the edge of its square."],
      ["aurore-fields", "A Sherman and two riflemen cross a ploughed field towards the village."],
      ["aurore-square", "Axis soldiers between the market stalls on the square."],
      ["drop", "Allied parachutists come down over the church while a fighter turns above them."],
    ],
    real: {
      article: "Bocage",
      text: "The village is made up, the country around it is not. After the landings of June 1944 the Allies were stuck for weeks between the hedgerows of Normandy: earth walls as high as a person, overgrown for centuries, with a machine gun behind every other one. Tanks that climbed over them showed their thin bellies. In the end soldiers welded steel teeth to the front of their Shermans and drove straight through.",
    },
  },
  [MapId.redFoundry]: {
    setting: "Stalingrad, 1942",
    text: "A tractor works that still builds tanks while two armies fight over it. Close, grey and full of holes.",
    lanes: [
      ["The street", "Flats without roofs or floors, and a wrecked tram that everybody hides behind."],
      [
        "The assembly hall",
        "A steel roof on pillars, machines in rows and walkways above them. Most people never leave it.",
      ],
      ["The rail yard", "Wagons, a grain silo and long lines of rails. The only place where a tank can see something."],
    ],
    moment: "Somebody drives a T-34 through the rolling door of the hall, and everybody inside needs a new plan.",
    pictures: [
      ["foundry", "Soviet infantry and a tank come up the railway beside a long brick factory."],
      ["foundry-hall", "Two Soviet soldiers run between the machines of the assembly hall."],
      ["foundry-yard", "A Tiger and Axis infantry between the wagons of the rail yard."],
    ],
    real: {
      article: "Battle of Stalingrad",
      text: "In the autumn of 1942 the north of Stalingrad was a row of giant factories, and the front ran through their halls. Workers of the tractor plant went on repairing tanks until the Germans were at the gate. For weeks a staircase or a boiler room was all that changed hands in a day. The map takes the tractor works, the rail yard and the grain silo, and moves them closer together. No Tiger ever fought inside the city, but it was too good to leave out.",
    },
  },
  [MapId.kasrElWadi]: {
    setting: "Tunisia, 1943",
    text: "A walled town, a dry river bed to creep along, and open desert for everything with an engine. The largest and the brightest.",
    lanes: [
      [
        "The old town",
        "Flat roofs that touch each other, dark rooms and a market. Whoever is up there owns it, for a while.",
      ],
      [
        "The wadi",
        "Deep enough to hide a tank, and full of bends. A way through the middle that nobody can see along.",
      ],
      [
        "The plain",
        "Dunes, wrecks and a hangar. Heavy tanks look at each other across it, and aircraft look at the tanks.",
      ],
    ],
    moment: "A dive bomber comes out of the sun, and one tank fewer is on the plain.",
    pictures: [
      ["kasr", "A twin-engined Lightning banks over flat-roofed houses at the edge of the desert."],
      ["kasr-market", "Two Axis soldiers in the street between the market and the town gate."],
      ["kasr-wadi", "Allied infantry follow the dry river bed towards the hangar."],
      ["dogfight", "A Lightning chases a Messerschmitt above the town."],
    ],
    real: {
      article: "Tunisian campaign",
      text: "The war in North Africa ended in Tunisia. American troops met German armour there for the first time, early in 1943, and lost badly at the Kasserine Pass. Three months later more than 200,000 Axis soldiers gave themselves up around Tunis. Lightnings and Messerschmitts fought over the same desert, and the first Tigers that the Western Allies ever captured were captured here. The town is invented.",
    },
  },
  [MapId.eisbruck]: {
    setting: "On the Elbe, the winter after the war",
    text: "Two armies that were allies stand on either bank of a frozen river. Over the bridge, over the ice, or through the woods?",
    lanes: [
      ["The forest", "Pines so close that nobody sees far, log bunkers and a footbridge for one. Infantry only."],
      [
        "The town",
        "Two bridges that do not meet, and an island with a gate tower between them. Whoever crosses has to turn there.",
      ],
      [
        "The ice road",
        "The river carries tanks. A burst barge, snowdrifts and a fallen railway bridge are all the cover there is.",
      ],
    ],
    moment: "An IS-2 rolls down onto the ice, and everybody on the other bank looks for something that can stop it.",
    pictures: [
      ["eisbruck-river", "The frozen river, its island with the gate tower, and two tanks on the ice."],
      ["eisbruck-bridge", "Allied infantry run over the snowy bridge towards the gate tower."],
      ["eisbruck-forest", "Soviet soldiers behind a log bunker in the snowed-in forest."],
    ],
    real: {
      article: "Elbe Day",
      text: "This battle never took place, and everybody was glad of it. On 25 April 1945 American and Soviet soldiers met at the Elbe near Torgau, shook hands and danced. A few weeks later Churchill had his staff work out what a war against the Soviet Union would look like. They answered that it could not be won quickly, and the plan went into a drawer. The map asks what would have happened if it had not.",
    },
  },
  [MapId.vauclairMill]: {
    setting: "In the north of France, at night",
    text: "A walled village with a mill, a church and six closed doors. You start on the farm, and every door that you pay for makes it larger.",
    lanes: [
      ["The street", "A bakery with rations and an inn with a view. The cheapest way out of the farm."],
      [
        "The mill and its workshops",
        "The armourer has his forge here. The stream behind it slows you down, and the dead too.",
      ],
      [
        "The churchyard",
        "Rations, graves and a tower that you can climb. There is one ladder, and Leapers do not need it.",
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
