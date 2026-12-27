import type { JSX } from "preact";
import { useState } from "preact/hooks";

import { invitePath } from "../invite.ts";

const CopyResult = { copied: "Link copied", failed: "Copy the address bar" } as const;

export function InviteButton({ code }: { code: string }): JSX.Element {
  const [result, setResult] = useState<string | null>(null);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(new URL(invitePath(code), location.origin).href);
      setResult(CopyResult.copied);
    } catch (error) {
      // Browsers may refuse the clipboard; the address bar holds the same link.
      console.warn(error);
      setResult(CopyResult.failed);
    }
  };
  return (
    <button
      type="button"
      onClick={() => {
        void copy();
      }}
    >
      {result ?? "Copy invite link"}
    </button>
  );
}
