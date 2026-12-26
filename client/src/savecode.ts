// Save-transfer codes: carry one slot's save document
// between environments (Muse版 / 共有版 / 公開サーバー版)
// as a single copyable string.
//
// Format: CGSAVE1Z.<base64url(gzip(json))>.<checksum>
//         CGSAVE1.<base64url(json)>.<checksum>   (no gzip
//         support in the browser that exported it)
// The checksum is FNV-1a over the prefix and payload: it
// catches truncated or mistyped codes before anything is
// touched. It is not a signature — anyone holding a code
// can read the save inside it, so the code carries the
// save document only, never account identity: no display
// name, no public id, no rating, no secret token. Import
// stamps the importing environment's own account name
// back in, so a code can never move an account.

import { bytesToBase64 } from "@hatch/space-sdk/client";
import { normalizeSave, type SaveData } from "./game";

// 後戻り判定はサーバーと共有する純粋関数を使う
export {
  judgeTransferImport,
  rollbackMessage,
  sameSaveContent,
  type TransferVerdict,
} from "../../server/src/transfer-judge";

export interface TransferInfo {
  /** slot the code was exported from */
  slot: number;
  exportedAt: number;
  /** 世代記録。世代記録のない旧コードは 0 */
  recordGen: number;
  coins: number;
  coinExp: number;
  rebirths: number;
  cleared: number;
  crown: boolean;
}

export interface DecodedTransfer {
  save: SaveData;
  info: TransferInfo;
}

const APP_MARKER = "coinghost-athleworld";
// generous caps: a real code is a few KB compressed, and
// the server itself refuses save documents past 2MB
const MAX_CODE_CHARS = 2_000_000;
const MAX_JSON_BYTES = 4_000_000;
// a code stays usable for 90 days from export: long
// enough to move house, short enough that a code pasted
// into an old chat log cannot quietly rewind a save
// months later. Expired codes are refused before
// anything is touched; re-exporting takes one tap.
export const TRANSFER_TTL_MS = 90 * 86_400_000;

function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes)
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(text: string): Uint8Array {
  const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded); // throws on anything outside the alphabet
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

// CompressionStream is missing from some older browsers
// (and from the TS DOM lib this project pins), so it is
// reached through a narrow local shape with a plain
// fallback on both sides.
interface ByteStream {
  readable: ReadableStream<Uint8Array>;
  writable: WritableStream<Uint8Array>;
}
type StreamCtor = new (format: string) => ByteStream;

function streamCtor(name: "CompressionStream" | "DecompressionStream"):
  StreamCtor | null {
  const ctor = (globalThis as Record<string, unknown>)[name];
  return typeof ctor === "function" ? (ctor as StreamCtor) : null;
}

async function pipeThrough(
  bytes: Uint8Array,
  stream: ByteStream,
): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  void writer.write(bytes).then(() => writer.close()).catch(() => undefined);
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.length;
    if (total > MAX_JSON_BYTES) throw new Error("too-large");
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

export async function encodeSaveCode(
  save: SaveData,
  slot: number,
): Promise<string> {
  // normalize first so only known save fields travel, then
  // strip identity: the name belongs to the account, not
  // the save, and savedAt restarts on import so offline
  // shadow-fox earnings never pay for the trip
  const clean = normalizeSave(JSON.parse(JSON.stringify(save)) as unknown);
  clean.playerName = "";
  clean.savedAt = 0;
  const payload = JSON.stringify({
    app: APP_MARKER,
    kind: "save-transfer",
    format: 1,
    slot,
    exportedAt: Date.now(),
    save: clean,
  });
  const json = new TextEncoder().encode(payload);
  const gzip = streamCtor("CompressionStream");
  if (gzip) {
    try {
      const packed = await pipeThrough(json, new gzip("gzip"));
      const body = `CGSAVE1Z.${bytesToBase64Url(packed)}`;
      return `${body}.${checksum(body)}`;
    } catch { /* fall through to the plain form */ }
  }
  const body = `CGSAVE1.${bytesToBase64Url(json)}`;
  return `${body}.${checksum(body)}`;
}

