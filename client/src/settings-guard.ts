// 設定画面の表示ガード (2026-12-28)。
//
// The settings panel's JSX expressions — slotPicker(),
// transferPanel(), the altar bulk quote, account and
// render-stat formatting — are evaluated while App itself
// renders, before the SettingsBoundary ever receives its
// children. An error boundary only catches errors thrown
// by child components during their own render, so one
// bad value in a mature save (the player's public save
// carries 無量大数^1680 coins) threw straight past the
// boundary and took the whole game to the
// 「画面の表示でつまずいたよ」 screen when settings was
// opened (user screen 2026-12-28 17:04). Fresh and
// cheat-mature saves in the probe opened fine, so the
// exact throwing value is in the player's own save
// shape; the fix is structural, not value-specific:
// every settings section is built through this guard,
// and the whole panel is built inside a try/catch, so a
// throw in any one section degrades to that section's
// fallback and the rest of settings — quality, volume,
// ability ON/OFF, save slots — stays usable, with the
// game alive behind it.
export function guardSettings<T>(build: () => T, fallback: () => T): T {
  try {
    return build();
  } catch (error) {
    console.error("settings section failed", error);
    return fallback();
  }
}
