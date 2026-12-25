// 星屑四目並べの盤面判定と機械の読み（2026-12-26分割）:
// 勝ち判定・評価・先読みの純粋な計算だけを置く。画面・
// 入力・精算は versus-games-ui.tsx の Connect4Game が
// 持つ。このファイルは画面ファイルを import しない
// （循環禁止）。中身は移行前と同一で、機械の強さ・
// 参加料・賞金・レート・セーブはこの分割では変えない。

export type C4Cell = 0 | 1 | 2; // 0 empty, 1 player, 2 cpu
export const C4_COLS = 7;
export const C4_ROWS = 6;

export function c4DropRow(board: C4Cell[], col: number): number {
  for (let r = C4_ROWS - 1; r >= 0; r--)
    if (board[r * C4_COLS + col] === 0) return r;
  return -1;
}
export function c4Winner(board: C4Cell[]): C4Cell {
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
  for (let r = 0; r < C4_ROWS; r++)
    for (let c = 0; c < C4_COLS; c++) {
      const v = board[r * C4_COLS + c] as C4Cell;
      if (v === 0) continue;
      for (const [dc, dr] of dirs) {
        let ok = true;
        for (let k = 1; k < 4; k++) {
          const cc = c + dc * k;
          const rr = r + dr * k;
          if (cc < 0 || cc >= C4_COLS || rr < 0 || rr >= C4_ROWS ||
            board[rr * C4_COLS + cc] !== v) { ok = false; break; }
        }
        if (ok) return v;
      }
    }
  return 0;
}
export function c4WinCells(board: C4Cell[]): number[] {
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
  for (let r = 0; r < C4_ROWS; r++)
    for (let c = 0; c < C4_COLS; c++) {
      const v = board[r * C4_COLS + c] as C4Cell;
      if (v === 0) continue;
      for (const [dc, dr] of dirs) {
        const cells = [r * C4_COLS + c];
        let ok = true;
        for (let k = 1; k < 4; k++) {
          const cc = c + dc * k;
          const rr = r + dr * k;
          if (cc < 0 || cc >= C4_COLS || rr < 0 || rr >= C4_ROWS ||
            board[rr * C4_COLS + cc] !== v) { ok = false; break; }
          cells.push(rr * C4_COLS + cc);
        }
        if (ok) return cells;
      }
    }
  return [];
}
export function c4ScoreWindow(win: C4Cell[], me: C4Cell): number {
  const foe: C4Cell = me === 2 ? 1 : 2;
  const mine = win.filter((v) => v === me).length;
  const theirs = win.filter((v) => v === foe).length;
  const empty = win.filter((v) => v === 0).length;
  if (mine === 4) return 100000;
  if (theirs === 4) return -100000;
  if (mine === 3 && empty === 1) return 120;
  if (theirs === 3 && empty === 1) return -140;
  if (mine === 2 && empty === 2) return 14;
  if (theirs === 2 && empty === 2) return -12;
  return 0;
}
export function c4Eval(board: C4Cell[], me: C4Cell): number {
  let score = 0;
  for (let r = 0; r < C4_ROWS; r++)
    if (board[r * C4_COLS + 3] === me) score += 6;
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;
  for (let r = 0; r < C4_ROWS; r++)
    for (let c = 0; c < C4_COLS; c++)
      for (const [dc, dr] of dirs) {
        const win: C4Cell[] = [];
        let ok = true;
        for (let k = 0; k < 4; k++) {
          const cc = c + dc * k;
          const rr = r + dr * k;
          if (cc < 0 || cc >= C4_COLS || rr < 0 || rr >= C4_ROWS) {
            ok = false; break;
          }
          win.push(board[rr * C4_COLS + cc] as C4Cell);
        }
        if (ok) score += c4ScoreWindow(win, me);
      }
  return score;
}
export function c4Minimax(
  board: C4Cell[], depth: number, alpha: number, beta: number,
  maximizing: boolean,
): number {
  const win = c4Winner(board);
  if (win === 2) return 1000000 + depth * 1000;
  if (win === 1) return -1000000 - depth * 1000;
  const valid = [3, 2, 4, 1, 5, 0, 6].filter(
    (c) => c4DropRow(board, c) >= 0);
  if (depth === 0 || valid.length === 0) return c4Eval(board, 2);
  if (maximizing) {
    let best = -Infinity;
    for (const c of valid) {
      const r = c4DropRow(board, c);
      board[r * C4_COLS + c] = 2;
      best = Math.max(best, c4Minimax(board, depth - 1, alpha, beta, false));
      board[r * C4_COLS + c] = 0;
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  let best = Infinity;
  for (const c of valid) {
    const r = c4DropRow(board, c);
    board[r * C4_COLS + c] = 1;
    best = Math.min(best, c4Minimax(board, depth - 1, alpha, beta, true));
    board[r * C4_COLS + c] = 0;
    beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return best;
}
export function c4BestCol(board: C4Cell[], forPlayer: boolean): number {
  const valid = [3, 2, 4, 1, 5, 0, 6].filter(
    (c) => c4DropRow(board, c) >= 0);
  let bestCol = valid[0] ?? 3;
  let bestVal = forPlayer ? Infinity : -Infinity;
  for (const c of valid) {
    const r = c4DropRow(board, c);
    board[r * C4_COLS + c] = forPlayer ? 1 : 2;
    const v = c4Minimax(board, 5, -Infinity, Infinity, forPlayer);
    board[r * C4_COLS + c] = 0;
    if (forPlayer ? v < bestVal : v > bestVal) {
      bestVal = v;
      bestCol = c;
    }
  }
  return bestCol;
}

// Columns ranked best-first for the machine, so a gear-
// bought mistake is the second-best move, never a random
// throw that misses a win or a block outright.
export function c4RankedCols(board: C4Cell[]): number[] {
  const scored: { c: number; v: number }[] = [];
  for (let c = 0; c < C4_COLS; c++) {
    const r = c4DropRow(board, c);
    if (r < 0) continue;
    board[r * C4_COLS + c] = 2;
    const v = c4Winner(board) === 2 ? 1e9
      : c4Minimax(board, 5, -Infinity, Infinity, true);
    board[r * C4_COLS + c] = 0;
    scored.push({ c, v });
  }
  return scored.sort((a, b) => b.v - a.v).map((s) => s.c);
}
