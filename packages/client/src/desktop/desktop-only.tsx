import type { ComponentChildren, JSX } from "preact";
import { useRef } from "preact/hooks";

import { WEBSITE } from "../website.ts";
import { type Device, isFit, LEAST_WINDOW } from "./fitness.ts";
import { useDevice } from "./this-device.ts";

/** Begins with its children once they can be played. If the window becomes too small later on, they wait behind the notice. */
export function DesktopOnly({ children }: { children: ComponentChildren }): JSX.Element {
  const device = useDevice();
  const isShown = isFit(device);
  const hasBegun = useRef(false);
  hasBegun.current ||= isShown;
  return (
    <>
      {hasBegun.current && children}
      {!isShown && <DesktopNotice device={device} />}
    </>
  );
}

function DesktopNotice({ device: { width, height } }: { device: Device }): JSX.Element {
  return (
    <main class="desktop-notice">
      <h1>Rookmarch</h1>
      <h2>This needs a desktop</h2>
      <p>The game is played with a keyboard and a mouse. It does not run on phones and tablets.</p>
      <dl>
        <dt>Smallest window</dt>
        <dd>
          {LEAST_WINDOW.width} × {LEAST_WINDOW.height} pixels
        </dd>
        <dt>Your window</dt>
        <dd>
          {width} × {height} pixels
        </dd>
      </dl>
      <p>On a computer, make the window larger or zoom out, and the game goes on by itself.</p>
      <a href={WEBSITE}>Look around at rookmarch.party</a>
    </main>
  );
}
