export const MAX_PLAYER_NAME_LENGTH = 16;

const INVISIBLE = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}]/gu;

/** The name as others will see it, or null when nothing visible is left or it is too long. */
export function parsePlayerName(typed: string): string | null {
  const name = typed.replace(INVISIBLE, "").replace(/\s+/g, " ").trim();
  return name.length > 0 && name.length <= MAX_PLAYER_NAME_LENGTH ? name : null;
}
