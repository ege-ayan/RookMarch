import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";

import { playersNow } from "../lobby-api.ts";

const ASK_AGAIN_MS = 30_000;

/** How many people are in a room now. Nothing while there is nobody, or while the server does not say. */
export function Company(): JSX.Element | null {
  const [players, setPlayers] = useState(0);
  useEffect(() => {
    let isShown = true;
    const ask = async (): Promise<void> => {
      const now = await playersNow().catch(() => 0);
      if (isShown) {
        setPlayers(now);
      }
    };
    void ask();
    const asking = setInterval(() => void ask(), ASK_AGAIN_MS);
    return () => {
      isShown = false;
      clearInterval(asking);
    };
  }, []);
  return players === 0 ? null : (
    <p class="company">{players === 1 ? "1 person is playing now" : `${players} people are playing now`}</p>
  );
}
