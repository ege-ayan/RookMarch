import { type Browser, expect, type Locator, type Page, test, type WebSocketRoute } from "@playwright/test";

// Whoever stays goes on playing, and takes the time that the next test needs.
test.afterEach(async ({ browser }) => {
  await Promise.all(browser.contexts().map((context) => context.close()));
});

/** Someone with a browser of their own, on the page at `path`. */
async function visitor(browser: Browser, path: string, name: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto(path);
  await page.getByLabel("Your name").fill(name);
  return page;
}

/** Opens a room of their own, where nothing happens that the test does not do and the way ahead is flat. */
async function createRoom(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Custom lobby" }).click();
  await pick(page, "Map", "Trieste");
  await expect(page.getByText("Zone capture on Trieste")).toBeVisible();
}

/** Opens a picker and takes something out of it. */
async function pick(page: Page | Locator, what: string, name: string): Promise<void> {
  await page.getByRole("combobox", { name: what }).click();
  await page.getByRole("option").getByText(name, { exact: true }).click();
}

async function chooseLoadout(page: Page, name: string): Promise<void> {
  // The radio button itself is as large as its label but cannot be seen.
  await page.getByRole("radio", { name }).check({ force: true });
}

async function roomCode(page: Page): Promise<string> {
  const heading = page.getByRole("heading", { name: /^Room [A-Z0-9]{5}$/ });
  return (await heading.innerText()).slice("Room ".length);
}

test("a friend joins by invite link and both see each other", async ({ browser }) => {
  const host = await visitor(browser, "/", "Ege");
  await createRoom(host);
  const code = await roomCode(host);
  await expect(host).toHaveURL(`/r/${code}`);

  const friend = await visitor(browser, `/r/${code}`, "Şükrü");
  await friend.getByRole("button", { name: `Join room ${code}` }).click();
  for (const page of [host, friend]) {
    await expect(page.getByRole("listitem")).toHaveText([/^Ege.*Host$/, /^Şükrü/]);
    await expect(page.getByText(/^Ping \d+ ms$/)).toBeVisible();
  }

  await friend.getByRole("button", { name: "Leave" }).click();
  await expect(host.getByRole("listitem")).toHaveText([/^Ege/]);
  await expect(friend.getByRole("button", { name: "Quick match" })).toBeVisible();
});

test("a friend joins by typing the code", async ({ browser }) => {
  const host = await visitor(browser, "/", "Ege");
  await createRoom(host);
  const code = await roomCode(host);

  const friend = await visitor(browser, "/", "Ada");
  await friend.getByLabel("Room code").fill(code.toLowerCase());
  await friend.getByRole("button", { name: "Join", exact: true }).click();
  await expect(host.getByRole("listitem")).toHaveText([/^Ege/, /^Ada/]);
});

