import { useEffect, useState } from "preact/hooks";

import { ALL_PICTURES } from "../pictures/pictures.ts";

/** All sizes of a font are one file. */
const FONT = '1rem "Jersey 10"';

/** How much of what the screens are made of has been fetched, from 0 to 1. */
export function useAssets(): number {
  const [count, setCount] = useState(0);
  const [all] = useState(() => [document.fonts.load(FONT), ...ALL_PICTURES.map(fetchPicture)]);
  useEffect(() => {
    for (const asset of all) {
      // Whatever is missing now is asked for again once it is shown. Nobody has to wait for it here.
      void Promise.allSettled([asset]).then(() => {
        setCount((before) => before + 1);
      });
    }
  }, [all]);
  return count / all.length;
}

function fetchPicture(address: string): Promise<void> {
  const picture = new Image();
  picture.src = address;
  return picture.decode();
}
