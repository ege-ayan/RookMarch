import { BAD_WORDS } from "./bad-words.ts";

/** What people write instead of a letter. */
const STAND_INS: ReadonlyMap<string, string> = new Map([
  ["0", "o"],
  ["1", "i"],
  ["3", "e"],
  ["4", "a"],
  ["5", "s"],
  ["7", "t"],
  ["8", "b"],
  ["@", "a"],
  ["$", "s"],
  ["!", "i"],
  ["|", "i"],
  ["ı", "i"],
]);
const STAND_IN = /[0134578@$!|ı]/gu;
/** Digits and signs around a word are only that: "As5" is not an insult. */
const EDGES = /^[\d!|]+|[\d!|]+$/gu;
const MARKS = /\p{M}/gu;
const NOT_IN_WORDS = /[^\p{L}\p{M}\d@$!|]+/u;
/** Where a word begins inside of one written together, as in "BigGun". */
const HUMPS = /(?<=\p{Ll})(?=\p{Lu})/gu;
const LONE_LETTERS = /(?<![\p{L}\d@$])[\p{L}\d@$](?:[^\p{L}\d@$]+[\p{L}\d@$](?![\p{L}\d@$]))+/gu;
/** Stands for something worse, but only by itself. */
const BAD_NUMBER = /(?<!\d)1488(?!\d)/u;

const BAD_ANYWHERE = patternOf(BAD_WORDS.anywhere, (word) => word);
const BAD_BEGINNING = patternOf(BAD_WORDS.beginnings, (word) => `^${word}`);
const BAD_WORD = patternOf(BAD_WORDS.words, (word) => `^${word}$`);
const BAD_EXACTLY: ReadonlySet<string> = new Set(BAD_WORDS.exactly);
const HARMLESS: ReadonlySet<string> = new Set(BAD_WORDS.harmless);

/** Whether everybody in a room can be shown this name. Clever spellings get through; most people do not bother. */
export function isDecentName(name: string): boolean {
  const text = name.normalize("NFKC");
  if (BAD_NUMBER.test(text) || BAD_ANYWHERE.test(plain(joined(text)))) {
    return false;
  }
  const spaced = text.replace(LONE_LETTERS, joined);
  const words = [spaced, spaced.replace(HUMPS, " ")].flatMap((one) => one.split(NOT_IN_WORDS));
  return words.map((word) => word.replace(EDGES, "")).every(isDecentWord);
}

function isDecentWord(word: string): boolean {
  const written = word.toLocaleLowerCase("tr");
  if (HARMLESS.has(written)) {
    return true;
  }
  return !(BAD_EXACTLY.has(written) || BAD_BEGINNING.test(plain(word)) || BAD_WORD.test(plain(word)));
}

/** Finds any of these words, however often their letters are repeated. */
function patternOf(words: readonly string[], placed: (pattern: string) => string): RegExp {
  const patterns = words.map((word) => {
    const letters = Array.from(plain(joined(word)), (letter) => `${letter}+`);
    return placed(letters.join(""));
  });
  return new RegExp(patterns.join("|"), "u");
}

function joined(text: string): string {
  return text.split(NOT_IN_WORDS).join("");
}

/** Without marks, and with letters where something stands in for them. */
function plain(text: string): string {
  const bare = text.normalize("NFKD").replace(MARKS, "").toLowerCase();
  return bare.replace(STAND_IN, (sign) => STAND_INS.get(sign) ?? sign);
}