test("a quick match brings strangers together", async ({ browser }) => {
  const first = await visitor(browser, "/", "Ege");
  await first.getByRole("button", { name: "Quick match" }).click();
  const code = await roomCode(first);
  const second = await visitor(browser, "/", "Ada");
  await expect(second.getByText(/^\d+ (person is|people are) playing now$/)).toBeVisible();
  await second.getByRole("button", { name: "Quick match" }).click();
  expect(await roomCode(second)).toBe(code);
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

test("a foul name is refused without losing the invitation", async ({ browser }) => {
  const host = await visitor(browser, "/", "Ege");
  await createRoom(host);
  const code = await roomCode(host);
  const friend = await visitor(browser, `/r/${code}`, "Fuck You");
  const join = friend.getByRole("button", { name: `Join room ${code}` });
  await join.click();
  await expect(friend.getByRole("alert")).toHaveText("Pick another name.");
  await friend.getByLabel("Your name").fill("Ada");
  await join.click();
  await expect(host.getByRole("listitem")).toHaveText([/^Ege/, /^Ada/]);
});

test("the browser remembers the name", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Your name").fill("Ege");
  await page.getByRole("button", { name: "Quick match" }).click();
  await roomCode(page);
  await page.goto("/");
  await expect(page.getByLabel("Your name")).toHaveValue("Ege");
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

/** How many pixels the pointer of the game goes at most for each of the mouse: fewer, the slower that is. */
const MOST_HASTE = 4;

/**
 * Clicks with the pointer that the game draws while it has locked the one of the browser. As that one hurries along,
 * this looks where it is and goes on from there, as a person does.
 */
async function point(page: Page, target: Locator): Promise<void> {
  const box = await target.boundingBox({ timeout: 1000 });
  const size = page.viewportSize();
  if (box === null || size === null) {
    throw new Error("There is nothing to point at.");
  }
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  // All the way into the corner. From there the mouse has less far to go than the pointer, and stays on the page.
  await page.mouse.move(size.width - 1, size.height - 1);
  await page.mouse.move(0, 0);
  const mouse = { x: 0, y: 0 };
  await expect(async () => {
    const tip = await page.locator(".pointer").evaluate(({ style }: HTMLElement) => {
      const [across = 0, down = 0] = style.translate.split(" ").map((length) => Number.parseFloat(length));
      return { across, down };
    });
    const [right, down] = [x - tip.across, y - tip.down];
    if (Math.hypot(right, down) > 4) {
      mouse.x += right / MOST_HASTE;
      mouse.y += down / MOST_HASTE;
      await page.mouse.move(mouse.x, mouse.y);
    }
    expect(Math.hypot(right, down)).toBeLessThanOrEqual(4);
  }).toPass({ timeout: 10_000, intervals: [20] });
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
  await pick(east, "Difficulty of new bots", "Ace");
  await east.getByRole("button", { name: "Add a bot" }).click();
  await pick(east, "Loadout of the bot", "Marksman");
  await expect(east.getByRole("listitem")).toHaveCount(1);

  const friend = await visitor(browser, `/r/${code}`, "Ada");
  await friend.getByRole("button", { name: `Join room ${code}` }).click();
  await expect(friend.getByText("Waiting for Ege to start")).toBeVisible();
  await expect(friend.getByRole("listitem").filter({ hasText: "Bot" })).toHaveText("BotMarksmanAce");
  await expect(friend.getByRole("combobox", { name: "Map" })).toBeDisabled();
  // Where the bot is, they are not needed.
  await expect(west.getByRole("listitem")).toHaveText([/^Ege/, /^Ada/]);
  await friend.getByRole("button", { name: "Join this side" }).click();
  await expect(west.getByRole("listitem")).toHaveText([/^Ege/]);
  await expect(east.getByRole("listitem")).toHaveText([/^Ada/, /^Bot/]);

  await takeControl(host);
  await expect(friend.getByRole("button", { name: "Play", exact: true })).toBeEnabled();
  await freeMouse(host);
  await host.getByRole("button", { name: "End the match" }).click();
  await expect(friend.getByText("Waiting for Ege to start")).toBeVisible();

  await host.getByRole("button", { name: "Send Ada away" }).click();
  await expect(friend.getByRole("alert")).toHaveText("The host sent you away.");
});

test("a player sees the frame rate and the ping, unless they do not want to", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Show the frame rate").uncheck();
  await page.getByRole("button", { name: "Done" }).click();
  await createRoom(page);
  await takeControl(page);
  await expect(page.getByText(/^\d+ ms$/)).toBeVisible();
  await expect(page.getByText(/^\d+ fps$/)).toBeHidden();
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

test("a player walks through the map, over a slow network too", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  // A room of their own: with enemies about, the start would be somewhere else.
  await createRoom(page);
  await takeControl(page);
  await page.keyboard.press("F3");
  const position = page.getByText(/^at \d/);
  await expect(position).toHaveText(/^at 3[45]\d\.\d 22\.0 34\d\.\d$/);
  await page.keyboard.down("KeyW");
  await expect(position).toHaveText(/^at 36\d\.\d 22\.0/);
});

test("a player fires and reloads, for as long as there are rounds", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  await takeControl(page);
  const rounds = page.getByLabel("Rounds");
  await expect(rounds).toHaveText("8/48");
  await page.mouse.down();
  await expect(rounds).toHaveText("7/48");
  await page.mouse.up();
  await tap(page, "KeyR");
  await expect(rounds).toHaveText("Reloading");
  await expect(rounds).toHaveText("8/47");
});

test("a player lies down with a key of their own choice", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: /^Lie down/ }).click();
  await tap(page, "KeyX");
  await expect(page.getByRole("button", { name: "Lie down, and get up again: X" })).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await createRoom(page);
  await takeControl(page);
  const hint = page.getByText("Get up");
  await tap(page, "KeyX");
  await expect(hint).toBeVisible();
  await tap(page, "Space");
  await expect(hint).toBeHidden();
});

