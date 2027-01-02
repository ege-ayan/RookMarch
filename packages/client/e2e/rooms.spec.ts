import { type Browser, expect, type Locator, type Page, test, type WebSocketRoute } from "@playwright/test";

// CI divides these tests by their number, in this order, so the long ones are spread out.

// Whoever stays goes on playing, and takes the time that the next test needs.
test.afterEach(async ({ browser }) => {
  await Promise.all(browser.contexts().map((context) => context.close()));
});

/**
 * Lets the page believe that it has locked the pointer. Even a browser without a window locks the one of the computer,
 * which leaps away from whoever works there. CI, where nobody does, really locks it.
 */
function pretendToLock(): void {
  let locked: Element | null = null;
  const lock = (element: Element | null): void => {
    locked = element;
    document.dispatchEvent(new Event("pointerlockchange"));
  };
  Object.defineProperty(document, "pointerLockElement", { get: () => locked });
  Element.prototype.requestPointerLock = function (this: Element): Promise<void> {
    lock(this);
    return Promise.resolve();
  };
  document.exitPointerLock = (): void => {
    lock(null);
  };
}

function locksPointer(): boolean {
  return test.info().config.metadata["locksPointer"] === true;
}

/** Someone with a browser of their own, on the page at `path`. */
async function visitor(browser: Browser, path: string, name: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  if (!locksPointer()) {
    await page.addInitScript(pretendToLock);
  }
  await page.goto(path);
  await page.getByLabel("Your name").fill(name);
  return page;
}

/** Opens a room of their own, where nothing happens that the test does not do and the way ahead is flat. */
async function createRoom(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Custom lobby" }).click();
  await pick(page, "Map", "Trieste");
  await expect(page.getByRole("combobox", { name: "Map" })).toHaveText("Trieste");
}

/** Opens a picker and takes something out of it. */
async function pick(page: Page | Locator, what: string, name: string): Promise<void> {
  await page.getByRole("combobox", { name: what }).click();
  await page.getByRole("option").getByText(name, { exact: true }).click();
}

/** Everybody on a side, or on both of them, but no bots. */
function peopleIn(where: Page | Locator): Locator {
  return where.locator(".people").getByRole("listitem");
}

async function roomCode(page: Page): Promise<string> {
  const code = page.getByLabel("Room code");
  await expect(code).toHaveText(/^[A-Z0-9]{5}$/);
  return code.innerText();
}

test("friends join by invite link and by typing the code, but not with a foul name", async ({ browser }) => {
  const host = await visitor(browser, "/", "Ege");
  await createRoom(host);
  const code = await roomCode(host);
  await expect(host).toHaveURL(`/r/${code}`);

  const friend = await visitor(browser, `/r/${code}`, "Fuck You");
  const join = friend.getByRole("button", { name: `Join room ${code}` });
  await join.click();
  await expect(friend.getByRole("alert")).toHaveText("Pick another name.");
  await friend.getByLabel("Your name").fill("Şükrü");
  await join.click();
  await expect(peopleIn(host)).toHaveText([/^YouHost/, /^Şükrü/]);
  await expect(peopleIn(friend)).toHaveText([/^EgeHost/, /^You/]);
  for (const page of [host, friend]) {
    await expect(page.getByText(/^Ping \d+ ms$/)).toBeVisible();
  }

  await friend.getByRole("button", { name: "Leave" }).click();
  await expect(peopleIn(host)).toHaveText([/^You/]);
  await expect(friend.getByRole("button", { name: "Quick match" })).toBeVisible();

  await friend.getByLabel("Room code").fill(code.toLowerCase());
  await friend.getByRole("button", { name: "Join", exact: true }).click();
  await expect(peopleIn(host)).toHaveText([/^You/, /^Şükrü/]);
});

