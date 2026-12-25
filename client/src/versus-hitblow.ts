// 星屑数当て対決の判定・答え生成・候補列挙（2026-12-26分割）:
// ヒット/ブローの判定と重ならない4桁の生成、機械の候補
// 全列挙という純粋な計算だけを置く。画面・入力・精算は
// versus-games-ui.tsx の HitBlowGame が持ち、機械の選び方は
// ai.ts の hitBlowPick が持つ。このファイルは画面ファイルを
// import しない（循環禁止）。中身は移行前と同一で、機械の
// 強さ・参加料・賞金・レート・セーブはこの分割では変えない。

export function hbFeedback(secret: number[], guess: number[]): { hit: number; blow: number } {
  let hit = 0;
  let blow = 0;
  for (let i = 0; i < 4; i++) {
    if (guess[i] === secret[i]) hit += 1;
    else if (secret.includes(guess[i] as number)) blow += 1;
  }
  return { hit, blow };
}
export function hbSecret(): number[] {
  const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const out: number[] = [];
  for (let i = 0; i < 4; i++) {
    const idx = Math.floor(Math.random() * digits.length);
    out.push(digits.splice(idx, 1)[0] as number);
  }
  return out;
}
export function hbAllCandidates(): number[][] {
  const out: number[][] = [];
  for (let a = 0; a < 10; a++)
    for (let b = 0; b < 10; b++)
      if (b !== a)
        for (let c = 0; c < 10; c++)
          if (c !== a && c !== b)
            for (let d = 0; d < 10; d++)
              if (d !== a && d !== b && d !== c) out.push([a, b, c, d]);
  return out;
}
