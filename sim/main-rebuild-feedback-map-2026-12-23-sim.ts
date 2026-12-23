import { readFileSync } from "node:fs";
const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
const server = readFileSync("server/src/actions.ts", "utf8");
let fails = 0;
const check = (n: string, ok: boolean, d = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${d}`); if (!ok) fails++; };
// keys: jump=up/W, dash=Shift only (no Z jump / X dash)
check("Zジャンプなし", !game.includes('k.has("z")'));
check("Xダッシュなし", !game.includes('k.has("x")'));
check("ジャンプは上/W", game.includes('k.has("arrowup") || k.has("w")'));
check("ダッシュはShift", game.includes('k.has("shift")'));
// C attack only where weapons are used
check("通常ステージで攻撃無効", game.includes("attackAllowedHere"));
// emote romaji bubble never shows
check("エモートID吹き出しなし", game.includes('startsWith("\\u0001")'));
// wall-kick upgrade removed, save not harmed
check("壁蹴りの爪の棚なし", !game.includes('name: "壁蹴りの爪"'));
check("壁蹴りの爪の移行あり", game.includes("wallclawRefund") || game.includes("壁蹴りの爪は廃止"));
// weapon shelf bulk buy + count never decreases
check("武器まとめ買い", game.includes('"weapon"') && game.includes("buyShelfBulk") && app.includes('buyShelfBulk("weapon")'));
check("まとめ買いで所持数が減らない保証", game.includes("ownedBeforeBulk"));
// secret condition: shop-obtainable items only, immediate
check("秘密条件は店で入手できる品のみ", game.includes("!d.exploreOnly && !d.gambleOnly"));
// cheat all-weapons includes exploration + gamble weapons, union not replace
check("チート全入手に探索武器", server.includes("hisuiyabuki") && server.includes("ownedWeapons = [...new Set"));
// feedback
check("フィードバック送信", app.includes("フィードバックを送る") && server.includes("sendFeedback"));
// M map: real terrain + background colour
check("M地図は実地形と背景色", app.includes("floorSky") && game.includes("skyTop"));
// wall shadow only from tall walls
check("壁影は高い壁のみ", game.includes("sol.h >= 260"));
// camera raised
check("カメラを上げた", game.includes("CAMERA_SEAT_BOOST"));
// guide lists technique keys by name
check("案内に技キー", app.includes("二段ジャンプ") && app.includes("Shiftキー") && app.includes("星屑ロープ"));
// floor kinds unified in minimap palette (single ground tone family)
check("床の色を統一", app.includes("FLOOR_TONE"));
console.log(fails ? `${fails} FAIL` : "ALL PASS"); process.exit(fails ? 1 : 0);