test("whoever loses the connection comes back into the match", async ({ browser }) => {
  const host = await visitor(browser, "/", "Ege");
  await createRoom(host);
  const code = await roomCode(host);
  await takeControl(host);
  const friend = await visitor(browser, `/r/${code}`, "Ada");
  const lines: WebSocketRoute[] = [];
  await friend.routeWebSocket(/\/socket$/, (line) => {
    line.connectToServer();
    lines.push(line);
  });
  await friend.getByRole("button", { name: `Join room ${code}` }).click();
  await takeControl(friend);
  await lines[0]?.close({ code: 1011 });
  await expect(friend.getByText(`Going back to room ${code}`)).toBeVisible();
  await expect.poll(() => lines.length).toBe(2);
  await expect(friend.getByRole("list", { name: "Go into battle" })).toBeVisible();
});

test("Escape leads out of the game and back into it", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  await takeControl(page);
  const settings = page.getByRole("button", { name: "Settings" });
  const primary = page.getByRole("combobox", { name: "Primary" });
  await tap(page, "Escape");
  await expect(settings).toBeVisible();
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

test("a player fills and names a loadout, which the browser remembers", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  await chooseLoadout(page, "Assault");
  await page.getByLabel("Name of the loadout").fill("Trench raider");
  await pick(page, "Utility", "Sandbags");
  await takeControl(page);
  await expect(page.getByText("Thompson")).toBeVisible();
  await expect(page.getByLabel("Sandbags")).toHaveText(/Sandbags \d/);
  await page.goto("/");
  await createRoom(page);
  await expect(page.getByRole("radio", { name: "Trench raider" })).toBeChecked();
  await expect(page.getByRole("combobox", { name: "Utility" })).toHaveText("Sandbags");
});

test("a player puts up sandbags, which stay for a friend", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await createRoom(page);
  await pick(page, "Utility", "Sandbags");
  await takeControl(page);
  await page.keyboard.press("F3");
  const sandbags = page.getByLabel("Sandbags");
  await expect(sandbags).toHaveText("G Sandbags 3");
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
  await expect(sandbags).toHaveText(/^G Sandbags [012]/);
  await expect(page.getByText("0 chunks replaced")).toBeVisible();
});

test("a player alone in a room fights among bots", async ({ browser }) => {
  test.slow();
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  for (const fill of await page.getByRole("button", { name: "Fill up" }).all()) {
    await fill.click();
  }
  await expect(page.getByRole("listitem")).toHaveCount(24);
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

test("a player throws a grenade, and a friend finds the same blocks", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await createRoom(page);
  const code = await roomCode(page);
  await takeControl(page);
  await page.keyboard.press("F3");
  const grenades = page.getByLabel("Grenades");
  await expect(grenades).toHaveText("G Grenades 2");
  await tap(page, "KeyG");
  await expect(grenades).toHaveText("G Grenades 1");
  // By then it has burst, wherever it rolled.
  await page.waitForTimeout(4000);

  const friend = await visitor(browser, `/r/${code}`, "Ada");
  await friend.getByRole("button", { name: `Join room ${code}` }).click();
  await takeControl(friend);
  await friend.keyboard.press("F3");
  for (const player of [page, friend]) {
    await expect(player.getByText("0 chunks replaced")).toBeVisible();
  }
});

test("a player fires a rocket", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await createRoom(page);
  await chooseLoadout(page, "Tank hunter");
  await takeControl(page);
  const rounds = page.getByLabel("Rounds");
  await expect(rounds).toHaveText("1/3");
  await page.mouse.down();
  await expect(rounds).toHaveText("Reloading");
  await expect(page.getByRole("progressbar", { name: "Reloading" })).toBeVisible();
  await page.mouse.up();
  await expect(rounds).toHaveText("1/2", { timeout: 10_000 });
});

