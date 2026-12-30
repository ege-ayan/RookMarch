/** What the bricks behind the menu are put together to. */
export const Figure = {
  rook: "rook",
  flag: "flag",
  skull: "skull",
  spanner: "spanner",
  gun: "gun",
} as const;
export type Figure = (typeof Figure)[keyof typeof Figure];

/** Where a brick lies, in bricks from the middle of its figure, where y goes down, and what it is painted with. */
export type Cell = { x: number; y: number; color: string };

type Drawing = {
  /** What the signs in the rows are painted with. */
  paints: Readonly<Record<string, string>>;
  /** From the top to the bottom, with a sign for every brick and a dot for none. */
  rows: readonly string[];
};

const PAPER = "#e8dcb5";
const BONE = "#cfd9e6";

/** The rook has as many bricks as the one that is built up while the game loads. */
const DRAWINGS: Readonly<Record<Figure, Drawing>> = {
  [Figure.rook]: {
    paints: { "#": PAPER },
    rows: [
      "##..##..##",
      "##..##..##",
      "##########",
      "##########",
      "..######..",
      "..######..",
      "..######..",
      "..######..",
      "..######..",
      "..######..",
      "##########",
      "##########",
      "##########",
      "##########",
    ],
  },
  [Figure.flag]: {
    paints: { "#": "#d8662f", "+": PAPER, "|": "#8d8767" },
    rows: [
      "||..............",
      "||####....####..",
      "||##############",
      "||###+#++#+#####",
      "||###++++++#####",
      "||####++++######",
      "||####++++######",
      "||####++++######",
      "||###++++++#####",
      "||##############",
      "||....######....",
      "||..............",
      "||..............",
      "||..............",
      "||..............",
      "||..............",
    ],
  },
  [Figure.skull]: {
    paints: { "#": BONE, "+": "#93a5bd" },
    rows: [
      "....########....",
      "..############..",
      ".##############.",
      ".##############.",
      "################",
      "################",
      "###....##....###",
      "##.....##.....##",
      "##.....##.....##",
      "+###..####..###+",
      ".+#####..#####+.",
      "..+####..####+..",
      "...##########...",
      "...+#.####.#+...",
      "...+#.####.#+...",
      "....+######+....",
    ],
  },
  [Figure.spanner]: {
    paints: { "#": "#a9b0a2", "+": "#7b8276" },
    rows: [
      "..........###...",
      ".........###....",
      "........###.....",
      "........###...#.",
      "........####.##.",
      "........#######.",
      "........######..",
      ".......+#####...",
      "......+##+......",
      ".....+##+.......",
      "....+##+........",
      "...+##+.........",
      "..####..........",
      ".##.##..........",
      ".####...........",
      "..##............",
    ],
  },
  [Figure.gun]: {
    paints: { "#": "#8f9a93", "+": "#a8713f" },
    rows: [
      "...........##.......",
      "+++..###########....",
      "++++################",
      "+++++###############",
      "++++.######++++++...",
      "+++..++..###.++++...",
      "++...++..###........",
      "+....++..###........",
      ".........###........",
    ],
  },
};

function cellsOf({ paints, rows }: Drawing): Cell[] {
  const [across, down] = [rows[0]?.length ?? 0, rows.length];
  return rows.flatMap((row, y) =>
    Array.from(row).flatMap((sign, x): Cell[] => {
      const color = paints[sign];
      return color === undefined ? [] : [{ x: x - (across - 1) / 2, y: y - (down - 1) / 2, color }];
    }),
  );
}

export const FIGURES: Readonly<Record<Figure, readonly Cell[]>> = {
  [Figure.rook]: cellsOf(DRAWINGS[Figure.rook]),
  [Figure.flag]: cellsOf(DRAWINGS[Figure.flag]),
  [Figure.skull]: cellsOf(DRAWINGS[Figure.skull]),
  [Figure.spanner]: cellsOf(DRAWINGS[Figure.spanner]),
  [Figure.gun]: cellsOf(DRAWINGS[Figure.gun]),
};
