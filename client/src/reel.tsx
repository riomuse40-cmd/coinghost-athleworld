// Real slot reels: each column is a vertical strip of
// symbols inside a 3-row window. On a spin the strip
// travels downward (symbols enter from the top and leave
// at the bottom, like a physical reel), fast at first
// with motion blur, then decelerating column by column
// (left, middle, right; a reach stretches the right
// column) and settling with a small bounce onto the
// final three symbols, which sit at the top of the strip.
import { useMemo, type CSSProperties } from "react";

export interface ReelSymbol {
  mark: string;
  color: string;
}

export function ReelColumn(props: {
  symbols: readonly ReelSymbol[];
  /** final symbol indexes, top row to bottom row */
  final: number[];
  /** increments every spin; 0 = never spun (static) */
  spinKey: number;
  durationMs: number;
  perf: boolean;
  /** きれいMAX only: keep the motion-blur filter.
      Below that the blur repainted the whole strip
      every frame (cg-frame-1221); the strip travel
      alone carries the speed. */
  pretty?: boolean;
  /** rows (0-2) that are part of a winning line */
  winRows?: number[];
  /** 目押し: stopped by hand (or timer) — settle at once */
  stopped?: boolean;
  /** manual spin: loop continuously until the stop button
      is pressed (2026-12-31 user: ボタンが意味ない — the
      old fixed 0.64/1.12/1.6s timers stopped every reel
      before a hand could reach its button) */
  looping?: boolean;
  textClass: string;
}) {
  const { symbols, final, spinKey, durationMs, perf } = props;
  const strip = useMemo(() => {
    if (spinKey === 0) return final;
    if (props.looping && !props.stopped) {
      // two identical halves so reel-loop wraps seamlessly;
      // the final symbols only appear when stopped
      const half = Array.from({ length: 12 }, () =>
        Math.floor(Math.random() * symbols.length));
      return [...half, ...half];
    }
    const extra = Math.max(12, Math.round(durationMs / 65));
    return [
      ...final,
      ...Array.from({ length: extra }, () =>
        Math.floor(Math.random() * symbols.length)),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinKey, props.looping, props.stopped]);
  const from = `-${((strip.length - final.length) / strip.length) * 100}%`;
  return (
    <div className="relative aspect-[1/3] overflow-hidden rounded-2xl bg-white">
      <div
        key={spinKey}
        className={spinKey === 0 ? "" : props.stopped ? "reel-settle" : props.looping ? "reel-loop" : perf || !props.pretty ? "reel-drop-flat" : "reel-drop"}
        style={{
          "--reel-from": from,
          "--reel-ms": props.looping && !props.stopped ? "420ms" : `${durationMs}ms`,
        } as CSSProperties}
      >
        {strip.map((v, i) => {
          const sym = symbols[v] as ReelSymbol;
          const win = i < final.length && (props.winRows ?? []).includes(i);
          return (
            <div
              key={i}
              className={`flex aspect-square items-center justify-center font-black ${props.textClass}`}
              style={{
                color: sym.color,
                ...(win
                  ? {
                      background: "#fff8e1",
                      outline: "4px solid #f9a825",
                      outlineOffset: "-4px",
                    }
                  : {}),
              }}
            >
              {sym.mark}
            </div>
          );
        })}
      </div>
      {!perf && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(29,43,69,0.28) 0%, transparent 18%, transparent 82%, rgba(29,43,69,0.28) 100%)",
          }}
        />
      )}
    </div>
  );
}
