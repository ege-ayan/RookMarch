import { type RoomStatistics, RoomVisibility, roomStatistics, roomTicket } from "@rookmarch/shared/lobby";
import { MAX_PLAYERS, Mode } from "@rookmarch/shared/rules";

import { FakePlayer } from "./fake-player.ts";

/** The limits of docs/PLAN.md, sections 4.5 and 4.9. */
const LIMITS = { tickLatenessMs: 8, roundTripMs: 80, downloadKilobytes: 25 } as const;

/** Everyone joining at once is not what is measured, and the server remembers ten seconds of ticks. */
const WARM_UP_SECONDS = 5;

const [origin = "http://localhost:8787", seconds = "15", players = String(MAX_PLAYERS)] = process.argv.slice(2);
await measure(origin, Number(seconds), Number(players));

/** Lets fake players, and bots in the places they leave free, play in a private room for a while and prints how well the server kept up. */
async function measure(server: string, duration: number, playerCount: number): Promise<void> {
  const code = await openRoom(server);
  const seeds = Array.from({ length: playerCount }, (_, index) => index);
  const fakes = await Promise.all(seeds.map((seed) => FakePlayer.join(server, code, seed)));
  await passed(WARM_UP_SECONDS);
  for (const fake of fakes) {
    fake.forget();
  }
  await passed(duration);
  const download = totalBytes(fakes) / playerCount / duration / 1000;
  const { lateness, ticks } = await statisticsOf(server, code);
  for (const fake of fakes) {
    fake.leave();
  }
  const roundTrips = fakes.flatMap((fake) => fake.roundTrips);
  const gaps = fakes.flatMap((fake) => fake.snapshotGaps);
  const lines = [
    line("Tick lateness, p99", lateness.p99, "ms", LIMITS.tickLatenessMs),
    line("Round trip, median", quantile(roundTrips, 0.5), "ms", LIMITS.roundTripMs),
    line("Download per player", download, "KB/s", LIMITS.downloadKilobytes),
    line("Tick lateness, median", lateness.median, "ms"),
    line("Tick lateness, worst", lateness.worst, "ms"),
    line("Round trip, p99", quantile(roundTrips, 0.99), "ms"),
    line("Between snapshots, p99", quantile(gaps, 0.99), "ms"),
    line("Ticks measured", ticks, ""),
  ];
  console.info(lines.join("\n"));
}

function line(label: string, value: number, unit: string, limit?: number): string {
  const text = `${label.padEnd(24)}${value.toFixed(1).padStart(8)} ${unit}`;
  return limit === undefined ? text : `${text.padEnd(40)}${value <= limit ? "holds" : "FAILS"} (limit ${limit})`;
}

function passed(time: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, time * 1000);
  });
}

async function openRoom(server: string): Promise<string> {
  const response = await fetch(`${server}/api/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: Mode.battle,
      visibility: RoomVisibility.private,
      hasBots: true,
      hasFriendlyFire: false,
      map: null,
    }),
  });
  return roomTicket.parse(await response.json()).code;
}

async function statisticsOf(server: string, code: string): Promise<RoomStatistics> {
  const response = await fetch(`${server}/api/rooms/${code}/statistics`);
  return roomStatistics.parse(await response.json());
}

function totalBytes(fakes: readonly FakePlayer[]): number {
  return fakes.reduce((total, { bytesReceived }) => total + bytesReceived, 0);
}

function quantile(values: readonly number[], share: number): number {
  const sorted = values.toSorted((one, other) => one - other);
  return sorted[Math.floor((sorted.length - 1) * share)] ?? Number.NaN;
}
