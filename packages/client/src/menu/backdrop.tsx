import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";

import { BackdropScene } from "./backdrop-scene.ts";
import type { Figure } from "./figures.ts";

/** The staff map of the loading screen, and its rook, which turns into whatever the menu speaks of. */
export function Backdrop({ figure }: { figure: Figure }): JSX.Element {
  const land = useRef<HTMLCanvasElement>(null);
  const lamp = useRef<HTMLDivElement>(null);
  const bricks = useRef<HTMLCanvasElement>(null);
  const scene = useRef<BackdropScene | null>(null);

  useEffect(() => {
    if (land.current === null || lamp.current === null || bricks.current === null) {
      return;
    }
    const running = new BackdropScene({ land: land.current, lamp: lamp.current, bricks: bricks.current });
    scene.current = running;
    return () => {
      running.dispose();
    };
  }, []);

  useEffect(() => {
    scene.current?.show(figure);
  }, [figure]);

  return (
    <div class="backdrop" aria-hidden="true">
      <canvas ref={land} class="land" />
      <div ref={lamp} class="lamp" />
      <canvas ref={bricks} class="bricks" />
    </div>
  );
}
