// Round87: play/gamble keyboard-only operation / focus
// visibility. Hall and plaza are windows like the main
// sheets (focus in, Tab cycles inside, close returns to
// the opener), Esc closes in stages through the existing
// forfeit/quit confirmations, main shortcut keys never
// open a window behind the hall/plaza/kart, and focus
// dropped to the page body by an unmounted/disabled
// button lands back inside under keyboard use. Payout
// display and settlement stay untouched; no return-rate
// display anywhere in the gamble/play UI.
import { readFileSync } from "node:fs";
let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : fail++; if (!c) console.log("FAIL", n); };
const app = readFileSync("client/src/App.tsx", "utf8");
const hall = readFileSync("client/src/gamble-hall-ui.tsx", "utf8");
const play = readFileSync("client/src/play-ui.tsx", "utf8");
const gambleUi = readFileSync("client/src/gamble-ui.tsx", "utf8");
const css = readFileSync("client/src/theme.css", "utf8");

// hall/plaza join the main window focus system
ok(app.includes('gambleOpen ? "gamble"'), "panelKey gamble");
ok(app.includes('playOpen ? "play"'), "panelKey play");
ok(hall.includes('data-cg-panel="gamble"'), "hall window mark");
ok(play.includes('data-cg-panel="play"'), "plaza window mark");
ok(app.includes("panelReturnFocusRef"), "close returns to opener");
ok(app.includes("if (panelKeyRef.current) return;"),
  "in-sheet clicks do not overwrite opener");
ok(app.includes('e.key !== "Tab"'), "tab trap handler");
ok(css.includes("outline: 3px solid #ffd93b"), "focus ring visible");

// main shortcut keys blocked behind hall/plaza/kart
ok(app.includes("if (gambleOpen || playOpen || raceOpen) return;"),
  "shortcut keys blocked behind sheets");

// Esc closes in stages, repeat does not cascade,
// forfeit/quit confirmations are not bypassed
ok(hall.includes('if (e.key !== "Escape" || e.repeat) return;'),
  "hall esc repeat guard");
ok(hall.includes('if (view !== "floor") leaveSeat();'),
  "hall esc seat to floor");
ok(hall.includes("else props.onClose();"), "hall esc floor exits");
ok(hall.includes("if (sideFeeLog >= 0 && !leaveAsk)"),
  "seat forfeit confirmation kept");
ok(play.includes('if (e.key !== "Escape" || e.repeat) return;'),
  "plaza esc repeat guard");
ok(play.includes("if (session) { if (!quitAsk) setQuitAsk(true); }"),
  "plaza esc mid-session only asks");
ok(play.includes("else props.onClose();"), "plaza esc idle exits");

// focus dropped to body lands back inside (keyboard only)
ok(hall.includes("kbModeRef"), "hall modality tracked");
ok(hall.includes("active !== document.body"), "hall lost-focus check");
ok(hall.includes('button[aria-label="スロットを回す"]:not([disabled])'),
  "hall refocuses spin after settle");
ok(hall.includes('button[aria-label="全ベットを確定して回す"]'),
  "hall refocuses all-in confirm");
ok(hall.includes("}, [view, spinning, confirmAll]);"),
  "hall refocus on view/spin/confirm change");
ok(play.includes("kbModeRef"), "plaza modality tracked");
ok(play.includes("}, [session, result]);"),
  "plaza refocus on session/result change");

// held Enter / lever repeat guards stay (round75)
ok(hall.includes("onKeyDownCapture={guardHeldEnter}"), "hall held-enter guard");
ok(play.includes("onKeyDownCapture={guardHeldEnter}"), "plaza held-enter guard");
ok(hall.includes("if (e.repeat) return;"), "lever repeat guard");

// payout table unchanged, no return-rate display
ok(hall.includes("777=777倍"), "payout 777 shown");
ok(!hall.includes("還元率") && !play.includes("還元率") &&
  !gambleUi.includes("還元率"), "no return-rate display");

console.log(`sim87 ${pass} PASS / ${fail} FAIL`);
if (fail) process.exit(1);
