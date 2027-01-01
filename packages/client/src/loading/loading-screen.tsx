import type { JSX } from "preact";
import { useState } from "preact/hooks";

import { useKeyNames } from "../controls/key-names.ts";
import { anyTip } from "./tips.ts";

type LoadingScreenProps = {
  title: string;
  /** What is played there, if it is a match that is waited for. */
  about: string | null;
  /** How much is done, from 0 to 1. */
  share: number;
};

/** Hides everything until it can be played. `index.html` shows the same before there is any script. */
export function LoadingScreen({ title, about, share }: LoadingScreenProps): JSX.Element {
  const key = useKeyNames();
  const [tip] = useState(() => anyTip());
  const percent = Math.round(share * 100);
  return (
    <main class="loading-screen" style={{ "--share": `${percent}%` }}>
      <div class="rook" />
      <h1>
        {title} {about !== null && <small>{about}</small>}
      </h1>
      <div class="loading-track" role="progressbar" aria-label="Loading" aria-valuenow={percent} />
      <p class="word">
        <span>Loading</span> <span>{percent}%</span>
      </p>
      <p class="tip">{tip(key)}</p>
    </main>
  );
}
