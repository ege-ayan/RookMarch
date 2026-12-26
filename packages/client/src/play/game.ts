import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Bullet } from "@rookmarch/shared/combat/bullet";
import type { HandWeapon } from "@rookmarch/shared/combat/soldier";
import { buildVillage } from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import { CROUCHED, type PlayerInput, STANDING } from "@rookmarch/shared/movement/player";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { HitPart, type KillNews, type WreckNews } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { Seat, teamOfTank } from "@rookmarch/shared/vehicles/tank";
import { gunnerFeet } from "@rookmarch/shared/vehicles/turret";
import { BLOCK_METRES, WORLD_BLOCKS } from "@rookmarch/shared/world/dimensions";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { Sounds } from "../audio/sounds.ts";
import { Controls } from "../controls/controls.ts";
import { type HudNews, HudNewsKind, type KillParty } from "../hud/hud-news.ts";
import { type HudState, hudWeapon, secondsLeft, weaponOf } from "../hud/hud-state.ts";
import { type NetworkConditions, networkConditions } from "../network/simulated-network.ts";
import type { ShownSoldier } from "../scene/soldiers/soldiers-view.ts";
import type { ShownTank } from "../scene/tanks/tanks-view.ts";
import type { Handling } from "../scene/weapons/held-weapon.ts";
import { type Viewpoint, WorldView } from "../scene/world-view.ts";
import type { Settings } from "../settings.ts";
import { FrameMeter, type FrameReport } from "./frame-meter.ts";
import type { LocalPlayer } from "./local-player.ts";
import { Match, type RoomState, type Visit } from "./match.ts";
import { type NameTag, NameTags } from "./name-tags.ts";
import type { Report } from "./others.ts";
import { type Hearing, Spectacle } from "./spectacle.ts";
import { aimFrom, driverViewpoint, gunMark, gunnerViewpoint } from "./tank-sight.ts";

