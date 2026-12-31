import { describe, expect, test } from "vitest";

import worker from "../worker/worker.ts";

const PLAY = "https://play.rookmarch.party/r/ABCDE";
const PERMANENT = 301;
const AWAY = 302;
const FOUND = 200;

/** Answers as the built files do: pages have a slash at the end, and invitations lead to the game. */
const ASSETS = {
  fetch: (request: Request): Promise<Response> => {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/r/")) {
      return Promise.resolve(new Response(null, { status: AWAY, headers: { Location: PLAY } }));
    }
    if (pathname.startsWith("/night-shift/")) {
      return Promise.resolve(new Response(null, { status: AWAY, headers: { Location: "/" } }));
    }
    const isFile = pathname.endsWith("/") || pathname.includes(".");
    return Promise.resolve(
      isFile
        ? new Response(pathname, { status: FOUND })
        : new Response(null, { status: 307, headers: { Location: `${pathname}/` } }),
    );
  },
};

function answerFor(address: string, headers: Record<string, string> = {}): Promise<Response> {
  return worker.fetch(new Request(address, { headers }), { ASSETS });
}

describe("the Worker of the website", () => {
  test.each([
    ["https://www.rookmarch.party/", "https://rookmarch.party/"],
    ["https://www.rookmarch.party/weapons/?a=1", "https://rookmarch.party/weapons/?a=1"],
    ["https://www.rookmarch.party/weapons", "https://rookmarch.party/weapons/"],
    ["https://rookmarch.party/weapons", "https://rookmarch.party/weapons/"],
  ])("leads %s to its one address in a single step", async (from, to) => {
    const answer = await answerFor(from);
    expect([answer.status, answer.headers.get("Location")]).toEqual([PERMANENT, to]);
    expect(answer.headers.get("Strict-Transport-Security")).not.toBeNull();
  });

  test.each(["https://rookmarch.party/r/ABCDE", "https://www.rookmarch.party/r/ABCDE"])(
    "sends an invitation at %s straight to the game",
    async (address) => {
      expect((await answerFor(address)).headers.get("Location")).toBe(PLAY);
    },
  );

  test("does not say that a page which is away for a while has moved for good", async () => {
    const answer = await answerFor("https://rookmarch.party/night-shift/");
    expect([answer.status, answer.headers.get("Location")]).toEqual([AWAY, "https://rookmarch.party/"]);
  });

  test("leaves a page as it is", async () => {
    const answer = await answerFor("https://rookmarch.party/weapons/", { Accept: "text/html,*/*" });
    expect([answer.status, await answer.text()]).toEqual([FOUND, "/weapons/"]);
  });

  test("gives a page in Markdown to whoever asks for it", async () => {
    const answer = await answerFor("https://rookmarch.party/weapons/", { Accept: "text/markdown" });
    expect(await answer.text()).toBe("/weapons/index.md");
    expect(answer.headers.get("Vary")).toBe("Accept");
  });

  test("does not let anybody keep the page that stands in for a missing file", async () => {
    const page = { headers: { "Content-Type": "text/html", "Cache-Control": "immutable" }, status: 404 };
    const assets = { fetch: () => Promise.resolve(new Response("Nothing here", page)) };
    const answer = await worker.fetch(new Request("https://rookmarch.party/assets/former.css"), { ASSETS: assets });
    expect([answer.status, answer.headers.get("Cache-Control")]).toEqual([404, "no-store"]);
  });
});