test("a quick match brings strangers together, and the browser remembers their names", async ({ browser }) => {
  const first = await visitor(browser, "/", "Ege");
  await first.getByRole("button", { name: "Quick match" }).click();
  // There is nothing to prepare, so the map to begin from is the first thing to be seen.
  await expect(first.getByRole("list", { name: "Go into battle" })).toBeVisible({ timeout: 20_000 });
  const address = first.url();
  const second = await visitor(browser, "/", "Ada");
  await expect(second.getByText(/^\d+ (person is|people are) playing now$/)).toBeVisible();
  await second.getByRole("button", { name: "Quick match" }).click();
  await expect(second).toHaveURL(address);
  // The address is there before the room has let them in.
  await expect(second.getByRole("list", { name: "Go into battle" })).toBeVisible({ timeout: 20_000 });
  await second.goto("/");
  await expect(second.getByLabel("Your name")).toHaveValue("Ada");
});

test("the menu says what went wrong", async ({ browser }) => {
  const page = await visitor(browser, "/r/YYYYY", "");
  const join = page.getByRole("button", { name: "Join room YYYYY" });
  await join.click();
  await expect(page.getByRole("alert")).toHaveText("Type a name to play.");
  await page.getByLabel("Your name").fill("Ege");
  await join.click();
  await expect(page.getByRole("alert")).toHaveText("That room does not exist or has closed.");
});

/** Holds a key as long as a person does. A shorter press is lost if the computer is too busy to play it. */
async function tap(page: Page, key: string): Promise<void> {
  await page.keyboard.press(key, { delay: 150 });
}

/**
 * Lets the mouse and keyboard steer, after starting the match if that is up to this player. Keys pressed
 * before that do nothing. `choice` is what they go into battle in.
 */
async function takeControl(page: Page, choice = "On foot"): Promise<void> {
  const start = page.getByRole("button", { name: "Start the match" });
  const play = page.getByRole("button", { name: "Play", exact: true });
  await start.or(play).click();
  // Where the map takes long to load, the browser wants another click.
  await expect(async () => {
    if (await play.isVisible()) {
      await play.click({ timeout: 1000 });
    }
    if (await page.getByRole("list", { name: "Go into battle" }).isVisible()) {
      await choose(page, choice);
      await point(page, page.getByRole("button", { name: "Go into battle" }));
    }
    await expect(page.getByLabel("Health")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 40_000 });
}

/** Clicks something in the list of what there is to go into battle in. */
async function choose(page: Page, name: string): Promise<void> {
  await point(page, page.getByRole("list", { name: "Go into battle" }).getByRole("button", { name, exact: true }));
}

const MOVING = {
  /** How many pixels the pointer of the game goes at most for each of the mouse: fewer, the slower that is. */
  haste: 4,
  /** From here on it is there, in pixels. */
  near: 4,
  tries: 200,
};

/**
 * Clicks with the pointer that the game draws while it has locked the one of the browser. As that one hurries along,
 * this looks where it is and goes on from there, as a person does. It tells the page of the movements itself: a browser
 * waits for a picture after each, which takes too long on a slow computer, and its mouse ends at the edge of the page.
 */
async function point(page: Page, target: Locator): Promise<void> {
  if (!locksPointer()) {
    // The browser's own pointer still lies where it clicked last, and a disabled button there would swallow the click.
    await page.mouse.move(0, 0);
  }
  const box = await target.boundingBox({ timeout: 1000 });
  if (box === null) {
    throw new Error("There is nothing to point at.");
  }
  const goal = { ...MOVING, x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const missedBy = await page.locator(".pointer").evaluate(({ style }: HTMLElement, { x, y, ...moving }) => {
    let distance = Number.POSITIVE_INFINITY;
    for (let count = 0; count < moving.tries && distance > moving.near; count++) {
      const [across = 0, down = 0] = style.translate.split(" ").map((length) => Number.parseFloat(length));
      distance = Math.hypot(x - across, y - down);
      if (distance > moving.near) {
        const movementX = Math.round((x - across) / moving.haste);
        const movementY = Math.round((y - down) / moving.haste);
        document.dispatchEvent(new MouseEvent("mousemove", { movementX, movementY }));
      }
    }
    return distance;
  }, goal);
  expect(missedBy).toBeLessThanOrEqual(MOVING.near);
  await page.mouse.down();
  await page.mouse.up();
}

/** Back to the room, as with Escape. */
async function freeMouse(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.exitPointerLock();
  });
}

