// オンライン接続リトライ (2026-12-23): 指数間隔、タイムアウトで
// 詰まらない、接続状態表示が実状態と一致、復帰で通常表示。
import { readFileSync } from "node:fs";
import { G, check, finish, coreRegression } from "./main-slice-harness.ts";
check("指数間隔の公開", typeof G.onlineRetryDelay==="function", "");
if (typeof G.onlineRetryDelay==="function") {
  const d=[0,1,2,3,4,5,6,10].map((n)=>G.onlineRetryDelay(n));
  check("指数で伸び上限あり", d[0]>=1000 && d[1]>d[0] && d[2]>d[1] && d[3]>d[2] && d[7]<=30000 && d[7]===G.onlineRetryDelay(20), d.join(","));
}
check("状態文言の公開", typeof G.onlineStatusText==="function", "");
if (typeof G.onlineStatusText==="function") {
  check("接続中表示", G.onlineStatusText("connecting",0,0).includes("接続"), G.onlineStatusText("connecting",0,0));
  check("再接続表示に秒数", /再接続/.test(G.onlineStatusText("error",3,5)) && G.onlineStatusText("error",3,5).includes("5"), G.onlineStatusText("error",3,5));
  check("復帰で通常表示", G.onlineStatusText("online",3,0).includes("3"), G.onlineStatusText("online",3,0));
  check("オフ表示", G.onlineStatusText("off",0,0).length>0, G.onlineStatusText("off",0,0));
}
const app=readFileSync("client/src/App.tsx","utf8");
check("タイムアウト付き通信", app.includes("withTimeout") || app.includes("AbortController"), "");
check("失敗回数と次回予約", app.includes("onlineFailRef") && app.includes("onlineRetryDelay"), "");
check("HUDに接続状態表示", app.includes("onlineStatusText("), "");
check("手動再接続ボタン", app.includes("今すぐ再接続"), "");
coreRegression();
finish();
