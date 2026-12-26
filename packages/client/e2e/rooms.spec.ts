import { type Browser, expect, type Page, test } from "@playwright/test";

/** Someone with a browser of their own, on the page at `path`. */
async function visitor(browser: Browser, path: string, name: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto(path);
  await page.getByLabel("Your name").fill(name);
  return page;
}

async function roomCode(page: Page): Promise<string> {
  const heading = page.getByRole("heading", { name: /^Room [A-Z0-9]{5}$/ });
  return (await heading.innerText()).slice("Room ".length);
}

test("a friend joins by invite link and both see each other", async ({ browser }) => {
  const host = await visitor(browser, "/", "Ege");
  await host.getByRole("button", { name: "Create room" }).click();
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
  await host.getByRole("button", { name: "Create room" }).click();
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
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^Room/ })).toBeHidden();
}

test("a player walks through the map, over a slow network too", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  // A room of their own: with enemies about, the start would be somewhere else.
  await page.getByRole("button", { name: "Create room" }).click();
  await takeControl(page);
  await page.keyboard.press("F3");
  const position = page.getByText(/^at \d/);
  await expect(position).toHaveText(/^at 8\d\.\d 14\.0 12\d\.\d$/);
  await page.keyboard.down("KeyW");
  await expect(position).toHaveText(/^at (8[6-9]|9\d)\.\d 14\.0/);
});

test("a player fires and reloads", async ({ browser }) => {
  const page = await visitor(browser, "/", "Ege");
  await page.getByRole("button", { name: "Quick play" }).click();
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

test("a player throws a grenade and breaks things that a friend finds broken", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await page.getByRole("button", { name: "Create room" }).click();
  const code = await roomCode(page);
  await takeControl(page);
  await page.keyboard.press("F3");
  const grenades = page.getByLabel("Grenades");
  await expect(grenades).toHaveText("Grenades 2");
  await tap(page, "KeyG");
  await expect(grenades).toHaveText("Grenades 1");

  const rounds = page.getByLabel("Rounds");
  await tap(page, "Digit2");
  await page.mouse.down();
  await expect(rounds).toHaveText("Reloading");
  await page.mouse.up();
  // By now the rocket has burst, whatever it met.
  await expect(rounds).toHaveText("1/1", { timeout: 10_000 });

  const friend = await visitor(browser, `/r/${code}`, "Ada");
  await friend.getByRole("button", { name: `Join room ${code}` }).click();
  await takeControl(friend);
  await friend.keyboard.press("F3");
  for (const player of [page, friend]) {
    await expect(player.getByText("0 chunks replaced")).toBeVisible();
  }
});

test("a player takes up the launcher, then drives a tank and mans its machine gun", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await page.getByRole("button", { name: "Create room" }).click();
  await takeControl(page);
  await page.keyboard.press("F3");
  const rounds = page.getByLabel("Rounds");
  await tap(page, "Digit2");
  await expect(rounds).toHaveText("1/1");

  // The tank stands ahead and to the left of the start.
  const position = page.getByText(/^at \d/);
  await page.keyboard.down("KeyW");
  await expect(position).toHaveText(/^at 9\d/);
  await page.keyboard.up("KeyW");
  await page.keyboard.down("KeyA");
  await expect(page.getByText("Get into the Sherman to drive")).toBeVisible();
  await page.keyboard.up("KeyA");
  await tap(page, "KeyE");
  await expect(page.getByText("Tank 1000")).toBeVisible();
  await page.keyboard.down("KeyW");
  await expect(position).toHaveText(/^at 1[01]\d/);
  await page.keyboard.up("KeyW");

  await tap(page, "Digit2");
  await expect(rounds).toHaveText("100/100");
  await tap(page, "KeyE");
  await expect(page.getByText("Tank 1000")).toBeHidden();
  await expect(rounds).toHaveText("1/1");
});

test("a player takes off in a plane, drops a bomb and bails out", async ({ browser }) => {
  const page = await visitor(browser, "/?lag=150", "Ege");
  await page.getByRole("button", { name: "Create room" }).click();
  await takeControl(page);

  // The plane stands beside the start, to the right.
  await page.keyboard.down("KeyD");
  await expect(page.getByText("Take off in the Mustang")).toBeVisible();
  await page.keyboard.up("KeyD");
  await tap(page, "KeyE");
  await expect(page.getByText("Plane 400")).toBeVisible();
  await expect(page.getByLabel("Altitude")).toHaveText(/^4\d m$/);
  await tap(page, "Space");
  await expect(page.getByLabel("Bombs")).toHaveText("Bombs 1");

  await tap(page, "KeyE");
  await expect(page.getByLabel("Altitude")).toBeHidden();
  await expect(page.getByLabel("Health")).toHaveText("100");
});

test("friends see each other's names on the map", async ({ browser }) => {
  const host = await visitor(browser, "/", "Ege");
  await host.getByRole("button", { name: "Create room" }).click();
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
