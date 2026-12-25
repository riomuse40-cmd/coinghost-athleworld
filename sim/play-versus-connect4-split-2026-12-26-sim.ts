// 星屑四目並べの盤面判定と機械の読みの分割（2026-12-26）:
// C4Cell型・C4_COLS・C4_ROWSと8関数（c4DropRow・
// c4Winner・c4WinCells・c4ScoreWindow・c4Eval・
// c4Minimax・c4BestCol・c4RankedCols）を
// versus-games-ui.tsx（336239バイト）から新規
// versus-connect4.ts へ中身そのまま移した。移行前に
// 現行定義を画面ファイルから切り出して実測した代表盤面
// 26件（空盤・満杯列・横/縦/斜め両方向の四つ並び
// プレイヤー側と機械側・引き分け満杯・三つ並び脅威・
// 中盤・ほぼ満杯）と窓14件の戻り値を、移行後の出荷関数
// と直接assertして全件一致を測る。Connect4Gameの画面・
// 入力・精算は画面ファイルに残り、挙動・表示・参加料・
// 賞金・レート・セーブ・機械の強さは一切変えていない。
// 計算ファイルは画面ファイルをimportしない。
//
//   bun sim/play-versus-connect4-split-2026-12-26-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.
import { readFileSync } from "node:fs";
import {
  C4_COLS, C4_ROWS, c4BestCol, c4DropRow, c4Eval,
  c4Minimax, c4RankedCols, c4ScoreWindow, c4WinCells,
  c4Winner, type C4Cell,
} from "../client/src/versus-connect4";