test("a host prepares a match, which a friend watches and changes sides for", async ({ browser }) => {
  const host = await visitor(browser, "/", "Ege");
  await createRoom(host);
  const code = await roomCode(host);
  const [west, east] = [host.getByRole("region", { name: "Allies" }), host.getByRole("region", { name: "Comintern" })];
  await east.getByRole("button", { name: "Ace" }).click();
  await east.getByRole("button", { name: "Add a bot" }).click();
  await east.getByRole("button", { name: "Set up each bot" }).click();
  await pick(east, "Loadout of the bot", "Marksman");
  await expect(east.getByRole("listitem")).toHaveCount(1);

  const friend = await visitor(browser, `/r/${code}`, "Ada");
  await friend.getByRole("button", { name: `Join room ${code}` }).click();
  await expect(friend.getByText("Waiting for Ege to start")).toBeVisible();
  await expect(friend.getByText("1 bot")).toBeVisible();
  await expect(friend.getByRole("combobox", { name: "Map" })).toBeDisabled();
  // Where the bot is, they are not needed.
  await expect(peopleIn(west)).toHaveText([/^You/, /^Ada/]);
  await friend.getByRole("button", { name: "Join this side" }).click();
  await expect(peopleIn(west)).toHaveText([/^You/]);
  await expect(peopleIn(east)).toHaveText([/^Ada/]);
  await expect(east.getByLabel("Number of bots")).toHaveText("1");

  await takeControl(host);
  await expect(friend.getByRole("button", { name: "Play", exact: true })).toBeEnabled();
  await freeMouse(host);
  await host.getByRole("button", { name: "End the match for all" }).click();
  await host.getByRole("button", { name: "Yes, end it for everybody" }).click();
  await expect(friend.getByText("Waiting for Ege to start")).toBeVisible();

  await host.getByRole("button", { name: "Send Ada away" }).click();
  await expect(friend.getByRole("alert")).toHaveText("The host sent you away.");
});

