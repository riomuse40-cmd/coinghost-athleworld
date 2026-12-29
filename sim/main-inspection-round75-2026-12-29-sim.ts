// 検査75巡目（遊び・ギャンブル連打・同時入力）
//   bun sim/main-inspection-round75-2026-12-29-sim.ts
const RI: any = await import("../client/src/rapid-input.ts");
const P: any = await import("../client/src/play.ts");
const B: any = await import("../client/src/gamble-bet.ts");
const fs = await import("node:fs");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};
const src = (f: string) =>
  fs.readFileSync(new URL(`../client/src/${f}`, import.meta.url), "utf8");

// Enter押しっぱなし: 最初の1回だけ通り、リピートは全部止まる
{
  check("Enter最初の1回は通る",
    RI.heldEnterOnButton(false, "Enter", "BUTTON") === false);
  check("Enterリピートは止める",
    RI.heldEnterOnButton(true, "Enter", "BUTTON") === true);
  check("入力欄のEnterリピートは止めない",
    RI.heldEnterOnButton(true, "Enter", "INPUT") === false);
  check("Space・矢印のリピートは止めない",
    RI.heldEnterOnButton(true, " ", "BUTTON") === false &&
    RI.heldEnterOnButton(true, "ArrowDown", "BUTTON") === false);
  // 壊した入力: 対象なし・不明キーでも落ちない
  check("壊した入力でも落ちない",
    RI.heldEnterOnButton(true, "Enter", null) === false &&
    RI.heldEnterOnButton(true, "", undefined) === false);
  let prevented = 0;
  const ev = (repeat: boolean) => ({
    repeat, key: "Enter", target: { tagName: "BUTTON" },
    preventDefault: () => { prevented++; },
  });
  RI.guardHeldEnter(ev(false));
  for (let i = 0; i < 50; i++) RI.guardHeldEnter(ev(true));
  check("押しっぱなし50リピート全て既定動作を止める",
    prevented === 50, `prevented=${prevented}`);
}

// オート切替: 同じ描画内の二重押しでもON→OFFと往復する
{
  let auto = false;
  auto = RI.nextAutoState(auto); // 1回目
  auto = RI.nextAutoState(auto); // 同じtickの2回目（2本指・連打）
  check("オート二重押しでOFFに戻る", auto === false);
  for (let i = 0; i < 101; i++) auto = RI.nextAutoState(auto);
  check("オート101連打でON", auto === true);
  auto = RI.nextAutoState(auto);
  check("オート102連打でOFF", auto === false);
}

// 遊び広場セッション: 開始・精算・取消は一度だけ
{
  const gate = new P.PlaySessionGate();
  const s1 = { kind: "fishing" };
  const s2 = { kind: "fishing" };
  check("開始1回目が通る", gate.begin(s1) === true);
  check("開始連打2回目は参加費を取らない", gate.begin(s2) === false);
  check("別セッションの終了報告は精算しない", gate.settle(s2) === false);
  check("本セッションの精算が1回通る", gate.settle(s1) === true);
  check("精算連打2回目は払わない", gate.settle(s1) === false);
  check("精算後は次を開始できる", gate.begin(s2) === true);
  check("取消が1回通る", gate.cancel(s2) === true);
  check("取消後の終了報告は精算しない", gate.settle(s2) === false);
  // 壊した入力
  check("null精算・null取消でも落ちない",
    gate.settle(null) === false && gate.cancel(null) === false);
}

// 賭け金増減連打の土台: 整数化と上限判定が崩れない
{
  let log = 2; // 100枚
  for (let i = 0; i < 10; i++) log = B.wholeBetLog(log + 1);
  check("×10を10連打しても整数の賭け金", Number.isInteger(Math.pow(10, log)) || log >= 12,
    `log=${log}`);
  let down = 2;
  for (let i = 0; i < 10; i++) down = B.wholeBetLog(down - 1);
  check("÷10連打で1枚未満にならない側へ寄る", down <= 0, `log=${down}`);
  const all = B.parseBetInput("100%", 5);
  check("割合100%入力は所持全額として読める", all.ok && Math.abs(all.log - 5) < 1e-9);
  const over = B.parseBetInput("200%", 5);
  check("所持超えの割合入力は弾く", !over.ok);
}

// 配線: 今回の是正が実画面の経路に入っている
{
  const hall = src("gamble-hall-ui.tsx");
  const gamble = src("gamble-ui.tsx");
  const play = src("play-ui.tsx");
  const crash = src("new-games-ui.tsx");
  check("オート切替9か所すべてref現在値から反転",
    (hall + gamble).split("nextAutoState(stateRef.current.auto)").length - 1 === 9);
  check("古いstateからのオート反転が残っていない",
    !(hall + gamble).includes("const next = !auto;"));
  check("賭け金変更3経路（プリセット・直接入力・×10/÷10）でオート停止",
    hall.split("stopAutoOnBetChange();").length - 1 === 3);
  check("レバー押しっぱなしリピートを引かない",
    hall.includes("if (e.repeat) return;"));
  check("ホールと広場の両方にEnter押しっぱなしガード",
    hall.includes("onKeyDownCapture={guardHeldEnter}") &&
    play.includes("onKeyDownCapture={guardHeldEnter}"));
  check("ホールはフォーカス喪失でもオート停止",
    hall.includes('window.addEventListener("blur", onBlur)'));
  check("脇台8台はフォーカス喪失でオート停止・表示同期",
    gamble.includes('window.addEventListener("blur", onBlur)') &&
    gamble.split("useSeatCleanup(doneRef, stateRef, setAuto);").length - 1 === 8);
  check("クラッシュはblur/focusでも飛行時計を止める",
    crash.includes('window.addEventListener("blur", onAway)') &&
    crash.includes('window.addEventListener("focus", onBack)'));
  // 既存機構の固定（連打で一度だけ）
  check("メインスロット回転中ガード", hall.includes("if (s.spinning) return;"));
  check("リール停止の二重押しガード",
    hall.includes("if (stoppedRef.current[col]) return;"));
  check("脇台開始の二重請求ガード",
    hall.includes("if (sideSeatRef.current) return;"));
  check("脇台精算は座席トークン一致時のみ",
    hall.includes("if (!seat || sideSeatRef.current !== seat) return;"));
  check("遊び広場開始はゲート確認後",
    play.includes("if (!gateRef.current.canBegin()) return;"));
  check("タブ非表示でホールオート停止（既存）",
    hall.includes('document.addEventListener("visibilitychange", onVisibility)'));
}

console.log(`\n${pass} pass / ${fail} fail`);
if (fail > 0) process.exit(1);
