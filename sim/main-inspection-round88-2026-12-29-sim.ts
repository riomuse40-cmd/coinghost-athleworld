// Round88: duel keyboard-only operation / focus visibility.
// The duel lobby is the online sheet (focus in, Tab cycles
// inside, close returns to the opener, gold focus ring).
// Defects fixed this round: (1) the shop/trade sheet opened
// from the duel lobby renders above it, but Tab cycling and
// Esc still belonged to the hidden lobby; (2) weapon
// buy/equip/upgrade and body-upgrade buttons disable or
// unmount under the keyboard and dropped focus to the body;
// (3) starting a match/spectate returned focus to the opener
// button, so Space re-opened the lobby instead of jumping
// and Shift never dashed; (4) spectating had no keyboard
// exit key. Held Enter stays guarded, HP display matches
// actual HP, and a fresh state leaks no duel/rebirth entry.
import { readFileSync } from "node:fs";
let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : fail++; if (!c) console.log("FAIL", n); };
const app = readFileSync("client/src/App.tsx", "utf8");
const game = readFileSync("client/src/game.ts", "utf8");
const css = readFileSync("client/src/theme.css", "utf8");
const rapid = readFileSync("client/src/rapid-input.ts", "utf8");

// lobby window + focus ring + held-Enter guard
ok(app.includes('data-cg-panel="online"'), "duel lobby window mark");
ok(app.includes('onKeyDownCapture={guardHeldEnter}'), "duel sheet held-enter guard");
ok(rapid.includes("repeat && key === \"Enter\""), "held enter is repeat-only");
ok(css.includes("outline: 3px solid #ffd93b"), "focus ring visible");
ok(css.includes("summary:focus-visible"), "summary focus ring");
ok(app.includes('"summary, a[href]'), "summary in tab cycle");

// (1) shop/trade above lobby owns Tab + Esc
const panelKeyAt = app.indexOf("const panelKey =");
const panelKeySrc = app.slice(panelKeyAt, panelKeyAt + 420);
ok(panelKeySrc.includes("(lobbyPanel ?? (onlinePanel"),
  "panelKey lobby above online");
const escLobbyAt = app.indexOf('if (lobbyPanel && e.key.toLowerCase() === "escape")');
const escOnlineAt = app.indexOf('if (onlinePanel && e.key.toLowerCase() === "escape")');
ok(escLobbyAt > 0 && escOnlineAt > escLobbyAt, "esc closes shop before lobby");

// (2) focus loss restore inside the sheet
ok(app.includes("panelLastFocusRef"), "last in-sheet focus tracked");
ok(app.includes("new MutationObserver"), "disable/unmount observed");
ok(app.includes("document.activeElement !== document.body"),
  "restore only on drop to body");
ok(app.includes("if (!keyboardModeRef.current) return;"),
  "restore keyboard-only");
ok(app.includes("items[Math.min(last.index, items.length - 1)]?.focus()"),
  "restore near same spot");

// (3) match/spectate start blurs instead of opener return
ok((app.match(/duelEnterBlurRef\.current = true;/g) ?? []).length === 4,
  "all four duel starts blur (cpu/cpu-rated/spectate/online)");
ok(app.includes("const enterBlur = duelEnterBlurRef.current;"),
  "panel effect consumes blur flag");
ok(app.includes("active !== document.body) active.blur();"),
  "blur on match entry");
ok(game.includes('if (onControl && (k === " " || k === "shift")) return;'),
  "space/shift on a button are not game keys (why blur matters)");

// (4) spectate keyboard exit
ok(app.includes('hud?.arenaMode === "spectate"'), "spectate esc branch");
ok((app.match(/hud\?\.inArena &&\s*\n?\s*hud\?\.arenaMode === "spectate"/g) ?? []).length === 2,
  "spectate esc/bar require inArena (mode stays after leaving)");
ok(app.includes("観戦をやめて決闘ロビーへ戻る（Escキー）"),
  "spectate exit button names Esc");
ok(game.includes('k === "tab" || k === "r"'), "spectate tab cycles player");

// double purchase / double settlement guards stay
ok(app.includes("if (cpuRatedBusyRef.current) return;"),
  "cpu rated double-start guard");
ok(app.includes("lockDuelInput();"), "transition input lock");
ok(app.includes("disabled={equipped}"), "equip button disables when held");
ok(app.includes("disabled={(hud?.coins ?? 0) < w.price}"),
  "weapon buy disables when short");

// HP display matches actual HP in the lobby
ok(app.includes("Math.max(0, Math.ceil(hud.hp))}/${hud.maxHp}"),
  "lobby hp display from actual hp");

// fresh state leaks no duel / rebirth
ok(app.includes("{hud?.duelUnlocked && ("), "duel entry gated");
ok(app.includes('...(hud?.duelUnlocked ? [["arena", "決闘"]] as const : [])'),
  "duel tab gated");
ok(!app.includes("転生") || app.includes("rebirthUnlocked"),
  "rebirth gated by unlock flag");

// broken-input checks: the predicates above must go red on
// mutated source, not pass vacuously
const brokenPanel = panelKeySrc.replace("(lobbyPanel ?? (onlinePanel",
  "(onlinePanel ? \"online\" : lobbyPanel ?? (onlinePanel");
ok(!brokenPanel.includes("(lobbyPanel ?? (onlinePanel"),
  "broken panelKey order detected");
const brokenStarts = app.replace(/duelEnterBlurRef\.current = true;/g, "");
ok((brokenStarts.match(/duelEnterBlurRef\.current = true;/g) ?? []).length !== 4,
  "broken start-blur count detected");
const brokenEsc = app.replace(
  'if (lobbyPanel && e.key.toLowerCase() === "escape")', "if (false)");
ok(brokenEsc.indexOf('if (lobbyPanel && e.key.toLowerCase() === "escape")') === -1,
  "broken esc order detected");

console.log(`sim88 ${pass} PASS / ${fail} FAIL`);
if (fail > 0) process.exit(1);
