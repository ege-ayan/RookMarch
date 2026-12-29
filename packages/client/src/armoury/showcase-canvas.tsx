import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";

import type { Exhibit } from "./exhibit.ts";
import { Showcase } from "./showcase.ts";

/** `label` says what is to be seen, for whoever cannot see it. */
type ShowcaseCanvasProps = { exhibit: Exhibit; label: string; isXraying?: boolean };

export function ShowcaseCanvas({ exhibit, label, isXraying = false }: ShowcaseCanvasProps): JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null);
  const showcase = useRef<Showcase | null>(null);
  const first = useRef(exhibit);

  useEffect(() => {
    if (canvas.current === null) {
      return;
    }
    const opened = new Showcase(canvas.current, first.current);
    showcase.current = opened;
    return () => {
      opened.dispose();
      showcase.current = null;
    };
  }, []);

  useEffect(() => {
    showcase.current?.show(exhibit);
  }, [exhibit]);

  useEffect(() => {
    showcase.current?.xray(isXraying);
  }, [isXraying]);

  return <canvas ref={canvas} class="showcase" role="img" aria-label={label} title="Drag to turn" />;
}
