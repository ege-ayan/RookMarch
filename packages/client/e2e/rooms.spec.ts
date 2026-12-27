import { type Browser, expect, type Page, test } from "@playwright/test";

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

/** Opens a room for people only on the small map, where nothing happens that the test does not do. */
async function createRoom(page: Page): Promise<void> {
  await page.getByLabel("Fill the teams with bots").uncheck();
  await page.getByLabel("Map").selectOption("Crossroads");
  await page.getByRole("button", { name: "Create room" }).click();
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
    await expect(page.getByRole("listitem")).toHaveText(["Ege", "Şükrü"]);
    await expect(page.getByText(/^Ping \d+ ms$/)).toBeVisible();
  }

  await friend.getByRole("button", { name: "Leave" }).click();
  await expect(host.getByRole("listitem")).toHaveText(["Ege"]);
  await expect(friend.getByRole("button", { name: "Quick play" })).toBeVisible();
});

test("a friend joins by typing the code", async ({ browser }) => {
  const host = await visitor(browser, "/", "Ege");
  await createRoom(host);
  const code = await roomCode(host);

  const friend = await visitor(browser, "/", "Ada");
  await friend.getByLabel("Room code").fill(code.toLowerCase());
  await friend.getByRole("button", { name: "Join", exact: true }).click();
  await expect(host.getByRole("listitem")).toHaveText(["Ege", "Ada"]);
});

test("quick play brings strangers together", async ({ browser }) => {
  const first = await visitor(browser, "/", "Ege");
  await first.getByRole("button", { name: "Quick play" }).click();
  const code = await roomCode(first);
  const second = await visitor(browser, "/", "Ada");
  await second.getByRole("button", { name: "Quick play" }).click();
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
  await host.getByRole("button", { name: "Create room" }).click();
  const code = await roomCode(host);
  const friend = await visitor(browser, `/r/${code}`, "Fuck You");
  const join = friend.getByRole("button", { name: `Join room ${code}` });
  await join.click();
  await expect(friend.getByRole("alert")).toHaveText("Pick another name.");
  await friend.getByLabel("Your name").fill("Ada");
  await join.click();
  await expect(host.getByRole("listitem")).toHaveText(["Ege", "Ada"]);
});

test("the browser remembers the name", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Your name").fill("Ege");
  await page.getByRole("button", { name: "Quick play" }).click();
  await roomCode(page);
  await page.goto("/");
  await expect(page.getByLabel("Your name")).toHaveValue("Ege");
});

/** Holds a key as long as a person does. A shorter press is lost if the computer is too busy to play it. */
async function tap(page: Page, key: string): Promise<void> {
  await page.keyboard.press(key, { delay: 150 });
}

/** Lets the mouse and keyboard steer. Keys pressed before that do nothing. */
async function takeControl(page: Page): Promise<void> {
  const play = page.getByRole("button", { name: "Play", exact: true });
  await play.click();
  await expect(play).toBeHidden();
}

test("a player walks through the map, over a slow network too", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  // A room of their own: with enemies about, the start would be somewhere else.
  await createRoom(page);
  await takeControl(page);
  await page.keyboard.press("F3");
  const position = page.getByText(/^at \d/);
  await expect(position).toHaveText(/^at 21\d\.\d 20\.0 15\d\.\d$/);
  await page.keyboard.down("KeyW");
  await expect(position).toHaveText(/^at (21[4-9]|22\d)\.\d 20\.0/);
});

test("a player fires and reloads", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  await takeControl(page);
  const rounds = page.getByLabel("Rounds");
  await expect(rounds).toHaveText("8/8");
  await page.mouse.down();
  await expect(rounds).toHaveText("7/8");
  await page.mouse.up();
  await tap(page, "KeyR");
  await expect(rounds).toHaveText("Reloading");
  await expect(rounds).toHaveText("8/8");
});

test("a player chooses a class, which the browser remembers", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await createRoom(page);
  await page.getByLabel("Shock trooper").check();
  await takeControl(page);
  await expect(page.getByLabel("Rounds")).toHaveText("30/30");
  await expect(page.getByLabel("Smoke grenades")).toHaveText("Smoke grenades 2");
  await page.goto("/");
  await createRoom(page);
  await expect(page.getByLabel("Shock trooper")).toBeChecked();
});

test("the third sniper of a team gets another rifle", async ({ browser }) => {
  const host = await visitor(browser, "/", "Ege");
  await createRoom(host);
  await host.getByLabel("Sniper").check();
  const code = await roomCode(host);
  // Every other one of them joins the host's team.
  const guests: Page[] = [];
  for (const name of ["Ada", "Can", "Bo", "Eda"]) {
    const guest = await visitor(browser, `/r/${code}`, name);
    await guest.getByRole("button", { name: `Join room ${code}` }).click();
    await roomCode(guest);
    await guest.getByLabel("Sniper").check();
    guests.push(guest);
  }
  await expect(guests[3]?.getByRole("status") ?? host.getByRole("alert")).toContainText("2 snipers already");
  await expect(host.getByRole("status")).toHaveCount(0);
});