test("the armoury shows what there is", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await page.getByRole("button", { name: "Armoury" }).click();
  await page.getByRole("button", { name: "Tanks and cars" }).click();
  await page.getByRole("button", { name: "Tiger" }).click();
  await expect(page.getByRole("img", { name: "Tiger" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tiger" })).toBeVisible();
  await page.getByRole("button", { name: "X-ray" }).click();
  await expect(page.getByRole("button", { name: "X-ray" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Your name")).toHaveValue("Ege");
});

// Opening the game takes far longer than most of what is tried in it, so one match serves for several things.
test("a player fights in a tank, blows it up with themselves, and comes back with a rocket", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await createRoom(page);
  await takeControl(page, "Sherman");
  const rounds = page.getByLabel("Rounds");
  const tank = page.getByText("Sherman 1000");
  await expect(tank).toBeVisible();

  await test.step("drives, mans the machine gun and gets out", async () => {
    await page.keyboard.press("F3");
    const position = page.getByText(/^at \d/);
    const start = await position.innerText();
    await page.keyboard.down("KeyW");
    await expect(position).not.toHaveText(start);
    await page.keyboard.up("KeyW");
    await tap(page, "Digit2");
    await expect(rounds).toHaveText("100/100");
    await tap(page, "KeyF");
    await expect(tank).toBeHidden();
    await expect(rounds).toHaveText("8/48");
  });

  await test.step("does not come back without asking for it", async () => {
    await tap(page, "KeyF");
    await expect(tank).toBeVisible();
    // It takes whoever stays beside it along.
    await page.keyboard.down("KeyF");
    const fate = page.getByRole("status").filter({ hasText: "You blew yourself up" });
    const respawn = page.getByRole("button", { name: "Respawn" });
    await expect(fate).toBeVisible({ timeout: 15_000 });
    await expect(respawn).toBeHidden();
    await page.keyboard.up("KeyF");
    // Nothing skips what they are shown now.
    await tap(page, "Space");
    await expect(fate).toBeVisible();
    await expect(fate).toBeHidden({ timeout: 15_000 });
    await point(page, page.getByRole("button", { name: "Tank hunter", exact: true }));
    await expect(respawn).toBeEnabled({ timeout: 10_000 });
    await page.waitForTimeout(2000);
    await expect(page.getByLabel("Health")).toBeHidden();
    await point(page, respawn);
  });

  await test.step("fires a rocket", async () => {
    await expect(rounds).toHaveText("1/3");
    await page.mouse.down();
    await expect(rounds).toHaveText("Reloading");
    await expect(page.getByRole("progressbar", { name: "Reloading" })).toBeVisible();
    await page.mouse.up();
    await expect(rounds).toHaveText("1/2", { timeout: 10_000 });
  });
});

test("a player alone on foot finds their way about, over a slow network too", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Show the frame rate").uncheck();
  await page.getByRole("button", { name: /^Lie down/ }).click();
  await tap(page, "KeyX");
  await expect(page.getByRole("button", { name: "Lie down, and get up again: X" })).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  // A room of their own: with enemies about, the start would be somewhere else.
  await createRoom(page);
  await takeControl(page);

  await test.step("sees the ping, but not the frame rate", async () => {
    await expect(page.getByText(/^\d+ ms$/)).toBeVisible();
    await expect(page.getByText(/^\d+ fps$/)).toBeHidden();
  });

  await test.step("sees who holds the zones and the strongholds", async () => {
    const zones = page.getByRole("list", { name: "Zones and strongholds" }).getByRole("listitem");
    await expect(zones).toHaveText(["A", "B", "C", "", ""]);
    await expect(page.getByRole("listitem", { name: "A, nobody's" })).toBeVisible();
  });

  await test.step("opens the map", async () => {
    const map = page.getByRole("img", { name: "Map" });
    await expect(map).toHaveClass("map corner");
    await tap(page, "KeyM");
    // At the base there is something to choose beside it.
    await expect(map).toHaveClass("map deployment");
    await expect(page.getByRole("list", { name: "Go into battle" })).toBeVisible();
    await tap(page, "KeyM");
    await expect(map).toHaveClass("map corner");
  });

  await test.step("fires and reloads, for as long as there are rounds", async () => {
    const rounds = page.getByLabel("Rounds");
    await expect(rounds).toHaveText("8/48");
    await page.mouse.down();
    await expect(rounds).toHaveText("7/48");
    await page.mouse.up();
    await tap(page, "KeyR");
    await expect(rounds).toHaveText("Reloading");
    await expect(rounds).toHaveText("8/47");
  });

  await test.step("lies down with a key of their own choice", async () => {
    const hint = page.getByText("Get up");
    await tap(page, "KeyX");
    await expect(hint).toBeVisible();
    await tap(page, "Space");
    await expect(hint).toBeHidden();
  });

  await test.step("walks", async () => {
    await page.keyboard.press("F3");
    const position = page.getByText(/^at \d/);
    await expect(position).toHaveText(/^at 3[45]\d\.\d 22\.0 34\d\.\d$/);
    await page.keyboard.down("KeyW");
    await expect(position).toHaveText(/^at 36\d\.\d 22\.0/);
    await page.keyboard.up("KeyW");
  });

  await test.step("leaves the game with Escape and goes back into it", async () => {
    const settings = page.getByRole("button", { name: "Settings" });
    const primary = page.getByRole("combobox", { name: "Primary" });
    await tap(page, "Escape");
    await expect(settings).toBeVisible();
    await page.getByRole("button", { name: "Change weapons" }).click();
    // While a picker is open, Escape only closes that.
    await primary.click();
    await expect(page.getByRole("option").first()).toBeVisible();
    await tap(page, "Escape");
    await expect(page.getByRole("option")).toHaveCount(0);
    await expect(settings).toBeVisible();
    await tap(page, "Escape");
    await expect(settings).toBeHidden();
    await expect(page.getByLabel("Health")).toBeVisible();
  });
});

test("a player names a loadout, puts up its sandbags, and finds it again later", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await page.getByRole("button", { name: "Armoury" }).click();
  // The radio button itself is as large as its label but cannot be seen.
  await page.getByRole("radio", { name: "Assault" }).check({ force: true });
  await page.getByLabel("Name of the loadout").fill("Trench raider");
  await page.getByRole("button", { name: "Back" }).click();
  await createRoom(page);
  await pick(page, "Utility", "Sandbags");
  await takeControl(page);
  await expect(page.getByText("Thompson")).toBeVisible();

  await test.step("puts up sandbags", async () => {
    await page.keyboard.press("F3");
    const sandbags = page.getByLabel("Sandbags");
    await expect(sandbags).toHaveText("G ×3");
    // Nobody can build where others start.
    // Where the computer is busy, the server loses some of what the player does and puts them back, who then tries again.
    await expect(async () => {
      await page.keyboard.down("KeyW");
      await expect(page.getByText(/^at \d/)).toHaveText(/^at 36\d/, { timeout: 20_000 });
      await page.keyboard.up("KeyW");
      await tap(page, "KeyG");
      // The number goes down at once, but only the server puts up a wall.
      await expect(page.getByText("Steadied by sandbags")).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 40_000 });
    await expect(sandbags).toHaveText(/^G ×[012]/);
    await expect(page.getByText("0 chunks replaced")).toBeVisible();
  });

  await test.step("finds the loadout again", async () => {
    await page.goto("/");
    await createRoom(page);
    const slot = page.getByRole("list", { name: "Loadout" }).getByRole("button", { name: "Trench raider" });
    await expect(slot).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("combobox", { name: "Utility" })).toHaveText("Sandbags");
  });
});

test("a player alone in a room fights among bots", async ({ browser }) => {
  test.slow();
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  for (const fill of await page.getByRole("button", { name: "Fill up" }).all()) {
    await fill.click();
  }
  await expect(page.getByLabel("Number of bots")).toHaveText(["11", "12"]);
  await takeControl(page);
  await expect(page.getByRole("timer")).toHaveText(/^14:\d\d$/);
  await page.keyboard.down("Tab");
  await expect(page.getByRole("table")).toHaveCount(2);
  await expect(page.getByRole("row", { name: /^Ege/ })).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(24 + 2);
  await page.keyboard.up("Tab");
  await expect(page.getByRole("table")).toHaveCount(0);
  // They have a long way to each other: it takes them up to 35 seconds of a server that keeps up.
  const points = page.getByLabel(/^Points of/);
  await expect(points.filter({ hasNotText: /^0$/ })).not.toHaveCount(0, { timeout: 75_000 });
});

test("a host says how long a match is and how many points win it", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  await pick(page, "Game", "Team deathmatch");
  await expect(page.getByRole("combobox", { name: "Game" })).toHaveText("Team deathmatch");
  await pick(page, "Length", "5 minutes");
  await pick(page, "Points to win", "50");
  await expect(page.getByRole("combobox", { name: "Points to win" })).toHaveText("50");
  await takeControl(page);
  await expect(page.getByRole("timer")).toHaveText(/^4:\d\d$/);
});

