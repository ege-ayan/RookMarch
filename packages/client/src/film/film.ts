import type { GameMap } from "@rookmarch/shared/maps/game-map";
import type { Stage } from "@rookmarch/shared/maps/stage";
import { Material } from "@rookmarch/shared/world/material";
import type { Block } from "@rookmarch/shared/world/voxel-world";

import { openness, type Syllable, syllablesOf } from "../audio/mumble.ts";
import type { Music } from "../audio/music.ts";
import type { Sounds } from "../audio/sounds.ts";
import { NightScene } from "../night/night-scene.ts";
import { chunksShowing } from "../scene/chunks/stale-chunks.ts";
import { type Frame, type PictureQuality, type ShownNight, WorldView } from "../scene/world-view.ts";
import { Acting } from "./acting.ts";
import { FilmView } from "./film-view.ts";
import { shotAt } from "./screenplay.ts";
import type { Picture, Shot, Speech, Title } from "./shot.ts";
import { VOICES } from "./throats.ts";

/** After a pause, such as in a tab that nobody saw, it goes on from where it was. */
const LONGEST_FRAME = 0.1;
/** A moment of the first shot that has a picture. */
const PREPARED_FROM = 7;
/** The one behind the table. */
const SERVANTS_DOOR = "Servants' door";
/** For so many seconds a line can still be read after it was said. */
const LINGERS = 0.6;

/** What is read at the moment, and whether there is anything else to see. */
export type Words = { speech: Speech | null; titles: readonly Title[]; isBlack: boolean };

type FilmParts = {
  canvas: HTMLCanvasElement;
  stage: Stage;
  quality: PictureQuality;
  sounds: Sounds;
  music: Music;
  onWords: (words: Words) => void;
  onEnd: () => void;
};

/** What a frame of the game has, and a film has not. */
const NOTHING = {
  ...{ isUnderWater: false, soldiers: [], self: null, tanks: [], planes: [], guns: [], crates: [] },
  ...{ droppedWeapons: [], zones: [], smoke: [], weapon: null, cockpit: null, darkness: null, strikeArea: null },
} as const satisfies Partial<Frame>;

/** Runs the film once, from the first shot to the last. */
export class Film {
  readonly #parts: FilmParts;
  readonly #view: WorldView;
  readonly #night: NightScene;
  readonly #acting = new Acting();
  #figures: FilmView | null = null;
  #shot: Shot | null = null;
  #clock = 0;
  #lastShotSeconds = 0;
  #words: Words = { speech: null, titles: [], isBlack: true };
  #syllables: readonly Syllable[] = [];
  #request = 0;
  #lastFrame: number | null = null;