let failures = 0;
let checks = 0;
const check = (name: string, ok: boolean, detail: string) => {
  checks++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
const eq = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

// 代表盤面（上段から下段、"."空 "1"あなた "2"機械）
const CASES: { name: string; rows: string[] }[] = [
 {
  "name": "empty",
  "rows": [
   ".......",
   ".......",
   ".......",
   ".......",
   ".......",
   "......."
  ]
 },
 {
  "name": "one-player-center",
  "rows": [
   ".......",
   ".......",
   ".......",
   ".......",
   ".......",
   "...1..."
  ]
 },
 {
  "name": "one-cpu-center",
  "rows": [
   ".......",
   ".......",
   ".......",
   ".......",
   ".......",
   "...2..."
  ]
 },
 {
  "name": "player-horizontal-win",
  "rows": [
   ".......",
   ".......",
   ".......",
   ".......",
   "..22...",
   "1111..."
  ]
 },
 {
  "name": "cpu-horizontal-win",
  "rows": [
   ".......",
   ".......",
   ".......",
   ".......",
   "...111.",
   "...2222"
  ]
 },
 {
  "name": "player-vertical-win",
  "rows": [
   ".......",
   ".......",
   "1......",
   "1..2...",
   "1..2...",
   "1.22..."
  ]
 },
 {
  "name": "cpu-vertical-win",
  "rows": [
   ".......",
   ".......",
   "......2",
   "...1..2",
   "...1..2",
   "..11..2"
  ]
 },
 {
  "name": "player-diagonal-up-win",
  "rows": [
   ".......",
   ".......",
   "...1...",
   "..12...",
   ".122...",
   "1222..."
  ]
 },
 {
  "name": "cpu-diagonal-down-win",
  "rows": [
   ".......",
   ".......",
   "2......",
   "12.....",
   "112....",
   "1112..."
  ]
 },
 {
  "name": "player-diagonal-down-win",
  "rows": [
   ".......",
   ".......",
   "1......",
   "21.....",
   "221....",
   "2221..."
  ]
 },
 {
  "name": "cpu-diagonal-up-win",
  "rows": [
   ".......",
   ".......",
   "...2...",
   "..21...",
   ".211...",
   "2111..."
  ]
 },
 {
  "name": "full-center-column",
  "rows": [
   "...1...",
   "...2...",
   "...1...",
   "...2...",
   "...1...",
   "1..2..2"
  ]
 },
 {
  "name": "full-board-draw",
  "rows": [
   "1122112",
   "2211221",
   "1122112",
   "2211221",
   "1122112",
   "2211221"
  ]
 },
 {
  "name": "player-three-open",
  "rows": [
   ".......",
   ".......",
   ".......",
   ".......",
   "....22.",
   ".111..."
  ]
 },
 {
  "name": "cpu-three-vertical",
  "rows": [
   ".......",
   ".......",
   ".......",
   "..2....",
   "..2.1..",
   "..2.11."
  ]
 },
 {
  "name": "midgame-a",
  "rows": [
   ".......",
   ".......",
   ".......",
   "..2....",
   ".121...",
   "21212.."
  ]
 },
 {
  "name": "midgame-b",
  "rows": [
   ".......",
   ".......",
   "...2...",
   "..211..",
   ".1212..",
   "212121."
  ]
 },
 {
  "name": "near-full-one-empty",
  "rows": [
   ".122112",
   "2212211",
   "1121122",
   "2212211",
   "1121122",
   "2212211"
  ]
 },
 {
  "name": "player-diagonal-three",
  "rows": [
   ".......",
   ".......",
   ".......",
   "..1....",
   ".12....",
   "122...."
  ]
 },
 {
  "name": "cpu-diagonal-three",
  "rows": [
   ".......",
   ".......",
   ".......",
   "....2..",
   "....12.",
   "...112."
  ]
 },
 {
  "name": "center-stack",
  "rows": [
   ".......",
   ".......",
   ".......",
   "...1...",
   "...2...",
   "..212.."
  ]
 },
 {
  "name": "edge-columns",
  "rows": [
   ".......",
   ".......",
   "1.....2",
   "2.....1",
   "1.....2",
   "12...21"
  ]
 },
 {
  "name": "double-threat",
  "rows": [
   ".......",
   ".......",
   ".......",
   ".......",
   "222....",
   "111...."
  ]
 },
 {
  "name": "corners-only",
  "rows": [
   ".......",
   ".......",
   ".......",
   ".......",
   ".......",
   "1.....2"
  ]
 },
 {
  "name": "cpu-win-near-full",
  "rows": [
   "1122112",
   "2211221",
   "1122112",
   "2211221",
   "1122112",
   "2222111"
  ]
 },
 {
  "name": "scattered",
  "rows": [
   ".......",
   "..1....",
   "..21...",
   ".122.1.",
   "21221.2",
   "1211221"
  ]
 }
];

const toBoard = (rows: string[]): C4Cell[] =>
  rows.join("").split("").map(
    (ch) => (ch === "." ? 0 : Number(ch)) as C4Cell);

// 移行前実測（2026-12-26、移行前の versus-games-ui.tsx
// の定義を切り出して評価した戻り値そのまま）
const BEFORE: any = {
 "cols": 7,
 "rows": 6,
 "boards": [
  {
   "name": "empty",
   "dropRows": [
    5,
    5,
    5,
    5,
    5,
    5,
    5
   ],
   "winner": 0,
   "winCells": [],
   "eval1": 0,
   "eval2": 0,
   "minimax0max": 0,
   "minimax0min": 0,
   "minimax2max": 6,
   "minimax2min": 6,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    2,
    3,
    4,
    1,
    5,
    0,
    6
   ]
  },
  {
   "name": "one-player-center",
   "dropRows": [
    5,
    5,
    5,
    4,
    5,
    5,
    5
   ],
   "winner": 0,
   "winCells": [],
   "eval1": 6,
   "eval2": 0,
   "minimax0max": 0,
   "minimax0min": 0,
   "minimax2max": -12,
   "minimax2min": -12,
   "bestColPlayer": 2,
   "bestColCpu": 3,
   "ranked": [
    2,
    3,
    4,
    1,
    5,
    0,
    6
   ]
  },
  {
   "name": "one-cpu-center",
   "dropRows": [
    5,
    5,
    5,
    4,
    5,
    5,
    5
   ],
   "winner": 0,
   "winCells": [],
   "eval1": 0,
   "eval2": 6,
   "minimax0max": 6,
   "minimax0min": 6,
   "minimax2max": 20,
   "minimax2min": 26,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    1,
    2,
    4,
    5,
    3,
    0,
    6
   ]
  },
  {
   "name": "player-horizontal-win",
   "dropRows": [
    4,
    4,
    3,
    3,
    5,
    5,
    5
   ],
   "winner": 1,
   "winCells": [
    35,
    36,
    37,
    38
   ],
   "eval1": 100104,
   "eval2": -100104,
   "minimax0max": -1000000,
   "minimax0min": -1000000,
   "minimax2max": -1002000,
   "minimax2min": -1002000,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    0,
    1,
    2,
    3,
    4,
    5,
    6
   ]
  },
  {
   "name": "cpu-horizontal-win",
   "dropRows": [
    5,
    5,
    5,
    3,
    3,
    3,
    4
   ],
   "winner": 2,
   "winCells": [
    38,
    39,
    40,
    41
   ],
   "eval1": -99892,
   "eval2": 99848,
   "minimax0max": 1000000,
   "minimax0min": 1000000,
   "minimax2max": 1002000,
   "minimax2min": 1002000,
   "bestColPlayer": 6,
   "bestColCpu": 3,
   "ranked": [
    0,
    1,
    2,
    3,
    4,
    5,
    6
   ]
  },
  {
   "name": "player-vertical-win",
   "dropRows": [
    1,
    5,
    4,
    2,
    5,
    5,
    5
   ],
   "winner": 1,
   "winCells": [
    14,
    21,
    28,
    35
   ],
   "eval1": 99946,
   "eval2": -99958,
   "minimax0max": -1000000,
   "minimax0min": -1000000,
   "minimax2max": -1002000,
   "minimax2min": -1002000,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    0,
    1,
    2,
    3,
    4,
    5,
    6
   ]
  },
  {
   "name": "cpu-vertical-win",
   "dropRows": [
    5,
    5,
    4,
    2,
    5,
    5,
    1
   ],
   "winner": 2,
   "winCells": [
    20,
    27,
    34,
    41
   ],
   "eval1": -99944,
   "eval2": 99934,
   "minimax0max": 1000000,
   "minimax0min": 1000000,
   "minimax2max": 1002000,
   "minimax2min": 1002000,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    0,
    1,
    2,
    3,
    4,
    5,
    6
   ]
  },
  {
   "name": "player-diagonal-up-win",
   "dropRows": [
    4,
    3,
    2,
    1,
    5,
    5,
    5
   ],
   "winner": 1,
   "winCells": [
    35,
    29,
    23,
    17
   ],
   "eval1": 99800,
   "eval2": -99824,
   "minimax0max": -1000000,
   "minimax0min": -1000000,
   "minimax2max": -1002000,
   "minimax2min": -1002000,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    0,
    1,
    2,
    3,
    4,
    5,
    6
   ]
  },
  {
   "name": "cpu-diagonal-down-win",
   "dropRows": [
    1,
    2,
    3,
    4,
    5,
    5,
    5
   ],
   "winner": 2,
   "winCells": [
    14,
    22,
    30,
    38
   ],
   "eval1": -99986,
   "eval2": 99994,
   "minimax0max": 1000000,
   "minimax0min": 1000000,
   "minimax2max": 1002000,
   "minimax2min": 1002000,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    0,
    1,
    2,
    3,
    4,
    5,
    6
   ]
  },
  {
   "name": "player-diagonal-down-win",
   "dropRows": [
    1,
    2,
    3,
    4,
    5,
    5,
    5
   ],
   "winner": 1,
   "winCells": [
    14,
    22,
    30,
    38
   ],
   "eval1": 99994,
   "eval2": -99986,
   "minimax0max": -1000000,
   "minimax0min": -1000000,
   "minimax2max": -1002000,
   "minimax2min": -1002000,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    0,
    1,
    2,
    3,
    4,
    5,
    6
   ]
  },
  {
   "name": "cpu-diagonal-up-win",
   "dropRows": [
    4,
    3,
    2,
    1,
    5,
    5,
    5
   ],
   "winner": 2,
   "winCells": [
    35,
    29,
    23,
    17
   ],
   "eval1": -99824,
   "eval2": 99800,
   "minimax0max": 1000000,
   "minimax0min": 1000000,
   "minimax2max": 1002000,
   "minimax2min": 1002000,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    0,
    1,
    2,
    3,
    4,
    5,
    6
   ]
  },
  {
   "name": "full-center-column",
   "dropRows": [
    4,
    5,
    5,
    -1,
    5,
    5,
    4
   ],
   "winner": 0,
   "winCells": [],
   "eval1": 20,
   "eval2": 20,
   "minimax0max": 20,
   "minimax0min": 20,
   "minimax2max": 22,
   "minimax2min": 34,
   "bestColPlayer": 5,
   "bestColCpu": 5,
   "ranked": [
    4,
    5,
    1,
    2,
    6,
    0
   ]
  },
  {
   "name": "full-board-draw",
   "dropRows": [
    -1,
    -1,
    -1,
    -1,
    -1,
    -1,
    -1
   ],
   "winner": 0,
   "winCells": [],
   "eval1": 18,
   "eval2": 18,
   "minimax0max": 18,
   "minimax0min": 18,
   "minimax2max": 18,
   "minimax2min": 18,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": []
  },
  {
   "name": "player-three-open",
   "dropRows": [
    5,
    4,
    4,
    4,
    5,
    5,
    5
   ],
   "winner": 0,
   "winCells": [],
   "eval1": 236,
   "eval2": -264,
   "minimax0max": -264,
   "minimax0min": -264,
   "minimax2max": -1000000,
   "minimax2min": -1001000,
   "bestColPlayer": 4,
   "bestColCpu": 3,
   "ranked": [
    2,
    3,
    0,
    4,
    1,
    5,
    6
   ]
  },
  {
   "name": "cpu-three-vertical",
   "dropRows": [
    5,
    5,
    2,
    5,
    3,
    4,
    5
   ],
   "winner": 0,
   "winCells": [],
   "eval1": -110,
   "eval2": 98,
   "minimax0max": 98,
   "minimax0min": 98,
   "minimax2max": 1001000,
   "minimax2min": -122,
   "bestColPlayer": 2,
   "bestColCpu": 2,
   "ranked": [
    2,
    0,
    1,
    3,
    4,
    5,
    6
   ]
  },
  {
   "name": "midgame-a",
   "dropRows": [
    4,
    3,
    2,
    3,
    4,
    5,
    5
   ],
   "winner": 0,
   "winCells": [],
   "eval1": -112,
   "eval2": 110,
   "minimax0max": 110,
   "minimax0min": 110,
   "minimax2max": 1001000,
   "minimax2min": 50,
   "bestColPlayer": 2,
   "bestColCpu": 2,
   "ranked": [
    2,
    0,
    1,
    3,
    4,
    5,
    6
   ]
  },
  {
   "name": "midgame-b",
   "dropRows": [
    4,
    3,
    2,
    1,
    2,
    4,
    5
   ],
   "winner": 0,
   "winCells": [],
   "eval1": -104,
   "eval2": 118,
   "minimax0max": 118,
   "minimax0min": 118,
   "minimax2max": 1001000,
   "minimax2min": -14,
   "bestColPlayer": 2,
   "bestColCpu": 2,
   "ranked": [
    2,
    0,
    1,
    3,
    4,
    5,
    6
   ]
  },
  {
   "name": "near-full-one-empty",
   "dropRows": [
    0,
    -1,
    -1,
    -1,
    -1,
    -1,
    -1
   ],
   "winner": 0,
   "winCells": [],
   "eval1": -128,
   "eval2": 144,
   "minimax0max": 144,
   "minimax0min": 144,
   "minimax2max": 1001000,
   "minimax2min": 24,
   "bestColPlayer": 0,
   "bestColCpu": 0,
   "ranked": [
    0
   ]
  },
  {
   "name": "player-diagonal-three",
   "dropRows": [
    4,
    3,
    2,
    5,
    5,
    5,
    5
   ],
   "winner": 0,
   "winCells": [],
   "eval1": 110,
   "eval2": -124,
   "minimax0max": -124,
   "minimax0min": -124,
   "minimax2max": -130,
   "minimax2min": -130,
   "bestColPlayer": 1,
   "bestColCpu": 3,
   "ranked": [
    3,
    4,
    1,
    2,
    5,
    6,
    0
   ]
  },
  {
   "name": "cpu-diagonal-three",
   "dropRows": [
    5,
    5,
    5,
    4,
    2,
    3,
    5
   ],
   "winner": 0,
   "winCells": [],
   "eval1": -2,
   "eval2": 18,
   "minimax0max": 18,
   "minimax0min": 18,
   "minimax2max": 38,
   "minimax2min": -18,
   "bestColPlayer": 5,
   "bestColCpu": 5,
   "ranked": [
    5,
    2,
    3,
    6,
    1,
    4,
    0
   ]
  },
  {
   "name": "center-stack",
   "dropRows": [
    5,
    5,
    4,
    2,
    4,
    5,
    5
   ],
   "winner": 0,
   "winCells": [],
   "eval1": -12,
   "eval2": 34,
   "minimax0max": 34,
   "minimax0min": 34,
   "minimax2max": 26,
   "minimax2min": 78,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    2,
    4,
    0,
    3,
    6,
    1,
    5
   ]
  },
  {
   "name": "edge-columns",
   "dropRows": [
    1,
    4,
    5,
    5,
    5,
    4,
    1
   ],
   "winner": 0,
   "winCells": [],
   "eval1": 0,
   "eval2": 0,
   "minimax0max": 0,
   "minimax0min": 0,
   "minimax2max": 20,
   "minimax2min": 16,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    3,
    4,
    5,
    2,
    1,
    0,
    6
   ]
  },
  {
   "name": "double-threat",
   "dropRows": [
    3,
    3,
    3,
    5,
    5,
    5,
    5
   ],
   "winner": 0,
   "winCells": [],
   "eval1": -18,
   "eval2": -18,
   "minimax0max": -18,
   "minimax0min": -18,
   "minimax2max": 8,
   "minimax2min": -1001000,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    3,
    0,
    1,
    2,
    4,
    5,
    6
   ]
  },
  {
   "name": "corners-only",
   "dropRows": [
    4,
    5,
    5,
    5,
    5,
    5,
    4
   ],
   "winner": 0,
   "winCells": [],
   "eval1": 0,
   "eval2": 0,
   "minimax0max": 0,
   "minimax0min": 0,
   "minimax2max": 6,
   "minimax2min": 2,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": [
    3,
    4,
    6,
    2,
    5,
    1,
    0
   ]
  },
  {
   "name": "cpu-win-near-full",
   "dropRows": [
    -1,
    -1,
    -1,
    -1,
    -1,
    -1,
    -1
   ],
   "winner": 2,
   "winCells": [
    35,
    36,
    37,
    38
   ],
   "eval1": -99988,
   "eval2": 100024,
   "minimax0max": 1000000,
   "minimax0min": 1000000,
   "minimax2max": 1002000,
   "minimax2min": 1002000,
   "bestColPlayer": 3,
   "bestColCpu": 3,
   "ranked": []
  },
  {
   "name": "scattered",
   "dropRows": [
    3,
    2,
    0,
    1,
    3,
    4,
    3
   ],
   "winner": 0,
   "winCells": [],
   "eval1": -128,
   "eval2": 106,
   "minimax0max": 106,
   "minimax0min": 106,
   "minimax2max": 1001000,
   "minimax2min": 78,
   "bestColPlayer": 1,
   "bestColCpu": 1,
   "ranked": [
    1,
    0,
    2,
    3,
    4,
    5,
    6
   ]
  }
 ],
 "windows": [
  {
   "win": [
    0,
    0,
    0,
    0
   ],
   "me1": 0,
   "me2": 0
  },
  {
   "win": [
    1,
    0,
    0,
    0
   ],
   "me1": 0,
   "me2": 0
  },
  {
   "win": [
    1,
    1,
    0,
    0
   ],
   "me1": 14,
   "me2": -12
  },
  {
   "win": [
    1,
    1,
    1,
    0
   ],
   "me1": 120,
   "me2": -140
  },
  {
   "win": [
    1,
    1,
    1,
    1
   ],
   "me1": 100000,
   "me2": -100000
  },
  {
   "win": [
    2,
    0,
    0,
    0
   ],
   "me1": 0,
   "me2": 0
  },
  {
   "win": [
    2,
    2,
    0,
    0
   ],
   "me1": -12,
   "me2": 14
  },
  {
   "win": [
    2,
    2,
    2,
    0
   ],
   "me1": -140,
   "me2": 120
  },
  {
   "win": [
    2,
    2,
    2,
    2
   ],
   "me1": -100000,
   "me2": 100000
  },
  {
   "win": [
    1,
    2,
    1,
    2
   ],
   "me1": 0,
   "me2": 0
  },
  {
   "win": [
    1,
    1,
    2,
    0
   ],
   "me1": 0,
   "me2": 0
  },
  {
   "win": [
    2,
    2,
    1,
    0
   ],
   "me1": 0,
   "me2": 0
  },
  {
   "win": [
    1,
    0,
    1,
    0
   ],
   "me1": 14,
   "me2": -12
  },
  {
   "win": [
    2,
    0,
    2,
    2
   ],
   "me1": -140,
   "me2": 120
  }
 ]
};

