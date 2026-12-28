// Loads the page again when a part of the game is missing, which happens for a minute or two while a new version
// spreads. It stands apart from the game, as the game is what may be missing.
(() => {
  const Key = "rookmarch.retries";
  const WaitSeconds = [2, 4, 8, 15, 30, 30, 30, 30];
  const ForgottenAfterMs = 300_000;
  let isWaiting = false;

  /** @param {string} words */
  function say(words) {
    const place = document.querySelector("#app");
    if (place !== null) {
      place.textContent = words;
    }
  }

  function retry() {
    if (isWaiting) {
      return;
    }
    isWaiting = true;
    const [tries = 0, last = 0] = (sessionStorage.getItem(Key) ?? "").split(" ").map(Number);
    const count = Date.now() - last > ForgottenAfterMs ? 0 : tries;
    if (count >= WaitSeconds.length) {
      say("The game does not load. Please try again in a few minutes.");
      return;
    }
    say("A new version is on its way. One moment…");
    setTimeout(() => {
      sessionStorage.setItem(Key, `${count + 1} ${Date.now()}`);
      location.reload();
    }, WaitSeconds[count] * 1000);
  }

  function addressOf(target) {
    if (target instanceof HTMLScriptElement) {
      return target.src;
    }
    return target instanceof HTMLLinkElement ? target.href : "";
  }

  // Such errors do not bubble. Only our own files count: many people block the counter of visitors.
  addEventListener(
    "error",
    ({ target }) => {
      if (addressOf(target).startsWith(`${location.origin}/assets/`)) {
        retry();
      }
    },
    true,
  );
  addEventListener("rookmarch:missing", retry);
})();
