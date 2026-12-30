import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

/** How to survive each of the dead, for its own page. */
export const DEAD_ADVICE: Readonly<Record<ZombieKind, readonly string[]>> = {
  [ZombieKind.guest]: [
    "It runs a little slower than you sprint. Back away and fire, and turn round before your back meets a wall.",
    "Aim for the head. It pays extra, and every bullet that you save is one for the next guest.",
    "Without legs it crawls, and it still bites. Look down now and then.",
  ],
  [ZombieKind.runner]: [
    "It is there before the others are. Shoot the ones in field grey first.",
    "It takes less than a guest does. A shotgun or a blade is quicker than aiming.",
    "Sprinting saves you, but only for as long as you do not shoot. Know where you are running to.",
  ],
  [ZombieKind.creeper]: [
    "It is below where you aim. Lower your sights before it is there, not after.",
    "It takes little more than half of what a guest takes. One good load of shot does for several.",
    "It likes the furniture. Fight where the floor is empty.",
  ],
  [ZombieKind.trencher]: [
    "The breastplate takes more than the body behind it. The head has no such thing.",
    "Shoot its legs, and it lies down behind its own armour.",
    "Fire, frost and lightning do not care about iron.",
  ],
  [ZombieKind.drowned]: [
    "Shoot it from far away. What it leaves behind hurts and slows you.",
    "It swells up for almost a second before it bursts. That is your second, not its.",
    "In the middle of its friends, it does your work for you.",
  ],
  [ZombieKind.howler]: [
    "You hear the siren before you see it. Drop everything and look for it.",
    "It cranks for three seconds, and a good hit is enough to stop that. Killing it can wait.",
    "It keeps its distance. Stairs and galleries are where it likes to stand.",
  ],
  [ZombieKind.leaper]: [
    "It crouches for half a second before it jumps. Step aside then, not back.",
    "Pinned to the floor, you wait for a friend to shoot it off you. Any hit will do.",
    "It never comes for somebody who plays alone.",
  ],
  [ZombieKind.doorman]: [
    "The door stops bullets. It does not stop a grenade, and it does not cover the legs.",
    "One of you keeps it busy, and the other walks around it. Alone, run a circle around the nearest sofa.",
  ],
  [ZombieKind.cinder]: [
    "Where it falls, the floor burns. Let it fall somewhere else.",
    "What it carries on its back burns best. A hit there counts three times.",
    "Fire does nothing to it. Whoever has the Dragon should leave it to the others.",
  ],
  [ZombieKind.courier]: [
    "Hit the satchel at its side from afar, and it goes off among its colleagues.",
    "Once it stops in front of you, you have less than a second. Run, do not shoot.",
  ],
  [ZombieKind.digger]: [
    "It goes under when it is far away, and comes up right beside you. The boards shake first.",
    "Take a few steps and turn round. Then you have its back.",
    "If it is close already, it does not dig. Keep it close, and be the quicker one.",
  ],
  [ZombieKind.wireman]: [
    "Its lightning needs to see you. A door frame is enough.",
    "It takes aim for almost a second, and its hands light up. That is your moment, not its.",
    "The Arc Lamp and electric wires only tickle it.",
  ],
  [ZombieKind.shade]: [
    "Two pale eyes are all that you see of it. Point your torch at the dark, not at the crowd.",
    "It whispers when it is close. If you hear that and see nobody, turn round.",
    "It hits harder than others and takes less. Whoever sees it first wins.",
    "A White Lady from the bar helps. That is what she is for.",
  ],
  [ZombieKind.widow]: [
    "She sits and weeps, and does nothing at all until somebody shoots at her or comes too close.",
    "Then she is faster than you are, and two blows are plenty.",
    "Take another way. If she has to go, use everything that you have, all at once, and from far away.",
  ],
  [ZombieKind.patient]: [
    "It stands still for as long as somebody looks at it. Behind your back it is faster than anything else in the house.",
    "Shoot it while it stands. It takes a lot, and it does not mind fire, frost or lightning.",
    "Two of you, back to back, see nearly everything. Alone, take a corner and keep all of them in the picture.",
    "Reloading is fine. Looking down at it is not.",
  ],
  [ZombieKind.porter]: [
    "There is company in the trunk. Let him fall far away from you, or in front of something that burns.",
    "He is slow and takes a lot. Have a full magazine before he puts it down.",
  ],
  [ZombieKind.impostor]: [
    "It lies there under a friend's name. Look at who is still standing before you run to help.",
    "It waits until you are close. One shot from afar ends the play.",
    "If you play alone, nobody has called for you. Nobody.",
  ],
  [ZombieKind.butcher]: [
    "He jumps from up to seventeen metres away and shakes the floor where he lands. When he crouches, leave.",
    "What he has eaten glows in his belly. He faces you all the time, and so does his weak spot.",
    "Give him the ballroom. In the kitchen he is at home.",
  ],
  [ZombieKind.stoker]: [
    "His breath reaches nine metres, and what he shovels reaches thirty. Behind a wall you are safe from both.",
    "Nothing slows him, and he does not burn. Lead works, best on the furnace on his back.",
    "He walks straight through tables. Do not hide behind one.",
  ],
  [ZombieKind.concierge]: [
    "He turns to the desk bell before he strikes it, and shows you the keys on his back. Shoot them.",
    "Then it is dark for three and a half seconds, and he will stand right behind whoever is furthest from their friends. Turn round before the light is back.",
    "Stay together, and he has only one place to appear in. Alone, put your back to a wall, and he comes from in front.",
    "Once he is hurt, he has the luggage brought. Shoot the porters where they come in.",
  ],
  [ZombieKind.soprano]: [
    "A shot is the loudest thing that you can do, then a sprint, then a step. Crouch, hold your fire, and you are not there.",
    "She takes a breath before she rushes to where she heard something. Be elsewhere by then.",
    "Somebody should make a noise far away from the others. An alarm clock does that without complaint.",
    "Her high note bursts the lamps and bares her throat. That is the moment for everything that you have saved.",
  ],
  [ZombieKind.foreman]: [
    "While the clock on his chest runs, whoever falls near him gets up again. Do not waste ammunition on them.",
    "Break the clock first. It stays broken for a quarter of a minute, and then he winds it up again. Hit him hard enough while he does, and he has to start over.",
    "When the clock is broken, his heart is open behind it. Then the others stay down as well.",
    "He charges, and he stamps. Go aside for the one, and jump for the other.",
  ],
  [ZombieKind.marshal]: [
    "He holds up a card before it counts. Look at the suit, not at him.",
    "Spades: they dig themselves out around you. Clubs: jump when his fists come down.",
    "Hearts: he heals, until enough of you have hit him hard enough. Diamonds: nothing gets through from the front, so go round.",
    "He throws seven cards at a time, and they are sharp. A pillar is worth more than distance.",
    "Come with a weapon that has been to the polisher more than once, and with four drinks in you.",
  ],
};
