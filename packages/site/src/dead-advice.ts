import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

/** How to survive each of the dead, for its own page. */
export const DEAD_ADVICE: Readonly<Record<ZombieKind, readonly string[]>> = {
  [ZombieKind.shambler]: [
    "Let them come close, and aim for the head. Every bullet that you save is a bullet for the next one.",
    "Without legs it crawls, and it still bites. Look down now and then.",
  ],
  [ZombieKind.jogger]: [
    "They arrive before the crowd does. Deal with them while the others are still on their way.",
    "You are a little faster, even walking. Walk away, turn, fire, walk away.",
  ],
  [ZombieKind.sprinter]: [
    "It takes less than the others. A shotgun or a spade is quicker than aiming.",
    "Put your back against a wall. They like the side that nobody watches.",
  ],
  [ZombieKind.creeper]: [
    "It is below where you aim. Lower your sights before it is there, not after.",
    "It takes little more than half of what a Shambler takes. One good load of shot does for several.",
    "A wall of sandbags slows it down more than any other.",
  ],
  [ZombieKind.trencher]: [
    "The breastplate takes more than the body behind it. The head has no such thing.",
    "Shoot its legs, and it lies down behind its own armour.",
    "Fire, frost and lightning do not care about iron.",
  ],
  [ZombieKind.drowned]: [
    "Shoot it from far away. What it leaves behind hurts and slows you.",
    "In the middle of its friends, it does your work for you.",
  ],
  [ZombieKind.howler]: [
    "You hear the siren before you see it. Drop everything and look for it.",
    "It cranks for four seconds, and one hit is enough to stop that. Killing it can wait.",
  ],
  [ZombieKind.leaper]: [
    "It goes for whoever has walked off. Stay where a friend can see you.",
    "Pinned to the ground, you can only wait for a friend to shoot it off you. Any hit will do.",
  ],
  [ZombieKind.doorman]: [
    "The door stops bullets. It does not stop a grenade, and it does not cover the legs.",
    "One of you keeps it busy, and the other walks around it.",
  ],
  [ZombieKind.conscript]: [
    "It stands still to aim, for about a second. Take a step to the side then, and shoot back.",
    "It only fires from afar. Run up to it, and it has forgotten that it has a rifle.",
    "Two of them behind a crowd are worse than ten in front of you. Look for the hats at the back.",
  ],
  [ZombieKind.cinder]: [
    "Where it falls, the ground burns. Let it fall somewhere else.",
    "The can on its back is what burns best. A hit there counts three times.",
    "Fire does nothing to it. Whoever carries the Dragon should leave it to the others.",
  ],
  [ZombieKind.courier]: [
    "Hit the satchel at its side from afar, and it goes off among its friends.",
    "Once it stops in front of you, you have less than a second. Run, do not shoot.",
    "In a wave of special deliveries, each of them has one. Keep moving, and keep your distance.",
  ],
  [ZombieKind.digger]: [
    "It goes under when it is far away, and comes up right beside you. The ground shakes first.",
    "Take a few steps and turn around. Then you have its back.",
    "If it is close already, it does not dig. Keep it close, and be the quicker one.",
  ],
  [ZombieKind.sawbones]: [
    "Every few seconds it gives half of their health back to all of them around it. You are shooting for nothing until it is gone.",
    "It keeps behind the others. Get up onto something, and look for the white coat.",
    "What kills at once cannot be sewn together. Heads, rockets, traps.",
  ],
  [ZombieKind.drummer]: [
    "Everybody who hears the drum walks faster. When a crowd speeds up for no reason, listen for it.",
    "It walks slowly itself, and comes last. One of you with a rifle can end the concert.",
  ],
  [ZombieKind.spitter]: [
    "It spits from six metres to more than twenty, and always at where you are standing. So do not stand.",
    "Its puddles make a good corner a bad one. Have a second one in mind.",
  ],
  [ZombieKind.frostbite]: [
    "It breaks where it falls, and the ground there freezes. Nobody gets away quickly over ice.",
    "Frost does nothing to it. Fire does.",
    "It is slow, and it can take a lot. Leave it for the end, but not for the middle of your way out.",
  ],
  [ZombieKind.wireman]: [
    "Its lightning needs to see you. A door frame is enough.",
    "It takes aim for almost a second, and its hands light up. That is your moment, not its.",
    "The Arc Lamp and electric wires only tickle it.",
  ],
  [ZombieKind.shade]: [
    "Two pale eyes are all that you see of it. Point your torch at the dark, not at the crowd.",
    "Carrots help. They really do.",
    "It hits harder than others and takes less. Whoever sees it first wins.",
  ],
  [ZombieKind.widow]: [
    "She sits and weeps, and does nothing at all until somebody shoots at her or comes too close.",
    "Then she is faster than you are, and two blows are plenty.",
    "If she has to go, do it together: everything that you have, all at once, and from far away.",
  ],
  [ZombieKind.ox]: [
    "When it stamps, it is about to charge. Step to the side, not back.",
    "Brick does not stop it. If it runs into something harder, you have a few seconds with its back.",
    "The lantern on its back hurts it three times as much as anything else.",
  ],
  [ZombieKind.butcher]: [
    "He jumps from up to seventeen metres away and shakes the floor where he lands. When he crouches, leave.",
    "What he has eaten glows in his belly. He faces you all the time, and so does his weak spot.",
    "Indoors he is at home. Meet him in the open.",
  ],
  [ZombieKind.undertaker]: [
    "Every few seconds he calls up five more, right around you. Do not let the fight take long.",
    "He leaves through the ground when you are far away. Stay within ten metres, and he stays too.",
    "The coffin on his back is where it hurts.",
  ],
  [ZombieKind.stoker]: [
    "His breath reaches nine metres, and what he shovels reaches thirty. Behind a wall you are safe from both.",
    "He does not burn, and he does not mind frost. Lead works, best on the furnace behind his shoulders.",
    "Do not stand on wood, and do not stand where you stood before.",
  ],
  [ZombieKind.bellringer]: [
    "He lifts the bell before he strikes it. Be twelve metres away by then, or in the air.",
    "Right after a stroke he needs six seconds for the next. That is when you go for the chest.",
    "If you are thrown about anyway, at least let it be away from the crowd.",
  ],
  [ZombieKind.sapper]: [
    "His satchels come in threes, and each takes a moment to go off. Run towards him, between them.",
    "Steel plates cover his front. Rockets open them, and two kegs of powder on his back do the rest.",
    "He digs, too. When he is gone, look behind you.",
  ],
  [ZombieKind.matron]: [
    "She heals all within twenty metres by more than half. Kill her first or kill nobody.",
    "The light in her chest is her weak spot, and she carries it in front of her. Aim there and nowhere else.",
    "Her medicine comes in three puddles. Do not run in a straight line away from her.",
  ],
  [ZombieKind.hussar]: [
    "He charges, turns, and charges again, with hardly a pause. A tree, a pillar or a well between you helps.",
    "He only rides at whom he can see. Use a corner to catch your breath.",
    "The music box on the back of the horse is open every time that he has ridden past.",
  ],
  [ZombieKind.oldIron]: [
    "Save your rockets for this one. They take the plates off its front, and the gun with them.",
    "Keep moving. Someone in front of it, someone behind it, and never the same person for long.",
    "The furnace on its back is what keeps it going. Put it out.",
  ],
  [ZombieKind.organist]: [
    "All nine pipes fire at once, after a long breath. When he stands still and leans back, get behind stone.",
    "He calls six of the choir at a time. One of you should have nothing else to do than those.",
    "The bellows are behind the pipes on his back, so somebody has to get around him.",
  ],
  [ZombieKind.millpond]: [
    "Fire goes out on it, and frost and lightning do not bother it either. Bring lead.",
    "It throws five puddles at once, so the ground gets smaller by the minute. Lead it from one place to the next.",
    "What it calls are the Drowned. Shoot them while they stand beside it.",
    "Something shines in its belly that did not come from the pond.",
  ],
  [ZombieKind.bertha]: [
    "Three shells at a time, and none of them cares about walls. Do not defend a house. Use it once, and leave.",
    "Close to her she cannot fire, but she can stamp. Ten metres is about right.",
    "Rockets take her plates off. The shells on her back explain themselves.",
  ],
  [ZombieKind.baron]: [
    "He jumps higher than the houses and comes down on whoever he likes least. Watch his shadow, and run when the propeller howls.",
    "Between two jumps he fires twelve rounds in a row. A wall between you is worth more than distance.",
    "To a group he brings Leapers. Stay in pairs. Whoever plays alone gets ordinary ones instead.",
    "The engine is on his back, and he lands facing you. Your friend has the better view.",
  ],
  [ZombieKind.boilerman]: [
    "Everything around him burns, up to thirteen metres. Fight him from further away than anybody else.",
    "He throws six fires at once. Water would be nice. Standing still would not.",
    "Rockets and the Pocket 88 open his plates. Fire is his breakfast.",
    "The valve on his back should have been looked after years ago.",
  ],
  [ZombieKind.elmo]: [
    "He goes into the ground as a flash and comes out behind you. Turn around first, and think later.",
    "Seven bolts, one after the other. Break his line of sight with anything at all.",
    "The light in his chest is his heart. He shows it to you whenever he aims.",
  ],
  [ZombieKind.colossus]: [
    "Its fists shake the ground for fifteen metres. That is further than you think. Then further.",
    "It walks straight through houses. Do not be in one.",
    "It calls eight at a time, and it can take more than anything that came before it. Save the telephone, the cannon and the gunner for this wave.",
    "Something beats in its chest, for all of those who are in there. Aim for that.",
  ],
  [ZombieKind.winter]: [
    "His breath freezes the ground and slows you, and whoever is slow is his. Never let him get within fourteen metres.",
    "Frost and lightning do little to him. Fire and explosives break the ice off his chest.",
    "The Frostbites that he calls leave ice too. Shoot them where you do not have to walk.",
    "Two things he does not like: springtime, and a rocket in the back.",
  ],
  [ZombieKind.miller]: [
    "He jumps, burns, digs, calls, stamps and shells. You have met all of it before, only never within one minute.",
    "Do not come to him with old tools. Nine visits to the armourer, every ration that there is, and something that the inventor built.",
    "Split up. He can only look at one of you, and his back is open for the others.",
    "Whatever explodes goes first, for the plates. What cuts comes after.",
    "When it gets light behind the hills, you may stop.",
  ],
};
