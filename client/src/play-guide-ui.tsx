// 個別解説の表示 (2026-12-26): 遊び広場・勝負アリーナ・
// ギャンブルホールの解説を、案内広場・旅の手引き・各入口で
// 同じ姿で見せる。漆色の地に金の二重枠、明朝の見出し、
// 広い余白で高級感を出し、軽い画質では同じ配置を白地と
// 黒枠で描いて文字は大きく読めるままにする。

import type { PlayGuideEntry } from "./play-guide";

const SECTIONS: { key: "how" | "win" | "bet" | "reward"; label: string }[] = [
  { key: "how", label: "進め方" },
  { key: "win", label: "勝ち方" },
  { key: "bet", label: "賭け方・参加費" },
  { key: "reward", label: "報酬・配当" },
];

export function GuideSections(props: {
  entry: PlayGuideEntry;
  perf?: boolean;
  /** 明るい地（旅の手引き）向けの配色 */
  light?: boolean;
}) {
  const { entry, perf, light } = props;
  return (
    <div
      className={`rounded-3xl px-5 py-5 ${
        perf
          ? "border-4 border-[#102027] bg-white text-[#102027]"
          : light
            ? "bg-[linear-gradient(168deg,#fffdf4_0%,#fff6dd_55%,#ffedb8_100%)] text-[#263238] ring-2 ring-[#c9a227]/70"
            : "bg-[linear-gradient(168deg,#2c1a56_0%,#1a1033_46%,#0d0620_100%)] text-white ring-2 ring-[#c9a227]/80"
      }`}
      style={perf ? undefined : {
        outline: "1px solid rgba(227,197,101,0.55)",
        outlineOffset: 3,
        boxShadow: light
          ? "0 10px 28px rgba(120,90,10,0.18)"
          : "0 14px 34px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,248,225,0.22)",
      }}
    >
      <div className="flex items-baseline gap-3">
        <span aria-hidden className={perf ? "text-[1.25rem]" : "text-[1.125rem] text-[#e3c565]"}>
          ◆
        </span>
        <h3 className={`font-display font-black leading-tight ${
          perf ? "text-[1.625rem]" : "text-[1.5rem] sm:text-[1.6875rem]"
        } ${perf || light ? "" : "text-[#f4ecd8]"}`}>
          {entry.name}
        </h3>
      </div>
      <div aria-hidden className={`mt-3 h-px ${
        perf ? "bg-[#102027]" : "bg-gradient-to-r from-transparent via-[#c9a227] to-transparent"
      }`} />
      <dl className="mt-4 grid gap-4">
        {SECTIONS.map((s) => (
          <div key={s.key}>
            <dt className={`font-black tracking-wide ${
              perf ? "text-[1.1875rem]" : "text-[1rem]"
            } ${perf ? "" : light ? "text-[#8d6e00]" : "text-[#e3c565]"}`}>
              {s.label}
            </dt>
            <dd className={`mt-1 font-bold leading-relaxed ${
              perf ? "text-[1.1875rem]" : "text-[1.0312rem] sm:text-[1.0938rem]"
            } ${perf || light ? "" : "text-white/92"}`}>
              {entry[s.key]}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// 解説一覧の1件ぶんの入口ボタン。名前と一言を大きく見せ、
// 押すと個別解説へ進む。
export function GuideListButton(props: {
  entry: PlayGuideEntry;
  perf?: boolean;
  light?: boolean;
  onOpen: () => void;
}) {
  const { entry, perf, light } = props;
  return (
    <button
      type="button"
      aria-label={`${entry.name}の解説を見る（進め方・勝ち方・賭け方・報酬）`}
      className={`w-full rounded-2xl px-4 py-3.5 text-left active:scale-[0.99] ${
        perf
          ? "border-[3px] border-[#102027] bg-white text-[#102027]"
          : light
            ? "bg-white/85 text-[#263238] ring-1 ring-[#c9a227]/60"
            : "bg-[linear-gradient(165deg,#3a2568_0%,#211245_55%,#150a2e_100%)] text-white ring-1 ring-[#c9a227]/50"
      }`}
      onClick={props.onOpen}
    >
      <span className={`block font-black leading-tight ${
        perf ? "text-[1.3125rem]" : "text-[1.1875rem]"
      } ${perf || light ? "" : "text-[#f4ecd8]"}`}>
        {entry.name}
        <span aria-hidden className={`float-right ${perf ? "" : "text-[#e3c565]"}`}>›</span>
      </span>
      <span className={`mt-1 block font-bold leading-snug ${
        perf ? "text-[1rem]" : "text-[0.9062rem]"
      } ${perf ? "" : light ? "text-[#455a75]" : "text-white/80"}`}>
        {entry.win}
      </span>
    </button>
  );
}
