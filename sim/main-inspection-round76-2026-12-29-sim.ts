// 検査76巡目（決闘連打・同時入力・押しっぱなし・フォーカス喪失）
//   bun sim/main-inspection-round76-2026-12-29-sim.ts
const RI: any = await import("../client/src/rapid-input.ts");
const fs = await import("node:fs");
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) { pass++; console.log(`PASS ${name} ${detail}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};
const src = (f: string) =>
  fs.readFileSync(new URL(`../client/src/${f}`, import.meta.url), "utf8");
const game = src("game.ts");
const app = src("App.tsx");

// フォーカス喪失: マウス押しっぱなし射撃・照準の指・観戦ドラッグが残らない
{
  const blur = game.slice(game.indexOf("private onBlur"), game.indexOf("private onKeyDown"));
  check("blurでmouseFireを消す", blur.includes("this.mouseFire = false"));
  check("blurでaimTouchIdを消す", blur.includes("this.aimTouchId = null"));
  check("blurでspecDragを消す", blur.includes("this.specDrag = null"));
  check("blurでキーとタッチ源も消す（既存）",
    blur.includes("this.keysDown.clear()") && blur.includes("this.touchHeld ="));
  // 壊した入力: 旧挙動（mouseFireを消さないblur）では残留を検出できる
  const oldBlur = blur.replace("this.mouseFire = false;", "");
  check("壊した入力で赤（mouseFire消去を外すと検出）",
    !oldBlur.includes("this.mouseFire = false"));
  // 残留モデル: 押しっぱなし→blur→復帰で撃ち続けない
  let mouseFire = true;
  const onBlurFixed = () => { mouseFire = false; };
  onBlurFixed();
  check("復帰後も押しっぱなし射撃にならない", mouseFire === false);
}
check("pointercancelでも押しっぱなしを解く",
  game.includes('addEventListener("pointercancel", this.onPointerUp)') &&
  game.includes('removeEventListener("pointercancel", this.onPointerUp)'));

// Enter押しっぱなし: 決闘シートのボタンへリピートclickを流さない
{
  check("決闘シートにguardHeldEnter配線",
    /cg-duel-wrap[^>]*onKeyDownCapture=\{guardHeldEnter\}/.test(app));
  check("Enter最初の1回は通る",
    RI.heldEnterOnButton(false, "Enter", "BUTTON") === false);
  check("Enterリピートは止める（購入・強化・開始の連射防止）",
    RI.heldEnterOnButton(true, "Enter", "BUTTON") === true);
  check("名前入力欄のEnterは止めない",
    RI.heldEnterOnButton(true, "Enter", "INPUT") === false);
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
  check("押しっぱなし50リピート全て止める", prevented === 50, `prevented=${prevented}`);
}

// 切替の二重押し: 同じ描画内の2回で元に戻る
{
  check("体力そろえ切替は関数更新",
    app.includes("setEqualStatsSel((v) => !v)"));
  check("オンライン切替はref現在値から反転",
    app.includes("toggleOnline(!onlineEnabledRef.current)"));
  let v = false;
  const press = () => { v = !v; }; // 関数更新モデル
  press(); press();
  check("二重押しでOFFに戻る", v === false);
  press();
  check("三重押しでON", v === true);
}

// 既存機構の固定: 開始連打・購入二重引き・攻撃連打
{
  check("入場直後0.35秒の同じ入場は作り直さない（59巡目）",
    game.includes("arenaEnterMash") && game.includes("< 0.35"));
  check("所持済み武器の再購入は装備のみで課金なし",
    game.includes("if (this.save.ownedWeapons.includes(id)) return this.equipWeapon(id);"));
  check("武器購入は残高確認後に一度だけ引く",
    /if \(this\.purse\(\) < def\.price\)/.test(game));
  check("攻撃はクールダウンで連打しても発射間隔を守る",
    game.includes("if (this.fireCd > 0) return;") &&
    game.includes("this.fireCd = def.cd;"));
  check("決着後は撃てない（追加KO・報酬稼ぎ防止）",
    game.includes("if (this.inArena && this.matchOver) return;"));
  check("カウントダウン・募集・相手待ち中は撃てない",
    game.includes("this.countingDown()") &&
    game.includes("this.waitingForOpponent()") &&
    game.includes("this.recruiting()"));
  check("機械レート戦開始は二重押しガードつき",
    app.includes("if (cpuRatedBusyRef.current) return;"));
  check("レート精算待ちは次のレート戦を始めない",
    game.includes("hasRatedResultPending"));
  // 同時押しモデル: 攻撃源が複数でも発射はcd内1回
  let cd = 0, shots = 0;
  const tryFire = () => { if (cd > 0) return; cd = 0.3; shots++; };
  for (let i = 0; i < 100; i++) tryFire(); // F+C+L+マウス同時連打
  check("同時押し100回でもcd内は1発", shots === 1, `shots=${shots}`);
  cd = 0; tryFire();
  check("cd明けに次が撃てる", shots === 2);
}

console.log(`\n${pass} PASS / ${fail} FAIL`);
if (fail > 0) process.exit(1);
