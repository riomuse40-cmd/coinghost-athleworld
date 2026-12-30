// Round86: kart keyboard-only operation / focus visibility.
// Garage, pause and result must open/close and cycle focus
// by keyboard alone, race keys must not swallow sheet keys,
// and the kart viewpoint/background must not regress.
import { readFileSync } from "node:fs";
let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : fail++; if (!c) console.log("FAIL", n); };
const race = readFileSync("client/src/race-ui.tsx", "utf8");
const css = readFileSync("client/src/theme.css", "utf8");

// sheets marked, dialog focusable for racing park
for (const s of ["garage", "pause", "result"])
  ok(race.includes(`data-cg-kart-sheet="${s}"`), "sheet mark " + s);
ok(race.includes('data-cg-panel="kart"'), "dialog mark");
ok(race.includes("tabIndex={-1}"), "dialog park focusable");
ok(css.includes("button:focus-visible,") && css.includes("outline: 3px solid #ffd93b"), "focus ring visible");

// Tab trap inside sheet/dialog, wraps, pulls outside in
ok(race.includes('e.key === "Tab"'), "tab handler");
ok(race.includes("(idx - 1 + items.length) % items.length"), "shift+tab wraps");
ok(race.includes("(idx + 1) % items.length"), "tab wraps");
ok(race.includes("idx < 0"), "outside focus pulled in");
ok(race.includes('inputSourcesRef.current.release("key:shift")'),
  "shift+tab leaves no drift source");

// keyboard open moves into garage, close returns to opener
ok(race.includes("openerRef"), "opener stored");
ok(race.includes("openerLabelRef"), "opener label stored");
ok(race.includes('focusSheetFirst("garage")'), "garage takes focus");
ok(race.includes('focusSheetFirst("pause")'), "pause takes focus");
ok(race.includes('focusSheetFirst("result")'), "result takes focus");
ok(race.includes("dialogRef.current?.focus()"), "racing parks focus");
ok(race.includes("keyboardModeRef"), "modality tracked");
ok(race.includes('"pointerdown", onPointer'), "pointer mode tracked");

// sheet keys are not race keys (keydown + keyup mirrors)
ok((race.match(/sheetOpen && e\.key !== "Escape"/g) ?? []).length >= 1,
  "sheet keydown passes through");
ok(race.includes("sheetOpen || (e.key"), "sheet keyup passes through");
ok(race.includes('target.tagName === "BUTTON"'),
  "space on focused racing button decides it");
ok(race.includes('keysHeldRef.current.has(" ")'),
  "result focus waits for held space");
ok(race.includes("e.repeat"), "escape repeat guarded");
// race input only pressed while racing, never in a sheet
ok(race.includes("action && !e.repeat && !pausedRef.current"),
  "input press gated");

// viewpoint/background regression guards (round33/35 shape)
ok(!race.includes("cg-race-dialog absolute inset-0 z-40 bg-white"), "no white dialog background");
ok(race.includes('bg-[#141b3d]'), "dialog keeps dark ground");

console.log(`sim86 ${pass} PASS / ${fail} FAIL`);
if (fail) process.exit(1);
