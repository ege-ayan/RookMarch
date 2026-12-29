import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";

import type { Inside } from "../scene/insides/inside.ts";
import type { Exhibit } from "./exhibit.ts";
import { Showcase } from "./showcase.ts";

/** `label` says what is to be seen, for whoever cannot see it. */
type ShowcaseCanvasProps = {
  exhibit: Exhibit;
  label: string;
  isXraying?: boolean;
  /** What to leave bright of all that is inside. */
  pointed?: Inside | null;
};

export function ShowcaseCanvas({
  exhibit,
  label,
  isXraying = false,
  pointed = null,
}: ShowcaseCanvasProps): JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const showcase = useRef<Showcase | null>(null);
  const first = useRef(exhibit);

  useEffect(() => {
    if (canvas.current === null) {
      return;
    }
    const opened = new Showcase(canvas.current, first.current, labels.current);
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

  useEffect(() => {
    showcase.current?.point(pointed);
  }, [pointed]);

  return (
    <>
      <canvas ref={canvas} class="showcase" role="img" aria-label={label} title="Drag to turn" />
      <div ref={labels} class="callouts" aria-hidden="true" />
    </>
  );
}
