import type { JSX } from "preact";
import { useState } from "preact/hooks";

type PlayButtonProps = {
  isLoaded: boolean;
  /** Rejects while the browser does not let the page have the mouse. */
  onPlay: () => Promise<void>;
};

export function PlayButton({ isLoaded, onPlay }: PlayButtonProps): JSX.Element {
  const [isRefused, setIsRefused] = useState(false);
  const play = async (): Promise<void> => {
    try {
      await onPlay();
    } catch (error) {
      // Chrome refuses for about a second after Escape was pressed.
      console.warn(error);
      setIsRefused(true);
    }
  };
  return (
    <>
      <button
        type="button"
        class="primary"
        disabled={!isLoaded}
        onClick={() => {
          setIsRefused(false);
          void play();
        }}
      >
        {isLoaded ? "Play" : "Loading map"}
      </button>
      {isRefused && (
        <p role="alert" class="notice">
          The browser is not ready yet. Try again.
        </p>
      )}
    </>
  );
}