check("定数", C4_COLS === 7 && C4_ROWS === 6 &&
  BEFORE.cols === 7 && BEFORE.rows === 6,
  `C4_COLS=${C4_COLS} C4_ROWS=${C4_ROWS}`);
check("代表盤面の件数", CASES.length >= 20 &&
  CASES.length === BEFORE.boards.length,
  `${CASES.length}件`);

for (let i = 0; i < CASES.length; i++) {
  const c = CASES[i] as { name: string; rows: string[] };
  const want = BEFORE.boards[i];
  const b = toBoard(c.rows);
  const got = {
    name: c.name,
    dropRows: [0, 1, 2, 3, 4, 5, 6].map(
      (col) => c4DropRow([...b], col)),
    winner: c4Winner([...b]),
    winCells: c4WinCells([...b]),
    eval1: c4Eval([...b], 1),
    eval2: c4Eval([...b], 2),
    minimax0max: c4Minimax([...b], 0, -Infinity, Infinity, true),
    minimax0min: c4Minimax([...b], 0, -Infinity, Infinity, false),
    minimax2max: c4Minimax([...b], 2, -Infinity, Infinity, true),
    minimax2min: c4Minimax([...b], 2, -Infinity, Infinity, false),
    bestColPlayer: c4BestCol([...b], true),
    bestColCpu: c4BestCol([...b], false),
    ranked: c4RankedCols([...b]),
  };
  check(`盤面 ${c.name}`, eq(got, want),
    `winner=${got.winner} winCells=${JSON.stringify(got.winCells)} ` +
    `eval=${got.eval1}/${got.eval2} best=${got.bestColPlayer}/` +
    `${got.bestColCpu} ranked=${JSON.stringify(got.ranked)}`);
  // 探索が盤面を壊していないこと（置いて戻す約束）
  check(`盤面 ${c.name} 探索後も盤面不変`,
    eq(b, toBoard(c.rows)), "");
}

