// Round85: main keyboard-only operation / focus visibility.
// Focus must be visible, Tab must stay inside an open sheet,
// Escape must close every main sheet, and game keys must not
// fight focus travel or button activation.
import { readFileSync } from "node:fs";
let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : fail++; if (!c) console.log("FAIL", n); };
const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
const css = readFileSync("client/src/theme.css", "utf8");

// focus-visible ring on every interactive element kind
for (const sel of ["button:focus-visible", "a:focus-visible",
  "input:focus-visible", "select:focus-visible",
  "textarea:focus-visible", "[tabindex]:focus-visible"])
  ok(css.includes(sel), "focus-visible " + sel);
ok(/:focus-visible \{[^}]*outline: 3px solid/.test(css),
  "focus outline 3px solid");

// every main sheet is marked for the Tab trap
for (const name of ["pause", "settings", "map", "online", "locker",
  "guide", "shop", "trade", "help"])
  ok(app.includes(`data-cg-panel="${name}"`), "panel mark " + name);
// trap wraps both ways and pulls outside focus back in
ok(app.includes('e.key !== "Tab"'), "tab handler");
ok(app.includes("e.shiftKey && active === first"), "shift+tab wraps to last");
ok(app.includes("!e.shiftKey && active === last"), "tab wraps to first");
ok(app.includes("!panel.contains(active)"), "outside focus pulled in");
// keyboard-opened sheet takes focus, close returns it
ok(app.includes("panelReturnFocusRef"), "return focus stored");
ok(app.includes("el?.focus()"), "return focus restored");
ok(app.includes("keyboardModeRef"), "modality tracked");
// pointer click blurs its button; keyboard click keeps focus
ok(app.includes("e.detail <= 0"), "keyboard click keeps focus");
ok(app.includes("btn.blur()"), "pointer click blurs button");
// held Enter guarded on all main sheets (no double buy)
ok(app.includes('window.addEventListener("keydown", onHeldEnter, true)'),
  "held enter global guard");
// Escape closes help / locker / guide as well as the older sheets
for (const t of ["setHelp(false)", "setLockerPanel(false)",
  "closeGuidePanel(guideFlowRef.current)", "closeSettings()",
  "closeOnline()", "closeMap()", "closeShop()"])
  ok(app.includes(t), "escape close " + t);
ok((app.match(/e\.key\.toLowerCase\(\) === "escape"/g) ?? []).length >= 6,
  "escape branches >=6");

// game keys do not fight controls
ok(game.includes('target?.tagName === "SELECT"'), "select keeps keys");
ok(game.includes('onControl && (k === " " || k === "shift")'),
  "space/shift on control not jump/dash");
ok(game.includes('"INPUT"') && game.includes('"TEXTAREA"'),
  "typing fields keep keys");
// jump/dash bindings unchanged (up/W jump, Shift dash)
ok(game.includes('["arrowup", "w", " "]'), "jump keys present");
ok(game.includes('k === "shift" ? "dash"'), "dash key present");

// broken input goes red: detectors must catch regressions
const brokenCss = "button { outline: none; }";
ok(!brokenCss.includes("button:focus-visible"), "detector: missing focus ring");
const brokenApp = '<div className="absolute inset-0">';
ok(!brokenApp.includes('data-cg-panel="shop"'), "detector: unmarked sheet");

console.log(`sim85 ${pass} PASS / ${fail} FAIL`);
if (fail) process.exit(1);
