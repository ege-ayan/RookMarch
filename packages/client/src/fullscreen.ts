import { useEffect, useState } from "preact/hooks";

/** Whether the page fills the screen, and how to change that. Must follow a click or a key press. */
export function useFullscreen(): { isFull: boolean; isPossible: boolean; toggle: () => void } {
  const [isFull, setIsFull] = useState(document.fullscreenElement !== null);
  useEffect(() => {
    const look = (): void => {
      setIsFull(document.fullscreenElement !== null);
    };
    document.addEventListener("fullscreenchange", look);
    return () => {
      document.removeEventListener("fullscreenchange", look);
    };
  }, []);
  return {
    isFull,
    isPossible: document.fullscreenEnabled,
    toggle: () => {
      void toggleFullscreen();
    },
  };
}

export async function toggleFullscreen(): Promise<void> {
  try {
    await (document.fullscreenElement === null
      ? document.documentElement.requestFullscreen({ navigationUI: "hide" })
      : document.exitFullscreen());
  } catch (error) {
    // A browser may refuse, and then the game goes on in its window.
    console.warn(error);
  }
}
