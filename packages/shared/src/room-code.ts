/** Of each group that looks alike (0 O, 1 I L, 2 Z, 5 S, 8 B) at most the digit is used. */
const ALPHABET = "23456789ACDEFGHJKMNPQRTUVWXY";

export const ROOM_CODE_LENGTH = 5;

const PATTERN = new RegExp(`^[${ALPHABET}]{${ROOM_CODE_LENGTH}}$`);

/** Takes one random byte per character. */
export function roomCodeFrom(randomBytes: Uint8Array): string {
  if (randomBytes.length !== ROOM_CODE_LENGTH) {
    throw new RangeError(`A room code takes ${ROOM_CODE_LENGTH} random bytes, not ${randomBytes.length}.`);
  }
  return Array.from(randomBytes, (byte) => ALPHABET.charAt(byte % ALPHABET.length)).join("");
}

/** Reads a code as people type it: in any case, with spaces around it. */
export function parseRoomCode(typed: string): string | null {
  const code = typed.trim().toUpperCase();
  return PATTERN.test(code) ? code : null;
}
