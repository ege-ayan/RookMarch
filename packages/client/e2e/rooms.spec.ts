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

test("a player walks through the map", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Your name").fill("Ege");
  await page.getByRole("button", { name: "Quick play" }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^Room/ })).toBeHidden();
  await page.keyboard.press("F3");
  const position = page.getByText(/^at \d/);
  await expect(position).toHaveText("at 83.0 14.0 128.0");
  await page.keyboard.down("KeyW");
  await expect(position).toHaveText(/^at (8[5-9]|9\d)\.\d 14\.0 128\.0$/);
});
