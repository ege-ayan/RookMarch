import type { JSX } from "preact";

import { Lifeline } from "./lifeline.tsx";
import type { HudDefender, HudStand } from "./stand-hud-state.ts";

type StandDownProps = { self: HudDefender; nearest: HudStand["nearest"] };

/** For somebody who is down: how long they have, and who or what can get them up. */
export function StandDown({ self: { seconds, revival, hasHope }, nearest }: StandDownProps): JSX.Element {
  return (
    <section class="lying" role="status">
      <h2>{revival > 0 ? "Somebody helps you up" : "You are down"}</h2>
      <strong>{seconds}</strong>
      {revival > 0 && <progress value={revival} aria-label="Getting up" />}
      {/* It stays, as it has to know how long they had if the help stops. */}
      <Lifeline seconds={seconds} isHidden={revival > 0} />
      <p>
        <WayUp hasHope={hasHope} nearest={nearest} />
        <small>You can still crawl and shoot</small>
      </p>
    </section>
  );
}

function WayUp({ hasHope, nearest }: { hasHope: boolean; nearest: HudStand["nearest"] }): JSX.Element {
  if (hasHope) {
    return <span class="hope">Kill one of them to get up</span>;
  }
  if (nearest === null) {
    return <span>Nobody is left to help you</span>;
  }
  const { name, metres, turn } = nearest;
  return (
    <span class="person">
      {name} is nearest, {metres} m <span class="bearing" style={{ rotate: `${turn}rad` }} />
    </span>
  );
}
