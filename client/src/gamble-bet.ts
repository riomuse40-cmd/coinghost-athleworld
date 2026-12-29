// ギャンブルホールのベット計算: bet-input parsing and
// log10 coin math for the gamble hall, split out of
// gamble-hall-ui.tsx (2026-12-26) so a machine fix does
// not have to touch the whole screen file. Pure
// calculation only — no drawing, no settlement, no save
// keys; the hall imports these and re-exports the names
// it used to export itself. Bodies moved verbatim.
import { fmtLog10 } from "./game";

// Net-change label from its log10: a sub-coin net
// (log < 0, e.g. +0.35枚 on a 7枚 bet settled at
// 1.05倍) still moves the purse, so it is shown as a
// decimal instead of vanishing behind a log >= 0 gate.
export const fmtNetLog = (log: number): string => {
  if (!Number.isFinite(log)) return "0";
  if (log >= 0) return fmtLog10(log);
  const v = 10 ** log;
  const text = v >= 0.005 ? v.toFixed(2) : v.toPrecision(1);
  return text.replace(/\.?0+$/, "");
};

// コインは整数。割合ベットは切り捨てて表示=支払いを保つ。
// The (1 + 1e-12) nudge keeps an exact typed amount
// exact: coeffLog10 round-trips 1234 to 1233.9999…,
// which a bare floor would bet as 1233.
export const wholeBetLog = (log: number): number =>
  log < 15
    ? Math.log10(Math.max(1,
        Math.floor(Math.pow(10, log) * (1 + 1e-12))))
    : log;

// Add two log10 amounts. Only -Infinity means "none":
// log 0 is exactly 1 coin and a negative log is a
// sub-coin amount, both real money here (a 50-coin bet
// feeds the jackpot pool exactly 1 coin, a 7-coin bet
// settled at 1.05x nets +0.35). The old a<=0/b<=0 gate
// silently dropped every amount of 1 coin or less —
// small bets never grew the pool and sub-coin session
// nets never moved the display (round 62).
export const logAdd = (a: number, b: number): number => {
  if (!Number.isFinite(a)) return b;
  if (!Number.isFinite(b)) return a;
  const hi = Math.max(a, b);
  return hi + Math.log10(1 + Math.pow(10, Math.min(a, b) - hi));
};

// Direct bet entry: a plain amount (12345), a unit amount
// (3.5億, 12無量大数, 2無量大数^3, 1無量大数無量大数), or a
// share of the purse (25%). Everything settles in log10,
// so the parsed log IS the bet the seat charges and the
// settlement base — display, charge and payout cannot
// drift apart. Over-purse, under-one-coin and malformed
// input are rejected with a reason, never clamped quietly.
export const BET_UNITS: [string, number][] = [
  ["無量大数", 68], ["不可思議", 64], ["那由他", 60],
  ["阿僧祇", 56], ["恒河沙", 52], ["極", 48], ["載", 44],
  ["正", 40], ["澗", 36], ["溝", 32], ["穣", 28],
  ["𥝱", 24], ["秭", 24], ["垓", 20], ["京", 16],
  ["兆", 12], ["億", 8], ["万", 4], ["千", 3], ["百", 2],
];
export const coeffLog10 = (text: string): number | null => {
  // log10 of a decimal string of any length, from its
  // leading digits (a 200-digit plain amount stays exact
  // in log space instead of overflowing Number)
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const [intPart = "", fracPart = ""] = text.split(".");
  const digits = (intPart + fracPart).replace(/^0+/, "");
  if (!digits) return null;
  const lead = digits.slice(0, 15);
  const exponent = intPart.replace(/^0+/, "").length > 0
    ? intPart.replace(/^0+/, "").length - 1
    : -(fracPart.match(/^0*/)?.[0].length ?? 0) - 1;
  return Math.log10(Number(lead) / Math.pow(10, lead.length - 1)) + exponent;
};
export type BetParse =
  | { ok: true; log: number }
  | { ok: false; error: string };
