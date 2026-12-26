import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";

import { ArenaView } from "./arena-view.ts";

export function ArenaCanvas(): JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current === null) {
      return;
    }
    const view = new ArenaView(canvas.current);
    return () => {
      view.dispose();
    };
  }, []);
  return <canvas ref={canvas} class="arena" />;
}