test("search engines find the game, but no invitation", async ({ request }) => {
  const [game, invitation] = await Promise.all([request.get("/"), request.get("/r/ABCDE")]);
  expect(game.headers()["x-robots-tag"]).toBeUndefined();
  expect(invitation.headers()["x-robots-tag"]).toBe("noindex");
});

test("a missing file is said to be missing, and nobody keeps that answer", async ({ request }) => {
  const [missing, page] = await Promise.all([request.get("/assets/index-former.js"), request.get("/")]);
  expect(missing.status()).toBe(404);
  expect(missing.headers()["cache-control"]).toBe("no-store");
  const [script = ""] = /\/assets\/index-[\w-]+\.js/.exec(await page.text()) ?? [];
  const found = await request.get(script);
  expect(found.status()).toBe(200);
  expect(found.headers()["cache-control"]).toContain("immutable");
});

test("friends find the same battle, and come back into it when the connection is lost", async ({ browser }) => {
  // Three of them load the game on one computer.
  test.slow();
  const host = await visitor(browser, "/?lag=150", "Ege");
  await createRoom(host);
  const code = await roomCode(host);
  await takeControl(host);
  await test.step("the host throws a grenade", async () => {
    const grenades = host.getByLabel("Grenades");
    await expect(grenades).toHaveText("G ×2");
    await tap(host, "KeyG");
    await expect(grenades).toHaveText("G ×1");
    // By then it has burst, wherever it rolled.
    await host.waitForTimeout(4000);
  });

  // The second player becomes an enemy and the third a friend.
  const [enemy, friend] = [await visitor(browser, `/r/${code}`, "Ada"), await visitor(browser, `/r/${code}`, "Can")];
  const lines: WebSocketRoute[] = [];
  await enemy.routeWebSocket(/\/socket$/, (line) => {
    line.connectToServer();
    lines.push(line);
  });
  for (const page of [enemy, friend]) {
    await page.getByRole("button", { name: `Join room ${code}` }).click();
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible({ timeout: 20_000 });
  }
  await Promise.all([takeControl(enemy), takeControl(friend)]);

  await test.step("all of them have the same blocks", async () => {
    for (const page of [host, enemy, friend]) {
      await page.keyboard.press("F3");
      await expect(page.getByText("0 chunks replaced")).toBeVisible();
    }
  });

  await test.step("only friends see each other's names", async () => {
    // They may start anywhere at their base, so the friend looks around for the host.
    await expect(async () => {
      await friend.evaluate(() => {
        document.dispatchEvent(new MouseEvent("mousemove", { movementX: 400 }));
      });
      await expect(friend.locator(".name-tags").getByText("Ege")).toBeVisible({ timeout: 300 });
    }).toPass({ timeout: 15_000, intervals: [50] });
    await expect(enemy.locator(".name-tags").getByText("Ege")).toBeHidden();
  });

  await test.step("whoever loses the connection comes back", async () => {
    await lines[0]?.close({ code: 1011 });
    await expect(enemy.getByText(`Going back to room ${code}`)).toBeVisible();
    await expect.poll(() => lines.length).toBe(2);
    await expect(enemy.getByRole("list", { name: "Go into battle" })).toBeVisible();
  });
});

