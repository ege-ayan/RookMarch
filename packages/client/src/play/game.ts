import { type Bullet, directionOf, headingOf } from "@rookmarch/shared/combat/bullet";
import { RIFLE } from "@rookmarch/shared/combat/rifle";
import { buildVillage } from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import { CROUCHED, STANDING } from "@rookmarch/shared/movement/player";
import type { KillNews } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { BLOCK_METRES, WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { Sounds } from "../audio/sounds.ts";
import { Controls } from "../controls/controls.ts";
import type { HudState } from "../hud/hud.tsx";
import { type HudNews, HudNewsKind, type KillParty } from "../hud/hud-news.ts";
import { type NetworkConditions, networkConditions } from "../network/simulated-network.ts";
import type { RifleHandling } from "../scene/rifle/held-rifle.ts";
import type { ShownSoldier } from "../scene/soldiers/soldiers-view.ts";
import { type Viewpoint, WorldView } from "../scene/world-view.ts";
import type { Settings } from "../settings.ts";
import { BulletsInFlight } from "./bullets-in-flight.ts";
import { FrameMeter, type FrameReport } from "./frame-meter.ts";
import { impactBurst } from "./impact-looks.ts";
import type { LocalPlayer } from "./local-player.ts";
import { Match, type RoomState, type Visit } from "./match.ts";
import { type NameTag, NameTags } from "./name-tags.ts";

export type GameReport = FrameReport & {
  /** Null while nobody plays. */
  player: { feet: Position; corrections: number } | null;
};

export type GameEvents = {
  /** The mouse steers the player, or it is free again. */
  lockChanged: (isLocked: boolean) => void;
  /** Called twice a second. */
  reported: (report: GameReport) => void;
  roomChanged: (room: RoomState) => void;
  /** Null while nobody plays. */
  hudChanged: (state: HudState | null) => void;
  newsArrived: (news: HudNews) => void;
  /** The connection to the room ended without `leave`. */
  closed: (closeCode: number) => void;
};

/** What the game draws to: the scene, and the names over it. */
export type GameSurface = { canvas: HTMLCanvasElement; nameTags: HTMLElement };

const CENTRE_METRES = (WORLD_BLOCKS.x * BLOCK_METRES) / 2;
const FLIGHT = { radius: 62, height: 36, secondsAround: 150, pitch: -0.36 } as const;

const NAME_TAG = { aboveHead: 0.25, visibleMetres: 60 } as const;

/** Faster than anyone walks. */
const SPRINT_METRES_PER_SECOND = 5;

/** Radians that a shot throws the view up, and at most aside. */
const KICK = { hip: 0.026, aimed: 0.019, aside: 0.006 } as const;

/** Where the muzzle is seen, in metres from the eyes. */
const Muzzle = {
  hip: { right: 0.15, up: -0.13, ahead: 1.2 },
  aimed: { right: 0, up: -0.06, ahead: 1.1 },
  others: { right: 0.1, up: -0.18, ahead: 1.2 },
} as const;

/** Runs on a surface from construction until `dispose`. Circles above the map while nobody plays. */
export class Game {
  readonly #world = new VoxelWorld();
  readonly #view: WorldView;
  readonly #nameTags: NameTags;
  readonly #controls: Controls;
  readonly #events: GameEvents;
  readonly #meter = new FrameMeter();
  readonly #conditions: NetworkConditions | null;
  readonly #bullets: BulletsInFlight;
  /** Browsers allow sound only once the player has clicked. */
  #sounds: Sounds | null = null;
  #match: Match | null = null;
  #hud: HudState | null = null;
  #lastFrameAt = performance.now();
  #nextFrame: number;

  constructor({ canvas, nameTags }: GameSurface, settings: Settings, events: GameEvents) {
    buildVillage(this.#world);
    this.#events = events;
    this.#conditions = networkConditions(location.search);
    this.#bullets = new BulletsInFlight(this.#world);
    this.#view = new WorldView(canvas, this.#world, settings.renderHeight);
    this.#nameTags = new NameTags(nameTags);
    this.#controls = new Controls(canvas, 0, settings.sensitivity, events.lockChanged);
    this.#nextFrame = requestAnimationFrame(this.#frame);
  }

  /** Settles once the whole map is shown. */
  loaded(): Promise<void> {
    return this.#view.complete();
  }

  apply({ renderHeight, sensitivity }: Settings): void {
    this.#view.setRenderHeight(renderHeight);
    this.#controls.sensitivity = sensitivity;
  }

  /** Joins the match in a room. */
  enter(visit: Visit): void {
    this.#match = new Match(this.#world, visit, this.#conditions, {
      roomChanged: this.#events.roomChanged,
      closed: this.#events.closed,
      spawned: (yaw) => {
        this.#controls.yaw = yaw;
        this.#controls.pitch = 0;
      },
      fired: (shooterId, bullet) => {
        this.#showShot(shooterId, bullet);
      },
      hit: (news) => {
        this.#sounds?.hit(news.isHeadshot);
        if (news.isKill) {
          this.#sounds?.kill();
        }
        this.#events.newsArrived({ kind: HudNewsKind.hit, ...news });
      },
      hurt: (from) => {
        this.#sounds?.hurt();
        this.#events.newsArrived({ kind: HudNewsKind.hurt, angle: this.#angleTo(from) });
      },
      killed: (news) => {
        this.#tellKill(news);
      },
    });
  }

  leave(): void {
    this.#controls.unlock();
    this.#match?.leave();
    this.#match = null;
    this.#events.newsArrived({ kind: HudNewsKind.left });
  }

  /** Lets the mouse and keyboard steer. Must follow a click or a key press. */
  async takeControl(): Promise<void> {
    this.#sounds ??= new Sounds();
    await Promise.all([this.#sounds.start(), this.#controls.lock()]);
  }

  dispose(): void {
    cancelAnimationFrame(this.#nextFrame);
    this.leave();
    this.#controls.dispose();
    this.#view.dispose();
    void this.#sounds?.dispose();
  }

  readonly #frame = (now: number): void => {
    this.#nextFrame = requestAnimationFrame(this.#frame);
    const seconds = (now - this.#lastFrameAt) / 1000;
    this.#lastFrameAt = now;
    this.#play(now, seconds);
    const soldiers = this.#soldiersAt(now);
    const viewpoint = this.#viewpoint(now);
    this.#sounds?.listenFrom(viewpoint.eyes, viewpoint.yaw);
    for (const impact of this.#bullets.advance(
      seconds,
      soldiers.map(({ pose }) => pose),
    )) {
      this.#view.burst(impactBurst(impact));
      this.#sounds?.impact(impact.place);
    }
    const rifle = this.#handling();
    const cost = this.#view.draw({ viewpoint, soldiers, bullets: this.#bullets.tracers(), rifle, seconds });
    this.#controls.zoom = this.#view.zoom;
    this.#nameTags.show(this.#tagsOf(soldiers, viewpoint.eyes));
    this.#showHud();
    const report = this.#meter.count(now, cost);
    if (report !== null) {
      this.#events.reported({ ...report, player: this.#playerReport() });
    }
  };

  /** Lets the player at this computer play for as long as the last frame was shown. */
  #play(now: number, seconds: number): void {
    const wasReloading = this.#isReloading();
    this.#controls.settle(seconds);
    if (this.#match?.advance(now, seconds, this.#controls.read()) === true) {
      this.#controls.taken();
    }
    if (!wasReloading && this.#isReloading()) {
      this.#sounds?.reload(RIFLE.reloadTicks / TICKS_PER_SECOND);
    }
  }

  #isReloading(): boolean {
    return (this.#match?.player?.soldier.rifle.reloadTicks ?? 0) > 0;
  }

  /** The player at this computer while they are alive. */
  #livingPlayer(): LocalPlayer | null {
    const player = this.#match?.player ?? null;
    return player?.soldier.isAlive === true ? player : null;
  }

  #handling(): RifleHandling | null {
    const player = this.#livingPlayer();
    if (player === null) {
      return null;
    }
    const { body, rifle } = player.soldier;
    const speed = Math.hypot(body.velocity[0], body.velocity[2]);
    const isAiming = this.#controls.read().aim;
    return {
      isAiming,
      reloadTicks: rifle.reloadTicks,
      speed: body.isGrounded ? speed : 0,
      isSprinting: !isAiming && speed > SPRINT_METRES_PER_SECOND,
    };
  }

  #showShot(shooterId: number, bullet: Bullet): void {
    const isOwn = shooterId === this.#match?.room?.playerId;
    const { yaw, pitch } = headingOf(bullet);
    const isAiming = isOwn && this.#controls.read().aim;
    const ownMuzzle = isAiming ? Muzzle.aimed : Muzzle.hip;
    const muzzle = placeBeside(bullet.position, yaw, pitch, isOwn ? ownMuzzle : Muzzle.others);
    this.#bullets.add(shooterId, bullet, muzzle);
    const flash = { count: 9, size: 0.15, speed: 5, seconds: 0.07 };
    this.#view.burst({ place: muzzle, towards: directionOf(yaw, pitch), color: "#ffd27a", ...flash });
    if (isOwn) {
      this.#view.fireRifle();
      this.#controls.kick(isAiming ? KICK.aimed : KICK.hip, (Math.random() - 0.5) * 2 * KICK.aside);
      this.#sounds?.shot(null, 0);
    } else {
      this.#sounds?.shot(muzzle, distance(muzzle, this.#match?.player?.eyes() ?? muzzle));
    }
  }

  #tellKill({ killerId, victimId, isHeadshot }: KillNews): void {
    this.#events.newsArrived({
      kind: HudNewsKind.kill,
      killer: this.#partyOf(killerId),
      victim: this.#partyOf(victimId),
      isHeadshot,
    });
  }

  #partyOf(id: number): KillParty {
    const { name, team } = this.#match?.roster.get(id) ?? { name: "Someone", team: Team.allies };
    return { name, team, isSelf: id === this.#match?.room?.playerId };
  }

  /** Radians to the right of where the player looks. */
  #angleTo(place: Position): number {
    const [x, , z] = this.#match?.player?.eyes() ?? place;
    return this.#controls.yaw - Math.atan2(x - place[0], z - place[2]);
  }

  #showHud(): void {
    const match = this.#match;
    const player = match?.player ?? null;
    let hud: HudState | null = null;
    if (match !== null && player !== null) {
      const { rounds, reloadTicks } = player.soldier.rifle;
      const { health, respawnTicks } = match.condition;
      hud = {
        health,
        rounds,
        isReloading: reloadTicks > 0,
        isAiming: this.#controls.read().aim && reloadTicks === 0,
        respawnSeconds: respawnTicks === 0 ? null : Math.ceil(respawnTicks / TICKS_PER_SECOND),
      };
    }
    if (!isSameHud(hud, this.#hud)) {
      this.#hud = hud;
      this.#events.hudChanged(hud);
    }
  }

  #playerReport(): GameReport["player"] {
    const player = this.#match?.player ?? null;
    return player === null ? null : { feet: player.soldier.body.feet, corrections: player.corrections };
  }

  #soldiersAt(now: number): ShownSoldier[] {
    const roster = this.#match?.roster;
    return (this.#match?.othersAt(now) ?? []).map((pose) => ({
      pose,
      team: roster?.get(pose.id)?.team ?? Team.allies,
    }));
  }

  /** The names of friends. Enemies must be found without them. */
  #tagsOf(soldiers: readonly ShownSoldier[], eyes: Position): NameTag[] {
    const roster = this.#match?.roster;
    const ownTeam = roster?.get(this.#match?.room?.playerId ?? -1)?.team;
    return soldiers.flatMap(({ pose: { id, feet, isCrouched, isAlive }, team }) => {
      const height = (isCrouched ? CROUCHED : STANDING).height + NAME_TAG.aboveHead;
      const isShown = isAlive && team === ownTeam && distance(feet, eyes) < NAME_TAG.visibleMetres;
      const place = isShown ? this.#view.inPicture([feet[0], feet[1] + height, feet[2]]) : null;
      const name = roster?.get(id)?.name;
      return place === null || name === undefined ? [] : [{ id, name, place }];
    });
  }

  #viewpoint(now: number): Viewpoint {
    const player = this.#match?.player ?? null;
    if (player !== null) {
      return { eyes: player.eyes(), yaw: this.#controls.yaw, pitch: this.#controls.pitch };
    }
    const angle = (now / 1000 / FLIGHT.secondsAround) * Math.PI * 2;
    const eyes: Position = [
      CENTRE_METRES + Math.sin(angle) * FLIGHT.radius,
      FLIGHT.height,
      CENTRE_METRES + Math.cos(angle) * FLIGHT.radius,
    ];
    return { eyes, yaw: angle, pitch: FLIGHT.pitch };
  }
}

function placeBeside(
  [x, y, z]: Position,
  yaw: number,
  pitch: number,
  { right, up, ahead }: { right: number; up: number; ahead: number },
): Position {
  const [aheadX, aheadY, aheadZ] = directionOf(yaw, pitch);
  return [
    x + aheadX * ahead + Math.cos(yaw) * right,
    y + aheadY * ahead + up,
    z + aheadZ * ahead - Math.sin(yaw) * right,
  ];
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}

function isSameHud(one: HudState | null, other: HudState | null): boolean {
  if (one === null || other === null) {
    return one === other;
  }
  return (
    one.health === other.health &&
    one.rounds === other.rounds &&
    one.isReloading === other.isReloading &&
    one.isAiming === other.isAiming &&
    one.respawnSeconds === other.respawnSeconds
  );
}
