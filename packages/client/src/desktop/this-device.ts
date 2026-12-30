import { useEffect, useState } from "preact/hooks";

import type { Device } from "./fitness.ts";

const MOUSE = matchMedia("(any-pointer: fine)");

/** What the game is opened on, as it is now: windows are resized, and a mouse may be plugged in. */
export function useDevice(): Device {
  const [device, setDevice] = useState(read);
  useEffect(() => {
    const look = (): void => {
      setDevice(read());
    };
    window.addEventListener("resize", look);
    MOUSE.addEventListener("change", look);
    // The window may have changed since it was first drawn, before anybody listened.
    look();
    return () => {
      window.removeEventListener("resize", look);
      MOUSE.removeEventListener("change", look);
    };
  }, []);
  return device;
}

function read(): Device {
  return {
    width: window.innerWidth,
    height: window.innerHeight,
    hasMouse: MOUSE.matches,
    // Phones and tablets do not have it, even when a pen counts as a mouse.
    canHoldMouse: "requestPointerLock" in Element.prototype,
  };
}