test("a player goes into battle in a plane, drops a bomb and bails out", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await createRoom(page);
  await takeControl(page, "Mustang");
  await expect(page.getByText("Mustang 390")).toBeVisible();
  await expect(page.getByLabel("Altitude")).toHaveText(/^\d+ m$/);
  await tap(page, "KeyV");
  await expect(page.getByText("Look from behind")).toBeVisible();
  // The panel of the cockpit shows it there.
  await expect(page.getByLabel("Altitude")).toBeHidden();
  await tap(page, "Space");
  await tap(page, "KeyV");
  await expect(page.getByLabel("Bombs")).toHaveText("1/2");

  await tap(page, "KeyF");
  await expect(page.getByLabel("Altitude")).toBeHidden();
  await expect(page.getByLabel("Health")).toHaveText("100");
});

test("a player begins at the front, near the next zone", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  await page.getByRole("button", { name: "Start the match" }).click();
  const front = page.getByRole("list", { name: "Where to come in" }).getByRole("button", { name: "Front" });
  await expect(front).toBeVisible();
  await point(page, front);
  await expect(front).toHaveAttribute("aria-pressed", "true");
  await point(page, page.getByRole("button", { name: "Go into battle" }));
  // From the base it is twice as far.
  await expect(page.getByText(/^A \d\d m$/)).toBeVisible();
});

test("the page loads again by itself while a new version spreads", async ({ page }) => {
  let misses = 1;
  await page.route(/\/assets\/index-[\w-]+\.js/, async (route) => {
    misses -= 1;
    await (misses >= 0 ? route.fulfill({ status: 404 }) : route.continue());
  });
  await page.goto("/");
  await expect(page.getByText("A new version is on its way")).toBeVisible();
  await expect(page.getByRole("button", { name: "Quick match" })).toBeVisible({ timeout: 15_000 });
});

test("a window that is too small says how large it must be, and the game waits behind it", async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 800, height: 480 } })).newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "This needs a desktop" })).toBeVisible();
  await expect(page.getByText("1100 × 560 pixels")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByLabel("Your name").fill("Ege");
  await page.setViewportSize({ width: 800, height: 480 });
  await expect(page.getByRole("heading", { name: "This needs a desktop" })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.getByLabel("Your name")).toHaveValue("Ege");
});
