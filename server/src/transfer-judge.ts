// 引き継ぎコード読み込みの後戻り判定。クライアント
// （共有版のローカル保存と確認画面）とサーバー
// （記録済みセーブとの照合）の両方が同じ判定を使う
// ため、依存のない純粋な関数だけを置く。
//
// 規則（2026-12-26）:
// - 空きスロットへの読み込みは常に許可する。
// - 世代記録（recordGen）のない既存セーブは、初回の
//   読み込みを許可する。読み込み後は世代が記録され、
//   以後の古いコードは拒否される。
// - 内容が保存済みセーブと実質同じコードの再読み込み
//   は許可する（コイン・所持品は増えない）。
// - 発行時刻が保存済みセーブの最終保存より古いコード
//   は拒否する。ギャンブルで負けた後に、負ける前に
//   発行したコードで残高を戻す経路を塞ぐ。
// - 発行時刻が最終保存と同時でも、世代が保存済みより
//   前のコードは拒否する。

export interface TransferDest {
  /** 読み込み先スロットに保存済みセーブがあるか */
  exists: boolean;
  /** 保存済みセーブの最終保存時刻（サーバー記録） */
  updatedAt: number | null;
  /** 保存済みセーブの世代記録。0 は世代記録なし */
  recordGen: number;
  /** コードの内容が保存済みセーブと実質同じか */
  sameContent: boolean;
}

export interface TransferCodeMeta {
  exportedAt: number;
  recordGen: number;
}

export type TransferVerdict =
  | { ok: true; reason: "empty" | "legacy" | "same" | "fresh" }
  | { ok: false; reason: "rollback" };

export function judgeTransferImport(
  dest: TransferDest,
  code: TransferCodeMeta,
): TransferVerdict {
  if (!dest.exists) return { ok: true, reason: "empty" };
  if (!(dest.recordGen > 0)) return { ok: true, reason: "legacy" };
  if (dest.sameContent) return { ok: true, reason: "same" };
  const updatedAt = dest.updatedAt ?? 0;
  if (code.exportedAt < updatedAt)
    return { ok: false, reason: "rollback" };
  if (code.recordGen > 0 && code.recordGen < dest.recordGen &&
      code.exportedAt <= updatedAt)
    return { ok: false, reason: "rollback" };
  return { ok: true, reason: "fresh" };
}

// 拒否文言: 理由と次の行動を具体名で書く。
export function rollbackMessage(slot: number): string {
  return `引き継ぎコードの内容は、スロット${slot}に保存済みのセーブより古い。` +
    "読み込むとコイン・所持品・進行が後戻りするため、読み込みを止めた。" +
    "保存済みのセーブは変更していない。" +
    "続きを移す場合は、遊んでいる端末で引き継ぎコードを作り直してほしい。" +
    "空きスロットへの読み込みはできる。";
}

// 内容の同一判定で除く欄: 名前・保存時刻・世代・影狐の
// 収入率と、表示や操作の設定。コイン・所持品・進行・
// 記録はすべて比べる。
const CONTENT_EXCLUDED = new Set([
  "playerName",
  "savedAt",
  "recordGen",
  "ghostRate",
  "ghostRateLog10",
  "glideAuto",
  "muted",
  "volume",
  "quality",
  "kartQuality",
  "prettyScale",
  "techOff",
]);

function canonical(value: unknown): string {
  if (value === null || typeof value !== "object")
    return JSON.stringify(value) ?? "null";
  if (Array.isArray(value))
    return `[${value.map(canonical).join(",")}]`;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((key) => !CONTENT_EXCLUDED.has(key))
    .sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${canonical(record[key])}`)
    .join(",")}}`;
}

export function sameSaveContent(a: unknown, b: unknown): boolean {
  if (!a || typeof a !== "object" || !b || typeof b !== "object")
    return false;
  return canonical(a) === canonical(b);
}