test("a player puts up sandbags, which stay for a friend", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await createRoom(page);
  await page.getByLabel("Support").check();
  await takeControl(page);
  await page.keyboard.press("F3");
  const sandbags = page.getByLabel("Sandbags");
  await expect(sandbags).toHaveText("Sandbags 2");
  // Nobody can build where others start, or beside the gun on the way into the village.
  await page.keyboard.down("KeyW");
  await expect(page.getByText(/^at \d/)).toHaveText(/^at 24\d/, { timeout: 20_000 });
  await page.keyboard.up("KeyW");
  await tap(page, "KeyF");
  await expect(sandbags).toHaveText("Sandbags 1");
  await expect(page.getByText("0 chunks replaced")).toBeVisible();
});

test("a player alone in a room fights among bots", async ({ browser }) => {
  test.slow();
  const page = await visitor(browser, "/", "Ege");
  await page.getByRole("button", { name: "Create room" }).click();
  await expect(page.getByText(/^1[12] bots$/)).toHaveCount(2);
  await takeControl(page);
  await expect(page.getByRole("timer")).toHaveText(/^1[45]:\d\d$/);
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
  await expect(grenades).toHaveText("Grenades 2");
  await tap(page, "KeyG");
  await expect(grenades).toHaveText("Grenades 1");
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

test("a player fires a rocket, then drives a tank and mans its machine gun", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await createRoom(page);
  await page.getByLabel("Anti-tank").check();
  await takeControl(page);
  await page.keyboard.press("F3");
  const rounds = page.getByLabel("Rounds");
  await tap(page, "Digit2");
  await expect(rounds).toHaveText("1/4");
  await page.mouse.down();
  await expect(rounds).toHaveText("Reloading");
  await page.mouse.up();
  await expect(rounds).toHaveText("1/3", { timeout: 10_000 });

  // The tank stands ahead and to the left of the start.
  const position = page.getByText(/^at \d/);
  await page.keyboard.down("KeyW");
  await expect(position).toHaveText(/^at 22\d/);
  await page.keyboard.up("KeyW");
  await page.keyboard.down("KeyA");
  await expect(page.getByText("Get into the Sherman to drive")).toBeVisible();
  await page.keyboard.up("KeyA");
  await tap(page, "KeyE");
  await expect(page.getByText("Sherman 1000")).toBeVisible();
  await page.keyboard.down("KeyW");
  await expect(position).toHaveText(/^at (22[89]|2[34]\d)/);
  await page.keyboard.up("KeyW");

  await tap(page, "Digit2");
  await expect(rounds).toHaveText("100/100");
  await tap(page, "KeyE");
  await expect(page.getByText("Sherman 1000")).toBeHidden();
  await expect(rounds).toHaveText("1/3");
});

test("a player takes off in a plane, drops a bomb and bails out", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await createRoom(page);
  await takeControl(page);

  // The plane stands beside the start, to the right.
  await page.keyboard.down("KeyD");
  await expect(page.getByText("Take off in the Mustang")).toBeVisible();
  await page.keyboard.up("KeyD");
  await tap(page, "KeyE");
  await expect(page.getByText("Mustang 400")).toBeVisible();
  await expect(page.getByLabel("Altitude")).toHaveText(/^4\d m$/);
  await tap(page, "Space");
  await expect(page.getByLabel("Bombs")).toHaveText("Bombs 1");

  await tap(page, "KeyE");
  await expect(page.getByLabel("Altitude")).toBeHidden();
  await expect(page.getByLabel("Health")).toHaveText("100");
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
  // They start side by side, so the host comes into the friend's view by running on.
  await takeControl(host);
  await host.keyboard.down("ShiftLeft");
  await host.keyboard.down("KeyW");
  await expect(friend.locator(".name-tags").getByText("Ege")).toBeVisible({ timeout: 10_000 });
  await expect(enemy.locator(".name-tags").getByText("Ege")).toBeHidden();
});

test("a player holds out in a night of their own", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await page.getByLabel("Game").selectOption("Night Shift");
  await page.getByRole("button", { name: "Create room" }).click();
  await expect(page.getByRole("listitem")).toHaveText(["Ege"]);
  await takeControl(page);
  const dead = page.getByLabel("The dead");
  await expect(dead).toHaveText(/^in \d+$/);
  await expect(page.getByText("Wave 1", { exact: true }).first()).toBeVisible();
  await expect(dead).toHaveText(/^\d+ left$/, { timeout: 30_000 });
});