export type GameReport = FrameReport & {
  /** Null while nobody plays. */
  player: { place: Position; corrections: number } | null;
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

/** What the game draws to: the scene, and over it the names and where the gun of a tank points. */
export type GameSurface = { canvas: HTMLCanvasElement; nameTags: HTMLElement; gunMark: HTMLElement };

const CENTRE_METRES = (WORLD_BLOCKS.x * BLOCK_METRES) / 2;
const FLIGHT = { radius: 62, height: 36, secondsAround: 150, pitch: -0.36 } as const;

const NAME_TAG = { aboveHead: 0.25, overTank: 3.3, visibleMetres: 60 } as const;

/** Faster than anyone walks. */
const SPRINT_METRES_PER_SECOND = 5;

/** Radians that a shot throws the view up, and at most aside. */
const KICKS: Readonly<Record<Weapon, { hip: number; aimed: number; aside: number }>> = {
  [Weapon.rifle]: { hip: 0.026, aimed: 0.019, aside: 0.006 },
  [Weapon.launcher]: { hip: 0.02, aimed: 0.015, aside: 0.008 },
  [Weapon.machineGun]: { hip: 0.006, aimed: 0.004, aside: 0.005 },
  [Weapon.cannon]: { hip: 0, aimed: 0, aside: 0 },
};

const NOTHING: Report = { poses: [], tanks: [] };

/** Runs on a surface from construction until `dispose`. Circles above the map while nobody plays. */
export class Game {
  readonly #world = new VoxelWorld();
  readonly #view: WorldView;
  readonly #nameTags: NameTags;
  readonly #gunMark: HTMLElement;
  readonly #controls: Controls;
  readonly #events: GameEvents;
  readonly #meter = new FrameMeter();
  readonly #conditions: NetworkConditions | null;
  readonly #spectacle: Spectacle;
  /** Browsers allow sound only once the player has clicked. */
  #sounds: Sounds | null = null;
  #match: Match | null = null;
  /** The match as the last frame showed it. */
  #shown: Report = NOTHING;
  /** The tank that the player was last in since they came to life. */
  #lastTankId: number | null = null;
  #hud = "";
  #lastFrameAt = performance.now();
  #nextFrame: number;

  constructor({ canvas, nameTags, gunMark: mark }: GameSurface, settings: Settings, events: GameEvents) {
    buildVillage(this.#world);
    this.#events = events;
    this.#conditions = networkConditions(location.search);
    this.#view = new WorldView(canvas, this.#world, settings.renderHeight);
    this.#spectacle = new Spectacle(this.#world, this.#view);
    this.#nameTags = new NameTags(nameTags);
    this.#gunMark = mark;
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
        this.#sounds?.hit(news.part === HitPart.head);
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
      wrecked: (news) => {
        this.#tellWreck(news);
      },
    });
  }

  leave(): void {
    this.#controls.unlock();
    this.#match?.leave();
    this.#match = null;
    this.#shown = NOTHING;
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
    this.#shown = this.#match?.shownAt(now) ?? NOTHING;
    const tank = this.#ownTank();
    this.#rememberTank();
    const viewpoint = this.#viewpoint(now, tank);
    const soldiers = this.#soldiers();
    this.#sounds?.listenFrom(viewpoint.eyes, viewpoint.yaw);
    this.#spectacle.advance(seconds, this.#shown, this.#hearing());
    const cost = this.#view.draw({
      viewpoint,
      soldiers,
      tanks: this.#tanks(tank),
      bullets: this.#spectacle.streaks(),
      weapon: this.#handling(),
      seconds,
    });
    this.#controls.zoom = this.#view.zoom;
    this.#nameTags.show(this.#tagsOf(soldiers, viewpoint.eyes));
    this.#showGunMark(tank);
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
    if (this.#match?.advance(now, seconds, this.#input()) === true) {
      this.#controls.taken();
    }
    const actor = this.#match?.player?.actor;
    if (!wasReloading && this.#isReloading() && actor !== undefined) {
      this.#sounds?.reload(ARSENAL[weaponOf(actor).weapon].reloadTicks / TICKS_PER_SECOND);
    }
  }

  /** What the player asks for. At the wheel, that is where the gun must point and not where they look. */
  #input(): PlayerInput {
    const input = this.#controls.read();
    const player = this.#match?.player ?? null;
    const tank = this.#ownTank();
    if (tank === null || player?.actor.ride?.seat !== Seat.driver) {
      return input;
    }
    const viewpoint = driverViewpoint(this.#world, tank, this.#look, input.aim);
    return { ...input, ...aimFrom(this.#world, this.#shown, tank.driverId ?? -1, { tank, viewpoint }) };
  }

  get #look(): { yaw: number; pitch: number } {
    return { yaw: this.#controls.yaw, pitch: this.#controls.pitch };
  }

  /** The tank that the player sits in, as it is shown. */
  #ownTank(): TankPose | null {
    const { ride } = this.#match?.player?.actor ?? { ride: null };
    return ride === null ? null : (this.#shown.tanks.find(({ id }) => id === ride.tankId) ?? null);
  }

  #rememberTank(): void {
    const actor = this.#match?.player?.actor;
    if (actor === undefined || actor.soldier.isAlive) {
      this.#lastTankId = actor?.ride?.tankId ?? null;
    }
  }

  /** The burning tank that the player died in. */
  #ownWreck(): TankPose | null {
    return this.#shown.tanks.find(({ id, health }) => id === this.#lastTankId && health === 0) ?? null;
  }

  #hearing(): Hearing {
    return { sounds: this.#sounds, ears: this.#ownTank()?.place ?? this.#match?.player?.eyes() ?? [0, 0, 0] };
  }

  #isReloading(): boolean {
    const actor = this.#match?.player?.actor;
    return actor !== undefined && weaponOf(actor).state.reloadTicks > 0;
  }

  /** The player at this computer while they are alive and on foot. */
  #walkingPlayer(): LocalPlayer | null {
    const player = this.#match?.player ?? null;
    return player?.soldier.isAlive === true && player.actor.ride === null ? player : null;
  }

  #handling(): Handling | null {
    const player = this.#walkingPlayer();
    if (player === null) {
      return null;
    }
    const { body, arms } = player.soldier;
    const speed = Math.hypot(body.velocity[0], body.velocity[2]);
    const isAiming = this.#controls.read().aim;
    return {
      weapon: arms.held,
      isAiming,
      reloadTicks: weaponOf(player.actor).state.reloadTicks,
      drawTicks: arms.drawTicks,
      speed: body.isGrounded ? speed : 0,
      isSprinting: !isAiming && speed > SPRINT_METRES_PER_SECOND,
    };
  }

  #showShot(shooterId: number, bullet: Bullet): void {
    const isOwn = shooterId === this.#match?.room?.playerId;
    const isAiming = isOwn && this.#controls.read().aim;
    this.#spectacle.fire({ id: shooterId, isOwn, isAiming }, bullet, this.#shown, this.#hearing());
    if (isOwn) {
      const { hip, aimed, aside } = KICKS[bullet.weapon];
      this.#view.fireWeapon();
      this.#controls.kick(isAiming ? aimed : hip, (Math.random() - 0.5) * 2 * aside);
    }
  }

  #tellKill({ killerId, victimId, means }: KillNews): void {
    const [killer, victim] = [this.#partyOf(killerId), this.#partyOf(victimId)];
    this.#events.newsArrived({ kind: HudNewsKind.kill, killer, victim, means });
  }

  #tellWreck({ killerId, tankId }: WreckNews): void {
    const killer = this.#partyOf(killerId);
    this.#events.newsArrived({ kind: HudNewsKind.wreck, killer, team: teamOfTank(tankId) });
    const tank = this.#shown.tanks.find(({ id }) => id === tankId);
    if (tank !== undefined) {
      this.#spectacle.wreck(tank, this.#hearing());
    }
  }

  #partyOf(id: number): KillParty {
    const { name, team } = this.#match?.roster.get(id) ?? { name: "Someone", team: Team.allies };
    return { name, team, isSelf: id === this.#match?.room?.playerId };
  }

  /** Radians to the right of where the player looks. */
  #angleTo(place: Position): number {
    const [x, , z] = this.#ownTank()?.place ?? this.#match?.player?.eyes() ?? place;
    return this.#controls.yaw - Math.atan2(x - place[0], z - place[2]);
  }

  /** Marks where the main gun points, which is not where its driver looks until the turret has turned. */
  #showGunMark(tank: TankPose | null): void {
    const ride = this.#match?.player?.actor.ride ?? null;
    const place =
      tank === null || ride?.seat !== Seat.driver
        ? null
        : this.#view.inPicture(gunMark(this.#world, this.#shown, tank.driverId ?? -1, tank));
    this.#gunMark.hidden = place === null;
    this.#gunMark.classList.toggle("loading", this.#isReloading());
    if (place !== null) {
      const [x, y] = [place.x * innerWidth, place.y * innerHeight].map(Math.round);
      this.#gunMark.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    }
  }

  #showHud(): void {
    const hud = this.#hudState();
    const text = JSON.stringify(hud);
    if (text !== this.#hud) {
      this.#hud = text;
      this.#events.hudChanged(hud);
    }
  }

  #hudState(): HudState | null {
    const match = this.#match;
    const actor = match?.player?.actor;
    if (match === null || actor === undefined) {
      return null;
    }
    const { health, respawnTicks } = match.condition;
    const weapon = hudWeapon(actor);
    const tank = match.ownTankCondition;
    return {
      team: match.team,
      health,
      weapon,
      isAiming: this.#controls.read().aim && !weapon.isReloading,
      tank: tank === null || actor.ride === null ? null : { ...tank, seat: actor.ride.seat },
      seatInReach: match.seatInReach?.seat ?? null,
      respawnSeconds: secondsLeft(respawnTicks),
    };
  }

  #playerReport(): GameReport["player"] {
    const player = this.#match?.player ?? null;
    if (player === null) {
      return null;
    }
    return { place: this.#ownTank()?.place ?? player.soldier.body.feet, corrections: player.corrections };
  }

  /** Everyone else who can be seen. Drivers are inside, and gunners look out of their hatch. */
  #soldiers(): ShownSoldier[] {
    const roster = this.#match?.roster;
    return this.#shown.poses.flatMap((pose): ShownSoldier[] => {
      const team = roster?.get(pose.id)?.team ?? Team.allies;
      const tank = this.#shown.tanks.find(({ driverId, gunnerId }) => driverId === pose.id || gunnerId === pose.id);
      if (tank === undefined) {
        const weapon: HandWeapon = pose.hasLauncher ? Weapon.launcher : Weapon.rifle;
        return [{ pose, team, weapon }];
      }
      if (tank.driverId === pose.id) {
        return [];
      }
      return [{ pose: { ...pose, feet: gunnerFeet(tank), isCrouched: false, isAiming: true }, team, weapon: null }];
    });
  }

  /** All tanks, but for that of a driver who looks through its sight. */
  #tanks(own: TankPose | null): ShownTank[] {
    const isInSight = this.#match?.player?.actor.ride?.seat === Seat.driver && this.#controls.read().aim;
    return this.#shown.tanks
      .filter(({ id }) => !(isInSight && id === own?.id))
      .map((pose) => {
        const isOwnGun = pose.gunnerId !== null && pose.gunnerId === this.#match?.room?.playerId;
        const gunner = this.#shown.poses.find(({ id }) => id === pose.gunnerId) ?? null;
        return { pose, gunner: isOwnGun ? this.#look : gunner };
      });
  }

  /** The names of friends. Enemies must be found without them. */
  #tagsOf(soldiers: readonly ShownSoldier[], eyes: Position): NameTag[] {
    const roster = this.#match?.roster;
    const ownTeam = roster?.get(this.#match?.room?.playerId ?? -1)?.team;
    const onFoot = soldiers.flatMap(({ pose: { id, feet, isCrouched, isAlive }, team }) => {
      const height = (isCrouched ? CROUCHED : STANDING).height + NAME_TAG.aboveHead;
      const isShown = isAlive && team === ownTeam && distance(feet, eyes) < NAME_TAG.visibleMetres;
      const place = isShown ? this.#view.inPicture([feet[0], feet[1] + height, feet[2]]) : null;
      const name = roster?.get(id)?.name;
      return place === null || name === undefined ? [] : [{ id, name, place }];
    });
    return [...onFoot, ...this.#driverTags(eyes)];
  }

  /** The names of friends who drive, over their tanks. */
  #driverTags(eyes: Position): NameTag[] {
    const roster = this.#match?.roster;
    return this.#shown.tanks.flatMap(({ place: [x, y, z], driverId }) => {
      const driver = roster?.get(driverId ?? -1);
      const isFriend = driver?.team === this.#match?.team && driver?.id !== this.#match?.room?.playerId;
      const isShown = isFriend && distance([x, y, z], eyes) < NAME_TAG.visibleMetres;
      const place = isShown ? this.#view.inPicture([x, y + NAME_TAG.overTank, z]) : null;
      return driver === undefined || place === null ? [] : [{ id: driver.id, name: driver.name, place }];
    });
  }

  #viewpoint(now: number, tank: TankPose | null): Viewpoint {
    const player = this.#match?.player ?? null;
    if (player !== null && tank !== null) {
      const { aim } = this.#controls.read();
      return player.actor.ride?.seat === Seat.driver
        ? driverViewpoint(this.#world, tank, this.#look, aim)
        : gunnerViewpoint(tank, this.#look, aim);
    }
    if (player !== null) {
      const wreck = player.soldier.isAlive ? null : this.#ownWreck();
      return wreck === null
        ? { eyes: player.eyes(), ...this.#look }
        : driverViewpoint(this.#world, wreck, this.#look, false);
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

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
