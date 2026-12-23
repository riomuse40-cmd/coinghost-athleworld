// 転生開放状態の祭壇・転生画面の実画面通しと被り是正
// (SPEC-2026-12-24.1): 進行済み状態で祭壇の表示価格=支払い
// (3,000万×7/段階・+2%/段階)・まとめ買い見積=支払い・所持数
// 不減・転生後も祭壇段階と特典が残ること、新規状態で転生・
// 祭壇・決闘・試し跳びの庭がどこにも出ないこと、390幅で
// 祭壇・転生パネルの見出し行が折り返して被らないことを証明。
import { readFileSync } from "node:fs";
import { G, check, finish, makeGame } from "./main-slice-harness.ts";

const app = readFileSync("client/src/App.tsx", "utf8");

// 画面へ渡る値そのものを捕まえる（emitHud の onHud）
function hudOf(g: any) {
  let hud: any = null;
  g.cb = { onHud: (h: any) => { hud = h; }, onToast() {},
    onSave() {}, onOffline() {}, onOpenRebirth() {} };
  g.lastHudAt = 0;
  g.benching = false;
  g.lastHudKey = "";
  g.emitHud();
  return hud;
}

// ---- 進行済み状態（転生開放・祭壇段階あり） ----
function progressed() {
  const g = makeGame(["double", "triple", "dash", "glide", "rope"]);
  g.save.rebirthUnlockedEver = true;
  g.save.crown = true;
  g.save.summitClears = 1;
  g.save.rebirths = 1;
  g.save.shards = 500;
  g.save.totalShards = 520;
  g.save.altarLv = 3;
  g.save.lifeEarned = 12_000_000_000;
  g.save.cleared = [1, 2, 3, 4, 5, 6, 7];
  g.save.shopUnlockedEver = true;
  g.save.coins = 1e15;
  g.save.coinExp = 0;
  return g;
}

{
  const g = progressed();
  const hud = hudOf(g);
  check("進行済み: 転生開放・祭壇段階が画面へ渡る",
    hud.rebirthUnlocked === true && hud.altarLv === 3 &&
    hud.practiceUnlocked === true,
    `rebirth=${hud.rebirthUnlocked} altarLv=${hud.altarLv}`);
  // 表示価格 = 支払い（1段: 3,000万×7^3）
  const shownLog = hud.altarCostLog;
  const expected = 30_000_000 * 7 ** 3;
  check("祭壇の表示価格 3,000万×7/段階",
    Math.abs(10 ** shownLog - expected) / expected < 1e-9 &&
    G.altarCost(3) === expected,
    `表示log=${shownLog} 期待=${expected}`);
  const before = g.purse();
  const ok = g.donateAltar();
  const paid = before - g.purse();
  check("祭壇1段: 表示価格=支払い・段階+1・+2%/段階",
    ok && paid === expected && g.save.altarLv === 4,
    `支払=${paid} 段階=${g.save.altarLv}`);
  // まとめ買い x10・買えるだけ: 見積=支払い、段階は増えるだけ
  // （整数で厳密に比べられる所持金で精算を証明する）
  for (const want of [10, -1]) {
    const gb = progressed();
    gb.save.altarLv = 0;
    gb.save.coins = 9e15;
    const q = G.stackBulkQuote(30_000_000, 7, 0, want, gb.purseLog10());
    const beforeBulk = gb.purse();
    const okBulk = gb.donateAltar(want);
    const paidBulk = beforeBulk - gb.purse();
    check(`祭壇まとめ買い${want < 0 ? "・買えるだけ" : "x10"}: 見積=支払い・所持数不減`,
      okBulk && q.count === 10 && gb.save.altarLv === q.count &&
      Math.abs(paidBulk - 10 ** q.totalLog) / paidBulk < 1e-12,
      `見積=${q.count}段 支払=${paidBulk} 段階=0→${gb.save.altarLv}`);
  }
}

{
  // 転生の特典まとめ買い: 見積=支払い（欠片）・段階不減
  const g = progressed();
  const def = G.REBIRTH_PERKS.find((p: any) => !p.once);
  const q = G.rebirthPerkBulkQuote(def, 0, 10, g.save.shards);
  const shardsBefore = g.save.shards;
  const ok = g.buyRebirthPerk(def.id, 10);
  check("転生特典まとめ買いx10: 見積=支払い・段階不減",
    ok && q.count > 0 && shardsBefore - g.save.shards === q.total &&
    (g.save.rebirthPerks[def.id] ?? 0) === q.count,
    `見積=${q.total}個/${q.count}段 支払=${shardsBefore - g.save.shards}個`);
  // 転生: 祭壇段階・特典・欠片が残る
  const altarBefore = g.save.altarLv;
  const gain = g.rebirthGain();
  const shardsPre = g.save.shards;
  const perkLv = g.save.rebirthPerks[def.id];
  const okRebirth = g.rebirth();
  check("転生後も祭壇段階・特典が残り欠片が増える",
    okRebirth && gain > 0 && g.save.altarLv === altarBefore &&
    g.save.rebirthPerks[def.id] === perkLv &&
    g.save.shards === shardsPre + gain && g.save.rebirths === 2,
    `祭壇段階=${g.save.altarLv} 欠片+${gain} 転生=${g.save.rebirths}回`);
  check("転生後も転生・祭壇は開放済みのまま",
    hudOf(g).rebirthUnlocked === true, "");
}