export function parseBetInput(raw: string, purseLog: number): BetParse {
  const text = raw
    .replace(/[０-９]/g, (c) => String(c.charCodeAt(0) - 0xff10))
    .replace(/．/g, ".").replace(/％/g, "%")
    .replace(/[\s,，_]/g, "")
    .replace(/枚$/, "");
  if (!text) return { ok: false, error: "賭け金を入れてね" };
  if (!Number.isFinite(purseLog))
    return { ok: false, error: "コインが足りない" };
  let log: number | null = null;
  if (text.endsWith("%")) {
    const v = Number(text.slice(0, -1));
    if (!/^\d+(\.\d+)?%$/.test(text) || !(v > 0))
      return { ok: false, error: "割合は数字と%で入れてね（例 25%）" };
    if (v > 100) return { ok: false, error: "割合は100%までだよ" };
    log = wholeBetLog(purseLog + Math.log10(v / 100));
  } else {
    const power = text.match(/^(\d+(?:\.\d+)?)無量大数\^(\d+)$/);
    const stacked = text.match(/^(\d+(?:\.\d+)?)((?:無量大数)+)$/);
    if (power) {
      const c = coeffLog10(power[1] as string);
      const n = Number(power[2]);
      if (c === null || !Number.isInteger(n) || n < 1 || n > 10000)
        return { ok: false, error: "数字と単位で入れてね（例 3.5億）" };
      log = c + 68 * n;
    } else if (stacked && (stacked[2] as string).length > 4) {
      const c = coeffLog10(stacked[1] as string);
      if (c === null)
        return { ok: false, error: "数字と単位で入れてね（例 3.5億）" };
      log = c + 68 * ((stacked[2] as string).length / 4);
    } else {
      const unit = BET_UNITS.find(([name]) => text.endsWith(name));
      const coeff = unit ? text.slice(0, -unit[0].length) : text;
      const c = coeffLog10(coeff);
      if (c === null)
        return { ok: false, error: "数字と単位で入れてね（例 12345・3.5億・25%）" };
      log = c + (unit ? unit[1] : 0);
    }
  }
  if (log === null || !Number.isFinite(log))
    return { ok: false, error: "数字と単位で入れてね（例 12345・3.5億・25%）" };
  if (log < 0) return { ok: false, error: "賭け金は1枚以上にしてね" };
  // over-purse is judged on the amount as entered, before
  // whole-coin flooring: flooring first let 151枚 against
  // a 150枚 purse slip through as a silent 150枚 all-bet
  // (10^log10(151) lands a hair under 151 and floors to
  // 150) instead of the printed rejection (round 42)
  if (log > purseLog + 1e-9)
    return { ok: false, error: `所持金を超えている（所持 ${fmtNetLog(purseLog)}枚）` };
  // コインは整数: a plain decimal entry (1.5枚) used to
  // display and settle on 1.5 while the purse was charged
  // the floored 1 — floor here so display, charge and
  // payout base are the same whole coin (round 42)
  log = wholeBetLog(log);
  // whole-coin flooring rounds a sub-coin share UP to
  // 1 coin, so a purse under 1 coin (fractional purses
  // exist) could accept a 100% entry it cannot pay and
  // only refuse later at the lever — reject here with
  // the same over-purse reason (round 62)
  if (log > purseLog + 1e-9)
    return { ok: false, error: `所持金を超えている（所持 ${fmtNetLog(purseLog)}枚）` };
  return { ok: true, log };
}

// One step of the hall session net (signed log10): a
// same-sign delta adds, an opposite delta subtracts,
// and an exact cancel returns sign 0 so the display
// hides instead of showing +0. The previous inline
// copies reset whenever the running net was 1 coin or
// less (prev <= 0), losing sub-coin nets entirely.
export const sessionNetStep = (
  prevLog: number, prevSign: number,
  deltaLog: number, deltaSign: number,
): { log: number; sign: number } => {
  if (deltaSign === 0 || !Number.isFinite(deltaLog))
    return { log: prevLog, sign: prevSign };
  if (prevSign === 0) return { log: deltaLog, sign: deltaSign };
  if (prevSign === deltaSign)
    return { log: logAdd(prevLog, deltaLog), sign: prevSign };
  if (deltaLog > prevLog)
    return {
      log: deltaLog + Math.log10(1 - Math.pow(10, prevLog - deltaLog)),
      sign: deltaSign,
    };
  if (deltaLog < prevLog)
    return {
      log: prevLog + Math.log10(1 - Math.pow(10, deltaLog - prevLog)),
      sign: prevSign,
    };
  return { log: 0, sign: 0 };
};
