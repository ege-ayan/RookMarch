import type { JSX } from "preact";
import { useState } from "preact/hooks";

import { anyTip } from "./tips.ts";

type LoadingScreenProps = {
  title: string;
  /** What is played there, if it is a match that is waited for. */
  about: string | null;
  picture: string | null;
  /** How much is done, from 0 to 1. */
  share: number;
};

/** Hides everything until it can be played. `index.html` shows the same before there is any script. */
export function LoadingScreen({ title, about, picture, share }: LoadingScreenProps): JSX.Element {
  const [tip] = useState(anyTip);
  const percent = Math.round(share * 100);
  return (
    <main class="loading-screen">
      {picture !== null && <img src={picture} alt="" />}
      <h1>{title}</h1>
      {about !== null && <p>{about}</p>}
      <div
        class="loading-track"
        role="progressbar"
        aria-label="Loading"
        aria-valuenow={percent}
        style={{ "--share": `${percent}%` }}
      />
      <p class="tip">{tip}</p>
    </main>
  );
}