for (const w of BEFORE.windows) {
  check(`窓 ${JSON.stringify(w.win)}`,
    c4ScoreWindow([...w.win], 1) === w.me1 &&
    c4ScoreWindow([...w.win], 2) === w.me2,
    `me1=${w.me1} me2=${w.me2}`);
}

// 受け入れ条件の要点を名指しでも直接assertする
const byName = (name: string) => toBoard(
  (CASES.find((c) => c.name === name) as
    { rows: string[] }).rows);
check("満杯列は落とせない",
  c4DropRow(byName("full-center-column"), 3) === -1 &&
  c4DropRow(byName("full-board-draw"), 0) === -1, "");
for (const [name, winner] of [
  ["player-horizontal-win", 1], ["cpu-horizontal-win", 2],
  ["player-vertical-win", 1], ["cpu-vertical-win", 2],
  ["player-diagonal-up-win", 1], ["cpu-diagonal-up-win", 2],
  ["player-diagonal-down-win", 1],
  ["cpu-diagonal-down-win", 2],
] as const) {
  const b = byName(name);
  check(`四つ並び ${name}`,
    c4Winner([...b]) === winner &&
    c4WinCells([...b]).length === 4,
    `winner=${c4Winner([...b])} cells=${c4WinCells([...b]).length}`);
}
check("引き分け満杯は勝者なし",
  c4Winner(byName("full-board-draw")) === 0 &&
  c4WinCells(byName("full-board-draw")).length === 0 &&
  c4RankedCols(byName("full-board-draw")).length === 0, "");

// 分割の形: 計算ファイルは画面をimportせず、画面は
// 計算をimportして使う（定義の二重持ちなし）
const calc = readFileSync("client/src/versus-connect4.ts", "utf8");
const ui = readFileSync("client/src/versus-games-ui.tsx", "utf8");
check("計算ファイルは画面ファイルをimportしない",
  !calc.includes('from "./versus-games-ui"') &&
  !/^import/m.test(calc), "");
check("画面は計算ファイルをimportする",
  ui.includes('from "./versus-connect4"'), "");
check("画面に判定の定義が残っていない",
  !/^function c4/m.test(ui) && !/^const C4_/m.test(ui) &&
  !/^type C4Cell/m.test(ui), "");
check("Connect4Gameは画面ファイルに残る",
  ui.includes("export function Connect4Game"), "");

console.log(failures === 0
  ? `ALL PASS (${checks} checks)`
  : `${failures} FAILURES (${checks} checks)`);
process.exit(failures === 0 ? 0 : 1);