const BROKEN = "コードが壊れているか、途中までしか貼れていないよ。全部コピーし直してね。";
const FOREIGN = "入力した文字列はコインゴーストの引き継ぎコードじゃないみたい。";
const EXPIRED = "入力された引き継ぎコードは発行から90日を過ぎている。元の端末でコードを作り直してね。";

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

export async function decodeSaveCode(code: string): Promise<DecodedTransfer> {
  // codes survive line breaks and stray spaces from chat
  // apps; everything else must match exactly
  const compact = code.replace(/\s+/g, "");
  if (!compact) throw new Error("コードを貼ってね。");
  if (compact.length > MAX_CODE_CHARS) throw new Error(BROKEN);
  const parts = compact.split(".");
  if (parts.length !== 3) throw new Error(FOREIGN);
  const [prefix, body, sum] = parts as [string, string, string];
  if (prefix !== "CGSAVE1" && prefix !== "CGSAVE1Z") throw new Error(FOREIGN);
  if (!/^[A-Za-z0-9_-]+$/.test(body) || !/^[0-9a-f]{8}$/.test(sum))
    throw new Error(BROKEN);
  if (checksum(`${prefix}.${body}`) !== sum) throw new Error(BROKEN);

  let jsonBytes: Uint8Array;
  try {
    const raw = base64UrlToBytes(body);
    if (prefix === "CGSAVE1Z") {
      const gunzip = streamCtor("DecompressionStream");
      if (!gunzip)
        throw new Error(
          "使用中のブラウザでは引き継ぎコードを開けない。新しいブラウザで開いてね。",
        );
      jsonBytes = await pipeThrough(raw, new gunzip("gzip"));
    } else {
      if (raw.length > MAX_JSON_BYTES) throw new Error(BROKEN);
      jsonBytes = raw;
    }
  } catch (e) {
    if (e instanceof Error && e.message.includes("ブラウザ")) throw e;
    throw new Error(BROKEN);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(jsonBytes)) as unknown;
  } catch {
    throw new Error(BROKEN);
  }
  if (!isRecord(parsed) || parsed.app !== APP_MARKER ||
      parsed.kind !== "save-transfer" || parsed.format !== 1)
    throw new Error(FOREIGN);
  // expiry is checked before the save shape, so an old
  // code is refused as expired (with the re-export hint)
  // rather than half-read; a missing or future-dated
  // stamp is not a code this build ever issued
  const exportedAt = parsed.exportedAt;
  if (typeof exportedAt !== "number" ||
      !Number.isFinite(exportedAt) || exportedAt <= 0 ||
      exportedAt > Date.now() + 86_400_000)
    throw new Error(BROKEN);
  if (Date.now() - exportedAt > TRANSFER_TTL_MS)
    throw new Error(EXPIRED);
  const rawSave = parsed.save;
  // normalizeSave forgives almost anything, so the shape
  // that proves this is really one of our saves is checked
  // first; a foreign document never reaches it
  if (!isRecord(rawSave) ||
      typeof rawSave.v !== "number" || !Number.isFinite(rawSave.v) ||
      rawSave.v < 1 || rawSave.v > 1000 ||
      typeof rawSave.coins !== "number" || !Number.isFinite(rawSave.coins) ||
      rawSave.coins < 0 ||
      !Array.isArray(rawSave.cleared) ||
      !isRecord(rawSave.upgrades) ||
      !isRecord(rawSave.best))
    throw new Error(FOREIGN);

  const save = normalizeSave(rawSave);
  save.playerName = "";
  save.savedAt = 0;
  const slot = typeof parsed.slot === "number" &&
    parsed.slot >= 1 && parsed.slot <= 3 ? parsed.slot : 1;
  return {
    save,
    info: {
      slot,
      exportedAt: typeof parsed.exportedAt === "number" ? parsed.exportedAt : 0,
      recordGen: save.recordGen ?? 0,
      coins: save.coins,
      coinExp: save.coinExp ?? 0,
      rebirths: save.rebirths,
      cleared: save.cleared.length,
      crown: save.crown,
    },
  };
}