test("a player goes into battle in a tank, mans its machine gun and gets out", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await createRoom(page);
  await takeControl(page, "Sherman");
  await page.keyboard.press("F3");
  const rounds = page.getByLabel("Rounds");
  await expect(page.getByText("Sherman 1000")).toBeVisible();
  const position = page.getByText(/^at \d/);
  const start = await position.innerText();
  await page.keyboard.down("KeyW");
  await expect(position).not.toHaveText(start);
  await page.keyboard.up("KeyW");

  await tap(page, "Digit2");
  await expect(rounds).toHaveText("100/100");
  await tap(page, "KeyF");
  await expect(page.getByText("Sherman 1000")).toBeHidden();
  await expect(rounds).toHaveText("8/48");
});

test("nobody comes back who has not asked for it, and then with what they like", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  await takeControl(page, "Sherman");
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
  await point(page, page.getByRole("button", { name: "Assault", exact: true }));
  await expect(respawn).toBeEnabled({ timeout: 10_000 });
  await page.waitForTimeout(2000);
  await expect(page.getByLabel("Health")).toBeHidden();
  await point(page, respawn);
  await expect(page.getByText("Thompson")).toBeVisible();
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

test("a player opens the map in the middle of a battle", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  await takeControl(page);
  const map = page.getByRole("img", { name: "Map" });
  await expect(map).toHaveClass("map corner");
  await tap(page, "KeyM");
  // At the base there is something to choose beside it.
  await expect(map).toHaveClass("map deployment");
  await expect(page.getByRole("list", { name: "Go into battle" })).toBeVisible();
  await tap(page, "KeyM");
  await expect(map).toHaveClass("map corner");
});

test("friends see each other's names on the map", async ({ browser }) => {
  const host = await visitor(browser, "/", "Ege");
  await createRoom(host);
  const code = await roomCode(host);
  // The second player becomes an enemy and the third a friend.
  const [enemy, friend] = [await visitor(browser, `/r/${code}`, "Ada"), await visitor(browser, `/r/${code}`, "Can")];
  for (const page of [enemy, friend]) {
    await page.getByRole("button", { name: `Join room ${code}` }).click();
    await roomCode(page);
  }
  await takeControl(host);
  await Promise.all([takeControl(enemy), takeControl(friend)]);
  // They may start anywhere at their base, so the friend looks around for the host.
  await expect(async () => {
    await friend.evaluate(() => {
      document.dispatchEvent(new MouseEvent("mousemove", { movementX: 400 }));
    });
    await expect(friend.locator(".name-tags").getByText("Ege")).toBeVisible({ timeout: 300 });
  }).toPass({ timeout: 15_000, intervals: [50] });
  await expect(enemy.locator(".name-tags").getByText("Ege")).toBeHidden();
});

test("a player sees who holds the zones and the strongholds", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  await takeControl(page);
  const zones = page.getByRole("list", { name: "Zones and strongholds" }).getByRole("listitem");
  await expect(zones).toHaveText(["A", "B", "C", "", ""]);
  await expect(page.getByRole("listitem", { name: "A, nobody's" })).toBeVisible();
});

test("a newcomer begins at the front, and is told where to go from there", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  await page.getByRole("button", { name: "Start the match" }).click();
  const front = page.getByRole("list", { name: "Where to come in" }).getByRole("button", { name: "Front" });
  await expect(front).toBeVisible();
  await point(page, front);
  await expect(front).toHaveAttribute("aria-pressed", "true");
  await point(page, page.getByRole("button", { name: "Go into battle" }));
  const orders = page.getByRole("region", { name: "Orders" });
  // From the base it is twice as far.
  await expect(orders).toHaveText(/^Order 1 of 4Go to A\d\d m/);

  await freeMouse(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Orders for newcomers").uncheck();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByLabel("Health")).toBeVisible();
  await expect(orders).toBeHidden();
});

test("a host says how long a match is and how many points win it", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  await pick(page, "Game", "Team deathmatch");
  await expect(page.getByText("Team deathmatch on Trieste")).toBeVisible();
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