  constructor(parts: FilmParts) {
    this.#parts = parts;
    const { canvas, stage, quality } = parts;
    this.#view = new WorldView(canvas, stage, quality);
    this.#night = new NightScene(stage.world, asItWas(stage.map));
    this.#view.bring((haze) => {
      this.#figures = new FilmView(haze);
      return this.#figures.group;
    });
  }

  /** Shows nothing yet, but builds what will be seen. Returns how much of it is there, from 0 to 1. */
  prepare(): number {
    const first = shotAt(PREPARED_FROM);
    if (first?.shot.picture !== undefined) {
      this.#draw(first.shot.picture(0), 0, null);
    }
    return this.#view.shownShare;
  }

  async warmUp(): Promise<void> {
    await this.#view.warmUp();
  }

  run(): void {
    this.#request = requestAnimationFrame(this.#next);
  }

  dispose(): void {
    cancelAnimationFrame(this.#request);
    this.#figures?.dispose();
    this.#view.dispose();
  }

  readonly #next = (now: number): void => {
    const seconds = Math.min(LONGEST_FRAME, (now - (this.#lastFrame ?? now)) / 1000);
    this.#lastFrame = now;
    this.#clock += seconds;
    if (this.#advance(seconds)) {
      this.#request = requestAnimationFrame(this.#next);
    } else {
      this.#parts.onEnd();
    }
  };

  /** Goes on by a frame. Returns whether there is more to come. */
  #advance(seconds: number): boolean {
    const now = shotAt(this.#clock);
    if (now === null) {
      return false;
    }
    if (now.shot !== this.#shot) {
      this.#cut(now.shot);
    }
    this.#speak(now.shot, now.seconds);
    for (const { at, does } of now.shot.cues ?? []) {
      if (at >= this.#lastShotSeconds && at < now.seconds) {
        does({
          sounds: this.#parts.sounds,
          ears: [0, 0, 0],
          burst: (burst) => {
            this.#view.burst(burst);
          },
        });
      }
    }
    this.#lastShotSeconds = now.seconds;
    const picture = now.shot.picture?.(now.seconds);
    if (picture !== undefined) {
      this.#draw(picture, seconds, now.seconds);
    }
    return true;
  }

  #cut(shot: Shot): void {
    this.#shot = shot;
    this.#lastShotSeconds = 0;
    this.#acting.cut();
    this.#night.forget();
    if (shot.score !== undefined) {
      this.#parts.music.play(shot.score === null ? null : { from: 0, ...shot.score });
    }
    if (shot.opensDoor === true) {
      this.#openDoor();
    }
  }

  /** Begins whatever line is due, and shows what is to be read. */
  #speak(shot: Shot, seconds: number): void {
    const speech =
      shot.speeches?.find(({ at, seconds: long }) => seconds >= at && seconds < at + long + LINGERS) ?? null;
    const titles = (shot.titles ?? []).filter(({ at, until }) => seconds >= at && seconds < until);
    const isBlack = shot.picture === undefined;
    const before = this.#words;
    if (speech !== null && speech !== before.speech) {
      this.#syllables = syllablesOf(speech.text, speech.seconds);
      this.#say(speech, shot.picture?.(seconds));
    }
    const isSame =
      speech === before.speech &&
      isBlack === before.isBlack &&
      titles.length === before.titles.length &&
      titles.every((title, index) => title === before.titles[index]);
    if (!isSame) {
      this.#words = { speech, titles, isBlack };
      this.#parts.onWords(this.#words);
    }
  }

  #say({ who, isSilent = false, isOnTelephone = false }: Speech, picture: Picture | undefined): void {
    if (isSilent) {
      return;
    }
    const speaker = picture?.cast?.find(({ role }) => role === who);
    const place = speaker?.place ?? null;
    const { throat } = VOICES[who];
    this.#parts.sounds.say(
      { throat, syllables: this.#syllables, isOnTelephone },
      place === null || isOnTelephone ? null : [place[0], place[1] + 1.5, place[2]],
    );
  }

  #draw(
    { view, cast = [], props = [], dead = [], lights = [], isDark = false }: Picture,
    seconds: number,
    now: number | null,
  ): void {
    const { sounds } = this.#parts;
    const { speech } = this.#words;
    const isHeard = now !== null;
    const members = cast.map((player) => {
      const talks = speech !== null && speech.who === player.role && now !== null;
      const mouth = talks ? openness(this.#syllables, now - speech.at) : 0;
      return this.#acting.perform(player, { clock: this.#clock, seconds, mouth });
    });
    this.#figures?.show(members, props);
    sounds.listenFrom(view.eyes, view.yaw);
    const { bursts } = this.#night.advance({ zombies: dead, falls: [], state: null, secondsUntil: () => 0 }, seconds, {
      sounds: isHeard ? sounds : null,
      ears: view.eyes,
    });
    for (const burst of bursts) {
      this.#view.burst(burst);
    }
    const night = this.#night.shown(view.eyes, { beams: [], flashes: lights, hasNightEyes: false });
    this.#view.draw({
      ...NOTHING,
      viewpoint: view,
      bullets: [],
      night: isDark ? unlit(night, lights) : night,
      seconds,
    });
  }

  /** Takes the servants' door out of the wall. */
  #openDoor(): void {
    const { stage } = this.#parts;
    const box = stage.map.night?.doors.find(({ name }) => name === SERVANTS_DOOR)?.box;
    if (box === undefined) {
      return;
    }
    const { from, to } = box;
    const gone: Block[] = [];
    for (let x = from[0]; x < to[0]; x += 1) {
      for (let y = from[1]; y < to[1]; y += 1) {
        for (let z = from[2]; z < to[2]; z += 1) {
          gone.push({ place: [x, y, z], material: Material.air });
        }
      }
    }
    for (const block of gone) {
      stage.world.setBlock(block);
    }
    this.#view.spoil(chunksShowing(gone));
  }
}

/** Before anybody has set up shop in it. */
function asItWas(map: GameMap): GameMap {
  return map.night === null ? map : { ...map, night: { ...map.night, stores: [], engines: [] } };
}

/** The same without the lamps of the house. */
function unlit(night: ShownNight, lights: ShownNight["lights"]): ShownNight {
  return { ...night, lights, areLampsOut: true };
}