// ---- 新規状態: 転生・祭壇・決闘・試し跳びの庭が出ない ----
{
  const g = makeGame();
  g.save.coins = 1e12;
  const hud = hudOf(g);
  check("新規状態: 転生・決闘・試し跳びの庭が未開放",
    hud.rebirthUnlocked === false && hud.duelUnlocked === false &&
    hud.duelFound === false && hud.practiceUnlocked === false &&
    hud.rebirthGain === 0,
    `rebirth=${hud.rebirthUnlocked} duel=${hud.duelUnlocked}/${hud.duelFound} practice=${hud.practiceUnlocked}`);
  check("新規状態: 祭壇・特典・転生の精算が全部拒否される",
    g.donateAltar() === false && g.donateAltar(-1) === false &&
    g.buyRebirthPerk(G.REBIRTH_PERKS[0].id) === false &&
    g.rebirth() === false && g.save.altarLv === 0,
    `altarLv=${g.save.altarLv}`);
  // 画面の門番: パネル・手引き・入口ボタンが開放後にだけ出る
  const gates = [
    "hud && hud.rebirthUnlocked && (\n                <div id=\"rebirth-panel\"",
    "{hud?.rebirthUnlocked && (<>\n              <div className=\"mt-5 text-[17px] font-black text-[#37474f]\">\n                星屑の祭壇",
    "{hud?.rebirthUnlocked && (\n                <p><span className=\"text-[#8e24aa]\">転生</span>",
    "{hud?.rebirthUnlocked && (\n                <p><span className=\"text-[#7b1fa2]\">星屑の祭壇",
    "hud?.practiceUnlocked && (",
    "hud?.duelFound && (",
  ];
  const missing = gates.filter((s) => !app.includes(s));
  check("画面の門番: 転生・祭壇・決闘・試し跳びの庭は開放後だけ",
    missing.length === 0, missing.join(" / ").slice(0, 120));
  const practiceButtons =
    (app.match(/試し跳びの庭へ行く|試し跳びの庭で練習する/g) ?? []).length;
  const practiceGates =
    (app.match(/hud\?\.practiceUnlocked && \(/g) ?? []).length;
  check("試し跳びの庭の入口ボタンは全部門番の内側",
    practiceGates >= 3 && practiceButtons >= 3,
    `入口=${practiceButtons} 門番=${practiceGates}`);
}

// ---- 390幅の被り防止: 見出し行が折り返す ----
{
  const altarHead = app.slice(app.indexOf("星屑の祭壇（余ったコインの使い道）"),
    app.indexOf("星屑の祭壇（余ったコインの使い道）") + 900);
  check("祭壇パネル見出し行: 390幅で折り返し・縮小できる",
    /flex flex-wrap items-center justify-between/.test(altarHead) &&
    altarHead.includes("min-w-0"),
    altarHead.match(/className="flex[^"]*"/)?.[0] ?? "見出し行なし");
  const rebirthHead = app.slice(app.indexOf('id="rebirth-panel"'),
    app.indexOf('id="rebirth-panel"') + 700);
  check("転生パネル見出し行: 390幅で折り返し・縮小できる",
    /flex flex-wrap items-center justify-between/.test(rebirthHead) &&
    rebirthHead.includes("min-w-0"),
    rebirthHead.match(/className="flex[^"]*"/)?.[0] ?? "見出し行なし");
  // 特典行: 名前側が縮み、買うボタンは欠片数が増えても折り返す
  const perkRow = app.slice(app.indexOf("転生の特典（欠片で買う"),
    app.indexOf("転生の特典（欠片で買う") + 2200);
  check("転生特典の行: 名前が縮み価格ボタンがはみ出さない",
    perkRow.includes("min-w-0 flex-1") &&
    !perkRow.includes("whitespace-nowrap"),
    "");
  // 英字略号・指示語が祭壇・転生の表示文に残っていない
  const region = app.slice(app.indexOf('id="rebirth-panel"'),
    app.indexOf('id="rebirth-panel"') + 5200) + altarHead;
  const shown = [...region.matchAll(/"([^"\n]*)"|`([^`]*)`|>([^<>{}]+)</g)]
    .map((m) => (m[1] ?? m[2] ?? m[3] ?? "").replace(/\$\{[^}]*\}/g, ""))
    .join(" ");
  const bad = ["Lv", "HP", "これ", "それ", "あれ", "この", "その", "あの"]
    .filter((w) => shown.includes(w));
  check("祭壇・転生の表示文に英字略号・指示語なし",
    bad.length === 0, bad.join(","));
  check("手引きの滑空切替表記はON/OFF（入／切でない）",
    !app.includes("入／切"), "");
  // まとめ買いボタン: 表示が同じになる見積（×10でも×100でも
  // 買えるのは4段）でキーが重なると古い見積のボタンが残り、
  // 表示価格と支払いが食い違う。キーは並び順、表示は
  // 「×10→4段」の形で買い方ごとに区別する。
  check("まとめ買いボタンは重複キーで古い見積が残らない",
    app.includes("options.map((o, i)") && app.includes("key={i}") &&
    !app.includes("key={o.label}") &&
    (app.match(/→\$\{fmtCoins\(q\.count\)\}段/g) ?? []).length >= 2,
    "");
}

finish();
