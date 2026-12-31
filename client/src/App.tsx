import { guardHeldEnter } from "./rapid-input"; // cg-round76
import {
  Component, useCallback, useEffect, useRef, useState,
  type ReactNode,
} from "react";
import { OneScreen } from "@hatch/space-sdk/client";
import { api, type ApiResponse } from "./api";
import { guardSettings } from "./settings-guard";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import {
ALL_COURSES,
WEAPONS, GAMBLE_DUEL_DROPS,
bootsCost,
featherCost,
hpUpgradeCost,
maxHpFor,
isMelee,
weaponById,
weaponDamage,
weaponUpgradeCost,
stackBulkQuote,
rebirthPerkBulkQuote,
REBIRTH_PERKS,
EFFECTS,
Game,
HATS,
OUTFITS,
hatById,
outfitById,
PETS,
SKINS,
defaultSave,
effectDataUrl,
fmtMul,
fmtRate,
fmtLog10, fmtShort,
fmtCoinsExp, JACKPOT_EMPTY_LOG,
iconDataUrl,
normalizeSave,
mirrorIsNewer,
applyMirrorOffline,
petDataUrl,
characterDataUrl,
skinById,
statsText,
duelStatsText,
type HudState,
type MeasurementReport,
type AutoMeasureProgress,
type AutoMeasureResult,
type OnlinePlayerView,
type QualityMode,
type RivalGhost,
type SaveData,
type SkinDef,
type ArenaMode,
type WeaponDef,
type WeaponRule,
WEAPON_RULE_LABEL,
sanitizeRating,
sanitizeRecordCount,
hpBarModel,
ARENA_MAPS,
PVP_SEND_MS,
seasonalVisible,
seasonNow,
seasonWindow,
SEASON_LABEL,
SEASON_BADGE,
EMOTE_SHOP,
PRACTICE_ZONES,
onlineRetryDelay,
onlineStatusText,
visiblePlaceFor,
} from "./game";
import { RaceScreen } from "./race-ui";
import { KART_QUALITY_OPTIONS, netTimeout } from "./race";
import { PlayScreen } from "./play-ui";
import { GambleHall } from "./gamble-hall-ui";
import {
decodeSaveCode,
encodeSaveCode,
judgeTransferImport,
rollbackMessage,
sameSaveContent,
type DecodedTransfer,
} from "./savecode";
import {
shownGuideEntries,
initialGuideFlow,
openGuidePanel,
closeGuidePanel,
startGuideEntry,
resumeGuideScreen,
closeGuideScreen,
type GuideAction,
type GuideFlowState,
} from "./guide-entries";
import {
  GAMBLE_GUIDES, PLAY_GUIDES, closeGuideDetail, guideDetailOf,
  initialGuideDetail, openGuideDetail, type GuideDetailState,
  type PlayGuideEntry,
} from "./play-guide";
import { GuideListButton, GuideSections } from "./play-guide-ui";
import type { PlayKind } from "./play";

const FIELDS = actionFields<typeof Actions>();

// 設定画面だけの表示失敗受け皿 (2026-12-25): settings
// reads many live numbers (account, render stats, save
// slots), and one missing value used to take the whole
// game screen down with it — the player saw only
// 「表示できない」. A failure inside settings now stops
// at this panel: the game and the save stay alive behind
// it, and the player can close it or try opening again.
class SettingsBoundary extends Component<
  { onClose: () => void; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(error: unknown) {
    console.error("settings render failed", error);
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="absolute inset-0 z-[80] flex items-center justify-center bg-[#1d2b45]/55 p-4">
        <div className="w-full max-w-md rounded-[2rem] bg-white/97 p-6 text-center">
          <div className="font-display text-[1.375rem] font-black text-[#1d2b45]">
            設定の表示でつまずいた
          </div>
          <p className="mt-3 text-[0.9375rem] font-bold leading-relaxed text-[#455a64]">
            セーブは消えていないよ。閉じてゲームに戻るか、
            もう一度開いてみてね。
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-label="設定を閉じてゲームに戻る"
              className="rounded-full bg-[#f57c00] px-5 py-3 text-[1rem] font-black text-white active:scale-[0.97]"
              onClick={this.props.onClose}
            >
              閉じる
            </button>
            <button
              type="button"
              aria-label="設定をもう一度開く"
              className="rounded-full bg-[#1d2b45] px-5 py-3 text-[1rem] font-black text-white active:scale-[0.97]"
              onClick={() => this.setState({ failed: false })}
            >
              もう一度開く
            </button>
          </div>
        </div>
      </div>
    );
  }
}

// 設定の区画だけの表示失敗受け皿 (2026-12-29): child
// components inside settings (BulkRow, ItemIcon) render
// after App's own render, past guardSettings. One bad
// value in a mature save (無量大数^1681級) still took
// the whole settings panel to the fallback dialog on
// the player's machine, so every section is now guarded
// separately: a throw degrades only that section and
// the rest of settings stays open and usable.
class SectionBoundary extends Component<
  { children: ReactNode; label?: string }, { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch(error: unknown) {
    console.error("settings section render failed", error);
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    // cg-settings-malformed-1231: a section that fails
    // says so by name instead of silently vanishing, so
    // the player (and any inspection) can tell a degraded
    // section from a missing feature; the rest stays open
    return this.props.label ? (
      <div role="status" className="mt-2 rounded-xl bg-[#fff8e1] px-3 py-2 text-[0.875rem] font-black text-[#6d5a1f] ring-1 ring-[#c9a227]">
        {this.props.label}の表示でつまずいた。セーブは消えていないよ。
      </div>
    ) : null;
  }
}

// Fallback for a whole settings section (guardSettings):
// named, visible, and the other sections stay usable.
const settingsSectionFallback = (name: string) => (
  <div role="status" className="mt-4 rounded-2xl bg-[#fff8e1] p-3.5 text-[0.9375rem] font-black text-[#6d5a1f] ring-1 ring-[#c9a227]">
    {name}の表示でつまずいた。セーブは消えていないよ。設定を閉じて開き直してみてね。
  </div>
);

const fmtTime = (t: number) => {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return m > 0 ? `${m}:${s.toFixed(2).padStart(5, "0")}` : `${s.toFixed(2)}秒`;
};
// every amount the player reads abbreviates to 万億兆京…
// from a 万 up (fmtShort keeps exact digits below that);
// spelled-out late-game numbers wrapped into walls of
// digits that buried the HUD, tags and buttons
const fmtCoins = fmtShort;
const fmtPurse = fmtShort;
const fmtPrice = fmtShort;

// ---------- the account ----------
// One account per device: a public id everyone sees, a
// secret only this device and the server (as a hash) know,
// the display name and the account settings. It is kept
// locally in one blob AND in the legacy single keys, so
// losing any one copy still restores the same account, and
// reconciled with the server (accountSync) on load and on
// every change. Name/settings carry their last-change
// timestamp; the newer side wins, so a rename can never
// roll back to an older name or a different account.
interface AccountState {
  id: string;
  secret: string;
  name: string;
  nameAt: number;
  online: boolean;
  glideAuto: boolean;
  settingsAt: number;
  // last rating record the server confirmed, cached
  // locally so the account shows its true rating at once
  // on re-entry (the server copy stays authoritative and
  // overwrites this on every accountSync / heartbeat)
  rating: number;
  ratedWins: number;
  ratedLosses: number;
  // true when any local copy survived; a brand-new account
  // may still adopt the name kept in the save document
  restoredFromLocal: boolean;
  // true while the secret is a credential a Google login
  // minted (public server): logout revokes it, so it must
  // never be the only identity this device holds — the
  // device's own fox waits in the backup below
  viaGoogle?: boolean;
}
const ACCOUNT_KEY = "cg-account-v1";
// economic power in ranking rows: complete notation,
// exponent raised instead of a caret, never cut off
function EcoCoins({ log }: { log: number }) {
  const text = fmtLog10(log);
  const [base, exp] = text.split("^");
  return (
    <span className="whitespace-nowrap">
      経済力 {base}
      {exp ? <sup>{exp}</sup> : null}枚
    </span>
  );
}

const makeAccountId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `fox-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
const makeAccountSecret = () => {
  const bytes = new Uint8Array(24);
  if (typeof crypto !== "undefined" && crypto.getRandomValues)
    crypto.getRandomValues(bytes);
  else
    for (let i = 0; i < bytes.length; i++)
      bytes[i] = Math.floor(Math.random() * 256);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
};
function writeAccountLocal(a: AccountState) {
  try {
    window.localStorage.setItem(
      ACCOUNT_KEY,
      JSON.stringify({ ...a, restoredFromLocal: true }),
    );
    window.localStorage.setItem("cg-player-id", a.id);
    window.localStorage.setItem("cg-player-secret", a.secret);
    window.localStorage.setItem("cg-player-name", a.name);
    window.localStorage.setItem("cg-online", a.online ? "on" : "off");
    window.localStorage.setItem("cg-glide-auto", a.glideAuto ? "on" : "off");
    window.localStorage.setItem("cg-rating", String(a.rating));
  } catch {
    // storage unavailable: the account still applies this
    // session and is registered on the server
  }
}
function readAccountLocal(): AccountState {
  const now = Date.now();
  let blob: Partial<AccountState> | null = null;
  try {
    const raw = window.localStorage.getItem(ACCOUNT_KEY);
    if (raw) blob = JSON.parse(raw) as Partial<AccountState>;
  } catch {
    blob = null;
  }
  const legacy = (key: string) => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const id =
    (typeof blob?.id === "string" && blob.id) ||
    legacy("cg-player-id") ||
    makeAccountId();
  const secret =
    (typeof blob?.secret === "string" && blob.secret.length >= 16
      ? blob.secret
      : "") ||
    ((legacy("cg-player-secret") ?? "").length >= 16
      ? (legacy("cg-player-secret") as string)
      : "") ||
    makeAccountSecret();
  const name =
    (typeof blob?.name === "string" && blob.name) ||
    legacy("cg-player-name") ||
    `星狐${Math.floor(1000 + Math.random() * 9000)}`;
  const account: AccountState = {
    id,
    secret,
    name: name.slice(0, 12),
    nameAt: typeof blob?.nameAt === "number" &&
      Number.isFinite(blob.nameAt) ? Math.max(0, blob.nameAt) : 0,
    online:
      typeof blob?.online === "boolean"
        ? blob.online
        : legacy("cg-online") !== "off",
    glideAuto:
      typeof blob?.glideAuto === "boolean"
        ? blob.glideAuto
        : legacy("cg-glide-auto") !== "off",
    settingsAt: typeof blob?.settingsAt === "number" &&
      Number.isFinite(blob.settingsAt)
      ? Math.max(0, blob.settingsAt) : 0,
    // cg-round47: a broken cached rating/record (Infinity,
    // negative, fractional) showed raw in the lobby
    rating: sanitizeRating(
      typeof blob?.rating === "number"
        ? blob.rating
        : legacy("cg-rating")
          ? Number(legacy("cg-rating"))
          : undefined),
    ratedWins: sanitizeRecordCount(blob?.ratedWins),
    ratedLosses: sanitizeRecordCount(blob?.ratedLosses),
    restoredFromLocal: Boolean(
      blob || legacy("cg-player-id") || legacy("cg-player-name"),
    ),
    viaGoogle: blob?.viaGoogle === true,
  };
  // only a brand-new account stamps now: a restored copy
  // with zero stamps (legacy keys only, or a Google
  // adoption that deliberately left them zero) must let
  // the server's newer name/settings win the next sync,
  // never overwrite them with the stale local values
  if (!account.restoredFromLocal) {
    if (!account.nameAt) account.nameAt = now;
    if (!account.settingsAt) account.settingsAt = now;
  }
  // heal every copy from whichever survived
  writeAccountLocal(account);
  // ask the browser not to evict the account under storage
  // pressure; a refusal just leaves the copies as they are
  try {
    void navigator.storage?.persist?.().catch(() => undefined);
  } catch {
    // no storage manager on this device
  }
  return account;
}

// The device's own fox, parked while a Google login's fox
// is adopted: adopting overwrites the account blob, so
// without this copy the original secret would be gone and
// logout (which revokes the Google credential) would leave
// the device holding a dead identity whose saves land in
// slots nobody reads. Logout restores this fox; a device
// whose fox came from Google alone has no backup and asks
// the server for a fresh device credential instead.
const DEVICE_BACKUP_KEY = "cg-account-device-backup-v1";
function readDeviceBackup(): AccountState | null {
  try {
    const raw = window.localStorage.getItem(DEVICE_BACKUP_KEY);
    if (!raw) return null;
    const blob = JSON.parse(raw) as Partial<AccountState>;
    if (typeof blob.id !== "string" || !blob.id ||
        typeof blob.secret !== "string" || blob.secret.length < 16)
      return null;
    return {
      id: blob.id,
      secret: blob.secret,
      name: (typeof blob.name === "string" && blob.name
        ? blob.name : "名無しの狐").slice(0, 12),
      nameAt: typeof blob.nameAt === "number" &&
        Number.isFinite(blob.nameAt) ? Math.max(0, blob.nameAt) : 0,
      online: blob.online !== false,
      glideAuto: blob.glideAuto !== false,
      settingsAt: typeof blob.settingsAt === "number" &&
        Number.isFinite(blob.settingsAt)
        ? Math.max(0, blob.settingsAt) : 0,
      rating: sanitizeRating(blob.rating),
      ratedWins: sanitizeRecordCount(blob.ratedWins),
      ratedLosses: sanitizeRecordCount(blob.ratedLosses),
      restoredFromLocal: true,
      viaGoogle: false,
    };
  } catch {
    return null;
  }
}
function writeDeviceBackup(a: AccountState | null) {
  try {
    if (a)
      window.localStorage.setItem(DEVICE_BACKUP_KEY,
        JSON.stringify({ ...a, viaGoogle: false, restoredFromLocal: true }));
    else
      window.localStorage.removeItem(DEVICE_BACKUP_KEY);
  } catch {
    // storage unavailable: the Google session still works,
    // logout then falls back to a fresh device credential
  }
}
// Local save mirrors belong to whichever fox wrote them;
// switching foxes clears them so a server outage can never
// resurrect another fox's tower in share mode.
function clearSaveMirrors() {
  try {
    for (const slot of [1, 2, 3])
      window.localStorage.removeItem(`cg-save-local-${slot}`);
  } catch {
    // mirrors are a fallback only
  }
}

// The character model exactly as worn in play: painted by
// the same drawCharacter (skeleton, hat, outfit), so the
// locker/shop preview can never disagree with the worn look
// (user 2026-12-23: 着た姿が正で表示側を合わせる).
function CharacterPreview({
  skin, hat = "none", outfit = "none",
}: { skin: SkinDef; hat?: string; outfit?: string }) {
  return (
    <img
      src={characterDataUrl(skin.id, hat, outfit)}
      alt=""
      aria-hidden="true"
      draggable={false}
      className="h-full w-full select-none object-contain"
    />
  );
}

// One look tile in the locker: the model itself is the
// button face (Mario-Kart style), with 装備中 named on the
// tile that is currently worn — nothing overlaps.
function LockerTile({
  name, img, current, label, onPick,
}: {
  name: string;
  img: string | null;
  current: boolean;
  label: string;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={current}
      onClick={onPick}
      className={`rounded-3xl px-1.5 pb-2 pt-1.5 text-center active:scale-[0.97] ${
        current
          ? "bg-[#fff3e0] ring-4 ring-[#f57c00]"
          : "bg-[#eceff1] ring-2 ring-transparent"
      }`}
    >
      <span className="mx-auto flex h-24 w-24 items-center justify-center">
        {img ? (
          <img src={img} alt="" aria-hidden="true" draggable={false}
            className="h-full w-full select-none object-contain" />
        ) : (
          <span className="text-[0.9375rem] font-black text-[#78909c]">なし</span>
        )}
      </span>
      <span className="block text-[0.96875rem] font-black leading-snug text-[#1d2b45]">
        {name}
      </span>
      <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[0.78125rem] font-black ${
        current ? "bg-[#f57c00] text-white" : "bg-white text-[#607d8b]"
      }`}>
        {current ? "装備中" : "装備する"}
      </span>
    </button>
  );
}

// A drawn item icon (the same painter as the canvas blocks),
// for HUD chips, pause lists and buttons.
function ItemIcon({
  id, size = 18, main = "#5d4037", accent = "#f57c00",
}: {
  id: string; size?: number; main?: string; accent?: string;
}) {
  return (
    <img
      src={iconDataUrl(id, main, accent)}
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{ width: size, height: size }}
      className="shrink-0 select-none"
    />
  );
}

// One buyable/equippable gear card in the settings screen: the
// picture, the name, its physical skill, and either its price,
// a shortfall, or the equipped badge.
function GearCard({
  name, desc, stats, price, owned, selected, coins, onPick, children,
  showName, badge,
}: {
  name: string;
  desc: string;
  stats: string;
  price: number;
  owned: boolean;
  selected: boolean;
  coins: number;
  onPick: () => void;
  children: React.ReactNode;
  // 期間限定の目玉品は買う前から名前・説明・姿を見せる
  // （棚の先頭に並んでも？？？では目玉にならない）
  showName?: boolean;
  badge?: string;
}) {
  const afford = owned || coins >= price;
  const hidden = !owned && price > 0 && !showName;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={
        owned
          ? `${name}にする`
          : showName
            ? `${badge ? `${badge}の` : ""}${name}をコイン${fmtPrice(price)}枚で買う`
            : `？？？をコイン${fmtPrice(price)}枚で買う（買うと名前が分かる）`
      }
      disabled={!afford}
      onClick={onPick}
      className={`relative rounded-3xl px-1.5 pb-2 pt-1.5 text-center active:scale-[0.97] disabled:opacity-70 ${
        selected
          ? "bg-[#fff3e0] ring-4 ring-[#f57c00]"
          : "bg-[#eceff1] ring-2 ring-transparent"
      }`}
    >
      {badge && (
        <span className="absolute left-1 top-1 z-10 max-w-[calc(100%-8px)] whitespace-nowrap rounded-full bg-[#b71c1c] px-1.5 py-0.5 text-[0.6875rem] font-black leading-tight text-white ring-1 ring-[#ffd54f]">
          ★ {badge}
        </span>
      )}
      <span className={`relative mx-auto flex h-16 w-16 items-center justify-center ${hidden ? "opacity-45 saturate-0" : ""}`}>
        {children}
        {hidden && (
          <span className="absolute inset-0 flex items-center justify-center text-[1.75rem] font-black text-[#37474f]/80">？</span>
        )}
      </span>
      <span className="block text-[0.9375rem] font-black leading-tight text-[#1d2b45]">
        {hidden ? "？？？" : name}
      </span>
      <span className="block text-[0.78125rem] font-bold leading-tight text-[#78909c]">
        {hidden ? "買うと名前と説明が分かる" : desc}
      </span>
      <span className="mt-0.5 block text-[0.8125rem] font-black leading-tight text-[#e65100]">
        {stats}
      </span>
      {selected ? (
        <span className="absolute right-1.5 top-1.5 rounded-full bg-[#f57c00] px-2 py-0.5 text-[0.75rem] font-black text-white">
          選択中
        </span>
      ) : owned ? (
        <span className="mt-1 inline-block rounded-full bg-white px-2.5 py-0.5 text-[0.8125rem] font-black text-[#37474f]">
          選ぶ
        </span>
      ) : (
        <span
          className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.84375rem] font-black tabular-nums ${
            afford ? "bg-[#ffd93b] text-[#5d4037]" : "bg-[#ffebee] text-[#c62828]"
          }`}
        >
          <ItemIcon id="coin" size={14} />
          {fmtPrice(price)}枚
          {!afford && (
            <span className="text-[0.75rem]">
              あと{fmtPrice(price - coins)}枚
            </span>
          )}
        </span>
      )}
    </button>
  );
}

const QUALITY_OPTIONS: { id: QualityMode; name: string; desc: string }[] = [
  { id: "performance", name: "パフォーマンス", desc: "いちばん軽い。背景は真っ白、キャラも地形も単色の図形だけ。地形・看板・ドアは事前に描いて使い回し、毎秒60コマを狙う。必要な文字は大きくくっきり" },
  { id: "light", name: "軽量", desc: "見た目を残して軽く。背景・地形・ドア・看板は事前に描いて使い回すので画質は変わらない。装飾と粒子は控えめ。ラグが気になる端末向け" },
  { id: "normal", name: "普通", desc: "パフォーマンス・軽量より上のグラフィック。静止画は使い回しで軽く、重い端末では装飾から順に間引いてなめらかさを守る" },
  { id: "auto", name: "自動", desc: "事前描画の背景と静止画キャッシュで美しく軽く。重いときだけ解像度と物理を落としてなめらかさを守る" },
  { id: "pretty", name: "きれいMAX", desc: "ゲーミングパソコン向け4K級超高画質。200%超解像・全エフェクト・動く多層背景。画質は一切落とさない" },
];

type RankingsData = ApiResponse<typeof api, "getRankings">;

// one-tap stamps: a bubble over your fox that everyone in the
// tower sees, no typing needed mid-run
const STAMPS = [
  "やっほー！",
  "すごい！",
  "がんばれ！",
  "クリアした！",
  "集まって！",
  "ありがとう",
  "もう少し…",
  "やったー！",
  "勝負だ！",
  "ナイス！",
  "まいった…",
  "もう一回！",
];


// 武器の性能表記: 威力は単発（散弾は全弾合計も）、速さは
// 1秒あたりの回数、射程・リーチはメートル換算（40px=1m）。
// 以前は生のpxと「発/秒」表記で散弾の弾数も読めなかった。
function weaponSpec(w: WeaponDef, lv: number): string {
  const dmg = weaponDamage(w, lv);
  const per = w.pellets > 1 ? `威力${fmtShort(dmg)}×${w.pellets}（合計${fmtShort(dmg * w.pellets)}）` : `威力${fmtShort(dmg)}`;
  const rate = `${(1 / w.cd).toFixed(1)}回/秒`;
  // range is the exact hit distance in px at 40px = 1m: the
  // printed reach, the drawn arc / sight ring and the hit
  // test are one and the same number
  const reachM = (w.range / 40).toFixed(2).replace(/\.?0+$/, "");
  const reach = `${isMelee(w) ? "リーチ" : "射程"}${reachM}メートル`;
  const extra = [
    isMelee(w) ? "エイム不要" : `弾速${Math.round(w.speed / 40)}メートル/秒`,
    w.splash > 0
      ? isMelee(w)
        ? "広い弧"
        : `爆発半径${(w.splash / 40).toFixed(1)}メートル`
      : "",
    w.slow > 0 ? "鈍足" : "",
    w.knock >= 420 ? "強い吹き飛ばし" : "",
  ].filter(Boolean).join(" ・ ");
  return [per, rate, reach, extra].filter(Boolean).join(" ・ ");
}
// レートの称号: the band a rating sits in, for the lobby
function ratingTitle(rating: number): string {
  if (rating >= 2200) return "星冠マスター";
  if (rating >= 2000) return "ダイヤ";
  if (rating >= 1850) return "プラチナ";
  if (rating >= 1700) return "金";
  if (rating >= 1550) return "銀";
  return "銅";
}
function weaponSpecNext(w: WeaponDef, lv: number): string {
  const dmg = weaponDamage(w, lv + 1);
  return w.pellets > 1 ? `威力→${fmtShort(dmg)}×${w.pellets}（合計${fmtShort(dmg * w.pellets)}）` : `威力→${fmtShort(dmg)}`;
}


// まとめ買い札: ×10 / ×100 / 買えるだけ for every stackable
// purchase. The quote on each button comes from the same
// function the buy itself pays with, so tag and payment
// always agree; when the purse runs out partway the
// button shows the count that actually fits.
function BulkRow({ options, dark }: {
  dark?: boolean;
  options: {
    label: string; count: number; totalText: string;
    aria: string; onBuy: () => void;
  }[];
}) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label="まとめ買い">
      {options.map((o, i) => (
        <button
          key={i}
          type="button"
          aria-label={o.aria}
          disabled={o.count < 1}
          onClick={o.onBuy}
          className={`min-w-0 flex-1 rounded-full px-1.5 py-1.5 text-[0.75rem] leading-tight [overflow-wrap:anywhere] font-black tabular-nums active:scale-[0.97] disabled:opacity-40 ${dark ? "bg-white/14 text-white" : "bg-[#ede7f6] text-[#4527a0] ring-1 ring-[#b39ddb]"}`}
        >
          {o.label} {o.totalText}
        </button>
      ))}
    </div>
  );
}
function stackBulkOptions(
  name: string, base: number, growth: number, lv: number,
  purseLog: number, onBuy: (count: number) => void,
) {
  return [10, 100, -1].map((want) => {
    const q = stackBulkQuote(base, growth, lv, want, purseLog);
    const label = want < 0 ? `買えるだけ×${fmtCoins(q.count)}`
      : q.count < want ? `×${want}→${fmtCoins(q.count)}段` : `×${want}`;
    return {
      label, count: q.count,
      totalText: q.count > 0 ? `${fmtLog10(q.totalLog)}枚` : "足りない",
      aria: `${name}を${fmtCoins(q.count)}段まとめて買う（合計${fmtLog10(q.totalLog)}枚・買ったあとの次は${fmtLog10(q.nextLog)}枚）`,
      onBuy: () => onBuy(want),
    };
  });
}

// 武器屋の棚: 地図・決闘タブ・集いの広間の屋台で共用する。
// 買う・装備する・強化する、の3つだけを並べる。
function WeaponShop({
  hud, dark, trial, onBuy, onEquip, onEquip2, onUpgrade,
}: {
  hud: HudState | null;
  dark?: boolean;
  // practice garden: every weapon can be tried, owned or
  // not — no buying, no upgrading, no coins move
  trial?: boolean;
  onBuy: (id: string) => void;
  onEquip: (id: string) => void;
  onEquip2: (id: string) => void;
  onUpgrade: (id: string, count?: number) => void;
}) {
  // 武器の目玉: the seasonal weapon in season, otherwise
  // the strongest unowned shop weapon — shown big at the
  // top of the shelf so it is never buried (2026-12-23)
  const featured = WEAPONS
    .filter((w) => seasonalVisible(w, new Date(),
      hud?.ownedWeapons.includes(w.id) ?? false))
    .filter((w) => !(hud?.ownedWeapons.includes(w.id) ?? false) &&
      !w.gambleOnly && !w.exploreOnly)
    .sort((a, b) =>
      Number(!!b.season) - Number(!!a.season) || b.price - a.price)[0];
  return (
    <div className="grid gap-1.5">
      {featured && !trial && (
        <div className={`rounded-3xl p-4 ring-4 ${
          featured.season === "christmas"
            ? "bg-gradient-to-r from-[#b71c1c] to-[#2e7d32] text-white ring-[#ffd54f]"
            : featured.season === "newyear"
              ? "bg-gradient-to-r from-[#b71c1c] to-[#f57c00] text-white ring-[#ffd54f]"
            : "bg-gradient-to-r from-[#4a148c] to-[#6a1b9a] text-white ring-[#ffd93b]"
        }`}>
          <div className="flex items-center gap-3">
            <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white/15">
              <ItemIcon id={featured.id} size={62}
                main={featured.color} accent={featured.glow} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[0.875rem] font-black text-[#ffd54f]">
                ★ {featured.season
                  ? `${SEASON_BADGE[featured.season]}・武器の目玉` : "武器の目玉"}
              </div>
              <div className="text-[1.375rem] font-black leading-tight">
                {featured.name}
              </div>
              <div className="text-[0.875rem] font-bold text-white/85">
                {featured.desc}
              </div>
              <div className="text-[0.84375rem] font-black tabular-nums text-white/75">
                {weaponSpec(featured, 0)}
              </div>
            </div>
          </div>
          <button type="button"
            aria-label={`目玉の武器「${featured.name}」をコイン${fmtPrice(featured.price)}枚で買う`}
            disabled={(hud?.coins ?? 0) < featured.price}
            onClick={() => onBuy(featured.id)}
            className="mt-3 w-full rounded-full bg-[#ffd93b] py-3 text-[1.0625rem] font-black tabular-nums text-[#5d4037] active:scale-[0.98] disabled:opacity-45">
            {fmtCoins(featured.price)}枚で買う
          </button>
        </div>
      )}
      {WEAPONS.filter((w) => seasonalVisible(w, new Date(), hud?.ownedWeapons.includes(w.id) ?? false)).sort((a, b) => Number(!!b.season) - Number(!!a.season)).map((w) => {
        const owned = hud?.ownedWeapons.includes(w.id) ?? false;
        const lv = owned ? (hud?.weaponLv[w.id] ?? 0) : 0;
        const equipped = hud?.weapon === w.id;
        const carried = hud?.weapon2 === w.id;
        const upCost = weaponUpgradeCost(w, lv);
        // ギャンブル限定武器は名前と入手先を見せる（買えない
        // 品の入手先が分かる表示）。店売り武器は従来どおり
        // 買うまで名前を伏せる。
        const gambleDrop = w.gambleOnly
          ? GAMBLE_DUEL_DROPS.find((d) => d.source === w.gambleOnly)
          : undefined;
        const exploreSource = w.exploreOnly;
        const hidden = !owned && !trial && !gambleDrop && !exploreSource && !w.season;
        return (
          <div key={w.id} className="grid gap-1">
          <div
            className={`flex items-center gap-2.5 rounded-2xl px-3 py-2 ${
              dark
                ? equipped ? "bg-[#ffd93b]/16 ring-2 ring-[#ffd93b]" : "bg-white/6"
                : equipped ? "bg-[#fff3e0] ring-2 ring-[#f57c00]" : "bg-[#eceff1]"
            }`}
          >
            <span className={hidden ? "opacity-40 saturate-0" : ""}>
              <ItemIcon id={w.id} size={34} main={w.color} accent={w.glow} />
            </span>
            <div className="min-w-0 flex-1 text-left">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`text-[1rem] font-black ${dark ? "text-white" : "text-[#1d2b45]"}`}>{hidden ? "？？？" : w.name}</span>
                <span className={`rounded-full px-1.5 py-px text-[0.71875rem] font-black text-white ${isMelee(w) ? "bg-[#e53935]" : "bg-[#0277bd]"}`}>
                  {isMelee(w) ? "近距離" : "遠距離"}
                </span>
                {w.season ? (
                  <span className="rounded-full bg-[#b71c1c] px-1.5 py-px text-[0.71875rem] font-black text-white ring-1 ring-[#ffd54f]">★ {SEASON_BADGE[w.season]}</span>
                ) : null}
                {owned ? (
                  <span className={`text-[0.8125rem] font-black ${dark ? "text-[#ffe082]" : "text-[#e65100]"}`}>段階{lv}</span>
                ) : gambleDrop ? (
                  <span className="rounded-full bg-[#6a1b9a] px-1.5 py-px text-[0.71875rem] font-black text-white">{gambleDrop.sourceLabel}限定</span>
                ) : exploreSource ? (
                  <span className="rounded-full bg-[#2e7d6b] px-1.5 py-px text-[0.71875rem] font-black text-white">探索武器</span>
                ) : trial ? (
                  <span className="rounded-full bg-[#00838f] px-1.5 py-px text-[0.71875rem] font-black text-white">未所持・試し使い</span>
                ) : null}
                {equipped && <span className="rounded-full bg-[#f57c00] px-1.5 py-px text-[0.71875rem] font-black text-white">手持ち</span>}
                {carried && <span className="rounded-full bg-[#6a1b9a] px-1.5 py-px text-[0.71875rem] font-black text-white">背負い</span>}
              </div>
              <div className={`text-[0.84375rem] font-bold tabular-nums ${dark ? "text-white/72" : "text-[#607d8b]"}`}>
                {weaponSpec(w, lv)}
              </div>
              <div className={`truncate text-[0.8125rem] font-bold ${dark ? "text-white/50" : "text-[#90a4ae]"}`}>{hidden ? "買うと名前と説明が分かる" : exploreSource && !owned ? `${exploreSource}で受け取る${hud?.duelFound ? "決闘・" : ""}討伐戦用の武器` : gambleDrop && !owned ? `${gambleDrop.sourceLabel}でだけ出る${hud?.duelFound ? "決闘" : ""}武器（1${gambleDrop.source === "slot" ? "回転" : "回"}ごとに${(gambleDrop.rate * 100).toFixed(gambleDrop.rate < 0.01 ? 1 : 0)}%・${gambleDrop.pity}${gambleDrop.source === "slot" ? "回転" : "回"}で確定）` : w.desc}</div>
            </div>
            {!owned && !trial && exploreSource ? (
              <span className={`shrink-0 rounded-full px-3 py-2 text-[0.84375rem] font-black ${dark ? "bg-white/12 text-white/85" : "bg-[#e0f2f1] text-[#2e7d6b]"}`}>
                台座で入手
              </span>
            ) : !owned && !trial && gambleDrop ? (
              <span className={`shrink-0 rounded-full px-3 py-2 text-[0.84375rem] font-black ${dark ? "bg-white/12 text-white/85" : "bg-[#ede7f6] text-[#6a1b9a]"}`}>
                {gambleDrop.sourceLabel}で入手
              </span>
            ) : !owned && !trial ? (
              <button
                type="button"
                aria-label={`？？？をコイン${fmtPrice(w.price)}枚で買う（買うと名前が分かる）`}
                disabled={(hud?.coins ?? 0) < w.price}
                onClick={() => onBuy(w.id)}
                className="shrink-0 rounded-full bg-[#ffd93b] px-3 py-2 text-[0.875rem] font-black tabular-nums text-[#5d4037] active:scale-[0.97] disabled:opacity-45"
              >
                {fmtCoins(w.price)}枚
              </button>
            ) : (
              <span className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  aria-label={trial ? `${w.name}を試し使いする` : `${w.name}を手に持つ`}
                  disabled={equipped}
                  onClick={() => onEquip(w.id)}
                  className={`rounded-full px-3 py-1.5 text-[0.84375rem] font-black active:scale-[0.97] disabled:opacity-60 ${equipped ? "bg-[#f57c00] text-white" : dark ? "bg-white/14 text-white" : "bg-white text-[#37474f]"}`}
                >
                  {equipped ? "手持ち中" : trial && !owned ? "試し使い" : "手に持つ"}
                </button>
                <button
                  type="button"
                  aria-label={`${w.name}を背負う`}
                  disabled={carried}
                  onClick={() => onEquip2(w.id)}
                  className={`rounded-full px-3 py-1.5 text-[0.84375rem] font-black active:scale-[0.97] disabled:opacity-60 ${carried ? "bg-[#6a1b9a] text-white" : dark ? "bg-white/10 text-white/85" : "bg-white/70 text-[#6a1b9a]"}`}
                >
                  {carried ? "背負い中" : "背負う"}
                </button>
              </span>
            )}
            {owned && !trial && (
              <button
                type="button"
                aria-label={`${w.name}を強化する（コイン${fmtCoins(upCost)}枚）`}
                disabled={(hud?.coins ?? 0) < upCost}
                onClick={() => onUpgrade(w.id)}
                className="shrink-0 rounded-2xl bg-[#6a1b9a] px-2.5 py-1.5 text-[0.8125rem] font-black tabular-nums text-white active:scale-[0.97] disabled:opacity-45"
              >
                強化 {fmtPrice(upCost)}枚
                <span className="block text-[0.71875rem] font-bold text-white/80">{weaponSpecNext(w, lv)}</span>
              </button>
            )}
          </div>
          {owned && !trial && (
            <BulkRow dark={dark} options={stackBulkOptions(
              `${w.name}の強化`, Math.max(2000, w.price * 0.5), 2.7, lv,
              hud?.purseLog ?? -Infinity,
              (count) => onUpgrade(w.id, count))} />
          )}
          </div>
        );
      })}
    </div>
  );
}

// ---- 地図の描画（ミニマップとMキー地図で共用） ----
// 地形は実シーンの矩形そのもの、色はその階のテーマ
// そのもの（空・遠景・地面の胴と象牙の上面・足場の
// 胴と上面・金の縁）。抽象化した線画にはしない。
// 縮小は縦横同率だけを使うので、形は地形と相似。
type MapTheme = HudState["mini"]["theme"];
type MapRect = { x: number; y: number; w: number; h: number; k: string };

function mapPaint(k: string, t: MapTheme): { body: string; top: string } {
  switch (k) {
    case "ground": return { body: t.ground, top: t.groundTop };
    case "platform": return { body: t.plat, top: t.platTop };
    case "brick": return { body: t.deep, top: t.trim };
    // 洞窟の岩: 天井の岩塊。真っ黒な壁色では下の分岐棚が
    // 地図で読めないので、石の茶灰で描き下端に明るい縁を
    // 付ける (2026-12-31 第十二スライス実画面判定)
    case "cave": return { body: "#5a4a38", top: "#8a7355" };
    case "cloud": return { body: "#dceef7", top: "#ffffff" };
    case "ice": return { body: "#a8d8ee", top: "#eaf9ff" };
    case "block": return { body: "#a8841c", top: "#e3c565" };
    case "seal": return { body: "#5d5344", top: "#9a8c74" };
    // 囲いの奥壁: 実画面と同じく内側を塗り、枠組み・
    // 空洞に見せない (2026-12-28)。deepでは真っ黒に
    // 読めたので、実画面の壁と同じ遠景色で塗る
    case "hall": return { body: t.far, top: t.far };
    case "mover": return { body: "#8e6cc8", top: "#d7c4f5" };
    case "spring": return { body: "#c62828", top: "#ffd54f" };
    case "goal": return { body: "#37474f", top: "#fff8e1" };
    default: return { body: t.plat, top: t.platTop };
  }
}

// 空のグラデーション＋遠景色の下部フェード＋星屑。
// 星屑の位置は階番号から決定的に作る（毎回同じ空）。
function MapSky({ id, t, x, y, w, h, seed, dotR }: {
  id: string; t: MapTheme; x: number; y: number;
  w: number; h: number; seed: number; dotR: number;
}) {
  const stars: { cx: number; cy: number; r: number; o: number }[] = [];
  let s = (seed * 2654435761) >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 46; i++)
    stars.push({
      cx: x + rnd() * w, cy: y + rnd() * h * 0.72,
      r: dotR * (0.6 + rnd() * 0.9), o: 0.25 + rnd() * 0.55,
    });
  return (
    <>
      <defs>
        <linearGradient id={`${id}Sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.skyTop} />
          <stop offset="1" stopColor={t.skyBot} />
        </linearGradient>
        <linearGradient id={`${id}Far`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.far} stopOpacity="0" />
          <stop offset="1" stopColor={t.far} stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id}Sky)`} />
      <rect x={x} y={y + h * 0.45} width={w} height={h * 0.55}
        fill={`url(#${id}Far)`} />
      {stars.map((st, i) => (
        <circle key={i} cx={st.cx} cy={st.cy} r={st.r}
          fill="#fff8e1" opacity={st.o} />
      ))}
    </>
  );
}

// 地形矩形: 胴＋上面の帯＋右側の陰。棘は三角の列。
// 描く順は奥壁→洞窟の岩→壁→地面→棚→動く棚・ばね・
// ゴール。岩塊や壁が後から描かれて分岐棚を塗り潰すと、
// 探索の分かれ道が地図で読めなくなるため
// (2026-12-31 第十二スライス)。
const MAP_DRAW_RANK: Record<string, number> = {
  hall: 0, cave: 1, brick: 2, ground: 3, seal: 4, block: 4,
  platform: 5, cloud: 5, ice: 5, mover: 6, spring: 6,
  spike: 6, goal: 7,
};
function MapTerrain({ rects, t }: { rects: MapRect[]; t: MapTheme }) {
  const ordered = rects
    .map((r, i) => [MAP_DRAW_RANK[r.k] ?? 5, i, r] as const)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map((e) => e[2]);
  return (
    <>
      {ordered.map((r, i) => {
        if (r.k === "spike") {
          const teeth: string[] = [];
          const step = 64;
          for (let tx = r.x; tx < r.x + r.w; tx += step)
            teeth.push(
              `${tx},${r.y + r.h} ${Math.min(tx + step / 2, r.x + r.w)},${r.y} ${Math.min(tx + step, r.x + r.w)},${r.y + r.h}`);
          return (
            <polygon key={i} points={teeth.join(" ")}
              fill="#e57373" stroke="#b71c1c" strokeWidth="6" />
          );
        }
        if (r.k === "goal") {
          // ゴール門: 光の柱・両側の石柱・市松帯・赤旗。
          // 実画面の門と同じ形を地図でも読めるようにする
          const cx = r.x + r.w / 2, base = r.y + r.h;
          const cells: string[] = [];
          for (let row = 0; row < 2; row++)
            for (let col = 0; col < 12; col++)
              if ((row + col) % 2 === 0)
                cells.push(`M${cx - 95 + col * 15.84} ${base - 196 + row * 18}h15.84v18h-15.84z`);
          return (
            <g key={i}>
              <rect x={cx - 36} y={r.y} width={72} height={r.h}
                fill="#ffd54f" opacity="0.28" />
              <rect x={cx - 95} y={base - 196} width={20} height={196}
                fill="#37474f" />
              <rect x={cx + 75} y={base - 196} width={20} height={196}
                fill="#37474f" />
              <rect x={cx - 95} y={base - 196} width={190} height={36}
                fill="#263238" />
              <path d={cells.join(" ")} fill="#fff8e1" />
              <polygon points={`${cx - 85},${base - 196} ${cx - 100},${base - 178} ${cx - 85},${base - 160}`}
                fill="#c62828" />
              <polygon points={`${cx + 85},${base - 196} ${cx + 100},${base - 178} ${cx + 85},${base - 160}`}
                fill="#c62828" />
            </g>
          );
        }
        if (r.k === "spring") {
          return (
            <g key={i}>
              <rect x={r.x} y={r.y + 8} width={r.w} height={10}
                fill="#c62828" />
              <rect x={r.x} y={r.y} width={r.w} height={8}
                fill="#ffd54f" />
            </g>
          );
        }
        const p = mapPaint(r.k, t);
        const topH = Math.min(30, Math.max(9, r.h * 0.3));
        return (
          <g key={i}>
            {/* thin shelves (h20) vanish at minimap scale;
                paint at least 34 world px thick, top edge
                true, so the branch road reads on the map
                (real-screen check 2026-12-25) */}
            <rect x={r.x} y={r.y + r.h - Math.max(r.h, 34)}
              width={r.w} height={Math.max(r.h, 34)} fill={p.body} />
            {/* 薄い棚にも上面の明るい帯を付ける: 胴だけでは
                暗い洞窟の中で分岐の道が線として読めない */}
            <rect x={r.x} y={r.y} width={r.w}
              height={r.h > 26 ? topH : Math.min(12, r.h)}
              fill={p.top} />
            {r.k === "cave" && (
              <rect x={r.x} y={r.y + r.h - 14} width={r.w}
                height={14} fill="#c9b18a" opacity="0.85" />
            )}
            {r.w > 150 && r.h > 90 && (
              <rect x={r.x + r.w - Math.min(20, r.w * 0.07)} y={r.y + topH}
                width={Math.min(20, r.w * 0.07)} height={r.h - topH}
                fill={t.deep} opacity="0.45" />
            )}
            {r.k === "brick" && (
              <rect x={r.x} y={r.y} width={r.w} height={Math.min(12, r.h)}
                fill={t.trim} opacity="0.9" />
            )}
          </g>
        );
      })}
    </>
  );
}

// 現在地: 金の二重輪＋橙の菱形＋名札。scaleは表示倍率
// の逆数側（全体図では大きく、詳細では小さく）。
function MapHere({ x, y, s, label }: {
  x: number; y: number; s: number; label?: boolean;
}) {
  const r = 92 * s;
  return (
    <g pointerEvents="none">
      <circle cx={x} cy={y} r={r * 1.55} fill="none"
        stroke="#e3c565" strokeWidth={13 * s} opacity="0.55" />
      <circle cx={x} cy={y} r={r} fill="#f57c00"
        stroke="#fff8e1" strokeWidth={20 * s} />
      <polygon
        points={`${x},${y - r * 0.52} ${x + r * 0.52},${y} ${x},${y + r * 0.52} ${x - r * 0.52},${y}`}
        fill="#fff3d6" />
      {label && (
        <g>
          <rect x={x - 215 * s} y={y - r * 2.9} width={430 * s}
            height={128 * s} rx={64 * s} fill="#0d1230" opacity="0.88"
            stroke="#c9a227" strokeWidth={8 * s} />
          <text x={x} y={y - r * 2.9 + 90 * s} textAnchor="middle"
            fontSize={88 * s} fontWeight="900" fill="#ffd98a">
            現在地
          </text>
        </g>
      )}
    </g>
  );
}

// 工房の印: 金の菱形＋名札。到達済みの工房だけに出し、
// 押すとその工房へ移動する（地図移動は工房のみ）。
function MapWorkshop({ x, y, s, onPick, name, label = true, labelBelow }: {
  x: number; y: number; s: number; name: string;
  onPick?: () => void; label?: boolean; labelBelow?: boolean;
}) {
  const r = 78 * s;
  return (
    <g role={onPick ? "button" : undefined}
      aria-label={onPick ? `${name}へ移動` : undefined}
      style={onPick ? { cursor: "pointer" } : undefined}
      onClick={onPick ? (e) => { e.stopPropagation(); onPick(); } : undefined}>
      <circle cx={x} cy={y} r={r * 2.1} fill="transparent" />
      <polygon
        points={`${x},${y - r} ${x + r * 0.78},${y} ${x},${y + r} ${x - r * 0.78},${y}`}
        fill="#e3c565" stroke="#7a5c10" strokeWidth={11 * s} />
      <circle cx={x} cy={y} r={r * 0.3} fill="#0d1230" />
      {label && (
        <>
          <rect x={x - 150 * s}
            y={labelBelow ? y + r + 36 * s : y - r - 150 * s}
            width={300 * s} height={118 * s} rx={59 * s}
            fill="#0d1230" opacity="0.88"
            stroke="#c9a227" strokeWidth={8 * s} />
          <text x={x}
            y={(labelBelow ? y + r + 36 * s : y - r - 150 * s) + 84 * s}
            textAnchor="middle" fontSize={82 * s} fontWeight="900"
            fill="#ffe9a8">
            工房
          </text>
        </>
      )}
    </g>
  );
}

// Terrain minimap: the current floor's real shape and
// colours, windowed around the fox so it follows movement
// and branches (upper shelves over the ground route) stay
// readable. The workshop marker sits at its true place;
// picking it moves the fox there. Unreached spots and
// unopened features never appear.
function MiniMap({ hud, tall, onSpot }: {
  hud: HudState | null; tall?: boolean;
  onSpot?: (kind: "workshop", floorId: number) => void;
}) {
  const mini = hud?.mini;
  const gid = useRef(`mm${Math.random().toString(36).slice(2, 8)}`).current;
  // the fox dot and window glide between HUD samples
  // (requestAnimationFrame interpolation) instead of
  // stepping at the HUD emit rate — the old map juddered
  const miniSmooth = useRef({ x: 0, y: 0, init: false });
  const [, setMiniTick] = useState(0);
  useEffect(() => {
    let raf = 0;
    const step = () => {
      const s = miniSmooth.current;
      if (mini) {
        if (!s.init) { s.x = mini.px; s.y = mini.py; s.init = true; }
        const dx = mini.px - s.x, dy = mini.py - s.y;
        if (Math.abs(dx) > 900 || Math.abs(dy) > 900) {
          s.x = mini.px; s.y = mini.py; // teleport: snap
        } else if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          s.x += dx * 0.22; s.y += dy * 0.22;
          setMiniTick((v) => v + 1);
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [mini]);
  if (!mini) return null;
  const spx = miniSmooth.current.init ? miniSmooth.current.x : mini.px;
  const spy = miniSmooth.current.init ? miniSmooth.current.y : mini.py;
  // uniform scale only: the window keeps the container's
  // aspect (3:2 at every width), so terrain is a true
  // similar reduction with no letterbox. The window is
  // wide (1680x1120 world px) so more of the floor reads
  // left-to-right at once (2026-12-27: the old 1600x1120
  // window in a 96x64 phone frame letterboxed the terrain
  // and the phone map was too small to read).
  const VW = tall ? 5200 : 1680;
  const VH = tall ? mini.height : 1120;
  const vx = Math.max(mini.left,
    Math.min(mini.left + mini.width - VW, spx - VW / 2));
  const vy = Math.max(mini.top,
    Math.min(mini.top + mini.height - VH, spy - VH / 2));
  const t = mini.theme;
  const spots = mini.spots.filter(
    (sp) => sp.floorId === mini.floorId && sp.reached);
  // 壁の向こうは見せない: 自分と地形の間に高い壁があれば隠す
  const walls = mini.terrain.filter((r) =>
    r.k === "brick" && r.h >= 300 && r.w <= 90);
  const occludedByWall = (r: MapRect) => {
    const rcx = r.x + r.w / 2;
    if (Math.abs(rcx - spx) < 120) return false;
    return walls.some((w) => {
      const wx = w.x + w.w / 2;
      const between = spx < wx ? rcx > wx + 60 : rcx < wx - 60;
      const covers = spy - 60 > w.y - 40 && spy - 60 < w.y + w.h;
      return between && covers && Math.abs(wx - spx) < 900;
    });
  };
  return (
    <svg viewBox={`${vx} ${vy} ${VW} ${VH}`}
      className={tall ? "mx-auto block h-44 max-w-full" : "h-full w-full"}
      style={{
        background: `linear-gradient(180deg, ${t.skyTop}, ${t.skyBot})`,
        ...(tall ? { aspectRatio: `${VW} / ${VH}` } : {}),
      }}
      preserveAspectRatio="xMidYMid meet" role="img"
      aria-label="ミニマップ。地形の形と現在地、工房">
      <MapSky id={gid} t={t} x={vx} y={vy} w={VW} h={VH}
        seed={mini.floorId} dotR={tall ? 13 : 7} />
      <MapTerrain t={t} rects={mini.terrain.filter(
        (r) => r.x + r.w > vx && r.x < vx + VW && !occludedByWall(r))} />
      {spots.map((sp) => (
        <MapWorkshop key={sp.kind} x={sp.x} y={sp.y - 120}
          s={tall ? 1.7 : 0.72} name={sp.label}
          onPick={onSpot ? () => onSpot(sp.kind, sp.floorId) : undefined} />
      ))}
      <MapHere x={spx} y={spy - 60} s={tall ? 1.5 : 0.62} />
    </svg>
  );
}

// 星屑の塔の地図: 現在の階がメイン。全体図は階の全幅を
// 枠内に収めた正確な縮小（背景色・地形色まで実物）、
// その下の詳細図は読みやすい倍率で横に辿れる。全体図
// の金の窓が詳細図の表示範囲で、全体図を押すと詳細図
// がその場所へ寄る。到達済みの階だけを選べ、未到達の
// 階と未開放の要素はどこにも出ない。地図からの
// 移動は工房の印だけ。
function floorLabel(id: number) {
  return id === 8 ? "頂上・星冠" : id === 7 ? "星屑の秘回廊" : `${id}階`;
}
const MAP_LEGEND: [string, string][] = [
  ["ground", "地面"], ["platform", "足場"], ["cloud", "雲"],
  ["ice", "氷"], ["brick", "壁"], ["cave", "洞窟の岩"],
  ["block", "宝箱の棚"],
  ["seal", "封印"], ["spike", "棘"], ["mover", "動く棚"],
  ["spring", "ばね"], ["goal", "ゴール"],
];
function CathedralMap({ hud, onSpot }: {
  hud: HudState | null;
  onSpot?: (kind: "workshop", floorId: number) => void;
}) {
  const floors = [...(hud?.mini.floors ?? [])].sort((a, b) => a.id - b.id);
  const [picked, setPicked] = useState<number | null>(null);
  const detailRef = useRef<HTMLDivElement | null>(null);
  const windowRef = useRef<SVGRectElement | null>(null);
  const gid = useRef(`cm${Math.random().toString(36).slice(2, 8)}`).current;
  const currentId = hud?.mini.floorId;
  const shown = floors.find((f) => f.id === picked)
    ?? floors.find((f) => f.id === currentId)
    ?? floors[0];
  const shownId = shown?.id;
  const isCurrent = !!shown && shown.id === currentId;
  // 詳細図の初期位置: 現在の階は狐の場所、別の階は工房
  useEffect(() => {
    const el = detailRef.current;
    if (!el || !shown) return;
    const targetX = isCurrent && hud
      ? hud.mini.px
      : (hud?.mini.spots.find(
          (sp) => sp.floorId === shown.id && sp.reached)?.x
        ?? shown.left + shown.width * 0.08);
    const frac = (targetX - shown.left) / shown.width;
    el.scrollLeft = Math.max(0,
      frac * el.scrollWidth - el.clientWidth / 2);
    syncWindow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownId]);
  if (!floors.length || !shown)
    return <p className="text-[0.9375rem] font-bold text-white/70">地図は塔に入ると描かれる</p>;
  const t: MapTheme = shown;
  const workshop = hud?.mini.spots.find(
    (sp) => sp.floorId === shown.id && sp.reached);
  const kinds = new Set(shown.terrain.map((r) => r.k));
  function syncWindow() {
    const el = detailRef.current, win = windowRef.current;
    if (!el || !win || !shown) return;
    const frac = el.scrollWidth > 0 ? el.clientWidth / el.scrollWidth : 1;
    const leftFrac = el.scrollWidth > 0 ? el.scrollLeft / el.scrollWidth : 0;
    win.setAttribute("x", String(shown.left + leftFrac * shown.width));
    win.setAttribute("width", String(Math.max(240, frac * shown.width)));
  }
  const jumpDetail = (e: React.MouseEvent<SVGSVGElement>) => {
    const el = detailRef.current;
    if (!el) return;
    const box = e.currentTarget.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
    el.scrollLeft = Math.max(0,
      frac * el.scrollWidth - el.clientWidth / 2);
    syncWindow();
  };
  return (
    <div className="grid gap-2.5">
      <div className="flex flex-wrap items-center gap-1.5"
        role="group" aria-label="地図に表示する階">
        {floors.map((f) => (
          <button key={f.id} type="button"
            aria-label={`${floorLabel(f.id)}の地図を表示`}
            aria-pressed={shown.id === f.id}
            className={`h-10 rounded-full px-3.5 text-[0.90625rem] font-black ${
              shown.id === f.id
                ? "bg-gradient-to-b from-[#f2dd9a] to-[#c9a227] text-[#3d2f08] ring-1 ring-[#ffe9a8]"
                : "bg-white/10 text-white ring-1 ring-[#c9a227]/60 active:bg-white/20"
            }`}
            onClick={() => setPicked(f.id === currentId ? null : f.id)}>
            {floorLabel(f.id)}
            {f.id === currentId && (
              <span className="ml-1.5 rounded-full bg-[#f57c00] px-1.5 py-0.5 text-[0.6875rem] text-white">
                現在地
              </span>
            )}
          </button>
        ))}
        {picked !== null && picked !== currentId && (
          <button type="button"
            aria-label="いまいる階の地図に戻す"
            className="h-10 rounded-full bg-[#f57c00] px-3.5 text-[0.90625rem] font-black text-white active:brightness-110"
            onClick={() => setPicked(null)}>
            いまいる階に戻す
          </button>
        )}
      </div>
      <figure className="cg-map-frame relative overflow-hidden bg-[#0a0f28] p-2">
        <span aria-hidden className="pointer-events-none absolute left-1.5 top-1.5 z-10 h-2 w-2 rotate-45 bg-[#e3c565]" />
        <span aria-hidden className="pointer-events-none absolute right-1.5 top-1.5 z-10 h-2 w-2 rotate-45 bg-[#e3c565]" />
        <span aria-hidden className="pointer-events-none absolute bottom-1.5 left-1.5 z-10 h-2 w-2 rotate-45 bg-[#e3c565]" />
        <span aria-hidden className="pointer-events-none absolute bottom-1.5 right-1.5 z-10 h-2 w-2 rotate-45 bg-[#e3c565]" />
        <div className="flex items-baseline justify-between px-1 pb-1.5">
          <span className="font-display text-[1.0625rem] font-black tracking-wide text-[#f2dd9a]">
            {floorLabel(shown.id)}・全体図
          </span>
          <span className="text-[0.78125rem] font-bold text-white/60">
            全体図を押すと詳細図が寄る
          </span>
        </div>
        <svg viewBox={`${shown.left} ${shown.top} ${shown.width} ${shown.height}`}
          className="block w-full cursor-pointer rounded-md ring-1 ring-[#c9a227]/50"
          style={{
            aspectRatio: `${shown.width} / ${shown.height}`,
            background: `linear-gradient(180deg, ${t.skyTop}, ${t.skyBot})`,
          }}
          preserveAspectRatio="xMidYMid meet" role="img"
          aria-label={`${floorLabel(shown.id)}の全体図。地形と背景色を変えずに縮小した同じ形`}
          onClick={jumpDetail}>
          <MapSky id={`${gid}o`} t={t} x={shown.left} y={shown.top}
            w={shown.width} h={shown.height} seed={shown.id} dotR={26} />
          <MapTerrain rects={shown.terrain} t={t} />
          {workshop && (
            <MapWorkshop x={workshop.x} y={workshop.y - 260} s={4.2}
              name={workshop.label} label={false} />
          )}
          {isCurrent && hud && (
            <MapHere x={hud.mini.px} y={hud.mini.py - 120} s={3.6} />
          )}
          <rect ref={windowRef} x={shown.left} y={shown.top + 30}
            width={shown.width * 0.1} height={shown.height - 60}
            fill="rgba(227,197,101,0.10)" stroke="#e3c565"
            strokeWidth="34" rx="60" pointerEvents="none" />
        </svg>
        <div ref={detailRef} onScroll={syncWindow}
          className="mt-2 overflow-x-auto rounded-md ring-1 ring-[#c9a227]/50">
          <svg viewBox={`${shown.left} ${shown.top} ${shown.width} ${shown.height}`}
            className="block" style={{
              height: "16rem",
              width: `max(100%, calc(16rem * ${shown.width} / ${shown.height}))`,
              background: `linear-gradient(180deg, ${t.skyTop}, ${t.skyBot})`,
            }}
            preserveAspectRatio="xMidYMid meet" role="img"
            aria-label={`${floorLabel(shown.id)}の詳細図。地形と背景色を変えずに描いた地図`}>
            <MapSky id={`${gid}d`} t={t} x={shown.left} y={shown.top}
              w={shown.width} h={shown.height} seed={shown.id} dotR={8} />
            <MapTerrain rects={shown.terrain} t={t} />
            {workshop && (
              <MapWorkshop x={workshop.x} y={workshop.y - 150} s={1.15}
                name={workshop.label}
                label={!(isCurrent && hud &&
                  Math.abs(hud.mini.px - workshop.x) < 760)}
                onPick={onSpot
                  ? () => onSpot("workshop", shown.id) : undefined} />
            )}
            {isCurrent && hud && (
              <MapHere x={hud.mini.px} y={hud.mini.py - 70} s={1.05} label />
            )}
          </svg>
        </div>
        <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-2">
          <span className="font-display text-[1rem] font-black text-[#e8ddc4]">
            {floorLabel(shown.id)}
          </span>
          {isCurrent && (
            <span className="rounded-full bg-[#f57c00] px-2 py-0.5 text-[0.75rem] font-black text-white">
              現在地
            </span>
          )}
          <span className="ml-auto flex flex-wrap gap-x-2.5 gap-y-0.5 text-[0.75rem] font-bold text-white/65">
            {MAP_LEGEND.filter(([k]) => kinds.has(k)).map(([k, label]) => (
              <span key={k} className="inline-flex items-center gap-1">
                <span aria-hidden className="inline-block h-2.5 w-3.5 rounded-[3px] ring-1 ring-white/30"
                  style={{ background: k === "spike" ? "#e57373" : mapPaint(k, t).top }} />
                {label}
              </span>
            ))}
          </span>
        </figcaption>
      </figure>
      {hud?.duelFound && (
        <p className="px-1 text-[0.84375rem] font-bold text-white/60">
          決闘場は地下。1階の集いの広間と3階の左端から入れる
        </p>
      )}
    </div>
  );
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef<Game | null>(null);
  const hudRootRef = useRef<HTMLDivElement | null>(null);
  // report the HUD column's measured bottom edge to the
  // game so canvas banners (competition start, district
  // names) sit below the technique chips and locker
  // instead of underneath them at any width or progress
  useEffect(() => {
    const el = hudRootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const bottom = el.getBoundingClientRect().bottom;
      if (bottom > 0 && gameRef.current)
        gameRef.current.hudBottomPx = bottom;
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);
  // the online sync, reachable from the game's shot/hit
  // callback so a fired bullet flushes to the server at
  // once instead of waiting for the next heartbeat
  const syncOnlineRef = useRef<(() => Promise<void>) | null>(null);
  const saveTimer = useRef<number | null>(null);
  const pendingSave = useRef<SaveData | null>(null);
  const pendingSince = useRef(0); // when the queued save first queued
  // cg-round64: 鏡像を採用したら、起動後にサーバーへ送り直す
  const mirrorPushRef = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const [started, setStarted] = useState(false);
  const [hasSave, setHasSave] = useState(false);
  const [hud, setHud] = useState<HudState | null>(null);
  // cg-resize77: width classes the HUD chrome reads must
  // follow a window resize even while a panel is open or
  // the fox stands still (no HUD emit re-renders then, so
  // a bare window.innerWidth read stayed stale across the
  // breakpoint). matchMedia fires only on crossing.
  const [narrow640, setNarrow640] = useState(() =>
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(max-width: 639px)").matches);
  const [under1024, setUnder1024] = useState(() =>
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(max-width: 1023px)").matches);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const q640 = window.matchMedia("(max-width: 639px)");
    const q1024 = window.matchMedia("(max-width: 1023px)");
    const on640 = () => setNarrow640(q640.matches);
    const on1024 = () => setUnder1024(q1024.matches);
    on640(); on1024();
    q640.addEventListener("change", on640);
    q1024.addEventListener("change", on1024);
    return () => {
      q640.removeEventListener("change", on640);
      q1024.removeEventListener("change", on1024);
    };
  }, []);
  const [toast, setToast] = useState<string | null>(null);
  const [offline, setOffline] = useState<number | null>(null);
  const [offlineLog, setOfflineLog] = useState(-1);
  void offlineLog; // cg-no-earn-display: amount not shown, total only
  const [help, setHelp] = useState(false);
  const [muted, setMuted] = useState(false);
  // device mode: mobile = big touch keys, pc = keyboard
  // (touch keys hidden), auto = coarse pointer decides
  const [deviceMode, setDeviceMode] = useState<"auto" | "mobile" | "pc">(
    () => {
      try {
        const v = window.localStorage.getItem("cg-device-mode");
        return v === "mobile" || v === "pc" ? v : "auto";
      } catch { return "auto"; }
    });
  const isMobileKeys = deviceMode === "mobile" ||
    (deviceMode === "auto" && typeof window !== "undefined" &&
      window.matchMedia?.("(pointer: coarse)").matches);
  const pickDeviceMode = (m: "auto" | "mobile" | "pc") => {
    setDeviceMode(m);
    try { window.localStorage.setItem("cg-device-mode", m); } catch { /* ignore */ }
  };
  const [paused, setPaused] = useState(false);
  // cg-390hud-1227: on a narrow screen the info column
  // (place, efficiency, technique switches) starts folded
  // behind a one-line entry so it never covers the fox or
  // the workshop tags in a climb; arena / course / practice
  // keep it open (hp and the timer live there), and at sm+
  // it is always shown exactly as before
  const [hudInfoOpen, setHudInfoOpen] = useState(false);
  const toastTimer = useRef<number | null>(null);
  // autosave is the norm; the pause screen also offers a manual
  // save and a full delete, with the last outcome shown beside them
  const [saveStatus, setSaveStatus] = useState<
    | { kind: "idle" }
    | { kind: "saving" }
    | { kind: "saved"; at: number }
    | { kind: "error"; message: string }
  >({ kind: "idle" });
  const [settings, setSettings] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackState, setFeedbackState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [feedbackReason, setFeedbackReason] = useState("");
  const [settingsFrom, setSettingsFrom] = useState<"hud" | "pause" | "title">("hud");
  const [measurementOn, setMeasurementOn] = useState(false);
  const [measurementReport, setMeasurementReport] =
    useState<MeasurementReport | null>(null);
  const [measurementCopied, setMeasurementCopied] = useState(false);
  const measurementTextRef = useRef<HTMLTextAreaElement | null>(null);
  const [autoRunning, setAutoRunning] = useState(false);
  const [autoProgress, setAutoProgress] =
    useState<AutoMeasureProgress | null>(null);
  const [autoResult, setAutoResult] =
    useState<AutoMeasureResult | null>(null);
  const [autoCopied, setAutoCopied] = useState(false);
  const autoCancelRef = useRef(false);
  const settingsOpenRef = useRef(false);
  const autoTextRef = useRef<HTMLTextAreaElement | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRebirth, setConfirmRebirth] = useState(false);
  // bulk-buy selection awaiting its confirm step, so a
  // stray tap never spends the whole purse at once
  const [bulkConfirm, setBulkConfirm] = useState<
    { kind: string; ref: string; count: number; total: number; next: number;
      totalLog: number; nextLog: number } | null
  >(null);
  const [rebirthFocus, setRebirthFocus] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletedNotice, setDeletedNotice] = useState(false);
  // three save slots (the pre-slot save is slot 1); the
  // account — name, rating, wallet — is shared by all slots
  const slotRef = useRef<number>(
    (() => {
      try {
        const v = Number(window.localStorage.getItem("cg-save-slot"));
        return v >= 1 && v <= 3 ? v : 1;
      } catch { return 1; }
    })(),
  );
  const [saveSlot, setSaveSlot] = useState(slotRef.current);
  // share version: the same game opened where no server
  // answers (a file shared through LINE and the like).
  // Detected when the first save load cannot reach the
  // server; from then on saves live in this browser only
  // and every online feature stands down quietly instead
  // of erroring. The server version is untouched.
  const [shareMode, setShareMode] = useState(false);
  const shareModeRef = useRef(false);
  // the public server on a free plan sleeps when nobody is
  // playing and takes about a minute to wake; while the first
  // save load waits for it, the title says so instead of
  // dropping into the share version
  const [wakingServer, setWakingServer] = useState(false);
  // cg-whitescreen-1224: startup itself threw (a save shape
  // or device quirk the loader did not survive). The title
  // still shows with a playable entry on a fresh tower,
  // and save writes stay blocked so neither the server
  // save nor the local mirror is overwritten by the
  // fallback life — progress is preserved for next boot.
  const [bootError, setBootError] = useState(false);
  const saveWriteBlockedRef = useRef(false);
  const [slotList, setSlotList] = useState<
    { slot: number; exists: boolean; updatedAt: number | null;
      coins: number; coinExp: number; rebirths: number; cleared: number; crown: boolean;
      recordGen: number }[]
  >([]);
  const [slotConfirm, setSlotConfirm] = useState<
    { slot: number; kind: "new" | "delete" } | null
  >(null);
  // save-transfer codes (see savecode.ts): export the
  // current slot as a copyable code, import a code into
  // any of the three slots after an overwrite confirm.
  // The code never carries account identity.
  const [transferOpen, setTransferOpen] = useState(false);
  const [exportCode, setExportCode] = useState("");
  const [exportSummary, setExportSummary] = useState("");
  const [exportBusy, setExportBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [importText, setImportText] = useState("");
  const [importDest, setImportDest] = useState(() => slotRef.current);
  const [importError, setImportError] = useState("");
  const [importPending, setImportPending] = useState<DecodedTransfer | null>(null);
  // コードの内容が使用中スロットのセーブと実質同じか
  // （同じコードの再読み込み判定。最終判定はサーバー）
  const [importSameAsCurrent, setImportSameAsCurrent] = useState(false);
  const [importBusy, setImportBusy] = useState(false);
  const importingRef = useRef(false);
  const exportCodeRefs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const slotsSeqRef = useRef(0);
  const refreshSlots = useCallback(async () => {
    // cg-round56: 時間切れ・順序ガードがなく、遅れた古い
    // 一覧が削除・切替後の表示を上書きし得た
    const seq = ++slotsSeqRef.current;
    if (shareModeRef.current) {
      // share version: the slot list is read from this
      // browser's own save mirrors
      setSlotList([1, 2, 3].map((slot) => {
        try {
          const raw = window.localStorage.getItem(`cg-save-local-${slot}`);
          if (!raw)
            return { slot, exists: false, updatedAt: null,
              coins: 0, coinExp: 0, rebirths: 0, cleared: 0, crown: false,
              recordGen: 0 };
          const sv = normalizeSave(JSON.parse(raw) as unknown);
          return { slot, exists: true, updatedAt: sv.savedAt ?? null,
            coins: sv.coins, coinExp: sv.coinExp ?? 0, rebirths: sv.rebirths,
            cleared: sv.cleared.length, crown: sv.crown,
            recordGen: sv.recordGen ?? 0 };
        } catch {
          return { slot, exists: false, updatedAt: null,
            coins: 0, coinExp: 0, rebirths: 0, cleared: 0, crown: false,
            recordGen: 0 };
        }
      }));
      return;
    }
    try {
      const res = await netTimeout(
        api.listSaves({ ownerSecret: secretRef.current }), 8000);
      if (slotsSeqRef.current === seq) setSlotList(res.slots);
    } catch { /* slot list retries on next open */ }
  }, []);
  // every save write currently on its way to storage, not just the
  // latest: overlapping writes (periodic + change + hide) can land
  // in any order, so deletion waits for all of them
  const saveInFlight = useRef(new Set<Promise<unknown>>());
  // bumped when the save is deleted: any autosave queued or flushed
  // for the old life carries the old generation and is dropped, so
  // nothing can resurrect the deleted save (and its prices)
  const saveGen = useRef(0);
  // true only while a deletion is running: no new write may start
  // in that window (a hide-flush then would carry the old life
  // past the delete and resurrect it on the next load)
  const deletingRef = useRef(false);
  // slot switch in flight: claimed synchronously before the
  // first await, so a double tap on two slots cannot run
  // two switches interleaved and mix the saves (round48)
  const slotSwitchingRef = useRef(false);
  const startedRef = useRef(false);
  const submitClearRef = useRef<
    (courseId: number, time: number, rec: number[][]) => void
  >(() => undefined);
  const startRef = useRef<() => void>(() => undefined);
  // the game asks for panels / greeting bubbles through these
  // refs, so the callbacks handed to it at creation always reach
  // the latest panel logic
  const panelActionRef = useRef<
    (kind: "shop" | "trade" | "wardrobe" | "arena" | "race" | "play" | "gamble" | "guide") => void
  >(() => undefined);
  const emoteActionRef = useRef<(text: string) => void>(() => undefined);

  // one writer for every autosave path (change, periodic, hide,
  // pause, manual): generation-guarded so a deleted life can never
  // be resurrected by a save that was already on its way
  const lastStatusAt = useRef(0);
  // writes are serialized and snapshotted at enqueue time:
  // overlapping autosaves can no longer land out of order
  // on the server and roll the save (or the account name
  // inside it) back to an older state
  const writeChain = useRef<Promise<unknown>>(Promise.resolve());
  const writeSave = useCallback((save: SaveData, quiet = false) => {
    if (deletingRef.current || saveWriteBlockedRef.current)
      return Promise.resolve();
    const gen = saveGen.current;
    const slot = slotRef.current;
    save.savedAt = Date.now();
    // 世代記録: 保存のたびに進め、引き継ぎコードの
    // 後戻り判定（transfer-judge.ts）に使う
    save.recordGen = (save.recordGen ?? 0) + 1;
    const data = JSON.stringify(save);
    try {
      window.localStorage.setItem(`cg-save-local-${slot}`, data);
    } catch { /* local mirror is a fallback only */ }
    // autosaves stay quiet: repainting the whole HUD for every
    // "saving…/saved" flicker is exactly the kind of churn that
    // makes a weak device stutter; the timestamp refreshes at
    // most every ten seconds, manual saves always report
    if (!quiet) setSaveStatus({ kind: "saving" });
    const run = async () => {
      if (gen !== saveGen.current) return;
      if (shareModeRef.current) {
        // share version: the local mirror written above
        // IS the save — this browser, this device only
        setHasSave(true);
        if (!quiet || Date.now() - lastStatusAt.current > 10000) {
          lastStatusAt.current = Date.now();
          setSaveStatus({ kind: "saved", at: Date.now() });
        }
        return;
      }
      try {
        // cg-round56: 保存が固まると直列チェーン全体が止まり
        // 以後の自動保存・削除・切替まで固まった
        await netTimeout(
          api.saveSave({ data, slot, ownerSecret: secretRef.current }),
          20000);
        if (gen !== saveGen.current) return;
        setHasSave(true);
        if (!quiet || Date.now() - lastStatusAt.current > 10000) {
          lastStatusAt.current = Date.now();
          setSaveStatus({ kind: "saved", at: Date.now() });
        }
      } catch {
        if (gen !== saveGen.current) return;
        setSaveStatus({
          kind: "error",
          message: "自動保存に失敗した。ポーズ画面から保存し直して",
        });
      }
    };
    const p = writeChain.current.then(run, run);
    writeChain.current = p.catch(() => undefined);
    saveInFlight.current.add(p);
    void p.finally(() => saveInFlight.current.delete(p));
    return p;
  }, []);

  // autosave on change: coins, purchases, settings — anything the
  // game marks dirty lands in storage within a second. The debounce
  // has a ceiling: shadow-fox income marks the save dirty twice a
  // second forever, and without a max wait the write (and its
  // savedAt, which offline earnings are measured from) would be
  // postponed indefinitely.
  const mirrorAt = useRef(0);
  const persist = useCallback((save: SaveData, soft = false) => {
    if (deletingRef.current) return;
    // cg-round64: 送信待ちの間も端末の鏡像を少しずつ新しく
    // しておく。再読込・強制終了が送信より先でも、次回
    // 読み込みで鏡像の新しさを見て巻き戻さない。影狐の
    // 稼ぎで毎秒2回呼ばれるため間引く
    if (!saveWriteBlockedRef.current &&
        (!soft || Date.now() - mirrorAt.current > 1500)) {
      mirrorAt.current = Date.now();
      try {
        window.localStorage.setItem(
          `cg-save-local-${slotRef.current}`,
          JSON.stringify({ ...save, savedAt: Date.now() }));
      } catch { /* mirror is a fallback only */ }
    }
    const gen = saveGen.current;
    if (!pendingSave.current) pendingSince.current = Date.now();
    pendingSave.current = save;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    const wait = Math.max(
      0,
      Math.min(800, pendingSince.current + 3000 - Date.now()),
    );
    saveTimer.current = window.setTimeout(() => {
      if (gen !== saveGen.current) return; // deleted since queueing
      const s = pendingSave.current;
      if (!s) return;
      pendingSave.current = null;
      void writeSave(s, true);
    }, wait);
  }, [writeSave]);

  // autosave a full snapshot right now (periodic / pause / hide)
  const snapshotAutosave = useCallback(() => {
    const game = gameRef.current;
    if (!game || !startedRef.current || deletingRef.current) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    pendingSave.current = null;
    void writeSave(game.snapshotSave(), true);
  }, [writeSave]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let save = defaultSave();
      try {
        // A sleeping free-plan server answers 502/503/504 (or a
        // loading page) for up to about a minute while it wakes.
        // Retry only that shape of failure, so the public server
        // version never mistakes its own wake-up for the share
        // version; a shared file fails at once and still drops
        // straight into share mode below.
        let res: Awaited<ReturnType<typeof api.loadSave>> | null = null;
        let lastError: unknown = null;
        const wakeDeadline = Date.now() + 110_000;
        // cg-whitescreen-1224: a hung answer (waking server
        // holding the connection, a filtering proxy) never
        // reached the retry below and the title sat on
        // 読み込み中 forever. Each attempt gets a
        // loadSaveTimeout; a timeout retries like a 503
        // until the wake deadline, then the local-mirror
        // fallback below takes over — the title always
        // arrives with a playable entry.
        const loadSaveTimeout = 20_000;
        for (;;) {
          try {
            res = await Promise.race([
              api.loadSave({
                slot: slotRef.current,
                ownerSecret: secretRef.current,
              }),
              new Promise<never>((_, reject) =>
                window.setTimeout(
                  () => reject(Object.assign(
                    new Error("save load timed out"),
                    { status: 503 })),
                  loadSaveTimeout)),
            ]);
            break;
          } catch (e) {
            lastError = e;
            const status =
              e && typeof e === "object" && "status" in e
                ? Number((e as { status: unknown }).status)
                : 0;
            if (
              cancelled ||
              ![502, 503, 504].includes(status) ||
              Date.now() > wakeDeadline
            )
              break;
            if (!cancelled) setWakingServer(true);
            await new Promise((r) => window.setTimeout(r, 4000));
          }
        }
        if (!cancelled) setWakingServer(false);
        if (!res) throw lastError ?? new Error("save load failed");
        if (res.data) {
          save = normalizeSave(JSON.parse(res.data) as unknown);
          // cg-round64: 閉じる直前の購入・設定・転生・祭壇は
          // 鏡像へは書かれてもサーバー送信が再読込で死ぬ
          // ことがある。鏡像が新しければ鏡像を採用し、
          // 離席の稼ぎは鏡像の時刻・率で一度だけ精算する
          // （Game側の離席精算）。サーバー側の精算表示は
          // 二重に出さない
          let mirrorUsed = false;
          // cg-round65: 表示も実際に足した分と一致させる。
          // 鏡像採用時はサーバー全額ではなく鏡像保存以降の
          // 精算分だけを表示する
          let shownOffline = res.offlineAmount;
          let shownOfflineLog = res.offlineLog10;
          try {
            const raw = window.localStorage.getItem(
              `cg-save-local-${slotRef.current}`);
            if (raw) {
              const mirror = normalizeSave(JSON.parse(raw) as unknown);
              if (mirrorIsNewer(mirror.savedAt, mirror.recordGen ?? 0,
                  res.savedAt, res.recordGen)) {
                save = mirror;
                mirrorUsed = true;
                // cg-round65: サーバーの offlineAmount は古い
                // サーバー保存から今までの全額で、鏡像保存
                // までの分は鏡像へ既に入っている。鏡像の
                // savedAt 以降だけを一度だけ精算する
                const settled = applyMirrorOffline(save, Date.now());
                shownOffline = settled.amount;
                shownOfflineLog = settled.amountLog;
              }
            }
          } catch { /* broken mirror: server copy stands */ }
          if (mirrorUsed) mirrorPushRef.current = true;
          if (!cancelled) {
            setHasSave(true);
            if (res.updatedAt)
              setSaveStatus({ kind: "saved", at: res.updatedAt });
            // offline shadow-fox earnings actually credited
            if (shownOffline > 0)
              window.setTimeout(() => {
                if (!cancelled) {
                  setOffline(shownOffline);
                  setOfflineLog(shownOfflineLog);
                }
              }, 700);
          }
        } else {
          // cg-round67: サーバーにまだ保存がない新規セーブでも、
          // 閉じる直前の賭け金・購入は鏡像へ書かれている。
          // 鏡像を無視すると賭け金が巻き戻り、保留配当と
          // 合わせて二重に得をする。鏡像が唯一の写しなら採用
          try {
            const raw = window.localStorage.getItem(
              `cg-save-local-${slotRef.current}`);
            if (raw) {
              const mirror = normalizeSave(JSON.parse(raw) as unknown);
              if (mirror.savedAt > 0) {
                save = mirror;
                const settled = applyMirrorOffline(save, Date.now());
                mirrorPushRef.current = true;
                if (!cancelled) {
                  setHasSave(true);
                  if (settled.amount > 0)
                    window.setTimeout(() => {
                      if (!cancelled) {
                        setOffline(settled.amount);
                        setOfflineLog(settled.amountLog);
                      }
                    }, 700);
                }
              }
            }
          } catch { /* broken mirror: fresh save stands */ }
        }
      } catch {
        // server unreachable: this is the share version —
        // fall back to this slot's local mirror and stand
        // every online feature down
        shareModeRef.current = true;
        if (!cancelled) setShareMode(true);
        try {
          const local = window.localStorage.getItem(
            `cg-save-local-${slotRef.current}`,
          );
          if (local) {
            save = normalizeSave(JSON.parse(local) as unknown);
            if (!cancelled) setHasSave(true);
          }
        } catch { /* start fresh */ }
      }
      void refreshSlots();
      if (cancelled || !canvasRef.current) return;
      // The account name also lives in the save document,
      // but the account itself is the authority: a restored
      // local account keeps its (newer) name and rewrites
      // the save's copy, so an old save can never roll a
      // rename back. Only a brand-new account (local storage
      // cleared) adopts the save document's name.
      const account = accountRef.current as AccountState;
      if (save.playerName && !account.restoredFromLocal) {
        account.name = save.playerName.slice(0, 12);
        account.nameAt = Date.now();
        writeAccountLocal(account);
        setPlayerName(account.name);
      }
      save.playerName = account.name;
      // the account's glide switch likewise wins over the
      // save copy once the account has been restored
      if (account.restoredFromLocal) save.glideAuto = account.glideAuto;
      setMuted(save.muted);
      const gameCallbacks: ConstructorParameters<typeof Game>[2] = {
        onHud: (h) => setHud(h),
        onToast: (msg) => {
          setToast(msg);
          if (toastTimer.current) window.clearTimeout(toastTimer.current);
          toastTimer.current = window.setTimeout(() => setToast(null), 3200);
        },
        onSave: persist,
        onOffline: (amount, amountLog10) => {
          setOffline(amount);
          setOfflineLog(amountLog10 ?? -1);
        },
        onCourseClear: (courseId, time, rec) =>
          submitClearRef.current(courseId, time, rec),
        onOpenPanel: (kind) => panelActionRef.current(kind),
        onEmote: (text) => emoteActionRef.current(text),
        onOpenEmoteWheel: () => setEmoteWheel(true),
        onPvpOutbox: () => void syncOnlineRef.current?.(),
        onOpenRebirth: () => {
          gameRef.current?.setPaused(true);
          setConfirmDelete(false);
          setConfirmRebirth(false);
          setPaused(true);
          setRebirthFocus(true);
        },
      };
      // cg-whitescreen-1224 startupFallback: construction
      // or first frames throwing must never leave a white
      // or stuck title. Fall back to a fresh tower with
      // save writes blocked (server save and local mirror
      // keep the real progress untouched) and say so on
      // the title; the entry stays playable.
      try {
        const game = new Game(
          canvasRef.current as HTMLCanvasElement, save, gameCallbacks);
        gameRef.current = game;
        game.setStarted(false);
        game.start();
      } catch (e) {
        console.error("startup failed, fallback tower", e);
        saveWriteBlockedRef.current = true;
        shareModeRef.current = true;
        if (!cancelled) {
          setShareMode(true);
          setBootError(true);
        }
        try {
          const game = new Game(
            canvasRef.current as HTMLCanvasElement,
            defaultSave(), gameCallbacks);
          gameRef.current = game;
          game.setStarted(false);
          game.start();
        } catch (e2) {
          console.error("fallback tower failed too", e2);
        }
      }
      if (!cancelled) setLoaded(true);
      if (mirrorPushRef.current && gameRef.current &&
          !saveWriteBlockedRef.current) {
        mirrorPushRef.current = false;
        void writeSave(gameRef.current.snapshotSave(), true);
      }
    })().catch((e) => {
      // last-resort guard: nothing in startup may leave
      // the title stuck on 読み込み中 or blank
      console.error("startup path failed", e);
      saveWriteBlockedRef.current = true;
      if (!cancelled) {
        setBootError(true);
        setWakingServer(false);
        setLoaded(true);
      }
    });
    const onHide = () => {
      if (deletingRef.current) return; // never flush the old life mid-delete
      if (document.visibilityState === "visible" && pendingSave.current === null && !startedRef.current)
        return;
      // closing or backgrounding the game autosaves a full
      // snapshot, so nothing since the last change is lost;
      // tracked like any other save, so a delete right after
      // returning waits for this flush instead of racing it
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      pendingSave.current = null;
      const game = gameRef.current;
      if (game && startedRef.current) void writeSave(game.snapshotSave(), true);
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onHide);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onHide);
      gameRef.current?.destroy();
      gameRef.current = null;
    };
  }, [persist, writeSave, refreshSlots]);

  // shadow-fox income is settled on the server every few
  // seconds: it integrates the rate over real elapsed time and
  // writes the coins into the stored save, so this device only
  // interpolates the purse display and never autosaves the drip
  const ghostPollInFlight = useRef(false);
  const pollGhosts = useCallback(async (away: boolean) => {
    const game = gameRef.current;
    if (!game || deletingRef.current || ghostPollInFlight.current) return;
    if (shareModeRef.current) {
      game.settleGhostsLocally();
      return;
    }
    const req = game.ghostSyncRequest();
    if (!req) return;
    ghostPollInFlight.current = true;
    const pollSlot = slotRef.current;
    try {
      // cg-round56: 時間切れがなく固まると精算が二度と
      // 走らなかった。切替後の応答は別スロットへ入れない
      const res = await netTimeout(api.accrueGhosts({
          ...req, away, slot: pollSlot,
          ownerSecret: secretRef.current,
        }), 10000);
      if (slotRef.current !== pollSlot || deletingRef.current) return;
      game.applyGhostAccrual(res.added, res.applied, res.addedLog10);
    } catch {
      // settlement retries on the next poll; the display drip
      // keeps counting at the written rate meanwhile
    } finally {
      ghostPollInFlight.current = false;
    }
  }, []);
  useEffect(() => {
    if (!loaded) return;
    const t = window.setInterval(() => {
      if (!raceOpenRef.current) void pollGhosts(false);
    }, 5000);
    let hiddenAt = 0;
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
      } else if (hiddenAt && Date.now() - hiddenAt > 10000) {
        hiddenAt = 0;
        void pollGhosts(true); // away time pays the offline rate
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [loaded, pollGhosts]);

  // ---------- online play ----------
  // Realtime presence (other foxes in the same tower), rankings,
  // rival-ghost races and chat, all through the server actions.
  // The account is per-device (public id + secret + name +
  // settings, see readAccountLocal), so two people opening
  // this tower are two players even though the save slot is
  // shared, and re-entering restores the same account.
  // Everything degrades quietly: if the network fails the
  // game plays on offline and the status dot says so.
  const accountRef = useRef<AccountState | null>(null);
  if (!accountRef.current) accountRef.current = readAccountLocal();
  const [playerId, setPlayerId] = useState<string>(accountRef.current.id);
  // the secret token never leaves this device except to the
  // server, which stores only its hash; the public playerId
  // above is what rankings and presence show everyone
  const secretRef = useRef<string>(accountRef.current.secret);
  const playerIdRef = useRef(playerId);
  playerIdRef.current = playerId;
  const [playerName, setPlayerName] = useState<string>(
    accountRef.current.name,
  );
  const [onlineEnabled, setOnlineEnabled] = useState<boolean>(
    accountRef.current.online,
  );
  // what the server holds for this account (rating record,
  // wallet), refreshed by every accountSync
  const [accountInfo, setAccountInfo] = useState<{
    rating: number;
    ratedWins: number;
    ratedLosses: number;
    wallet: number;
    createdAt: number;
  } | null>(() => ({
    rating: (accountRef.current as AccountState).rating,
    ratedWins: (accountRef.current as AccountState).ratedWins,
    ratedLosses: (accountRef.current as AccountState).ratedLosses,
    wallet: 0,
    createdAt: 0,
  }));
  // Googleアカウント連携 (public server only): null until
  // /auth/status answers; the Muse build has no such route
  // and the panel simply never appears there
  const [googleAuth, setGoogleAuth] = useState<{
    configured: boolean;
    loggedIn: boolean;
    playerId: string;
    name: string;
    email: string;
  } | null>(null);
  // the held credential was revoked (logout elsewhere) and
  // no device fox is parked: playing on would save into
  // slots the account never reads, so start waits for a
  // fresh Google login instead
  const [googleReloginNeeded, setGoogleReloginNeeded] = useState(false);
  const [onlinePanel, setOnlinePanel] = useState(false);
  const [mapPanel, setMapPanel] = useState(false);
  // 集いの広間 panels opened by walking up to a stall / board
  const [lobbyPanel, setLobbyPanel] = useState<"shop" | "trade" | null>(null);
  // 星屑グランプリ: the hall's 8-racer drift race, a side
  // diversion off the gathering hall's display kart
  const [raceOpen, setRaceOpen] = useState(false);
  const racePausedRef = useRef(false);
  const raceOpenRef = useRef(false);
  // 遊び広場: seven coin-play games beside the race
  const [playOpen, setPlayOpen] = useState(false);
  // true when entered from the HUD/title 勝負アリーナ button:
  // the plaza opens straight on the versus shelf
  const [playVersusFirst, setPlayVersusFirst] = useState(false);
  // 案内の個別解説から直接開く遊び・台
  const [playInitialKind, setPlayInitialKind] =
    useState<PlayKind | undefined>(undefined);
  const [gambleInitialCabinet, setGambleInitialCabinet] =
    useState<string | undefined>(undefined);
  const [gambleOpen, setGambleOpen] = useState(false);
  // 案内広場・旅の手引きの個別解説の開閉
  const [guideDetail, setGuideDetail] =
    useState<GuideDetailState>(initialGuideDetail);
  const [helpGuideDetail, setHelpGuideDetail] =
    useState<GuideDetailState>(initialGuideDetail);
  const [guideFlow, setGuideFlow] = useState<GuideFlowState>(initialGuideFlow);
  const guidePanel = guideFlow.guidePanel;
  const playPausedRef = useRef(false);
  const gamblePausedRef = useRef(false);
  const [shopTab, setShopTab] = useState<
    "weapon" | "skin" | "pet" | "effect" | "hat" | "outfit" | "emote"
  >("weapon");
  const [emoteWheel, setEmoteWheel] = useState(false);
  const [practicePanel, setPracticePanel] = useState(false);
  const [lockerPanel, setLockerPanel] = useState(false);
  const [lockerSlot, setLockerSlot] = useState(0);
  const [lockerTab, setLockerTab] = useState<
    "skin" | "pet" | "hat" | "outfit" | "weapon" | "effect" | "emote"
  >("skin");
  const lobbyPausedRef = useRef(false);
  // a game started from the guide plaza returns to the
  // guide panel when it closes (cg-tutorial-first-loop-1225).
  // The start / close / exit transitions themselves live in
  // guide-entries.ts and this panel applies their result, so
  // the sim executes the same state machine the panel obeys
  // (cg-tutorial-guide-direct-1225,
  // cg-tutorial-guide-start-1225)
  const guideFlowRef = useRef<GuideFlowState>(initialGuideFlow());
  const applyGuideFlow = useCallback((next: GuideFlowState) => {
    if (next === guideFlowRef.current) return next;
    guideFlowRef.current = next;
    setGuideFlow(next);
    return next;
  }, []);
  const reopenGuide = useCallback((closing: GuideAction) => {
    const prev = guideFlowRef.current;
    const next = applyGuideFlow(closeGuideScreen(prev, closing, {
      inMatch: !!gameRef.current?.inMatch(),
      spectating: !!gameRef.current?.isSpectating(),
    }));
    // 試合・観戦へ入るための閉じ方は遷移側で保留される。
    // 案内広場へ戻ったときだけ狐を止める
    if (next.guidePanel && !prev.guidePanel &&
        startedRef.current && gameRef.current) {
      gameRef.current.setPaused(true);
      lobbyPausedRef.current = true;
    }
  }, [applyGuideFlow]);
  type TradeState = ApiResponse<typeof api, "tradeSync">;
  const [trade, setTrade] = useState<TradeState | null>(null);
  const [tradeBusy, setTradeBusy] = useState(false);
  const [tradeError, setTradeError] = useState<string | null>(null);
  const [depositAmt, setDepositAmt] = useState("");
  const [withdrawAmt, setWithdrawAmt] = useState("");
  const [sendAmt, setSendAmt] = useState("");
  const [sendTo, setSendTo] = useState("");
  const [postPrice, setPostPrice] = useState("");
  const processedTradeEvents = useRef(new Set<number>());
  const [cpuDifficulty, setCpuDifficulty] = useState(1);
  const [teamSizeSel, setTeamSizeSel] = useState(2);
  const [weaponRuleSel, setWeaponRuleSel] = useState<WeaponRule>("all");
  // 体力とステータスをそろえる選択（試合内だけ・セーブしない）
  const [equalStatsSel, setEqualStatsSel] = useState(false);
  // duel map selection: -1 is random (resolved at entry),
  // 0..2 pick a map; online pools split by map
  const [arenaMapSel, setArenaMapSel] = useState(0);
  // cg-round59: 機械レート戦の開始待ちのあいだに選択を変えたら、
  // 表示どおりの選択で始める（押した時点の古い選択で始めない）
  const arenaMapSelRef = useRef(arenaMapSel);
  arenaMapSelRef.current = arenaMapSel;
  const weaponRuleSelRef = useRef(weaponRuleSel);
  weaponRuleSelRef.current = weaponRuleSel;
  const equalStatsSelRef = useRef(equalStatsSel);
  equalStatsSelRef.current = equalStatsSel;
  const shopReturnRef = useRef<"trade" | null>(null);
  // developer cheats: hidden until the dev code is entered
  // in settings, then remembered on this device only
  const [devUnlocked, setDevUnlocked] = useState(
    () => typeof localStorage !== "undefined" && !!localStorage.getItem("dev-code"),
  );
  const [devCode, setDevCode] = useState("");
  const [devError, setDevError] = useState("");
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const [onlineTab, setOnlineTab] = useState<"players" | "ranking" | "chat" | "arena">(
    "players",
  );
  const [onlineStatus, setOnlineStatus] = useState<
    "off" | "connecting" | "online" | "error"
  >("connecting");
  const [onlineCount, setOnlineCount] = useState(0);
  const [onlineRetryIn, setOnlineRetryIn] = useState(0);
  const onlineFailRef = useRef(0);
  const onlineRetryAtRef = useRef(0);
  const onlineRetryTimerRef = useRef<number | null>(null);
  // heartbeat round trip (ms, smoothed): shown next to FPS
  // so a laggy duel can be told apart from a laggy device
  const [pingMs, setPingMs] = useState(0);
  const pingRef = useRef(0);
  const pingShownAtRef = useRef(0);
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayerView[]>([]);
  const [chatMessages, setChatMessages] = useState<
    { id: number; playerId: string; name: string; text: string; at: number }[]
  >([]);
  const [chatInput, setChatInput] = useState("");
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatPreview, setChatPreview] = useState<string | null>(null);
  const [chatUnread, setChatUnread] = useState(0);
  const [rankings, setRankings] = useState<RankingsData | null>(null);
  const [rankingsLoading, setRankingsLoading] = useState(false);
  const [rankingCourse, setRankingCourse] = useState(0); // 0 = overall
  const [rival, setRival] = useState<{
    name: string;
    time: number;
    courseId: number;
  } | null>(null);
  const [rivalBusy, setRivalBusy] = useState(false);
  const emoteRef = useRef({ text: "", seq: 0 });
  const chatSinceRef = useRef(0);
  const shotSinceRef = useRef(0);
  const eventSinceRef = useRef(0);
  const onlinePanelRef = useRef(false);
  const onlineTabRef = useRef<"players" | "ranking" | "chat" | "arena">("players");
  const syncInFlight = useRef(false);
  const syncPending = useRef(false);
  const rosterKeyRef = useRef("");
  const knownPlayersRef = useRef<Set<string> | null>(null);
  const onlineEnabledRef = useRef(onlineEnabled);
  onlineEnabledRef.current = onlineEnabled;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;
  const chatPreviewTimer = useRef<number | null>(null);
  const bestsSubmittedRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  // Flush every pending save write before an auth redirect
  // or reload: linking copies the stored slots to the
  // account key at callback time, and adoption reloads the
  // page, so a debounced autosave still in flight would
  // leave the account copy stale and strand the progress.
  const flushSaveForAuth = useCallback(async () => {
    if (shareModeRef.current) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    const pending = pendingSave.current;
    pendingSave.current = null;
    const game = gameRef.current;
    if (game && startedRef.current)
      await writeSave(game.snapshotSave(), true);
    else if (pending)
      await writeSave(pending, true);
    await writeChain.current;
  }, [writeSave]);

  // Google sign-in status + adoption. On the public server
  // /auth/status says whether Google login is configured and
  // whether this browser already holds a session; a session
  // for a different fox (or a fresh credential for this one)
  // is adopted as the device account and the page reloads
  // once, so saves, name, rating and wallet all load as
  // that fox from the first frame. The device's own fox is
  // parked in the backup first, so logout can hand the
  // device back to it. Inside Muse the route does not
  // exist and this quietly stands down.
  useEffect(() => {
    let cancelled = false;
    // never gate the title forever on a hung status fetch:
    // after a few seconds play proceeds as the device fox
    // (a late adoption still flushes before it reloads)
    const gateTimer = window.setTimeout(() => {
      if (!cancelled)
        setGoogleAuth((g) => g ?? {
          configured: false, loggedIn: false,
          playerId: "", name: "", email: "",
        });
    }, 8000);
    const standDown = () => {
      if (!cancelled)
        setGoogleAuth({
          configured: false, loggedIn: false,
          playerId: "", name: "", email: "",
        });
    };
    (async () => {
      try {
        const res = await fetch(new URL("auth/status", window.location.href), {
          credentials: "same-origin",
        });
        if (!res.ok || !(res.headers.get("content-type") ?? "")
          .includes("application/json")) {
          standDown(); // no auth route (Muse build)
          return;
        }
        const data = (await res.json()) as {
          google?: boolean; loggedIn?: boolean; playerId?: string;
          credential?: string; name?: string; email?: string;
        };
        if (cancelled || typeof data.google !== "boolean") {
          standDown();
          return;
        }
        const account = accountRef.current as AccountState;
        if (data.loggedIn && data.playerId && data.credential &&
            (data.playerId !== account.id ||
              data.credential !== account.secret)) {
          await flushSaveForAuth();
          if (cancelled) return;
          // park the device's own fox before adopting: only
          // a non-Google identity is worth parking, and an
          // existing backup survives switching Google
          // accounts (it is still the device's own fox)
          if (!account.viaGoogle) writeDeviceBackup(account);
          if (data.playerId !== account.id) clearSaveMirrors();
          writeAccountLocal({
            ...account,
            id: data.playerId,
            secret: data.credential,
            name: (data.name || account.name).slice(0, 12),
            // server name/settings win on the next accountSync
            nameAt: 0,
            settingsAt: 0,
            rating: 1500,
            ratedWins: 0,
            ratedLosses: 0,
            viaGoogle: true,
          });
          window.location.replace(window.location.pathname);
          return;
        }
        if (!data.loggedIn && account.viaGoogle && data.google) {
          // holding a Google-minted credential with no
          // session: it may have been revoked (logout in
          // another tab). Verify before playing on — a dead
          // credential's saves land in slots the account
          // never reads.
          let valid: boolean | null = null;
          try {
            const vres = await fetch(
              new URL("auth/verify", window.location.href), {
                method: "POST",
                credentials: "same-origin",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  playerId: account.id, secret: account.secret,
                }),
              });
            if (vres.ok) {
              const vdata = (await vres.json()) as { valid?: boolean };
              if (typeof vdata.valid === "boolean") valid = vdata.valid;
            }
          } catch {
            valid = null; // unreachable: keep playing, retry next load
          }
          if (cancelled) return;
          if (valid === true) {
            // session expired but the credential lives: it
            // is this device's credential for the fox now
            const settled = { ...account, viaGoogle: false };
            accountRef.current = settled;
            writeAccountLocal(settled);
            writeDeviceBackup(settled);
          } else if (valid === false) {
            const backup = readDeviceBackup();
            if (backup) {
              if (backup.id !== account.id) clearSaveMirrors();
              writeAccountLocal(backup);
              window.location.replace(
                `${window.location.pathname}?google=logout`);
              return;
            }
            setGoogleReloginNeeded(true);
            showToast(
              "Googleのログインが切れている。もう一度ログインするとセーブの続きが遊べる");
          }
        }
        if (cancelled) return;
        setGoogleAuth({
          configured: data.google,
          loggedIn: !!data.loggedIn,
          playerId: data.playerId ?? "",
          name: data.name ?? "",
          email: data.email ?? "",
        });
        const outcome = new URLSearchParams(window.location.search)
          .get("google");
        if (outcome) {
          window.history.replaceState(null, "", window.location.pathname);
          showToast(
            outcome === "linked"
              ? "Googleアカウントに今の狐を紐付けた。セーブも含めて別の端末でも同じ狐で遊べる"
              : outcome === "new"
                ? "Googleアカウントの狐で始めた。セーブはログイン中のアカウントに残る"
                : outcome === "ok"
                  ? "Googleでログインした。セーブの続きが遊べる"
                  : outcome === "logout"
                    ? "Googleからログアウトした。今の端末の狐とセーブは変わらず遊べる"
                    : outcome === "unconfigured"
                      ? "公開サーバーではGoogleログインは未設定"
                      : "Googleログインに失敗した。もう一度試してね",
          );
        }
      } catch {
        standDown(); // offline or share version: no panel
      }
    })();
    return () => {
      cancelled = true;
      window.clearTimeout(gateTimer);
    };
  }, [showToast, flushSaveForAuth]);

  const googleLogin = useCallback(async () => {
    // land the latest save first: linking copies the stored
    // slots, so progress still in the autosave debounce
    // would otherwise be left behind on the device key
    await flushSaveForAuth();
    // tell the server which fox this device is, so a first
    // Google login links this very fox instead of a new one
    try {
      await fetch(new URL("auth/link", window.location.href), {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          playerId: playerIdRef.current,
          secret: secretRef.current,
        }),
      });
    } catch {
      // linking is best-effort; login itself still proceeds
    }
    window.location.href =
      new URL("auth/google", window.location.href).toString();
  }, [flushSaveForAuth]);

  const googleLogout = useCallback(async () => {
    // save under the account first, then hand the device
    // back to its own fox: the parked backup when there is
    // one (the original secret, same or different fox), or
    // a fresh device credential for this same fox when the
    // fox came from Google alone. Either way the reload
    // loads save/name/rating/wallet as the restored fox,
    // and a later Google login lands on the account's fox
    // with its save intact.
    await flushSaveForAuth();
    const account = accountRef.current as AccountState;
    const backup = readDeviceBackup();
    let credential = "";
    try {
      const res = await fetch(new URL("auth/logout", window.location.href), {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keepFox: !backup }),
      });
      if (res.ok) {
        const data = (await res.json()) as { credential?: string };
        if (typeof data.credential === "string") credential = data.credential;
      }
    } catch {
      // the cookie may already be gone; the verify-on-load
      // path sorts out a credential that outlived its session
    }
    if (backup) {
      if (backup.id !== account.id) clearSaveMirrors();
      writeAccountLocal(backup);
    } else if (credential) {
      const settled = { ...account, secret: credential, viaGoogle: false };
      writeAccountLocal(settled);
      writeDeviceBackup(settled);
    } else {
      // no backup and no fresh credential (old server or
      // network failure): keep the identity flagged so the
      // next load verifies it instead of silently diverging
      setGoogleAuth((g) => g ? { ...g, loggedIn: false } : g);
      showToast("Googleからログアウトした");
      return;
    }
    window.location.replace(`${window.location.pathname}?google=logout`);
  }, [flushSaveForAuth, showToast]);

  // Reconcile the account with the server: register it on
  // first entry, restore name/settings/rating/wallet on
  // re-entry, and push every rename or setting change the
  // moment it happens. Calls coalesce — while one is in
  // flight, later changes queue one more pass with the
  // latest values, never a stale snapshot.
  const accountSyncInFlight = useRef(false);
  const accountSyncQueued = useRef(false);
  const accountRestoredRef = useRef(false);
  const syncAccount = useCallback(async (): Promise<void> => {
    if (shareModeRef.current) return;
    if (accountSyncInFlight.current) {
      accountSyncQueued.current = true;
      return;
    }
    accountSyncInFlight.current = true;
    try {
      let retriedFreshId = false;
      for (;;) {
        accountSyncQueued.current = false;
        const a = accountRef.current as AccountState;
        // cg-round55: 固まると同期中フラグが立ちっぱなしで
        // レート・戦績の取得も名前変更の送信も二度と走らな
        // かった。時間切れで失敗にして次回へ回す
        const res = await netTimeout(api.accountSync({
          id: a.id,
          secret: a.secret,
          name: a.name,
          nameAt: a.nameAt,
          online: a.online,
          glideAuto: a.glideAuto,
          settingsAt: a.settingsAt,
        }), 10000);
        if (!res.ok) {
          // a Google-minted credential the server refuses
          // was revoked: never mint a fresh fox over it —
          // the account's save is still there, a re-login
          // (or the parked device fox) is the way back
          if (a.viaGoogle) {
            const backup = readDeviceBackup();
            if (backup) {
              if (backup.id !== a.id) clearSaveMirrors();
              writeAccountLocal(backup);
              window.location.replace(
                `${window.location.pathname}?google=logout`);
            } else {
              setGoogleReloginNeeded(true);
              showToast(
                "Googleのログインが切れている。もう一度ログインするとセーブの続きが遊べる");
            }
            break;
          }
          // this public id belongs to another secret
          // (storage partially cleared): take a fresh id
          // once and register the same name/settings under
          // it, instead of fighting over someone else's fox
          if (retriedFreshId) break;
          retriedFreshId = true;
          a.id = makeAccountId();
          a.nameAt = Date.now();
          a.settingsAt = a.nameAt;
          writeAccountLocal(a);
          setPlayerId(a.id);
          continue;
        }
        // the newer name/settings win, whichever side held
        // them; the server already refused anything older
        if (res.nameAt >= a.nameAt && res.name !== a.name) {
          a.name = res.name;
          setPlayerName(res.name);
          gameRef.current?.setPlayerName(res.name);
        }
        a.nameAt = Math.max(a.nameAt, res.nameAt);
        if (res.settingsAt >= a.settingsAt) {
          if (res.online !== a.online) {
            a.online = res.online;
            setOnlineEnabled(res.online);
          }
          if (res.glideAuto !== a.glideAuto) {
            a.glideAuto = res.glideAuto;
            gameRef.current?.setGlideAuto(res.glideAuto);
          }
        }
        a.settingsAt = Math.max(a.settingsAt, res.settingsAt);
        a.rating = sanitizeRating(res.rating, a.rating);
        a.ratedWins = sanitizeRecordCount(res.ratedWins);
        a.ratedLosses = sanitizeRecordCount(res.ratedLosses);
        writeAccountLocal(a);
        setAccountInfo({
          rating: a.rating,
          ratedWins: a.ratedWins,
          ratedLosses: a.ratedLosses,
          wallet: res.wallet,
          createdAt: res.createdAt,
        });
        gameRef.current?.applyAccountRating(
          res.rating, res.ratedWins, res.ratedLosses,
        );
        if (!accountSyncQueued.current) break;
      }
    } catch {
      // offline for now: the local copies stand, and the
      // next change or entry reconciles with the server
    } finally {
      accountSyncInFlight.current = false;
      accountRestoredRef.current = true;
    }
  }, [showToast]);

  // one door for account changes: stamp, save locally at
  // once, then push to the server immediately
  const updateAccount = useCallback(
    (patch: Partial<AccountState>, kind: "name" | "settings") => {
      const a = accountRef.current as AccountState;
      Object.assign(a, patch);
      if (kind === "name") a.nameAt = Date.now();
      else a.settingsAt = Date.now();
      writeAccountLocal(a);
      void syncAccount();
    },
    [syncAccount],
  );

  // register/restore the account as soon as the game loads,
  // before any presence heartbeat, so the same fox returns
  useEffect(() => {
    if (loaded) void syncAccount();
  }, [loaded, syncAccount]);

  // the glide switch lives in the game (V key / HUD pill /
  // settings): mirror every change into the account so it
  // is saved locally and on the server like any setting
  useEffect(() => {
    if (!loaded || !hud || !accountRestoredRef.current) return;
    const a = accountRef.current as AccountState;
    if (a.glideAuto !== hud.glideAuto)
      updateAccount({ glideAuto: hud.glideAuto }, "settings");
  }, [loaded, hud?.glideAuto, updateAccount]);

  const syncOnline = useCallback(async () => {
    const game = gameRef.current;
    if (shareModeRef.current) return;
    if (!game || !startedRef.current || !onlineEnabledRef.current) return;
    if (document.visibilityState === "hidden") return;
    if (syncInFlight.current) {
      // a shot/hit landed mid-sync: run once more the
      // moment this one finishes, never drop the flush
      syncPending.current = true;
      return;
    }
    syncInFlight.current = true;
    const outbox = game.drainPvpOutbox();
    try {
      const snap = game.onlineSnapshot();
      game.setPlayerId(playerId);
      const syncStartedAt = performance.now();
      // a hung request (sleeping server, dropped link)
      // must time out so the retry below can run at all
      const withTimeout = <T,>(job: Promise<T>, ms: number): Promise<T> =>
        Promise.race([
          job,
          new Promise<T>((_resolve, reject) =>
            window.setTimeout(() => reject(new Error("timeout")), ms)),
        ]);
      const res = await withTimeout(api.onlineSync({
        secret: secretRef.current,
        me: {
          id: playerId,
          name: playerNameRef.current,
          skin: snap.skin,
          pet: snap.pet,
          hat: snap.hat,
          outfit: snap.outfit,
          x: snap.x,
          y: snap.y,
          facing: snap.facing,
          pose: snap.pose,
          place: snap.place,
          emote: emoteRef.current.text,
          emoteSeq: emoteRef.current.seq,
          emblems: snap.emblems,
          seals: snap.seals,
          rebirths: snap.rebirths,
          altarLv: snap.altarLv,
          crown: snap.crown,
          discovered: snap.discovered,
          weapon: snap.weapon,
          weaponLv: snap.weaponLv,
          maxHp: snap.maxHp,
          inArena: snap.inArena,
          arenaMode: snap.arenaMode,
          arenaSession: snap.arenaSession,
          ratedCancel: snap.ratedCancel,
          ratedCpuResult: snap.ratedCpuResult,
          duelAtk: snap.duelAtk,
          duelDef: snap.duelDef,
          ecoLog: snap.ecoLog,
          ecoLabel: snap.ecoLabel,
        },
        chatSince: chatSinceRef.current,
        shots: outbox.shots,
        hits: outbox.hits,
        shotSince: shotSinceRef.current,
        eventSince: eventSinceRef.current,
      }), 8000);
      if (!res.ok) {
        // this device's id was claimed with another secret
        // (storage partially cleared): take a fresh identity
        // and carry on as a new fox
        const fresh = makeAccountId();
        const account = accountRef.current as AccountState;
        account.id = fresh;
        account.nameAt = Date.now();
        account.settingsAt = account.nameAt;
        writeAccountLocal(account);
        void syncAccount();
        knownPlayersRef.current = null;
        chatSinceRef.current = 0;
        shotSinceRef.current = 0;
        eventSinceRef.current = 0;
        bestsSubmittedRef.current = false;
        setPlayerId(fresh);
        return;
      }
      onlineFailRef.current = 0;
      onlineRetryAtRef.current = 0;
      setOnlineRetryIn(0);
      setOnlineStatus("online");
      // smoothed round trip; the display updates at most
      // twice a second so the HUD never re-renders per beat
      const rtt = performance.now() - syncStartedAt;
      pingRef.current = pingRef.current
        ? pingRef.current * 0.7 + rtt * 0.3
        : rtt;
      if (syncStartedAt - pingShownAtRef.current > 1500) {
        pingShownAtRef.current = syncStartedAt;
        setPingMs(Math.round(pingRef.current));
      }
      if (res.chatReset) {
        setChatMessages([]);
        setChatUnread(0);
        setChatPreview(null);
        chatSinceRef.current = res.chatLatest;
      }
      // chat lines older than 15 minutes vanish from view
      setChatMessages((prev) => {
        // same array back when nothing expired: a fresh
        // array every heartbeat re-rendered the whole
        // screen (9x/s in the arena) for no change
        const kept = prev.filter(
          (m) => res.serverNow - m.at < 15 * 60 * 1000);
        return kept.length === prev.length ? prev : kept;
      });
      shotSinceRef.current = res.pvp.shotLatest;
      eventSinceRef.current = res.pvp.eventLatest;
      game.applyPvpState(res.pvp, res.serverNow);
      // the heartbeat carries the settled rating: mirror it
      // into the account display and the local cache the
      // moment it moves, instead of leaving title/settings
      // showing the pre-match rating until the next load
      if (typeof res.pvp.rating === "number") {
        const a = accountRef.current as AccountState;
        const nextRating = sanitizeRating(res.pvp.rating, a.rating);
        const nextWins = sanitizeRecordCount(
          res.pvp.ratedWins ?? a.ratedWins);
        const nextLosses = sanitizeRecordCount(
          res.pvp.ratedLosses ?? a.ratedLosses);
        if (a.rating !== nextRating ||
            a.ratedWins !== nextWins ||
            a.ratedLosses !== nextLosses) {
          a.rating = nextRating;
          a.ratedWins = nextWins;
          a.ratedLosses = nextLosses;
          writeAccountLocal(a);
          setAccountInfo((prev) => prev ? {
            ...prev,
            rating: a.rating,
            ratedWins: a.ratedWins,
            ratedLosses: a.ratedLosses,
          } : prev);
        }
      }
      setOnlineCount(res.onlineCount);
      // positions go straight to the game; React only needs
      // the roster, so skip the re-render (9x/s in the arena)
      // unless who is here / their look actually changed
      const rosterKey = res.players
        .map((pl) => `${pl.id}:${pl.name}:${pl.skin}:${pl.place}`)
        .join("|");
      if (rosterKey !== rosterKeyRef.current) {
        rosterKeyRef.current = rosterKey;
        setOnlinePlayers(res.players);
      }
      game.setOnlinePlayers(res.players, res.serverNow);
      // arrivals get a quiet hello; the first sync just learns
      // who is already here
      const ids = new Set(res.players.map((p) => p.id));
      if (knownPlayersRef.current) {
        for (const p of res.players)
          if (!knownPlayersRef.current.has(p.id))
            showToast(`${p.name}が塔に来た（いま${res.onlineCount}人）`);
      }
      knownPlayersRef.current = ids;
      if (res.chat.length > 0) {
        chatSinceRef.current = Math.max(chatSinceRef.current, res.chatLatest);
        setChatMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          const fresh = res.chat.filter((m) => !seen.has(m.id));
          return [...prev, ...fresh].slice(-80);
        });
        const lastOther = [...res.chat]
          .reverse()
          .find((m) => m.playerId !== playerId);
        if (lastOther && !(onlinePanelRef.current && onlineTabRef.current === "chat"))
          setChatUnread((n) => Math.min(99, n + res.chat.filter((m) => m.playerId !== playerId).length));
        if (lastOther && res.serverNow - lastOther.at < 30000) {
          setChatPreview(`${lastOther.name}：${lastOther.text}`);
          if (chatPreviewTimer.current)
            window.clearTimeout(chatPreviewTimer.current);
          chatPreviewTimer.current = window.setTimeout(
            () => setChatPreview(null),
            6500,
          );
        }
      } else if (res.chatLatest > chatSinceRef.current) {
        chatSinceRef.current = res.chatLatest;
      }
    } catch {
      // cg-round55: 届かなかった発射・命中は次の再試行へ
      // 持ち越す（同じ試合の間だけ。game側で期限・重複を
      // 見て戻すので精算・レートは二重にならない）
      game.restorePvpOutbox(outbox);
      setOnlineStatus("error");
      const delay = onlineRetryDelay(onlineFailRef.current);
      onlineFailRef.current += 1;
      onlineRetryAtRef.current = Date.now() + delay;
      setOnlineRetryIn(Math.ceil(delay / 1000));
      if (onlineRetryTimerRef.current)
        window.clearTimeout(onlineRetryTimerRef.current);
      onlineRetryTimerRef.current = window.setTimeout(() => {
        setOnlineRetryIn(0);
        void syncOnlineRef.current?.();
      }, delay);
    } finally {
      syncInFlight.current = false;
      if (syncPending.current) {
        syncPending.current = false;
        void syncOnlineRef.current?.();
      }
    }
  }, [playerId, showToast, syncAccount]);
  syncOnlineRef.current = syncOnline;

  useEffect(() => {
    if (!loaded) return;
    if (!onlineEnabled) {
      if (gameRef.current?.isInArena()) gameRef.current.leaveArena();
      setOnlineStatus("off");
      setOnlineCount(0);
      setOnlinePlayers([]);
      gameRef.current?.clearOnlinePlayers();
      knownPlayersRef.current = null;
      void api.onlineLeave({ id: playerId, secret: secretRef.current }).catch(() => undefined);
      return;
    }
    setOnlineStatus("connecting");
    void syncOnline();
    // in the arena the heartbeat is the enemy's position
    // feed: PVP_SEND_MS (60ms, was 90ms) feeds the
    // timestamped interpolation buffer that draws the
    // opponent; shots/hits flush instantly on top.
    // Beats never overlap (syncInFlight + one pending), so
    // on a slow link the effective rate is the round trip
    // itself, never a queue of stale positions.
    let raceBeatSkip = 0;
    const t = window.setInterval(() => {
      if (raceOpenRef.current && ++raceBeatSkip % 8 !== 0) return;
      // during backoff the scheduled retry owns the next
      // attempt; the 1s beat only refreshes the countdown
      const wait = onlineRetryAtRef.current - Date.now();
      if (wait > 0) {
        setOnlineRetryIn(Math.ceil(wait / 1000));
        return;
      }
      void syncOnline();
    }, hud?.inArena ? PVP_SEND_MS : 1000);
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        // mid-match, a brief hide (notification shade, app
        // switch) must not forfeit on the spot: stay silent
        // and let the heartbeat-age rule decide — back
        // within seconds and the match continues
        if (!gameRef.current?.onlineLocked())
          void api.onlineLeave({ id: playerId, secret: secretRef.current }).catch(() => undefined);
        knownPlayersRef.current = null;
      } else {
        void syncOnline();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [loaded, onlineEnabled, started, syncOnline, playerId, hud?.inArena]);

  // submit every stored best once per session, so records set
  // before online existed (or while it was off) join the ranking
  const submitStoredBests = useCallback(async () => {
    const game = gameRef.current;
    if (shareModeRef.current) return;
    if (!game || bestsSubmittedRef.current || !onlineEnabledRef.current)
      return;
    bestsSubmittedRef.current = true;
    let failed = false;
    const save = game.snapshotSave();
    for (const [key, best] of Object.entries(save.best)) {
      const courseId = Number(key);
      if (!courseId || !best || best.rec.length < 4) continue;
      try {
        await netTimeout(api.submitRecord({
          playerId,
          secret: secretRef.current,
          name: playerNameRef.current,
          skin: save.skin,
          courseId,
          time: best.time,
          rec: best.rec
            .slice(0, 2500)
            .map(
              (pt) =>
                [pt[0] ?? 0, pt[1] ?? 0, pt[2] ?? 1] as [
                  number,
                  number,
                  number,
                ],
            ),
        }), 10000);
      } catch {
        failed = true; // 失敗分は次回再送（サーバーはベストだけ保持）
      }
    }
    if (failed) bestsSubmittedRef.current = false;
  }, [playerId]);

  const rankingsSeqRef = useRef(0);
  const refreshRankings = useCallback(async () => {
    if (shareModeRef.current) return;
    // cg-round55: 時間切れがなく固まると「読み込み中…」の
    // まま、遅れた古い応答が今のロビー表示を上書きし得た。
    // 失敗しても前の表示は残し、更新ボタンで再試行できる
    const seq = ++rankingsSeqRef.current;
    setRankingsLoading(true);
    try {
      const res = await netTimeout(api.getRankings({ playerId }), 8000);
      if (rankingsSeqRef.current !== seq) return;
      setRankings(res);
      if (!startedRef.current) setOnlineCount(res.onlineCount);
    } catch {
      if (rankingsSeqRef.current !== seq) return;
      setChatError("ランキングを読み込めなかった。通信を確認して、更新で再試行してね");
    } finally {
      if (rankingsSeqRef.current === seq)
        setRankingsLoading(false);
    }
  }, [playerId]);

  const onlinePausedGameRef = useRef(false);
  const chatFetchInFlight = useRef(false);
  const fetchChat = useCallback(async () => {
    if (shareModeRef.current || chatFetchInFlight.current) return;
    chatFetchInFlight.current = true;
    try {
      const res = await netTimeout(
        api.getChatHistory({ since: chatSinceRef.current }), 8000);
      // cg-round69: prune by the server's clock, not the
      // device's — a clock set ahead vanished fresh chat,
      // one set back kept expired chat on screen
      setChatMessages((prev) =>
        prev.filter((m) => res.serverNow - m.at < 15 * 60 * 1000),
      );
      if (res.chat.length > 0) {
        chatSinceRef.current = res.chatLatest;
        setChatMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          return [...prev, ...res.chat.filter((m) => !seen.has(m.id))].slice(-80);
        });
      } else if (res.chatLatest > chatSinceRef.current) {
        chatSinceRef.current = res.chatLatest;
      }
    } catch {
      // chat retries on the next heartbeat
    } finally {
      chatFetchInFlight.current = false;
    }
  }, []);

  const openOnline = useCallback(
    (tab: "players" | "ranking" | "chat" | "arena" = "players") => {
      if (tab === "arena")
        applyGuideFlow(resumeGuideScreen(guideFlowRef.current, "arena"));
      setOnlineTab(tab);
      onlineTabRef.current = tab;
      onlinePanelRef.current = true;
      if (tab === "chat") setChatUnread(0);
      setOnlinePanel(true);
      setChatPreview(null);
      // reading rankings or typing chat must not cost a lap:
      // freeze the fox while the sheet is up (presence keeps
      // beating, so everyone still sees you standing there)
      if (gameRef.current) {
        gameRef.current.setPaused(true);
        onlinePausedGameRef.current = true;
      }
      void refreshRankings();
      void fetchChat();
      void syncOnline();
    },
    [refreshRankings, fetchChat, syncOnline, applyGuideFlow],
  );
  // cg-round59: 機械レート戦の開始待ちのあいだに別の対戦・
  // 観戦を始めたりロビーを閉じたら、遅れて成功した応答で
  // 今の試合・画面を上書きしない（世代で取り消す）
  const duelStartGenRef = useRef(0);
  // cg-round88: entering a match/spectate from the keyboard
  // must not return focus to the opener button — Space
  // would re-open the lobby instead of jumping and Shift
  // would never dash. The panel effect blurs instead.
  const duelEnterBlurRef = useRef(false);
  // cg-round59: 開始・観戦・離脱の直後は画面が入れ替わるため、
  // 連打の2回目が下に現れた別のボタン（観戦カメラ・チャット
  // など）に落ちて意図しない操作になった。遷移直後の短い
  // あいだだけ透明な覆いで受け止める
  const [duelInputLock, setDuelInputLock] = useState(false);
  const duelLockTimerRef = useRef(0);
  const lockDuelInput = useCallback(() => {
    setDuelInputLock(true);
    window.clearTimeout(duelLockTimerRef.current);
    duelLockTimerRef.current = window.setTimeout(
      () => setDuelInputLock(false), 350);
  }, []);
  const closeOnline = useCallback(() => {
    duelStartGenRef.current += 1;
    onlinePanelRef.current = false;
    setOnlinePanel(false);
    if (onlinePausedGameRef.current) {
      onlinePausedGameRef.current = false;
      gameRef.current?.setPaused(false);
    }
    // 案内広場から開いた決闘ロビーを閉じたら案内広場へ。
    // 試合・観戦へ入るための閉じ方は判定側で保留される
    reopenGuide("arena");
  }, [reopenGuide]);

  // the tower map: one tap from anywhere, pauses the fox
  // while it is read, and every destination on it is a
  // working button — workshop, stage 1, arena, chat
  const mapPausedGameRef = useRef(false);
  const openMap = useCallback(() => {
    setMapPanel(true);
    if (gameRef.current) {
      gameRef.current.setPaused(true);
      mapPausedGameRef.current = true;
    }
  }, []);
  const closeMap = useCallback(() => {
    setMapPanel(false);
    if (mapPausedGameRef.current) {
      mapPausedGameRef.current = false;
      gameRef.current?.setPaused(false);
    }
  }, []);
  // CPU戦 starts from the map, the title, or the arena tab;
  // from the title it also starts the game itself
  const startCpuBattle = useCallback(
    (difficulty: number, mode: ArenaMode = "cpu", teamSize = 2) => {
      duelStartGenRef.current += 1;
      setCpuDifficulty(difficulty);
      if (!startedRef.current) startRef.current();
      gameRef.current?.setPaused(false);
      const ok = gameRef.current?.enterCpuArena(
        difficulty, mode, teamSize, weaponRuleSel, arenaMapSel,
        equalStatsSel);
      if (!ok) {
        // refused (no sword for 剣だけ, locked, ...): stay in
        // the lobby with the game still paused behind it
        if (onlinePanelRef.current || mapPanel)
          gameRef.current?.setPaused(true);
        return;
      }
      duelEnterBlurRef.current = true;
      lockDuelInput();
      setMapPanel(false);
      mapPausedGameRef.current = false;
      setLobbyPanel(null);
      lobbyPausedRef.current = false;
      closeOnline();
      gameRef.current?.setPaused(false);
    },
    [closeOnline, weaponRuleSel, arenaMapSel, equalStatsSel, mapPanel, lockDuelInput],
  );
  // 直接の機械レート戦: サーバーに保留を作ってから開始。
  // 接続できないときは始めない（レートが動かない試合を
  // レート戦と名乗らないため）
  const cpuRatedBusyRef = useRef(false);
  const [cpuRatedBusy, setCpuRatedBusy] = useState(false);
  const startCpuRatedBattle = useCallback(async () => {
    // cg-round55: 時間切れも二重押しガードもなく、固まると
    // 無反応のまま連打で保留を重ね、遅れて成功すると別の
    // 画面から試合へ引き込まれ得た。失敗は理由を出して
    // ロビーに残り、再試行も機械戦開始もできる
    if (cpuRatedBusyRef.current) return;
    // 前のレート結果が精算待ちならサーバーに新しい保留を
    // 作らない（古い結果が新しい試合の精算に使われるため）
    if (gameRef.current?.hasRatedResultPending()) {
      showToast("前のレート戦の精算中だよ。少し待ってからもう一度押してね。通常の機械戦は遊べる");
      return;
    }
    const gen = duelStartGenRef.current;
    cpuRatedBusyRef.current = true;
    setCpuRatedBusy(true);
    try {
    if (!startedRef.current) startRef.current();
    let res: { ok: boolean; rating: number };
    try {
      res = await netTimeout(api.startRatedCpuMatch({
        id: playerId, secret: secretRef.current,
      }), 10000);
    } catch {
      showToast("接続できないので機械レート戦は始められない。通常の機械戦は遊べる");
      return;
    }
    if (!res.ok) {
      showToast("いまは機械レート戦を始められない。人のレート戦の最中かもしれない");
      return;
    }
    if (duelStartGenRef.current !== gen) {
      showToast("機械レート戦の開始を取りやめた。いまの対戦・画面を続けてね");
      return;
    }
    gameRef.current?.setPaused(false);
    const ok = gameRef.current?.enterCpuRatedArena(
      arenaMapSelRef.current, weaponRuleSelRef.current,
      equalStatsSelRef.current);
    if (!ok) {
      if (onlinePanelRef.current || mapPanel)
        gameRef.current?.setPaused(true);
      return;
    }
    duelEnterBlurRef.current = true;
    lockDuelInput();
    setMapPanel(false);
    mapPausedGameRef.current = false;
    setLobbyPanel(null);
    lobbyPausedRef.current = false;
    closeOnline();
    gameRef.current?.setPaused(false);
    } finally {
      cpuRatedBusyRef.current = false;
      setCpuRatedBusy(false);
    }
  }, [closeOnline, mapPanel, playerId, showToast, lockDuelInput]);
  // teleport to a cleared stage from the map, any time —
  // from the title it also starts the game itself
  const teleportToSpot = useCallback(
    (kind: "workshop", id: number) => {
      if (gameRef.current?.onlineLocked()) {
        showToast("試合中は抜けられない。相手の切断か決着まで戦おう");
        return;
      }
      setMapPanel(false);
      mapPausedGameRef.current = false;
      if (!startedRef.current) startRef.current();
      gameRef.current?.setPaused(false);
      gameRef.current?.teleportToSpot(kind, id);
    }, [showToast]);
  const startSpectate = useCallback(() => {
    duelStartGenRef.current += 1;
    if (shareModeRef.current) {
      showToast("共有版では観戦はできない。機械戦を見てみてね");
      return;
    }
    if (!startedRef.current) startRef.current();
    gameRef.current?.setPaused(false);
    // 観戦状態にしてからロビーを閉じる。案内広場から来た
    // 場合の戻りは観戦中として保留され、観戦をやめて
    // ロビーを閉じたときに案内広場へ戻る。試合中で抜け
    // られないときはロビーを閉じずに留まる（51巡目）
    const ok = gameRef.current?.enterSpectate(arenaMapSel);
    if (!ok) {
      if (onlinePanelRef.current || mapPanel)
        gameRef.current?.setPaused(true);
      return;
    }
    duelEnterBlurRef.current = true;
    lockDuelInput();
    setMapPanel(false);
    mapPausedGameRef.current = false;
    setLobbyPanel(null);
    lobbyPausedRef.current = false;
    closeOnline();
    gameRef.current?.setPaused(false);
  }, [closeOnline, arenaMapSel, showToast, mapPanel, lockDuelInput]);
  const startOnlineBattle = useCallback(
    (mode: ArenaMode = "online", teamSize = 2) => {
      duelStartGenRef.current += 1;
      if (shareModeRef.current) {
        showToast("共有版ではオンライン決闘はできない。機械戦で腕試ししてね");
        return;
      }
      if (!startedRef.current) startRef.current();
      gameRef.current?.setPaused(false);
      const ok = gameRef.current?.enterArena(
        mode, teamSize, weaponRuleSel, arenaMapSel, equalStatsSel);
      if (!ok) {
        if (onlinePanelRef.current || mapPanel)
          gameRef.current?.setPaused(true);
        return;
      }
      duelEnterBlurRef.current = true;
      lockDuelInput();
      setMapPanel(false);
      mapPausedGameRef.current = false;
      setLobbyPanel(null);
      lobbyPausedRef.current = false;
      closeOnline();
      gameRef.current?.setPaused(false);
    },
    [closeOnline, weaponRuleSel, arenaMapSel, equalStatsSel, mapPanel, showToast, lockDuelInput],
  );

  // chat keeps arriving while the chat tab is open, even on
  // the title screen or while the game is paused for typing
  useEffect(() => {
    if (!onlinePanel || onlineTab !== "chat") return;
    void fetchChat();
    const t = window.setInterval(() => void fetchChat(), 2000);
    return () => window.clearInterval(t);
  }, [onlinePanel, onlineTab, fetchChat]);
  // and the log stays scrolled to the newest line
  useEffect(() => {
    const el = chatScrollRef.current;
    if (el && onlinePanel && onlineTab === "chat")
      el.scrollTop = el.scrollHeight;
  }, [chatMessages, onlinePanel, onlineTab]);

  // the title sheet shows how many foxes are in the tower
  useEffect(() => {
    if (loaded) void refreshRankings();
  }, [loaded, refreshRankings]);

  const sendStamp = useCallback(
    (text: string) => {
      emoteRef.current = { text, seq: emoteRef.current.seq + 1 };
      gameRef.current?.showOwnEmote(text);
      if (startedRef.current) {
        void syncOnline();
      } else {
        // on the title screen there is no fox to carry the
        // bubble, so the stamp goes out as a chat line instead
        void netTimeout(api.sendChat({
            playerId,
            secret: secretRef.current,
            name: playerNameRef.current,
            text,
          }), 10000)
          .then(() => fetchChat())
          .catch(() => undefined);
      }
    },
    [syncOnline, playerId, fetchChat],
  );

  const chatSendingRef = useRef(false);
  const sendChatMessage = useCallback(async (explicit?: string) => {
    const text = (explicit ?? chatInput).trim();
    // cg-round56: 連打で同じ文が何通も送れ、固まると
    // 入力欄が戻らなかった
    if (!text || chatSendingRef.current) return;
    chatSendingRef.current = true;
    setChatError(null);
    try {
      const res = await netTimeout(api.sendChat({
        playerId,
        secret: secretRef.current,
        name: playerNameRef.current,
        text,
      }), 10000);
      if (!res.ok) {
        setChatError(res.reason);
        return;
      }
      setChatInput("");
      void fetchChat();
      void syncOnline();
      // on the title screen there is no presence heartbeat, so
      // pull the log through a rankings-style refresh instead
      if (!startedRef.current) {
        const sync = await netTimeout(api.onlineSync({
            secret: secretRef.current,
            me: {
              id: playerId,
              name: playerNameRef.current,
              skin: hud?.skin ?? "akagitsune",
              pet: hud?.pet ?? "none",
              hat: hud?.hat ?? "none",
              outfit: hud?.outfit ?? "none",
              x: 360,
              y: 656,
              facing: 1,
              pose: "idle",
              place: "タイトル",
              emote: "",
              emoteSeq: emoteRef.current.seq,
              emblems: hud?.emblems ?? 0,
              seals: hud?.sealsTotal ?? 0,
              rebirths: hud?.rebirths ?? 0,
              altarLv: hud?.altarLv ?? 0,
              crown: hud?.crown ?? false,
              discovered: hud?.discovered.length ?? 1,
            },
            chatSince: chatSinceRef.current,
          }), 8000)
          .catch(() => null);
        if (sync && sync.chat.length > 0) {
          chatSinceRef.current = Math.max(chatSinceRef.current, sync.chatLatest);
          setChatMessages((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            return [
              ...prev,
              ...sync.chat.filter((m) => !seen.has(m.id)),
            ].slice(-80);
          });
        }
      }
    } catch {
      setChatError("送信できなかった。通信を確認して、もう一度送ってね");
    } finally {
      chatSendingRef.current = false;
    }
  }, [chatInput, hud, playerId, syncOnline]);

  const rivalSeqRef = useRef(0);
  const raceRival = useCallback(
    async (courseId: number, targetPlayerId?: string) => {
      // cg-round56: 時間切れがなく「呼び出し中…」のまま
      // 固まり、閉じた後の遅い応答が勝手に競争を始めた
      const seq = ++rivalSeqRef.current;
      setRivalBusy(true);
      try {
        const res = await netTimeout(api.getRivalGhost({
          playerId,
          courseId,
          ...(targetPlayerId ? { targetPlayerId } : {}),
        }), 8000);
        if (rivalSeqRef.current !== seq || !onlinePanelRef.current)
          return;
        if (!res.found) {
          showToast(
            "選んだステージのライバルゴーストはまだいない。君の記録が最初の挑戦状になる",
          );
          return;
        }
        const ghost: RivalGhost = {
          playerId: res.playerId,
          name: res.name,
          skin: res.skin,
          courseId: res.courseId,
          time: res.time,
          rec: res.rec.map((pt) => [pt[0], pt[1], pt[2]]),
        };
        gameRef.current?.setRivalGhost(ghost);
        setRival({ name: res.name, time: res.time, courseId: res.courseId });
        closeOnline();
        if (!startedRef.current) startRef.current();
      } catch {
        if (rivalSeqRef.current === seq)
          showToast("ライバルゴーストを読み込めなかった。通信を確認して、もう一度選んでね");
      } finally {
        if (rivalSeqRef.current === seq) setRivalBusy(false);
      }
    },
    [playerId, showToast, closeOnline],
  );

  const clearRival = useCallback(() => {
    rivalSeqRef.current += 1;
    setRivalBusy(false);
    gameRef.current?.setRivalGhost(null);
    setRival(null);
  }, []);

  // a rename is saved the moment it is typed: locally at
  // once, to the server account immediately (coalesced
  // while typing), and into the save document on a short
  // flush — blur / 決定 commits it without waiting
  const nameFlushTimer = useRef<number | null>(null);
  const flushNameSave = useCallback(() => {
    if (nameFlushTimer.current)
      window.clearTimeout(nameFlushTimer.current);
    nameFlushTimer.current = null;
    const game = gameRef.current;
    if (game && !deletingRef.current)
      void writeSave(game.snapshotSave(), true);
  }, [writeSave]);
  const changePlayerName = useCallback(
    (name: string) => {
      const clean = name.slice(0, 12);
      setPlayerName(clean);
      updateAccount({ name: clean }, "name");
      gameRef.current?.setPlayerName(clean);
      if (nameFlushTimer.current)
        window.clearTimeout(nameFlushTimer.current);
      nameFlushTimer.current = window.setTimeout(flushNameSave, 400);
    },
    [updateAccount, flushNameSave],
  );
  const commitPlayerName = useCallback(() => {
    flushNameSave();
    void syncAccount();
    void syncOnline();
  }, [flushNameSave, syncAccount, syncOnline]);

  const toggleOnline = useCallback((on: boolean) => {
    if (!on && gameRef.current?.onlineLocked()) {
      showToast("試合中はオンラインを切れない。相手の切断か決着まで戦おう");
      return;
    }
    setOnlineEnabled(on);
    updateAccount({ online: on }, "settings");
    if (on) bestsSubmittedRef.current = false;
  }, [showToast, updateAccount]);

  // periodic autosave while playing, so even a sudden close loses
  // at most a few seconds
  useEffect(() => {
    if (!started) return;
    const t = window.setInterval(() => {
      if (!paused && !settings) snapshotAutosave();
    }, 15000);
    return () => window.clearInterval(t);
  }, [started, paused, settings, snapshotAutosave]);

  const start = () => {
    if (googleReloginNeeded) {
      showToast(
        "Googleのログインが切れている。もう一度ログインするとセーブの続きが遊べる");
      return;
    }
    gameRef.current?.unlockAudio();
    gameRef.current?.setStarted(true);
    startedRef.current = true;
    setStarted(true);
    setDeletedNotice(false);
    void submitStoredBests();
    void syncOnline();
  };
  startRef.current = start;
  // 試し跳びの庭 from anywhere findable: title, pause, map,
  // help. Refused mid-match like the shop.
  const enterPracticeFromUi = () => {
    if (!hud?.practiceUnlocked && !hud?.inPractice) return;
    if (inMatch) {
      showToast("試合中は練習場へ行けない。決着がついてからね");
      return;
    }
    if (!startedRef.current) start();
    setPaused(false);
    setMapPanel(false);
    setHelp(false);
    setOnlinePanel(false);
    setLobbyPanel(null);
    setSettings(false);
    // the map/help sheets pause the game itself, not just
    // the React state: unpause it here or the garden
    // loads behind a frozen workshop frame
    mapPausedGameRef.current = false;
    onlinePausedGameRef.current = false;
    gameRef.current?.setPaused(false);
    gameRef.current?.enterPractice();
  };
  // 案内広場から入った試し跳びの庭を出たら案内広場へ戻る。
  // 庭の出口は複数あるので、入場状態の変化で拾う
  const wasInPracticeRef = useRef(false);
  useEffect(() => {
    const now = !!hud?.inPractice;
    if (wasInPracticeRef.current && !now) reopenGuide("practice");
    wasInPracticeRef.current = now;
  }, [hud?.inPractice, reopenGuide]);

  // a lap cleared: publish the time + ghost to the ranking and
  // report the standing back as a toast
  submitClearRef.current = (courseId, time, rec) => {
    if (shareModeRef.current || !onlineEnabledRef.current) return;
    const skin = gameRef.current?.onlineSnapshot().skin ?? "akagitsune";
    void (async () => {
      try {
        const res = await netTimeout(api.submitRecord({
          playerId,
          secret: secretRef.current,
          name: playerNameRef.current,
          skin,
          courseId,
          time,
          rec: rec
            .slice(0, 2500)
            .map(
              (pt) =>
                [pt[0] ?? 0, pt[1] ?? 0, pt[2] ?? 1] as [
                  number,
                  number,
                  number,
                ],
            ),
        }), 10000);
        if (res.accepted && res.isBest && res.total > 1)
          showToast(
            `オンライン記録更新！ ${(ALL_COURSES.find((c) => c.id === courseId)?.name ?? 'ステージ')} ${res.rank}位/${res.total}人（${time.toFixed(2)}秒）`,
          );
        else if (res.accepted && res.total === 1)
          showToast("オンラインランキングに最初の記録を刻んだ！");
        if (onlinePanel) void refreshRankings();
      } catch {
        // offline: the record joins on the next clear or start
        bestsSubmittedRef.current = false;
      }
    })();
  };

  const manualSave = async () => {
    const game = gameRef.current;
    if (!game) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    pendingSave.current = null;
    await writeSave(game.snapshotSave());
  };

  // developer cheats are authorized and applied on the
  // server; the granted save comes back and is merged into
  // the live game in place — no reload, position kept
  const runDevCheat = async (
    kind: "coins1m" | "coins100m" | "coins10b" | "weapons" | "hp" | "abilities" | "unlock" | "shards" | "seals",
  ) => {
    const code = localStorage.getItem("dev-code") ?? "";
    if (!code) return;
    await manualSave();
    const res = await netTimeout(api.devCheat({
          code, kind, slot: slotRef.current,
          ownerSecret: secretRef.current,
        }), 15000).catch(() => ({ ok: false, data: "" }));
    if (!res.ok || !res.data) {
      setDevError("チートに失敗した（コードを確認）");
      return;
    }
    try {
      gameRef.current?.applyCheatSave(JSON.parse(res.data) as unknown);
    } catch {
      setDevError("チートに失敗した（コードを確認）");
    }
  };

  const unlockDev = () => {
    const code = devCode.trim();
    if (!code) {
      setDevError("コードを入れてね");
      return;
    }
    void netTimeout(api.devCheat({
      code, kind: "check", slot: slotRef.current,
      ownerSecret: secretRef.current,
    }), 10000)
      .then((res) => {
        if (res.ok) {
          localStorage.setItem("dev-code", code);
          setDevUnlocked(true);
          setDevCode("");
          setDevError("");
        } else {
          setDevError("コードが違う");
        }
      })
      .catch(() => setDevError("確認できなかった"));
  };

  // a code remembered from before a code change must not
  // leave the panel unlocked-but-useless: verify it once on
  // load and drop it if the server no longer accepts it
  const devVerifiedRef = useRef(false);
  useEffect(() => {
    if (!loaded || devVerifiedRef.current || shareModeRef.current)
      return;
    devVerifiedRef.current = true;
    const code = localStorage.getItem("dev-code");
    if (!code) return;
    void netTimeout(api.devCheat({
      code, kind: "check", slot: slotRef.current,
      ownerSecret: secretRef.current,
    }), 10000)
      .then((res) => {
        if (!res.ok) {
          localStorage.removeItem("dev-code");
          setDevUnlocked(false);
        }
      })
      .catch(() => undefined);
  }, [loaded]);

  const deleteSaveData = async () => {
    if (deleting) return;
    setDeleting(true);
    deletingRef.current = true;
    // from here on, autosaves belonging to the old life are void
    saveGen.current += 1;
    try {
      // nothing queued or in flight may resurrect the deleted save:
      // wait for every write already sent, then delete after them
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      pendingSave.current = null;
      await Promise.allSettled([...saveInFlight.current]);
      if (!shareModeRef.current)
        await netTimeout(api.deleteSave({
            slot: slotRef.current, ownerSecret: secretRef.current,
          }), 15000);
      try {
        window.localStorage.removeItem(`cg-save-local-${slotRef.current}`);
      } catch { /* ignore */ }
      void refreshSlots();
      gameRef.current?.resetSave();
      setHasSave(false);
      startedRef.current = false;
      setStarted(false);
      setPaused(false);
      setOffline(null);
      setMuted(false);
      setToast(null);
      setConfirmDelete(false);
      setSaveStatus({ kind: "idle" });
      setDeletedNotice(true);
    } catch {
      setSaveStatus({ kind: "error", message: "削除に失敗した。もう一度試して" });
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  };

  // switch save slot: the current slot is saved first, then
  // the chosen slot loads (or starts fresh). Account name,
  // rating and wallet are shared; progress is per slot.
  const switchSlot = async (slot: number, fresh: boolean) => {
    const game = gameRef.current;
    if (!game || deletingRef.current || importingRef.current ||
        slotSwitchingRef.current) return;
    if (slot === slotRef.current && !fresh) return;
    slotSwitchingRef.current = true;
    try {
    await manualSave();
    saveGen.current += 1;
    deletingRef.current = true;
    try {
      let save = defaultSave();
      let exists = false;
      if (fresh) {
        if (!shareModeRef.current)
          await netTimeout(
            api.deleteSave({ slot, ownerSecret: secretRef.current }), 15000)
            .catch(() => undefined);
        try { window.localStorage.removeItem(`cg-save-local-${slot}`); }
        catch { /* ignore */ }
      } else {
        try {
          const res = await netTimeout(api.loadSave({
            slot, ownerSecret: secretRef.current,
          }), 20000);
          if (res.data) {
            save = normalizeSave(JSON.parse(res.data) as unknown);
            exists = true;
            // cg-round64: 切替先でも新しい鏡像を優先する。
            // cg-round65: 離席の稼ぎは鏡像保存以降だけを
            // 一度だけ精算し、表示もその分に合わせる
            let shownOffline = res.offlineAmount;
            let shownOfflineLog = res.offlineLog10;
            try {
              const raw = window.localStorage.getItem(
                `cg-save-local-${slot}`);
              if (raw) {
                const mirror = normalizeSave(JSON.parse(raw) as unknown);
                if (mirrorIsNewer(mirror.savedAt, mirror.recordGen ?? 0,
                    res.savedAt, res.recordGen)) {
                  save = mirror;
                  const settled = applyMirrorOffline(save, Date.now());
                  shownOffline = settled.amount;
                  shownOfflineLog = settled.amountLog;
                  mirrorPushRef.current = true;
                }
              }
            } catch { /* broken mirror: server copy stands */ }
            if (shownOffline > 0)
              window.setTimeout(() => {
                setOffline(shownOffline);
                setOfflineLog(shownOfflineLog);
              }, 700);
          } else {
            // cg-round67: 切替先も同じ。新規セーブの鏡像が
            // 唯一の写しなら採用し、賭け金・購入を巻き戻さない
            try {
              const raw = window.localStorage.getItem(
                `cg-save-local-${slot}`);
              if (raw) {
                const mirror = normalizeSave(JSON.parse(raw) as unknown);
                if (mirror.savedAt > 0) {
                  save = mirror;
                  exists = true;
                  applyMirrorOffline(save, Date.now());
                  mirrorPushRef.current = true;
                }
              }
            } catch { /* broken mirror: fresh save stands */ }
          }
        } catch {
          try {
            const local = window.localStorage.getItem(`cg-save-local-${slot}`);
            if (local) {
              save = normalizeSave(JSON.parse(local) as unknown);
              exists = true;
            }
          } catch { /* fresh */ }
        }
      }
      const account = accountRef.current as AccountState;
      save.playerName = account.name;
      if (account.restoredFromLocal) save.glideAuto = account.glideAuto;
      slotRef.current = slot;
      setSaveSlot(slot);
      try { window.localStorage.setItem("cg-save-slot", String(slot)); }
      catch { /* ignore */ }
      game.replaceSave(save);
      setHasSave(exists);
      setMuted(save.muted);
      startedRef.current = false;
      setStarted(false);
      setPaused(false);
      setSlotConfirm(null);
      setSaveStatus({ kind: "idle" });
      showToast(fresh
        ? `スロット${slot}で新しく始める`
        : `スロット${slot}を読み込んだ`);
      void refreshSlots();
    } finally {
      deletingRef.current = false;
    }
    } finally {
      slotSwitchingRef.current = false;
    }
    if (mirrorPushRef.current && gameRef.current) {
      mirrorPushRef.current = false;
      void writeSave(gameRef.current.snapshotSave(), true);
    }
  };

  const deleteSlot = async (slot: number) => {
    if (importingRef.current) return;
    if (slot === slotRef.current) {
      setSlotConfirm(null);
      await deleteSaveData();
      return;
    }
    try {
      if (!shareModeRef.current)
          await netTimeout(
            api.deleteSave({ slot, ownerSecret: secretRef.current }), 15000);
      try { window.localStorage.removeItem(`cg-save-local-${slot}`); }
      catch { /* ignore */ }
      setSlotConfirm(null);
      showToast(`スロット${slot}を消した`);
      void refreshSlots();
    } catch {
      showToast("削除に失敗した。もう一度試して");
    }
  };

  // ----- 引き継ぎコード: export / import -----
  const exportTransfer = async () => {
    const game = gameRef.current;
    if (!game || exportBusy) return;
    setExportBusy(true);
    setCopiedCode(false);
    try {
      const snap = game.snapshotSave();
      const code = await encodeSaveCode(snap, slotRef.current);
      setExportCode(code);
      setExportSummary(
        `スロット${slotRef.current} ・ コイン${fmtCoinsExp(snap.coins, snap.coinExp ?? 0)}枚${snap.rebirths > 0 ? ` ・ 転生${fmtShort(snap.rebirths)}回` : ""} ・ クリア${snap.cleared.length}階${snap.crown ? " ・ 星冠" : ""}`,
      );
    } catch {
      setExportSummary("コードを作れなかった。もう一度試してね。");
    } finally {
      setExportBusy(false);
    }
  };

  const copyExportCode = async (dark: boolean) => {
    if (!exportCode) return;
    try {
      await navigator.clipboard.writeText(exportCode);
      setCopiedCode(true);
      return;
    } catch { /* clipboard refused: fall back to selection */ }
    const el = exportCodeRefs.current[dark ? 0 : 1];
    if (el) {
      el.focus();
      el.select();
      try {
        if (document.execCommand("copy")) setCopiedCode(true);
      } catch { /* the selection stays for a manual copy */ }
    }
  };

  // decode first, touch nothing: a broken or foreign code
  // is refused here and the existing saves stay as they are
  const checkImport = async () => {
    if (importBusy) return;
    setImportError("");
    setImportPending(null);
    try {
      const decoded = await decodeSaveCode(importText);
      const game = gameRef.current;
      setImportSameAsCurrent(
        !!game && sameSaveContent(game.snapshotSave(), decoded.save),
      );
      setImportPending(decoded);
      void refreshSlots();
    } catch (e) {
      setImportError(
        e instanceof Error ? e.message : "コードを読み取れなかった。",
      );
    }
  };

  const applyImport = async () => {
    const pending = importPending;
    const game = gameRef.current;
    if (!pending || !game || importBusy || deletingRef.current) return;
    if (game.inMatch()) {
      setImportError("試合中は読み込めない。決着がついてからね。");
      return;
    }
    const dest = importDest;
    const save = pending.save;
    // identity stays with this environment's account: the
    // code carried no name, and the importing account's
    // name and glide switch win, exactly like a slot load
    const account = accountRef.current as AccountState;
    save.playerName = account.name;
    if (account.restoredFromLocal) save.glideAuto = account.glideAuto;
    save.savedAt = Date.now();
    setImportBusy(true);
    importingRef.current = true;
    setImportError("");
    try {
      // 後戻り判定は保存済みセーブとの照合で決まる。
      // 使用中スロットでは未保存の変更（直前の負けを
      // 含む）を先に保存してから照合し、保存済みより
      // 古いコードではコイン・所持品・進行を戻さない。
      // 拒否時は保存済みセーブも遊んでいるセーブも
      // 変更しない。空きスロットと世代記録のない既存
      // セーブへの初回読み込みは許可する。
      let finalSave: SaveData | null = null;
      if (dest === slotRef.current) {
        if (pendingSave.current) {
          if (saveTimer.current) window.clearTimeout(saveTimer.current);
          const queued = pendingSave.current;
          pendingSave.current = null;
          await writeSave(queued, true);
          await writeChain.current;
        }
        // void every autosave of the old life first, like
        // deletion does, so nothing queued can land after
        // the import and undo it
        deletingRef.current = true;
        saveGen.current += 1;
        if (saveTimer.current) window.clearTimeout(saveTimer.current);
        pendingSave.current = null;
        await Promise.allSettled([...saveInFlight.current]);
      }
      if (shareModeRef.current) {
        // 共有版: この端末の保存写しと照合する
        let destSave: SaveData | null = null;
        try {
          const raw = window.localStorage.getItem(`cg-save-local-${dest}`);
          if (raw) destSave = normalizeSave(JSON.parse(raw) as unknown);
        } catch { destSave = null; }
        const verdict = judgeTransferImport(
          {
            exists: !!destSave,
            updatedAt: destSave ? destSave.savedAt : null,
            recordGen: destSave ? destSave.recordGen ?? 0 : 0,
            sameContent: destSave
              ? sameSaveContent(destSave, save) : false,
          },
          {
            exportedAt: pending.info.exportedAt,
            recordGen: pending.info.recordGen,
          },
        );
        if (!verdict.ok) {
          deletingRef.current = false;
          setImportError(rollbackMessage(dest));
          void refreshSlots();
          return;
        }
        save.recordGen = Math.max(
          destSave ? destSave.recordGen ?? 0 : 0,
          pending.info.recordGen,
        ) + 1;
        finalSave = save;
        if (dest !== slotRef.current) {
          try {
            window.localStorage.setItem(
              `cg-save-local-${dest}`, JSON.stringify(finalSave));
          } catch { /* mirror is the save in share mode; retry below */ }
        }
      } else {
        // サーバー記録済みセーブと照合してから書く。
        // 拒否応答ではサーバー側は何も書かれていない
        const res = await netTimeout(api.importTransferSave({
          data: JSON.stringify(save),
          slot: dest,
          exportedAt: pending.info.exportedAt,
          ownerSecret: secretRef.current,
        }), 20000);
        if (!res.ok) {
          deletingRef.current = false;
          setImportError(res.reason === "rollback"
            ? rollbackMessage(dest)
            : "読み込みに失敗した。セーブは消えずに残っているよ。もう一度試してね。");
          void refreshSlots();
          return;
        }
        finalSave = normalizeSave(JSON.parse(res.data) as unknown);
        try {
          window.localStorage.setItem(`cg-save-local-${dest}`, res.data);
        } catch { /* mirror is a fallback only */ }
      }
      if (dest === slotRef.current && finalSave) {
        game.replaceSave(finalSave);
        deletingRef.current = false;
        if (shareModeRef.current) await writeSave(finalSave);
        setHasSave(true);
        setMuted(finalSave.muted);
        setSaveStatus({ kind: "saved", at: Date.now() });
        startedRef.current = false;
        setStarted(false);
        setPaused(false);
        setSettings(false);
      }
      setImportPending(null);
      setImportText("");
      showToast(`スロット${dest}に引き継ぎコードを読み込んだ`);
      void refreshSlots();
    } catch {
      deletingRef.current = false;
      setImportError("読み込みに失敗した。セーブは消えずに残っているよ。もう一度試してね。");
    } finally {
      importingRef.current = false;
      setImportBusy(false);
    }
  };

  const transferPanel = (dark: boolean) => {
    const destInfo = slotList.find((x) => x.slot === importDest);
    // 確認画面での事前判定。保存済みセーブより古い
    // コードは上書きボタンを出さず、理由と次の行動を
    // 示す。読み込み先を空きスロットへ変えると判定も
    // 変わる。最終判定は読み込み時のサーバー照合。
    const importVerdict = importPending
      ? judgeTransferImport(
          {
            exists: !!destInfo?.exists,
            updatedAt: destInfo?.updatedAt ?? null,
            recordGen: destInfo?.recordGen ?? 0,
            sameContent:
              importDest === saveSlot && importSameAsCurrent,
          },
          {
            exportedAt: importPending.info.exportedAt,
            recordGen: importPending.info.recordGen,
          },
        )
      : null;
    const label = dark ? "text-[#f4ecd8]" : "text-[#263238]";
    const sub = dark ? "text-white/75" : "text-[#546e7a]";
    const field = dark
      ? "bg-white/10 text-white placeholder:text-white/40 ring-white/25"
      : "bg-white text-[#37474f] placeholder:text-[#b0bec5] ring-[#cfd8dc]";
    const openTransfer = () => {
      setTransferOpen(true);
      setImportDest(slotRef.current);
      void refreshSlots();
    };
    return (
      <div className={dark
        ? "mt-3 border-2 border-[#80deea]/80 bg-[#0a2436]/90 p-3.5 text-left "
        : "mt-4 rounded-2xl border-2 border-[#0277bd] bg-[#e1f5fe] p-3.5 text-left "}>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          <span className={`whitespace-nowrap text-[1.1875rem] font-black ${label}`}>
            引き継ぎコード
          </span>
          <span className="whitespace-nowrap rounded-full bg-[#0277bd] px-2.5 py-1 text-[0.8125rem] font-black text-white">
            セーブを移す
          </span>
        </div>
        <p className={`mt-1 text-[0.90625rem] font-bold leading-relaxed ${sub}`}>
          コードを書き出して、公開版や別の端末に貼り付けると
          続きから遊べる。読み込み先はスロット1〜3から選べる。
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            aria-expanded={transferOpen}
            aria-label="引き継ぎコードを書き出す"
            className="rounded-full bg-[#0277bd] py-3 text-[1.03125rem] font-black text-white active:scale-[0.98]"
            onClick={openTransfer}
          >
            コードを書き出す
          </button>
          <button
            type="button"
            aria-expanded={transferOpen}
            aria-label="引き継ぎコードを読み込む"
            className="rounded-full bg-[#f57c00] py-3 text-[1.03125rem] font-black text-white active:scale-[0.98]"
            onClick={openTransfer}
          >
            コードを読み込む
          </button>
        </div>
        {transferOpen && (
          <div className="mt-3">
            <div className={`text-[1rem] font-black ${label}`}>
              ① コードを書き出す（いまのスロット{saveSlot}）
            </div>
            <p className={`mt-0.5 text-[0.875rem] font-bold leading-relaxed ${sub}`}>
              名前・レート・財布は移らないよ。コードは発行から90日まで使える。
            </p>
            <button
              type="button"
              className="mt-2 w-full rounded-full bg-[#0277bd] py-3 text-[1.03125rem] font-black text-white active:scale-[0.98] disabled:opacity-50"
              disabled={exportBusy || !loaded}
              onClick={() => void exportTransfer()}
            >
              {exportBusy ? "コードを作っている…" : `スロット${saveSlot}のコードを作る`}
            </button>
            {exportSummary && (
              <p className={`mt-1.5 text-[0.875rem] font-black ${sub}`} role="status">
                {exportSummary}
              </p>
            )}
            {exportCode && (
              <>
                <textarea
                  ref={(el) => { exportCodeRefs.current[dark ? 0 : 1] = el; }}
                  readOnly
                  value={exportCode}
                  rows={3}
                  aria-label="引き継ぎコード（書き出し）"
                  onFocus={(e) => e.currentTarget.select()}
                  className={`mt-1.5 w-full break-all rounded-xl px-3 py-2 text-[0.8125rem] font-bold leading-relaxed ring-1 ${field}`}
                />
                <button
                  type="button"
                  className="mt-1.5 w-full rounded-full bg-[#43a047] py-3 text-[1.03125rem] font-black text-white active:scale-[0.98]"
                  onClick={() => void copyExportCode(dark)}
                >
                  {copiedCode ? "コピーした！" : "コードをコピー"}
                </button>
              </>
            )}
            <div className={`mt-4 border-t-2 pt-3 ${dark ? "border-white/20" : "border-[#b3e5fc]"}`}>
              <div className={`text-[1rem] font-black ${label}`}>
                ② コードを読み込む
              </div>
              <textarea
                value={importText}
                rows={3}
                aria-label="引き継ぎコードを貼り付ける"
                placeholder="引き継ぎコードを貼ってね"
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportPending(null);
                  setImportError("");
                }}
                className={`mt-1.5 w-full break-all rounded-xl px-3 py-2 text-[0.875rem] font-bold leading-relaxed ring-1 ${field}`}
              />
              <div className="mt-2 flex items-center gap-1.5" role="group" aria-label="読み込み先スロット">
                <span className={`text-[0.90625rem] font-black ${sub}`}>読み込み先</span>
                {[1, 2, 3].map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    aria-pressed={importDest === slot}
                    aria-label={`スロット${slot}に読み込む`}
                    className={`flex-1 rounded-full py-2.5 text-[0.96875rem] font-black active:scale-[0.97] ${
                      importDest === slot
                        ? "bg-[#f57c00] text-white ring-2 ring-[#ffd93b]"
                        : dark
                          ? "bg-white/15 text-white"
                          : "bg-white text-[#37474f] ring-1 ring-[#cfd8dc]"
                    }`}
                    onClick={() => setImportDest(slot)}
                  >
                    スロット{slot}
                    {slot === saveSlot && (
                      <span className="block text-[0.75rem] font-bold opacity-80">使用中</span>
                    )}
                  </button>
                ))}
              </div>
              {importError && (
                <p className="mt-2 text-[0.90625rem] font-black leading-relaxed text-[#e53935]" role="alert">
                  {importError}
                </p>
              )}
              {!importPending ? (
                <button
                  type="button"
                  className="mt-2 w-full rounded-full bg-[#f57c00] py-3 text-[1.03125rem] font-black text-white active:scale-[0.98] disabled:opacity-50"
                  disabled={!importText.trim() || importBusy || !loaded}
                  onClick={() => void checkImport()}
                >
                  コードを確認する
                </button>
              ) : importVerdict && !importVerdict.ok ? (
                <div className={`mt-2 rounded-xl p-3 ${dark ? "bg-white/10" : "bg-white/90"}`}>
                  <p className="text-[0.90625rem] font-black leading-relaxed text-[#e53935]" role="alert">
                    {rollbackMessage(importDest)}
                  </p>
                  <button
                    type="button"
                    className={`mt-2 w-full rounded-full py-3 text-[0.96875rem] font-black ring-1 active:scale-[0.98] ${dark ? "bg-white/15 text-white ring-white/25" : "bg-white text-[#37474f] ring-[#cfd8dc]"}`}
                    disabled={importBusy}
                    onClick={() => setImportPending(null)}
                  >
                    やめる
                  </button>
                </div>
              ) : (
                <div className={`mt-2 rounded-xl p-3 ${dark ? "bg-white/10" : "bg-white/90"}`}>
                  <p className={`text-[0.90625rem] font-black leading-relaxed ${label}`}>
                    スロット{importPending.info.slot}のセーブ
                    （コイン{fmtCoinsExp(importPending.info.coins, importPending.info.coinExp)}枚 ・
                    {importPending.info.rebirths > 0 ? `転生${fmtShort(importPending.info.rebirths)}回 ・ ` : ""}
                    クリア{importPending.info.cleared}階
                    {importPending.info.crown ? " ・ 星冠" : ""}）を
                    スロット{importDest}に読み込むよ。
                    {destInfo?.exists
                      ? `スロット${importDest}の今のセーブ（コイン${fmtCoinsExp(destInfo.coins, destInfo.coinExp)}枚）は上書きされて消える。`
                      : `スロット${importDest}は空きスロットだよ。`}
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      className={`rounded-full py-3 text-[0.96875rem] font-black ring-1 active:scale-[0.98] ${dark ? "bg-white/15 text-white ring-white/25" : "bg-white text-[#37474f] ring-[#cfd8dc]"}`}
                      disabled={importBusy}
                      onClick={() => setImportPending(null)}
                    >
                      やめる
                    </button>
                    <button
                      type="button"
                      className="rounded-full bg-[#c62828] py-3 text-[0.96875rem] font-black text-white active:scale-[0.98] disabled:opacity-50"
                      disabled={importBusy}
                      aria-label={`スロット${importDest}に上書きして読み込む`}
                      onClick={() => void applyImport()}
                    >
                      {importBusy
                        ? "読み込んでいる…"
                        : destInfo?.exists
                          ? "上書きして読み込む"
                          : "読み込む"}
                    </button>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label="引き継ぎコードを閉じる"
              className={`mt-3 w-full rounded-full py-2.5 text-[0.9375rem] font-black active:scale-[0.98] ${dark ? "bg-white/12 text-white" : "bg-white text-[#37474f] ring-1 ring-[#cfd8dc]"}`}
              onClick={() => setTransferOpen(false)}
            >
              引き継ぎコードを閉じる
            </button>
          </div>
        )}
      </div>
    );
  };

  const slotPicker = (dark: boolean) => (
    <div className={dark
      ? "mt-3 border-2 border-[#e3c565] bg-[#141c3d]/95 p-3.5 text-left "
      : "mt-4 rounded-2xl border-2 border-[#c9a227] bg-[#fff8e1] p-3.5 text-left "}>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
        <span className={`whitespace-nowrap text-[1.1875rem] font-black ${dark ? "text-[#f4ecd8]" : "text-[#3d2f08]"}`}>
          セーブスロット
        </span>
        <span className="whitespace-nowrap rounded-full bg-[#c9a227] px-2.5 py-1 text-[0.8125rem] font-black text-white">
          3つ ・ いま スロット{saveSlot}
        </span>
      </div>
      <p className={`mt-1 text-[0.90625rem] font-bold leading-relaxed ${dark ? "text-white/75" : "text-[#6d5a1f]"}`}>
        {shareMode
          ? "進行・コイン・技はスロットごと。セーブは今の端末のブラウザの中だけに残る。"
          : "進行・コイン・技はスロットごと。アカウント名・レート・取引所の財布は全スロット共通。"}
      </p>
      <div className="mt-2.5 space-y-2">
        {[1, 2, 3].map((slot) => {
          const info = slotList.find((x) => x.slot === slot);
          const current = slot === saveSlot;
          const confirm = slotConfirm?.slot === slot ? slotConfirm.kind : null;
          return (
            <div key={slot} className={`flex items-center gap-2 rounded-xl px-2.5 py-2.5 ${dark ? "bg-white/10" : "bg-white"} ${current ? "ring-[3px] ring-[#e3c565]" : dark ? "ring-1 ring-white/20" : "ring-1 ring-[#e8ddc4]"}`}>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[1.125rem] font-black ${current ? "bg-[#e3c565] text-[#3d2f08]" : dark ? "bg-white/15 text-white" : "bg-[#eceff1] text-[#37474f]"}`} aria-hidden="true">
                {slot}
              </span>
              {/* cg-slot-badge-1228: at 390px with both buttons the
                  使用中 badge slid under 新規, half hidden;
                  the row compacts so name + badge fit.
                  cg-slot-nowrap-1228: at 390px the slot name
                  broke as 「スロット / 1」 and the purse line
                  broke mid-phrase; both stay on one line */}
              <span className={`min-w-0 flex-1 whitespace-nowrap text-[1.0625rem] font-black leading-tight ${dark ? "text-white" : "text-[#263238]"}`}>
                スロット{slot}
                {current && (
                  <span className="ml-1 rounded-full bg-[#43a047] px-1.5 py-0.5 align-middle text-[0.71875rem] font-black text-white">
                    使用中
                  </span>
                )}
                {/* round52: the summary wraps instead of truncating,
                    so coins/clears stay readable at 390px */}
                <span className={`mt-0.5 block whitespace-normal break-words text-[0.875rem] font-bold leading-snug ${dark ? "text-white/70" : "text-[#607d8b]"}`}>
                  {info?.exists
                    ? `コイン${fmtCoinsExp(info.coins, info.coinExp)}枚${info.rebirths > 0 ? ` ・ 転生${fmtShort(info.rebirths)}回` : ""} ・ クリア${info.cleared}階${info.crown ? " ・ 星冠" : ""}`
                    : "空きスロット（まだ何もない）"}
                </span>
              </span>
              {confirm ? (
                <span className="flex shrink-0 flex-col gap-1.5">
                  <button type="button" className="rounded-full bg-white px-3 py-2 text-[0.90625rem] font-black text-[#37474f] ring-1 ring-[#cfd8dc] active:scale-[0.97]"
                    onClick={() => setSlotConfirm(null)}>やめる</button>
                  <button type="button" disabled={!loaded} className="rounded-full bg-[#c62828] px-3 py-2 text-[0.90625rem] font-black text-white active:scale-[0.97] disabled:opacity-50"
                    aria-label={`スロット${slot}を${confirm === "delete" ? "本当に消す" : "上書きして新規開始"}`}
                    onClick={() => void (confirm === "delete" ? deleteSlot(slot) : switchSlot(slot, true))}>
                    {confirm === "delete" ? "本当に消す" : "上書きする"}
                  </button>
                </span>
              ) : (
                <span className="flex shrink-0 flex-col gap-1.5">
                  {!current && info?.exists && (
                    <button type="button" disabled={!loaded} className="rounded-full bg-[#f57c00] px-3.5 py-2 text-[0.9375rem] font-black text-white active:scale-[0.97] disabled:opacity-50"
                      aria-label={`スロット${slot}の続きから遊ぶ`}
                      onClick={() => void switchSlot(slot, false)}>続きから</button>
                  )}
                  <span className="flex flex-col gap-1.5">
                    <button type="button" disabled={!loaded} className={`rounded-full px-2.5 py-2 text-[0.90625rem] font-black active:scale-[0.97] disabled:opacity-50 ${dark ? "bg-white/18 text-white" : "bg-[#eceff1] text-[#37474f]"}`}
                      aria-label={`スロット${slot}で新規開始`}
                      onClick={() => info?.exists
                        ? setSlotConfirm({ slot, kind: "new" })
                        : void switchSlot(slot, true)}>新規</button>
                    {info?.exists && (
                      <button type="button" disabled={!loaded} className={`rounded-full px-2.5 py-2 text-[0.90625rem] font-black active:scale-[0.97] disabled:opacity-50 ${dark ? "bg-white/12 text-white/85" : "bg-[#eceff1] text-[#78909c]"}`}
                        aria-label={`スロット${slot}を削除`}
                        onClick={() => setSlotConfirm({ slot, kind: "delete" })}>削除</button>
                    )}
                  </span>
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    gameRef.current?.setMuted(next);
  };

  const openPause = useCallback(() => {
    const game = gameRef.current;
    if (!game) return;
    snapshotAutosave();
    game.setPaused(true);
    setConfirmDelete(false);
    setConfirmRebirth(false);
    setSlotConfirm(null);
    void refreshSlots();
    setPaused(true);
  }, [snapshotAutosave, refreshSlots]);
  const closePause = useCallback(() => {
    gameRef.current?.setPaused(false);
    setConfirmRebirth(false);
    setPaused(false);
  }, []);
  const openSettings = useCallback((from: "hud" | "pause" | "title") => {
    settingsOpenRef.current = true;
    setSettingsFrom(from);
    if (from === "hud") gameRef.current?.setPaused(true);
    void refreshSlots();
    setSettings(true);
  }, [refreshSlots]);
  const closeSettings = useCallback(() => {
    settingsOpenRef.current = false;
    snapshotAutosave();
    setSettings(false);
    // back to the game only when settings was opened over it;
    // from the pause sheet or title, that sheet is still waiting
    if (settingsFrom === "hud") gameRef.current?.setPaused(false);
  }, [settingsFrom, snapshotAutosave]);

  // Name the visible DOM screen for opt-in measurement. The
  // tower loop is paused behind race / plaza / gamble screens,
  // but its animation-frame cadence still follows the screen
  // being played. Settings, pause and help stay unnamed, so
  // measurement never records menu time as play.
  useEffect(() => {
    const screen = settings || paused || help || !started ? null
      : raceOpen ? "星屑グランプリ"
      : playOpen ? "遊び広場"
      : gambleOpen ? "ギャンブルホール"
      : lobbyPanel === "shop" ? "ショップ"
      : lobbyPanel === "trade" ? "取引所"
      : onlinePanel ? "オンライン"
      : mapPanel ? "地図"
      : null;
    gameRef.current?.setMeasurementScreen(screen);
  }, [
    settings, paused, help, started, raceOpen, playOpen,
    gambleOpen, lobbyPanel, onlinePanel, mapPanel,
  ]);

  useEffect(() => {
    if (settings && measurementOn) {
      setMeasurementReport(gameRef.current?.measurementReport() ?? null);
      setMeasurementCopied(false);
    }
  }, [settings, measurementOn]);

  const toggleMeasurement = () => {
    const game = gameRef.current;
    if (!game) return;
    setMeasurementCopied(false);
    if (measurementOn) {
      setMeasurementReport(game.stopMeasurement());
      setMeasurementOn(false);
    } else {
      setMeasurementReport(game.startMeasurement());
      setMeasurementOn(true);
    }
  };

  const refreshMeasurement = () => {
    setMeasurementReport(gameRef.current?.measurementReport() ?? null);
    setMeasurementCopied(false);
  };

  const copyMeasurement = async () => {
    if (!measurementReport) return;
    try {
      await navigator.clipboard.writeText(measurementReport.text);
      setMeasurementCopied(true);
      return;
    } catch { /* clipboard refused: fall back to selection */ }
    const el = measurementTextRef.current;
    if (el) {
      el.focus();
      el.select();
      try {
        if (document.execCommand("copy")) setMeasurementCopied(true);
      } catch { /* the selection stays for a manual copy */ }
    }
  };

  // Automatic full-tower playthrough measurement: a
  // dedicated Game instance with a fresh 150-coin save is
  // driven by the steering pilot in game.ts. Callbacks are
  // muted and the instance is destroyed afterwards, so the
  // player's save, online presence and ranking never see
  // measurement state. Fast-forward runs in short batches
  // between animation frames; frame-rate and input-latency
  // sample scenes then run at display cadence.
  const startAutoMeasure = async () => {
    if (autoRunning) return;
    autoCancelRef.current = false;
    setAutoResult(null);
    setAutoCopied(false);
    setAutoProgress(null);
    setAutoRunning(true);
    gameRef.current?.setPaused(true);
    const w = window as unknown as { __coinGhost?: unknown };
    const prevCoinGhost = w.__coinGhost;
    // cg-device-report-1222: the sample scenes draw on the
    // real screen (a full-screen overlay shown only for
    // that phase), so the frame intervals include the
    // cache layers and compositing real play pays. The
    // old detached canvas measured a picture nobody sees.
    const overlay = document.createElement("div");
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:80;background:#0d1226;" +
      "display:none;overflow:hidden";
    const overlayLabel = document.createElement("div");
    overlayLabel.textContent =
      "見本画面を計測中。画面が切り替わるので、操作せずに待ってね";
    overlayLabel.style.cssText =
      "position:absolute;left:12px;top:12px;z-index:2;" +
      "background:rgba(13,18,38,0.85);color:#fff;" +
      "font:900 15px sans-serif;padding:8px 14px;" +
      "border-radius:999px;pointer-events:none";
    overlay.appendChild(overlayLabel);
    const canvas = document.createElement("canvas");
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%";
    overlay.appendChild(canvas);
    document.body.appendChild(overlay);
    const save = defaultSave();
    save.quality = hud?.quality ?? "auto";
    save.muted = true;
    const measure = new Game(canvas, save, {
      onHud() {}, onToast() {}, onSave() {},
      onOffline() {}, onOpenRebirth() {},
    });
    const t0 = Date.now();
    try {
      measure.beginAutoMeasure();
      let lastUi = 0;
      for (;;) {
        if (autoCancelRef.current) break;
        // cg-device-report-1222: 48ms batches with a plain
        // timer yield. The old 12ms batch + animation-frame
        // yield idled half the wall time between batches,
        // which is how the report reached 5m32s on the
        // N100; progress and the stop button still answer
        // between batches.
        const done = measure.autoMeasureAdvance(48);
        const now = performance.now();
        if (done || now - lastUi > 250) {
          lastUi = now;
          setAutoProgress(measure.autoMeasureProgress());
        }
        if (done) break;
        await new Promise<void>((r) =>
          window.setTimeout(() => r(), 0));
      }
      if (!autoCancelRef.current) {
        const qualities: QualityMode[] = ["normal", "performance"];
        const current = hud?.quality ?? "auto";
        if (!qualities.includes(current)) qualities.push(current);
        overlay.style.display = "block";
        const samples =
          await measure.runAutoMeasureSamples(qualities);
        overlay.style.display = "none";
        setAutoResult(measure.autoMeasureResult(
          (Date.now() - t0) / 1000, samples));
        setAutoProgress(measure.autoMeasureProgress());
      }
    } finally {
      overlay.remove();
      measure.destroy();
      w.__coinGhost = prevCoinGhost;
      setAutoRunning(false);
      // hand the pause back to whoever owns it: settings
      // opened over the tower keeps the game paused until
      // it closes, the pause sheet keeps its own pause,
      // and every other path resumes play at once
      if (settingsFrom !== "pause" &&
          !(settingsOpenRef.current && settingsFrom === "hud"))
        gameRef.current?.setPaused(false);
    }
  };

  const copyAutoMeasure = async () => {
    if (!autoResult) return;
    try {
      await navigator.clipboard.writeText(autoResult.text);
      setAutoCopied(true);
      return;
    } catch { /* clipboard refused: fall back to selection */ }
    const el = autoTextRef.current;
    if (el) {
      el.focus();
      el.select();
      try {
        if (document.execCommand("copy")) setAutoCopied(true);
      } catch { /* the selection stays for a manual copy */ }
    }
  };

  // ---------- 集いの広間: 武器屋・取引所・決闘場・案内広場 ----------
  const tradeItemName = useCallback((kind: string, itemId: string) => {
    if (kind === "hat") return hatById(itemId).name;
    if (kind === "outfit") return outfitById(itemId).name;
    return weaponById(itemId).name;
  }, []);
  const applyTradeState = useCallback(
    (res: ApiResponse<typeof api, "tradeSync">) => {
      setTrade(res);
      if (!res.ok) {
        setTradeError(res.reason || "取引所につながらなかった");
        return;
      }
      setTradeError(null);
      const fresh = res.events.filter(
        (e) => !processedTradeEvents.current.has(e.id),
      );
      for (const e of fresh) {
        processedTradeEvents.current.add(e.id);
        if (e.kind === "sold") {
          gameRef.current?.removeItem(e.itemKind, e.itemId);
          showToast(
            `${tradeItemName(e.itemKind, e.itemId)}が${e.otherName}に売れた（財布へ入った）`,
          );
        } else if (e.kind === "received") {
          showToast(`${e.otherName}からコインが財布に届いた`);
        }
      }
      if (fresh.length > 0) {
        void api
          .tradeAck({
            playerId,
            secret: secretRef.current,
            name: playerNameRef.current,
            ids: fresh.map((e) => e.id),
          })
          .catch(() => undefined);
      }
    },
    [playerId, showToast, tradeItemName],
  );
  const tradeAuthArgs = useCallback(
    () => ({
      playerId,
      secret: secretRef.current,
      name: playerNameRef.current,
    }),
    [playerId],
  );
  const tradeSeqRef = useRef(0);
  const syncTrade = useCallback(async () => {
    if (shareModeRef.current) return;
    // cg-round56: 時間切れがなく、古い同期応答が購入直後の
    // 財布・出品表示を上書きし得た
    const seq = ++tradeSeqRef.current;
    try {
      const res = await netTimeout(api.tradeSync(tradeAuthArgs()), 8000);
      if (tradeSeqRef.current === seq) applyTradeState(res);
    } catch {
      if (tradeSeqRef.current === seq)
        setTradeError("取引所につながらなかった。通信を確認して、開き直してね");
    }
  }, [applyTradeState, tradeAuthArgs]);
  // sold / received notices arrive even away from the board
  useEffect(() => {
    if (!loaded || !started) return;
    void syncTrade();
    const t = window.setInterval(() => void syncTrade(), 20000);
    return () => window.clearInterval(t);
  }, [loaded, started, syncTrade]);

  // amounts accept plain digits ("1234567", commas fine)
  // and the units the game itself prints ("100万", "1.5億",
  // "3兆") so a price read off a tag can be typed as read
  const parseCoins = (text: string): number | null => {
    const t = text.replace(/[\s,，]/g, "");
    const m = /^([0-9]*\.?[0-9]+)(万|億|兆|京|垓|𥝱|穣|溝|澗|正|載|極|恒河沙|阿僧祇|那由他|不可思議|(?:無量大数)+)?$/.exec(t);
    if (!m) return null;
    // a bare decimal ("1.5") is a typo, not 1 coin: decimals
    // only make sense with a unit ("1.5億")
    if (!m[2] && (m[1] ?? "").includes(".")) return null;
    const units: Record<string, number> = {
      万: 1e4, 億: 1e8, 兆: 1e12, 京: 1e16, 垓: 1e20, 𥝱: 1e24,
      穣: 1e28, 溝: 1e32, 澗: 1e36, 正: 1e40, 載: 1e44, 極: 1e48,
      恒河沙: 1e52, 阿僧祇: 1e56, 那由他: 1e60, 不可思議: 1e64,
    };
    const unit = m[2] ?? "";
    const mult = unit.startsWith("無量大数")
      ? Math.pow(1e68, unit.length / 4)
      : units[unit] ?? 1;
    const n = Math.floor(Number(m[1]) * mult);
    if (!Number.isFinite(n) || n < 1 || n > 1e308) return null;
    return n;
  };
  // "1.2億枚（123,456,789枚）": the short reading the game
  // prints everywhere, plus the exact count while it fits
  const amountReading = (text: string): string | null => {
    const n = parseCoins(text);
    if (!n) return null;
    return n >= 10000
      ? Number.isSafeInteger(n)
        ? `${fmtCoins(n)}枚（${n.toLocaleString("ja-JP")}枚）`
        : `${fmtCoins(n)}枚`
      : `${n.toLocaleString("ja-JP")}枚`;
  };
  const runTrade = useCallback(
    async (fn: () => Promise<ApiResponse<typeof api, "tradeSync">>) => {
      if (tradeBusy) return;
      setTradeBusy(true);
      const seq = ++tradeSeqRef.current;
      try {
        // cg-round56: 固まると全ボタンが死んだままだった。
        // 時間切れ時はサーバーで成立している場合があるので
        // 財布を読み直し、結果を確認してから再試行させる
        const res = await netTimeout(fn(), 20000);
        if (tradeSeqRef.current === seq) applyTradeState(res);
      } catch {
        setTradeError("取引の結果を確認できなかった。財布の残高を確認してから、もう一度試してね");
        void syncTrade();
      } finally {
        setTradeBusy(false);
      }
    },
    [applyTradeState, tradeBusy, syncTrade],
  );
  const depositAmount = (amount: number, capped: boolean) => {
    const game = gameRef.current;
    if (!game) return;
    if (amount < 1) {
      setTradeError("手持ちのコインがない");
      return;
    }
    if (amount > game.purseCoins()) {
      setTradeError("手持ちのコインが足りない");
      return;
    }
    void runTrade(async () => {
      const res = await api.walletDeposit({ ...tradeAuthArgs(), amount });
      // the purse is only touched once the wallet has the coins;
      // the panel pauses the game, so nothing races this
      if (res.ok && !game.spendCoins(amount)) {
        setTradeError("手持ちから引けなかった。引き出して戻してね");
      } else if (res.ok) {
        setDepositAmt("");
        showToast(capped
          ? `上限の${fmtCoins(amount)}枚を財布へ預けた`
          : `${fmtCoins(amount)}枚を財布へ預けた`);
      }
      return res;
    });
  };
  const doDeposit = () => {
    const amount = parseCoins(depositAmt);
    if (!amount) {
      setTradeError("預ける額を入れてね（1枚から。「100万」でも大丈夫）");
      return;
    }
    depositAmount(amount, false);
  };
  const doDepositAll = () => {
    const game = gameRef.current;
    if (!game) return;
    // the whole purse goes in, however huge (the wallet
    // holds up to the same 1e308 ceiling as the purse)
    const purse = Math.floor(game.purseCoins());
    depositAmount(purse, false);
  };
  const doWithdraw = () => {
    const amount = parseCoins(withdrawAmt);
    const game = gameRef.current;
    if (!amount || !game) {
      setTradeError("引き出す額を入れてね（1枚から。「100万」でも大丈夫）");
      return;
    }
    if (trade && amount > trade.wallet) {
      setTradeError(
        `財布には${fmtCoins(trade.wallet)}枚しかない。全額なら下のボタンで全部引き出せる`,
      );
      return;
    }
    void runTrade(async () => {
      const res = await api.walletWithdraw({ ...tradeAuthArgs(), amount });
      if (res.ok) {
        game.grantCoins(amount);
        setWithdrawAmt("");
        showToast(`${fmtCoins(amount)}枚を手持ちへ引き出した`);
      }
      return res;
    });
  };
  // 全額引き出し: the server empties the wallet itself and
  // reports what came out, so a stale balance on screen can
  // never leave a remainder behind or overdraw
  const doWithdrawAll = () => {
    const game = gameRef.current;
    if (!game) return;
    void runTrade(async () => {
      const res = await api.walletWithdrawAll(tradeAuthArgs());
      if (res.ok) {
        if (res.withdrawn > 0) {
          game.grantCoins(res.withdrawn);
          showToast(
            `財布の全額 ${fmtCoins(res.withdrawn)}枚を手持ちへ引き出した`,
          );
        } else {
          showToast("財布はもう空だよ");
        }
        setWithdrawAmt("");
      }
      return res;
    });
  };
  const doSend = () => {
    const amount = parseCoins(sendAmt);
    if (!amount || !sendTo) {
      setTradeError("送り先と額を選んでね");
      return;
    }
    void runTrade(async () => {
      const res = await api.walletSend({
        ...tradeAuthArgs(),
        toId: sendTo,
        amount,
      });
      if (res.ok) {
        setSendAmt("");
        showToast(`コイン${fmtCoins(amount)}枚を送った`);
      }
      return res;
    });
  };
  const doPost = (kind: "hat" | "outfit" | "weapon", itemId: string) => {
    const price = parseCoins(postPrice);
    if (!price) {
      setTradeError("出品価格を入れてね（1枚から）");
      return;
    }
    void runTrade(async () => {
      const res = await api.tradePost({
        ...tradeAuthArgs(),
        kind,
        itemId,
        price,
      });
      if (res.ok)
        showToast(
          `${tradeItemName(kind, itemId)}を${fmtCoins(price)}枚で出品した`,
        );
      return res;
    });
  };
  const doBuyOffer = (offerId: number, kind: string, itemId: string) => {
    const game = gameRef.current;
    if (!game) return;
    if (game.ownsItem(kind, itemId)) {
      setTradeError(`${tradeItemName(kind, itemId)}はもう持っている`);
      return;
    }
    void runTrade(async () => {
      const res = await api.tradeBuy({ ...tradeAuthArgs(), offerId });
      if (res.ok && res.boughtItemId) {
        game.grantItem(res.boughtKind, res.boughtItemId);
        showToast(
          `${tradeItemName(res.boughtKind, res.boughtItemId)}を買った。ショップで装備できる`,
        );
      }
      return res;
    });
  };
  const doCancelOffer = (offerId: number) => {
    void runTrade(() =>
      api.tradeCancel({ ...tradeAuthArgs(), offerId }),
    );
  };

  const openRace = useCallback(() => {
    if (gameRef.current?.inMatch()) {
      showToast("決闘の試合中はレースに出られない。決着がついてからね");
      return;
    }
    setRaceOpen(true);
    raceOpenRef.current = true;
    if (gameRef.current) {
      gameRef.current.setPaused(true);
      racePausedRef.current = true;
    }
  }, [showToast]);
  const closeRace = useCallback(() => {
    setRaceOpen(false);
    raceOpenRef.current = false;
    if (racePausedRef.current) {
      racePausedRef.current = false;
      gameRef.current?.setPaused(false);
    }
    reopenGuide("race");
  }, [reopenGuide]);
  const openPlay = useCallback((versusFirst = false, kind?: PlayKind) => {
    if (gameRef.current?.inMatch()) {
      showToast("決闘の試合中は遊び広場に行けない。決着がついてからね");
      return;
    }
    setPlayVersusFirst(versusFirst);
    setPlayInitialKind(kind);
    setPlayOpen(true);
    if (gameRef.current) {
      gameRef.current.setPaused(true);
      playPausedRef.current = true;
    }
  }, [showToast]);
  const closePlay = useCallback(() => {
    setPlayOpen(false);
    if (playPausedRef.current) {
      playPausedRef.current = false;
      gameRef.current?.setPaused(false);
    }
    reopenGuide("play");
  }, [reopenGuide]);
  const openGamble = useCallback((cabinet?: string) => {
    if (gameRef.current?.inMatch()) {
      showToast("決闘の試合中はギャンブルホールに行けない。決着がついてからね");
      return;
    }
    setGambleInitialCabinet(cabinet);
    setGambleOpen(true);
    if (gameRef.current) {
      gameRef.current.setPaused(true);
      gamblePausedRef.current = true;
    }
  }, [showToast]);
  const closeGamble = useCallback(() => {
    setGambleOpen(false);
    if (gamblePausedRef.current) {
      gamblePausedRef.current = false;
      gameRef.current?.setPaused(false);
    }
    reopenGuide("gamble");
  }, [reopenGuide]);
  const openLobby = useCallback(
    (kind: "shop" | "trade" | "wardrobe" | "arena" | "race" | "play" | "gamble" | "guide") => {
      if (kind === "race") {
        openRace();
        return;
      }
      if (kind === "play") {
        openPlay();
        return;
      }
      if (kind === "gamble") {
        openGamble();
        return;
      }
      if (kind === "arena") {
        openOnline("arena");
        return;
      }
      if (kind === "guide") {
        applyGuideFlow(openGuidePanel(guideFlowRef.current));
        if (startedRef.current && gameRef.current) {
          gameRef.current.setPaused(true);
          lobbyPausedRef.current = true;
        }
        return;
      }
      if ((kind === "shop" || kind === "wardrobe") &&
          !gameRef.current?.shopUnlocked()) {
        showToast("ショップは2階をクリアすると開放される（初回だけ）");
        return;
      }
      if (kind === "wardrobe") {
        setShopTab("hat");
        setLobbyPanel("shop");
        if (startedRef.current && gameRef.current) {
          gameRef.current.setPaused(true);
          lobbyPausedRef.current = true;
        }
        return;
      }
      if (kind === "shop") setShopTab("weapon");
      setLobbyPanel(kind);
      if (startedRef.current && gameRef.current) {
        gameRef.current.setPaused(true);
        lobbyPausedRef.current = true;
      }
      if (kind === "trade") void syncTrade();
    },
    [openOnline, syncTrade, showToast, openRace, openPlay, openGamble, applyGuideFlow],
  );
  const closeLobby = useCallback(() => {
    setLobbyPanel(null);
    shopReturnRef.current = null;
    if (lobbyPausedRef.current) {
      lobbyPausedRef.current = false;
      gameRef.current?.setPaused(false);
    }
    reopenGuide("shop");
  }, [reopenGuide]);
  // ショップは2階クリアで開放され、開放後はどこからでも:
  // title, pause, settings, map, online, help, trade,
  // mid-course — one door, B key too. Before the unlock and
  // mid-duel-match (countdown included) it stays closed,
  // with the reason on the button and in the toast.
  const inMatch = !!hud?.inArena && hud.arenaMode !== "spectate";
  const shopUnlocked = !!hud?.shopUnlocked;
  // 遊び・ギャンブル中はアイテムを買えない (user
  // 2026-12-23): the game refuses every shop purchase while
  // either screen is open, and the shop door stays shut.
  useEffect(() => {
    gameRef.current?.setPurchaseBlocked(playOpen || gambleOpen);
  }, [playOpen, gambleOpen]);
  const openShop = useCallback(
    (tab: "weapon" | "skin" | "pet" | "effect" | "hat" | "outfit" =
      "weapon") => {
      if (playOpen || gambleOpen) {
        showToast("遊び・ギャンブル中はアイテムを買えない");
        return;
      }
      if (gameRef.current?.inMatch()) {
        showToast("試合中はショップを使えない。決着がついてからね");
        return;
      }
      if (!gameRef.current?.shopUnlocked()) {
        showToast("ショップは2階をクリアすると開放される（初回だけ）");
        return;
      }
      shopReturnRef.current = lobbyPanel === "trade" ? "trade" : null;
      setShopTab(tab);
      setLobbyPanel("shop");
      // pause only if nothing else already holds the pause:
      // closing the shop must return to exactly the screen
      // (and pause state) it was opened from
      const held = paused || onlinePanel || mapPanel || settings ||
        help || lobbyPanel !== null;
      if (startedRef.current && gameRef.current && !held) {
        gameRef.current.setPaused(true);
        lobbyPausedRef.current = true;
      }
    },
    [lobbyPanel, paused, onlinePanel, mapPanel, settings, help,
      playOpen, gambleOpen, showToast],
  );
  const closeShop = useCallback(() => {
    if (shopReturnRef.current === "trade") {
      shopReturnRef.current = null;
      setLobbyPanel("trade");
      return;
    }
    closeLobby();
  }, [closeLobby]);
  panelActionRef.current = openLobby;
  emoteActionRef.current = sendStamp;

  // the 転 block opens the pause screen already scrolled to the
  // rebirth panel, so the altar and the panel are one place
  useEffect(() => {
    if (!paused || !rebirthFocus) return;
    const t = window.setTimeout(() => {
      document
        .getElementById("rebirth-panel")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      setRebirthFocus(false);
    }, 60);
    return () => window.clearTimeout(t);
  }, [paused, rebirthFocus]);
  const doRebirth = () => {
    const game = gameRef.current;
    if (!game) return;
    if (game.rebirth()) {
      setConfirmRebirth(false);
      setOffline(null);
      setPaused(false);
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // cg-keybind-1231: holding B/P/Esc/O/T/M must not
      // toggle sheets open-closed on auto-repeat (the
      // gamble/play/kart Esc handlers already guard this;
      // the main shortcuts did not, so a held Esc closed
      // settings and then opened pause, and a held B/P
      // flickered the shop/pause). One press, one toggle.
      if (e.repeat) return;
      if (settings && e.key.toLowerCase() === "escape") {
        e.preventDefault();
        closeSettings();
        return;
      }
      // cg-round88: the shop/trade sheet sits above the
      // duel lobby (z-50), so Esc closes it first — closing
      // the lobby behind it left the shop floating with no
      // lobby under it
      if (lobbyPanel && e.key.toLowerCase() === "escape") {
        e.preventDefault();
        if (lobbyPanel === "shop") closeShop();
        else closeLobby();
        return;
      }
      if (onlinePanel && e.key.toLowerCase() === "escape") {
        e.preventDefault();
        closeOnline();
        return;
      }
      if (help && e.key.toLowerCase() === "escape") {
        e.preventDefault();
        setHelp(false);
        return;
      }
      if (lockerPanel && e.key.toLowerCase() === "escape") {
        e.preventDefault();
        setLockerPanel(false);
        return;
      }
      if (guidePanel && e.key.toLowerCase() === "escape") {
        e.preventDefault();
        setGuideDetail((st) => closeGuideDetail(st));
        applyGuideFlow(closeGuidePanel(guideFlowRef.current));
        if (lobbyPausedRef.current) {
          lobbyPausedRef.current = false;
          gameRef.current?.setPaused(false);
        }
        return;
      }
      // cg-round88: spectating is keyboard-driven (Tab/Q
      // cycle players), so its exit needs a key too — Esc
      // returns to the duel lobby like the button does;
      // P still opens pause
      if (started && hud?.inArena &&
        hud?.arenaMode === "spectate" &&
        e.key.toLowerCase() === "escape" && !e.repeat) {
        e.preventDefault();
        if (gameRef.current?.leaveArena()) {
          lockDuelInput();
          openOnline("arena");
        }
        return;
      }
      // cg-round87: while the hall, plaza or kart sheet is
      // up, the main shortcut keys (B/O/T/M/P/Esc) must not
      // open another window behind it; Esc is handled by
      // the sheet itself in stages (seat -> floor -> exit)
      if (gambleOpen || playOpen || raceOpen) return;
      const target = e.target as HTMLElement | null;
      // cg-keybind-1231: a focused select keeps its letter
      // keys too — B while choosing in settings opened the
      // shop over the sheet instead of jumping the list
      const typing = target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" || target.isContentEditable);
      if (!typing && e.key.toLowerCase() === "b") {
        e.preventDefault();
        if (lobbyPanel === "shop") closeShop();
        else openShop();
        return;
      }
      if (mapPanel && e.key.toLowerCase() === "escape") {
        e.preventDefault();
        closeMap();
        return;
      }
      if (!started || help || settings || onlinePanel || mapPanel || lobbyPanel || lockerPanel || guidePanel) return;
      const k = e.key.toLowerCase();
      if (k === "o") {
        e.preventDefault();
        openOnline("players");
        return;
      }
      if (k === "t") {
        e.preventDefault();
        openOnline("chat");
        return;
      }
      if (k === "m") {
        e.preventDefault();
        openMap();
        return;
      }
      if (k === "p" || k === "escape") {
        e.preventDefault();
        if (paused) closePause();
        else openPause();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, help, settings, paused, onlinePanel, mapPanel, lobbyPanel, openPause, closePause, closeSettings, openOnline, closeOnline, openMap, closeMap, closeLobby, openShop, closeShop, lockerPanel, guidePanel, applyGuideFlow, gambleOpen, playOpen, raceOpen, hud?.arenaMode, hud?.inArena, lockDuelInput]);

  // cg-blitcrop-0736: while any sheet is up, the title,
  // HUD, minimap and touch pads behind it are not painted
  // at all — they used to peek around the sheet edges
  // (the title's 操作端末 row sat right where the duel
  // lobby's mode buttons land) and cost a full DOM layer
  // over the canvas on weak devices
  const panelOpen = paused || settings || help || onlinePanel ||
    mapPanel || !!lobbyPanel || raceOpen || playOpen || gambleOpen || guidePanel || lockerPanel;
  const bulk =
    started && !panelOpen ? hud?.bulk ?? null : null;
  // cg-round85: keyboard-only operation. A sheet opened from
  // the keyboard takes focus inside itself, Tab cycles only
  // within the sheet (never to the title/HUD hidden behind
  // it), and closing returns focus to the opener instead of
  // dropping it into a closed sheet or the page body. Mouse
  // and touch opening never steals focus, and a pointer
  // click blurs its button afterwards so Space/Shift stay
  // game keys instead of re-firing the clicked button.
  // Held Enter is guarded on every main sheet, not only the
  // duel/gamble/play wraps, so a held key cannot buy twice.
  const keyboardModeRef = useRef(false);
  const panelReturnFocusRef = useRef<HTMLElement | null>(null);
  // cg-round88: where focus last sat inside the open sheet
  // (sheet key + index among its focusables), so a button
  // that disables or unmounts under the keyboard — weapon
  // buy/equip/upgrade, body upgrades, the rated-match
  // button while it waits — lands focus back near the
  // same spot instead of dropping it to the page body
  const panelLastFocusRef = useRef<
    { panel: string; index: number } | null>(null);
  const panelReturnLabelRef = useRef<string | null>(null);
  // cg-round88: lobbyPanel (shop/trade) renders above the
  // online/duel sheet, so it owns Tab cycling and the
  // focus landing while both are open — otherwise Tab
  // walked the hidden duel lobby behind the weapon shelf
  const panelKey = settings ? "settings" : gambleOpen ? "gamble"
    : playOpen ? "play" : (lobbyPanel ?? (onlinePanel ? "online"
    : mapPanel ? "map" : guidePanel ? "guide"
    : lockerPanel ? "locker" : help ? "help" : paused ? "pause" : null));
  const prevPanelKeyRef = useRef<string | null>(null);
  const panelKeyRef = useRef<string | null>(null);
  panelKeyRef.current = panelKey;
  useEffect(() => {
    const onKeyMode = () => { keyboardModeRef.current = true; };
    const onPointerMode = () => { keyboardModeRef.current = false; };
    const onHeldEnter = (e: KeyboardEvent) => guardHeldEnter(e);
    const onReturnedKey = (e: KeyboardEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest?.("button");
      if (!btn || btn.dataset.cgReturned !== "1") return;
      if (e.key === "Tab") { delete btn.dataset.cgReturned; return; }
      if (e.key === "Enter") {
        e.preventDefault();
        delete btn.dataset.cgReturned;
        btn.blur();
      }
      // Space/Shift fall through: game.ts treats them as
      // jump/dash while playing even on a focused button
    };
    // cg-round87: record the opener at keydown, not only at
    // the click — a click whose detail is not 0 (synthetic
    // or some engines) took the pointer branch, blurred the
    // button, and left nothing to return focus to
    const onOpenerKey = (e: KeyboardEvent) => {
      if ((e.key !== "Enter" && e.key !== " ") || e.repeat) return;
      if (panelKeyRef.current) return;
      const btn = (e.target as HTMLElement | null)?.closest?.("button");
      if (btn) {
        panelReturnFocusRef.current = btn as HTMLElement;
        panelReturnLabelRef.current = btn.getAttribute("aria-label");
      }
    };
    const onPointerClick = (e: MouseEvent) => {
      if (e.detail <= 0) {
        // keyboard activation: remember the opener so a sheet
        // opened by it can return focus here on close. Clicks
        // inside an already-open sheet must not overwrite the
        // opener (cg-round87: sitting at a slot then closing
        // the hall returned focus to the vanished seat button)
        if (panelKeyRef.current) return;
        const btn = (e.target as HTMLElement | null)?.closest?.("button");
        if (btn) {
          panelReturnFocusRef.current = btn as HTMLElement;
          panelReturnLabelRef.current = btn.getAttribute("aria-label");
        }
        return;
      }
      const btn = (e.target as HTMLElement | null)?.closest?.("button");
      if (btn && document.activeElement === btn) btn.blur();
    };
    window.addEventListener("keydown", onKeyMode, true);
    window.addEventListener("keydown", onHeldEnter, true);
    window.addEventListener("keydown", onReturnedKey, true);
    window.addEventListener("keydown", onOpenerKey, true);
    window.addEventListener("pointerdown", onPointerMode, true);
    document.addEventListener("click", onPointerClick);
    return () => {
      window.removeEventListener("keydown", onKeyMode, true);
      window.removeEventListener("keydown", onHeldEnter, true);
      window.removeEventListener("keydown", onReturnedKey, true);
      window.removeEventListener("keydown", onOpenerKey, true);
      window.removeEventListener("pointerdown", onPointerMode, true);
      document.removeEventListener("click", onPointerClick);
    };
  }, []);
  useEffect(() => {
    const prev = prevPanelKeyRef.current;
    prevPanelKeyRef.current = panelKey;
    if (prev === panelKey) return;
    const enterBlur = duelEnterBlurRef.current;
    duelEnterBlurRef.current = false;
    if (!keyboardModeRef.current) return;
    if (panelKey) {
      if (!prev && !panelReturnFocusRef.current) {
        const active = document.activeElement;
        panelReturnFocusRef.current =
          active instanceof HTMLElement && active !== document.body
            ? active : null;
        panelReturnLabelRef.current =
          panelReturnFocusRef.current?.getAttribute("aria-label") ?? null;
      }
      const t = window.setTimeout(() => {
        const panel = document.querySelector(
          `[data-cg-panel="${panelKey}"]`);
        const first = panel?.querySelector<HTMLElement>(
          "button:not([disabled]), input:not([disabled]), " +
          "select:not([disabled]), textarea:not([disabled]), " +
          "summary, a[href], [tabindex]:not([tabindex='-1'])");
        first?.focus();
      }, 0);
      return () => window.clearTimeout(t);
    }
    if (enterBlur) {
      // cg-round88: a match/spectate just started — focus
      // belongs to the game keys, not the opener button
      panelReturnFocusRef.current = null;
      panelReturnLabelRef.current = null;
      const active = document.activeElement;
      if (active instanceof HTMLElement &&
        active !== document.body) active.blur();
      return;
    }
    const back = panelReturnFocusRef.current;
    const label = panelReturnLabelRef.current;
    panelReturnFocusRef.current = null;
    panelReturnLabelRef.current = null;
    // the opener may have been re-created while the sheet
    // was up; re-find it by its label, after the sheet has
    // unmounted, so focus never drops to the page body
    // cg-round87: retry briefly — the title/HUD opener may
    // remount a beat after the sheet unmounts, and a single
    // attempt left focus on the page body after the hall
    const timers = [0, 80, 200].map((ms) => window.setTimeout(() => {
      const el = back?.isConnected ? back
        : label ? Array.from(document.querySelectorAll<HTMLElement>(
            "button[aria-label]"))
            .find((b) => b.getAttribute("aria-label") === label) ?? null
        : null;
      // only when focus actually fell to the body: a user
      // who already Tabbed elsewhere is never pulled back
      if (el && (!document.activeElement ||
        document.activeElement === document.body)) {
        el.focus();
        // mark returned focus: the next Enter must not
        // re-open the sheet the player just closed
        // (2026-12-31 user: キー配置が色々おかしい).
        // Tabbing away clears the mark (see onReturnedKey).
        el.dataset.cgReturned = "1";
      }
    }, ms));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [panelKey]);
  useEffect(() => {
    if (!panelKey) return;
    const onTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const panel = document.querySelector(
        `[data-cg-panel="${panelKey}"]`);
      if (!panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), " +
        "select:not([disabled]), textarea:not([disabled]), " +
        "summary, a[href], [tabindex]:not([tabindex='-1'])"))
        .filter((el) => el.offsetParent !== null ||
          el === document.activeElement);
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement;
      if (!panel.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onTab, true);
    return () => window.removeEventListener("keydown", onTab, true);
  }, [panelKey]);
  // cg-round88: track focus inside the sheet and restore
  // it when the focused control disables/unmounts under
  // keyboard use (see panelLastFocusRef). Mouse/touch use
  // never gets focus pulled; a focus that merely moved
  // elsewhere is never touched — only a drop to the body.
  useEffect(() => {
    if (!panelKey) return;
    const focusables = (panel: Element) =>
      Array.from(panel.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), " +
        "select:not([disabled]), textarea:not([disabled]), " +
        "summary, a[href], [tabindex]:not([tabindex='-1'])"))
        .filter((el) => el.offsetParent !== null);
    const onFocusIn = (e: FocusEvent) => {
      const panel = document.querySelector(
        `[data-cg-panel="${panelKey}"]`);
      const target = e.target as HTMLElement | null;
      if (!panel || !target || !panel.contains(target)) return;
      const index = focusables(panel).indexOf(target);
      if (index >= 0)
        panelLastFocusRef.current = { panel: panelKey, index };
    };
    document.addEventListener("focusin", onFocusIn);
    const panel = document.querySelector(
      `[data-cg-panel="${panelKey}"]`);
    let raf = 0;
    const observer = panel ? new MutationObserver(() => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        if (!keyboardModeRef.current) return;
        if (document.activeElement !== document.body) return;
        const last = panelLastFocusRef.current;
        if (!last || last.panel !== panelKey) return;
        const items = focusables(panel);
        if (items.length === 0) return;
        items[Math.min(last.index, items.length - 1)]?.focus();
      });
    }) : null;
    if (panel && observer) observer.observe(panel, {
      childList: true, subtree: true,
      attributes: true, attributeFilter: ["disabled"],
    });
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      observer?.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [panelKey]);
  // cg-390hud-1227: narrow-screen chrome steps aside when
  // the fox itself is under it (the minimap already did;
  // the facility row and the folded info entry now do too),
  // so the fox is never hidden behind a button row
  const narrowHud = narrow640;
  const hudFade = (zone: boolean): React.CSSProperties =>
    narrowHud && zone
      ? { opacity: 0.18, transition: "opacity 180ms ease-out" }
      : { transition: "opacity 180ms ease-out" };
  const foxSy = hud?.mini.sy ?? 1;
  const bulkSel =
    bulkConfirm && bulk &&
    bulkConfirm.kind === bulk.kind && bulkConfirm.ref === bulk.ref
      ? bulkConfirm
      : null;
  const touchBtn =
    "flex items-center justify-center rounded-full bg-[#1d2b45]/55 text-white font-black active:bg-[#1d2b45]/80 select-none touch-none max-sm:bg-[#1d2b45]/45";
  const bind = (name: "left" | "right" | "down" | "jump" | "dash" | "attack" | "rope") => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      gameRef.current?.touch(name, true, e.timeStamp);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      gameRef.current?.touch(name, false);
    },
    onPointerCancel: () => gameRef.current?.touch(name, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <OneScreen className={hud?.quality === "pretty" ? "pretty-type bg-[#0d1230]" : "perf-light bg-[#0d1230]"} maxWidth="100%">
      <OneScreen.Fill className="relative touch-none overflow-hidden select-none">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-label="コインゴースト アスレワールド ゲーム画面" />
        {/* HUD: one compact panel at the top-left — purse,
            place, objective, efficiency/timer and the
            technique switches, nothing else. Lifetime stats
            (shards, gear, rebirths, save time) live in the
            pause/settings sheets: a tall always-on panel
            covered the workshop's upper block row and its
            price tags on every floor. */}
        {/* on the title screen the panel carries its own
            buttons; the HUD behind it only peeked out
            clipped at the top edge, so it stays hidden
            until the fox actually enters */}
        <div
          ref={hudRootRef}
          className="cg-hud-root pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-1 px-1.5 pb-1.5 pt-safe-offset-2 max-sm:flex-row max-sm:flex-wrap max-sm:items-center"
          style={started && !panelOpen ? undefined : { display: "none" }}
        >
          <div className="cg-hud-top flex items-start justify-between gap-2 max-sm:w-full max-sm:items-center"
            style={hudFade(foxSy < 0.18)}>
            <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#141c3d]/72 py-1.5 pl-2 pr-3.5 text-white ring-1 ring-[#ffd93b]/60 max-sm:gap-1 max-sm:py-1 max-sm:pl-1.5 max-sm:pr-2">
              {hud?.quality !== "performance" && <span className="max-sm:hidden"><ItemIcon id="coin" size={22} /></span>}
              <span
                className={`whitespace-nowrap font-extrabold tabular-nums leading-none ${hud?.quality === "performance" ? "text-[clamp(17px,4.6vw,22px)]" : hud?.quality === "pretty" ? "text-[clamp(16px,4.2vw,21px)]" : "text-[clamp(15px,4vw,19px)]"}`}
                title={hud ? `${hud.purseText}枚` : undefined}
              >
                {hud ? hud.purseText : "0"}
              </span>
              <span className="text-[0.75rem] font-bold text-white/55 max-sm:hidden">枚</span>
            </div>
            <div className="pointer-events-auto flex min-w-0 flex-1 flex-wrap justify-end gap-1.5 max-sm:gap-1">
              {started && (
                <button
                  type="button"
                  aria-label="ポーズ"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#141c3d]/72 text-sm font-black text-white ring-1 ring-[#ffd93b]/50 active:bg-[#141c3d] max-sm:h-8 max-sm:w-8 max-sm:text-[0.6875rem]"
                  onClick={openPause}
                >
                  ❚❚
                </button>
              )}
              {/* map and chat up front; the arena is a side
                  diversion, so its button sits quiet at the end */}
              <button
                type="button"
                aria-label="マップを開く"
                className="h-9 rounded-full bg-[#141c3d]/72 px-2.5 text-[0.78125rem] font-black text-[#ffe082] ring-1 ring-[#ffd93b]/60 active:bg-[#141c3d] max-sm:h-8 max-sm:shrink-0 max-sm:whitespace-nowrap max-sm:px-1.5 max-sm:text-[0.6875rem]"
                onClick={openMap}
              >
                地図
              </button>
              <button
                type="button"
                aria-label={`チャットを開く${chatUnread > 0 ? `（未読${chatUnread}件）` : ""}`}
                className="relative flex h-10 items-center gap-1 rounded-full bg-[#141c3d]/72 px-2.5 text-[0.78125rem] font-black text-white ring-1 ring-white/35 active:bg-[#141c3d] max-sm:h-8 max-sm:shrink-0 max-sm:whitespace-nowrap max-sm:px-1.5 max-sm:text-[0.6875rem]"
                onClick={() => openOnline("chat")}
              >
                チャット
                {chatUnread > 0 && (
                  <span className="rounded-full bg-[#e53935] px-1.5 py-0.5 text-[0.75rem] font-black text-white">
                    {chatUnread}
                  </span>
                )}
              </button>
              {hud?.inArena && !hud.onlineLocked && (
                <button
                  type="button"
                  aria-label="決闘場を出る"
                  className="h-9 rounded-full bg-[#6a1b9a]/70 px-2.5 text-[0.78125rem] font-black text-white active:bg-[#6a1b9a] max-sm:h-8 max-sm:shrink-0 max-sm:whitespace-nowrap max-sm:px-1.5 max-sm:text-[0.6875rem]"
                  onClick={() => {
                    if (gameRef.current?.leaveArena()) lockDuelInput();
                  }}
                >
                  決闘場を出る
                </button>
              )}
              <button
                type="button"
                aria-label={inMatch ? "ショップは試合中使えない" : shopUnlocked ? "ショップを開く（Bキー）" : "ショップは2階をクリアすると開放される"}
                className={`h-9 rounded-full px-2.5 text-[0.78125rem] font-black ring-1 ring-white/35 active:opacity-80 max-sm:h-8 max-sm:shrink-0 max-sm:whitespace-nowrap max-sm:px-1.5 max-sm:text-[0.6875rem] ${shopUnlocked && !inMatch ? "bg-[#f57c00]/85 text-white active:bg-[#f57c00]" : "bg-[#37474f]/80 text-white/70"}`}
                onClick={() => openShop()}
              >
                {shopUnlocked ? "ショップ B" : "🔒 ？？？"}
              </button>
              {/* glide auto-open switch, shown only once glide
                  is actually owned (or lent in the practice
                  garden): an unowned technique gets no toggle */}
              {(hud?.inPractice ||
                (hud?.abilities ?? []).some((a) => a.id === "glide" && a.owned)) && (
              <button
                type="button"
                aria-label={`滑空は${hud?.glideAuto === false ? "OFF" : "ON"}。タップで切り替え（Vキー）`}
                aria-pressed={hud?.glideAuto !== false}
                className={`h-9 rounded-full px-2.5 text-[0.78125rem] font-black ring-1 active:opacity-80 max-sm:h-8 max-sm:shrink-0 max-sm:whitespace-nowrap max-sm:px-1.5 max-sm:text-[0.6875rem] ${
                  hud?.glideAuto === false
                    ? "bg-[#37474f]/72 text-white/55 ring-white/25"
                    : "bg-[#0277bd]/80 text-white ring-[#80deea]/70"
                }`}
                onClick={() => gameRef.current?.toggleGlideAuto()}
              >
                滑空 {hud?.glideAuto === false ? "OFF" : "ON"}
                <span className="ml-1 rounded bg-white/20 px-1 py-px text-[0.75rem] max-sm:hidden">V</span>
              </button>
              )}
              <button
                type="button"
                aria-label="設定"
                className="h-9 rounded-full bg-[#141c3d]/72 px-2.5 text-[0.78125rem] font-black text-white ring-1 ring-white/35 active:bg-[#141c3d] max-sm:h-8 max-sm:shrink-0 max-sm:whitespace-nowrap max-sm:px-1.5 max-sm:text-[0.6875rem]"
                onClick={() => openSettings(started ? "hud" : "title")}
              >
                設定
              </button>
              <button
                type="button"
                aria-label={muted ? "音を出す" : "音を消す"}
                className="hidden h-8 min-h-0 w-8 items-center justify-center rounded-full bg-[#141c3d]/72 text-base text-white ring-1 ring-white/35 active:bg-[#141c3d] sm:flex"
                onClick={toggleMute}
              >
                {muted ? "🔇" : "🔊"}
              </button>
              <button
                type="button"
                aria-label="遊び方"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#141c3d]/72 text-base font-black text-white ring-1 ring-white/35 active:bg-[#141c3d] max-sm:h-8 max-sm:w-8 max-sm:text-[0.6875rem]"
                onClick={() => setHelp(true)}
              >
                ?
              </button>
            </div>
          </div>

          <div className="cg-hud-facility pointer-events-auto flex max-w-[calc(100%-11rem)] flex-wrap gap-1.5 max-sm:max-w-full max-sm:flex-nowrap max-sm:gap-1"
            style={hudFade(foxSy < 0.22)}>
              {hud?.duelUnlocked && (
              <button
                type="button"
                aria-label={`決闘場を開く（機械戦・オンライン戦・レート戦・武器屋）${onlineEnabled && onlineCount > 0 ? `、いま${onlineCount}人オンライン` : ""}`}
                className="relative h-8 min-h-0 whitespace-nowrap rounded-full bg-[#283593]/88 pl-3 pr-2.5 text-[0.78125rem] max-sm:shrink-0 max-sm:whitespace-nowrap max-sm:px-1.5 max-sm:text-[0.6875rem] font-black text-white ring-1 ring-[#ffd54f]/80 active:bg-[#1a237e]"
                onClick={() => openOnline("arena")}
              >
                ⚔ 決闘
                {onlineEnabled && onlineCount > 0 && (
                  <span className="ml-1 rounded-full bg-[#c62828] px-1.5 py-px text-[0.6875rem] font-black text-white ring-1 ring-white/70">
                    {onlineCount}人
                  </span>
                )}
              </button>
              )}
              <button
                type="button"
                aria-label="星屑グランプリ（8人対戦ドリフトレース・ガレージでキャラやカートをコインで買える）へ行く"
                className="h-8 min-h-0 whitespace-nowrap rounded-full bg-[#c62828]/85 px-2.5 text-[0.78125rem] max-sm:shrink-0 max-sm:whitespace-nowrap max-sm:px-1.5 max-sm:text-[0.6875rem] font-black text-white ring-1 ring-[#ffd54f]/70 active:bg-[#b71c1c]"
                onClick={openRace}
              >
                レース
              </button>
              <button
                type="button"
                aria-label="遊び広場（厳選9種類・ライバル勝負とレート・コイン道具屋）へ行く"
                className="h-8 min-h-0 whitespace-nowrap rounded-full bg-[#2e7d32]/90 px-2.5 text-[0.78125rem] max-sm:shrink-0 max-sm:whitespace-nowrap max-sm:px-1.5 max-sm:text-[0.6875rem] font-black text-white ring-1 ring-[#a5d6a7]/70 active:bg-[#1b5e20]"
                onClick={() => openPlay()}
              >
                広場
              </button>
              <button
                type="button"
                aria-label="勝負アリーナ（遊び広場の中・機械と直接対決するエアホッケー・バッティング・キック対決・ボクシング）へ直接行く"
                className="h-8 min-h-0 whitespace-nowrap rounded-full bg-[#ad1457]/90 px-2.5 text-[0.78125rem] max-sm:shrink-0 max-sm:whitespace-nowrap max-sm:px-1.5 max-sm:text-[0.6875rem] font-black text-white ring-1 ring-[#f8bbd0]/70 active:bg-[#880e4f]"
                onClick={() => openPlay(true)}
              >
                勝負
              </button>
              <button
                type="button"
                aria-label="ギャンブルホール（遊び広場とは別の独立した賭け場・777は777倍）へ行く"
                className="h-8 min-h-0 whitespace-nowrap rounded-full bg-[#6a1b9a]/90 px-2.5 text-[0.78125rem] max-sm:shrink-0 max-sm:whitespace-nowrap max-sm:px-1.5 max-sm:text-[0.6875rem] font-black text-white ring-1 ring-[#ffd54f]/70 active:bg-[#4a148c]"
                onClick={() => openGamble()}
              >
                賭け場
              </button>
          </div>
          <div className={`cg-hud-info order-2 max-w-[min(46vw,14.5rem)] flex-col rounded-lg px-2 py-0.5 text-left leading-tight sm:order-1 ${hudInfoOpen || hud?.inArena || hud?.inPractice || hud?.inCourse ? "flex" : "hidden"} sm:flex max-sm:max-w-[min(54vw,16rem)] max-sm:basis-full ${hud?.quality === "performance" ? "bg-[#1d2b45]/58" : "bg-[#1d2b45]/30"}`}>
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <span className={`whitespace-nowrap font-extrabold text-white/92 ${hud?.quality === "performance" ? "text-[1.0625rem]" : "text-[0.875rem]"}`}>
                {hud?.place ?? "翡翠の回廊"}
              </span>
              {hud && hud.fps > 0 && (
                <span
                  className={`font-bold tabular-nums ${hud?.quality === "performance" ? "text-[0.875rem] text-white/75" : "text-[0.6875rem] text-white/45"}`}
                  aria-label={`フレームレート 毎秒${hud.fps}コマ、入力遅延 平均${hud.inputMs}ミリ秒 最大${hud.inputMaxMs}ミリ秒（${hud.inputSamples}回計測、内訳 キュー${hud.inputQueueMs}・フレーム待ち${hud.inputWaitMs}・更新${hud.inputUpdateMs}・描画${hud.inputDrawMs}ミリ秒）`}
                >
                  {hud.fps}コマ/秒{hud.inputMs > 0 ? ` ・ 入力${hud.inputMs}ミリ秒（最大${hud.inputMaxMs}）` : ""}
                </span>
              )}
              {onlineEnabled && (
                <span role="status"
                  className={`whitespace-nowrap font-bold tabular-nums ${hud?.quality === "performance" ? "text-[0.875rem]" : "text-[0.71875rem]"} ${onlineStatus === "online" ? "text-[#a5d6a7]/90" : onlineStatus === "error" ? "text-[#ef9a9a]" : "text-[#ffe082]/90"}`}>
                  {onlineStatusText(onlineStatus, onlineCount, onlineRetryIn)}
                </span>
              )}
              {onlineEnabled && onlineStatus === "error" && (
                <button type="button" aria-label="今すぐ再接続"
                  className="min-h-0 whitespace-nowrap rounded-full bg-[#c62828] px-2 py-0.5 text-[0.71875rem] font-black text-white active:scale-[0.97]"
                  onClick={() => {
                    onlineRetryAtRef.current = 0;
                    setOnlineRetryIn(0);
                    if (onlineRetryTimerRef.current)
                      window.clearTimeout(onlineRetryTimerRef.current);
                    void syncOnline();
                  }}>
                  今すぐ再接続
                </button>
              )}
              {onlineEnabled && pingMs > 0 && (
                <span
                  className={`whitespace-nowrap font-bold tabular-nums ${hud?.quality === "performance" ? "text-[0.875rem]" : "text-[0.6875rem]"} ${pingMs < 180 ? "text-[#a5d6a7]/80" : pingMs < 400 ? "text-[#ffe082]/85" : "text-[#ef9a9a]"}`}
                  aria-label={`サーバーとの往復時間 ${pingMs}ミリ秒`}
                >
                  通信{pingMs}ミリ秒
                </span>
              )}
            </div>
            {hud && !hud.inArena && hud.lapPerMin > 0 && (
              <div className={`cg-hud-eff mt-0.5 font-bold tabular-nums ${hud.quality === "performance" ? "text-[0.90625rem] text-[#ffe082]" : "text-[0.78125rem] text-[#ffe082]/85"}`}>
                周回効率 目安 約{fmtRate(hud.lapPerMin)}枚/分 ・ 1周 +{fmtPurse(hud.lapPayout)}枚{hud.lapBreakdown ? `（${hud.lapBreakdown}）` : ""}
                {hud.ghostsTotal > 0 ? ` ・ 影狐 約${hud.ghostRateText}枚/分` : ""}
              </div>
            )}
            {hud?.inCourse && (
              <div className="cg-hud-timer mt-0.5 text-white/88">
                <span className="text-base font-extrabold tabular-nums">{fmtTime(hud.timer)}</span>
                <span className="ml-1.5 text-[0.78125rem] font-bold text-white/58">
                  {hud.best !== null ? `最速 ${fmtTime(hud.best)}` : ""}
                  {hud.swift !== null ? ` ・ 韋駄天の印 ${hud.swift}秒以内` : ""}
                  {hud.deaths > 0 ? ` ・ ミス${hud.deaths}回` : ""}
                </span>
                <span className="cg-hud-timerbar ml-2 inline-block h-1 w-20 max-w-full overflow-hidden rounded-full bg-white/18 align-middle">
                  <div
                    className="h-full rounded-full bg-[#ffd93b]/75"
                    style={{ width: `${Math.round(hud.progress * 100)}%` }}
                  />
                </span>
              </div>
            )}
            {(hud?.inArena || hud?.inPractice) && (
              <div className="mt-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-[0.8125rem] font-black text-white/90">
                    ⚔ {weaponById(hud.weapon).name} 段階{hud.equalStats ? 0 : hud.ownedWeapons.includes(hud.weapon) ? (hud.weaponLv[hud.weapon] ?? 0) : 0}{hud.inPractice && !hud.ownedWeapons.includes(hud.weapon) ? "（未所持・試し使い）" : ""}{hud.inArena && hud.weaponRule === "random" && !hud.ownedWeapons.includes(hud.weapon) ? "（未所持・進行中の試合だけ）" : ""}
                    {hud.weapon2 ? ` ・ 背負い ${weaponById(hud.weapon2).name}` : ""}
                    {hud.inArena && hud.matchScore ? ` ・ ${hud.matchScore}` : ""}
                    {hud.inArena && hud.weaponRule !== "all"
                      ? ` ・ ${WEAPON_RULE_LABEL[hud.weaponRule]}`
                      : ""}
                    {hud.inArena && hud.equalStats
                      ? " ・ 体力とステータスをそろえる"
                      : ""}
                    {hud.inArena && hud.arenaMode === "rated"
                      ? hud.matchState === "waiting"
                        ? ` ・ レート${hud.rating} 相手を募集中… あと${hud.waitIn}秒で機械戦`
                        : hud.opponentName
                          ? ` ・ 相手 ${hud.opponentName}（レート${hud.opponentRating}）`
                          : ""
                      : ""}
                    {hud.inArena && hud.onlineLocked ? " ・ 決着まで退出不可" : ""}
                  </span>
                  {/* 勝敗・募集文・体力は決闘だけ。試し跳びの庭では
                      武器名と試し使いの表示だけを出す */}
                  {hud.inArena && (
                  <span className="text-[0.78125rem] font-bold tabular-nums text-white/70">
                    {hud.pvpKills}勝{hud.pvpDeaths}敗 ・ {fmtCoins(hud.pvpScore)}
                    {hud.pvpStreak >= 2 ? ` ・ ${hud.pvpStreak}連勝` : ""}
                    {hud.arenaMode === "spectate"
                      ? " ・ 👀観戦中"
                      : hud.arenaMode === "cpu" || hud.arenaMode === "ffaCpu" || hud.arenaMode === "teamCpu"
                        ? ` ・ 機械${hud.cpuCount}体（${["弱い", "ふつう", "強い", "鬼"][hud.cpuDifficulty] ?? ""}）`
                        : hud.arenaMode === "ffa"
                          ? hud.waitIn > 0
                            ? ` ・ 参加者募集中 ${Math.max(1, hud.arenaCount)}/8人、あと${hud.waitIn}秒で開始`
                            : ` ・ 参加者募集中 ${Math.max(1, hud.arenaCount)}/8人（2人そろったら20秒募集）`
                          : hud.arenaMode === "team"
                            ? hud.waitIn > 0
                              ? ` ・ 参加者募集中 ${Math.max(1, hud.arenaCount)}人、あと${hud.waitIn}秒で開始`
                              : ` ・ 参加者募集中 ${Math.max(1, hud.arenaCount)}人（両チームそろったら20秒募集）`
                            : hud.arenaMode === "online"
                              ? ` ・ 相手を募集中 ${Math.max(1, hud.arenaCount)}人（来たら3・2・1で開始）`
                              : ` ・ ${Math.max(1, hud.arenaCount)}人`}
                  </span>
                  )}
                </div>
                {hud.inArena && hud.arenaMode !== "spectate" && (() => {
                  // the one shared HP calculation: bar length
                  // and the 現在/上限 label always agree with
                  // the real HP, at the start, after a hit and
                  // at the settlement alike
                  const hpBar = hpBarModel(hud.hp, hud.maxHp);
                  return (
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="h-3 w-36 max-w-full overflow-hidden rounded-full bg-white/20 ring-1 ring-black/25">
                    <div
                      className={`h-full rounded-full ${hpBar.frac > 0.5 ? "bg-[#66bb6a]" : hpBar.frac > 0.25 ? "bg-[#ffa726]" : "bg-[#ef5350]"}`}
                      style={{ width: `${hpBar.frac * 100}%` }}
                    />
                  </div>
                  <span className="whitespace-nowrap text-[0.8125rem] font-black tabular-nums text-white/92">
                    {hud.respawnIn > 0 ? `復活まで ${hud.respawnIn.toFixed(1)}秒` : `体力 ${hpBar.label}`}
                  </span>
                </div>
                  );
                })()}
              </div>
            )}
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0">
              <span className="cg-tech-chips flex flex-wrap items-center gap-x-1.5" aria-label="覚えた能力">
                {(hud?.abilities ?? []).map((a, i) => a.owned && (
                  <button
                    key={a.name}
                    type="button"
                    title={`${a.name} ${a.on ? "ON" : "OFF"}`}
                    aria-label={`${a.name}は${a.on ? "ON" : "OFF"}。タップで切り替え（${i + 1}キー）`}
                    aria-pressed={a.on}
                    onClick={() => gameRef.current?.toggleTech(a.id)}
                    className={`flex min-h-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 font-bold ring-1 ${
                      hud?.quality === "performance" ? "text-[0.90625rem]" : "text-[0.8125rem]"
                    } ${a.on ? "bg-[#0277bd]/55 text-white ring-[#80deea]/50" : "bg-[#37474f]/60 text-white/45 ring-white/20 line-through"}`}
                  >
                    {hud?.quality !== "performance" && <ItemIcon
                      id={a.id}
                      size={15}
                      main={a.on ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.3)"}
                      accent={a.on ? "rgba(255,224,130,0.8)" : "rgba(255,255,255,0.2)"}
                    />}
                    {a.name}
                    <span className={a.on ? "text-[#80deea]" : "text-white/45"}>
                      {a.on ? "ON" : "OFF"}
                    </span>
                  </button>
                ))}
              </span>
              {saveStatus.kind === "error" && (
                <span className="whitespace-nowrap text-[0.71875rem] font-bold text-[#ffb3ab]" role="status">
                  自動保存に失敗
                </span>
              )}
            </div>
          </div>
          {/* locker rides the HUD flow below the info
              column: at a fixed offset it covered the
              efficiency line and the rope chip once every
              technique was owned. On a narrow screen the
              folded info entry sits beside it in one row
              above the (folded) column; at sm+ the row is
              just the locker, below the column as before */}
          <div className="order-1 flex items-center gap-1.5 sm:order-2 max-sm:gap-1"
            style={hudFade(foxSy < 0.22 && !hudInfoOpen)}>
            {!hud?.inArena && !hud?.inPractice && !hud?.inCourse && (
              <button type="button"
                aria-label={hudInfoOpen
                  ? "情報欄を閉じる（場所・周回効率・技のON/OFF）"
                  : "情報欄を開く（場所・周回効率・技のON/OFF）"}
                aria-expanded={hudInfoOpen}
                onClick={() => setHudInfoOpen((v) => !v)}
                className="cg-hud-info-toggle pointer-events-auto flex h-9 min-w-0 max-w-[min(58vw,15rem)] items-center gap-1 rounded-full bg-[#1d2b45]/78 px-3 text-[0.8125rem] font-black text-white ring-1 ring-white/40 active:bg-[#1d2b45] sm:hidden max-sm:h-8 max-sm:px-2 max-sm:text-[0.6875rem]">
                <span className="truncate">情報<span className="max-sm:hidden">・{hud?.place ?? "星屑の塔"}</span></span>
                <span aria-hidden="true">{hudInfoOpen ? "▴" : "▾"}</span>
              </button>
            )}
            <button type="button" aria-label="装備ロッカーを開く"
              onClick={() => setLockerPanel(true)}
              className="cg-locker-btn pointer-events-auto shrink-0 self-start rounded-full bg-[#37474f]/85 px-4 py-2 text-[0.875rem] font-black text-white ring-1 ring-white/40 active:bg-[#37474f] max-sm:h-8 max-sm:px-2 max-sm:py-0 max-sm:text-[0.6875rem]">
              装備<span className="max-sm:hidden">ロッカー</span>
            </button>
          </div>
        </div>

        {/* toast lives outside the HUD so title-screen
            feedback (save-code import, slot changes) still
            shows while the HUD itself is hidden; while a
            panel is open it sits at the bottom edge so it
            never covers the panel heading or its close
            button (390x590 check, 2026-12-28). At phone
            width it narrows to 60vw so the purse chip
            and the settings button stay uncovered
            (round 80 duel resize check) */}
        {toast && (
          <div className={`pointer-events-none absolute left-1/2 z-[70] w-max max-w-[min(60vw,22rem)] sm:max-w-[min(82vw,22rem)] -translate-x-1/2 rounded-lg bg-[#1d2b45]/85 px-3 py-1.5 text-left text-[0.84375rem] font-bold leading-tight text-white/94 ${panelOpen ? "bottom-4" : "top-2"}`}>
            {toast}
          </div>
        )}

        {/* terrain minimap: always on while playing, right
            side just below the top button + facility rows
            (it used to vanish in the whole workshop incl.
            spawn and sit 15.5rem down, so it read as
            missing). Tap opens the full map where reached
            workshop spots teleport. */}
        <button
          type="button"
          aria-label="ミニマップから全体マップを開く"
          onClick={openMap}
          style={started && !panelOpen && !hud?.inArena ? {
            // the minimap steps aside when the fox itself
            // is under it (a seal wall, an east climb
            // shelf): the fox is never hidden by the map
            opacity: hud && hud.mini.sx > 0.78 &&
              ((hud.mini.sy > 0.52) ||
                (hud.mini.sy > 0.14 && hud.mini.sy < 0.44 &&
                  under1024))
              ? 0.22
              : hud && narrowHud && hud.mini.sx > 0.6 &&
                  hud.mini.sy > 0.08 && hud.mini.sy < 0.34
                ? 0.22 : 1,
            transition: "opacity 180ms ease-out",
          } : { display: "none" }}
          className="cg-minimap cg-map-frame absolute right-2.5 top-[5.75rem] aspect-[3/2] w-36 overflow-hidden bg-[#0d1230]/80 p-0 active:bg-[#0d1230] sm:top-[10.75rem] sm:w-52 lg:bottom-40 lg:top-auto sm:[@media(max-height:720px)]:w-40"
        >
          <MiniMap hud={hud} onSpot={teleportToSpot} />
          <span className="absolute left-1 top-0.5 rounded bg-[#0d1230]/70 px-1 text-[0.6875rem] font-black text-[#e3c565]">
            {hud?.floorId === 10 ? "試し跳びの庭" : hud?.floorId === 9 ? "決闘場" : hud?.floorId === 8 ? "頂上" : hud?.floorId === 7 ? "秘回廊" : `${hud?.floorId ?? 1}階`}
          </span>
        </button>

        {/* latest chat line, quietly above the touch controls */}
        {chatPreview && !onlinePanel && !bulk && (
          <button
            type="button"
            aria-label="チャットを開く"
            onClick={() => openOnline("chat")}
            className="absolute bottom-40 left-3 max-w-[52vw] truncate rounded-full bg-[#1d2b45]/68 px-4 py-2.5 text-left text-[0.90625rem] font-black text-white/94 active:bg-[#1d2b45]/85"
          >
            {chatPreview}
          </button>
        )}
        {rival && started && !onlinePanel && !bulk && (
          <div className="pointer-events-none absolute bottom-40 right-3 max-w-[52vw] truncate rounded-full bg-[#6a1b9a]/72 px-4 py-2.5 text-[0.875rem] font-black text-white/95">
            ライバル {rival.name} {rival.time.toFixed(2)}秒
          </div>
        )}

        {/* 入口・店のそばで出るボタンと、エモート */}
        {started && !panelOpen && hud?.interact && (
          <button
            type="button"
            aria-label={`${hud.interact}（Eキー）`}
            onClick={() => gameRef.current?.interact()}
            className={`cg-interact absolute ${isMobileKeys ? "bottom-[11.75rem]" : "bottom-24"} right-3 max-w-[62vw] truncate whitespace-nowrap rounded-full bg-[#ffd93b] px-6 py-3.5 text-[1.0625rem] font-black text-[#5d4037] ring-2 ring-white/70 active:scale-[0.97] max-sm:bottom-[10.75rem] max-sm:max-w-[68vw] max-sm:px-3 max-sm:py-2 max-sm:text-[0.875rem]`}
          >
            {hud.interact}
            <span className="ml-2 rounded-md bg-[#5d4037]/15 px-1.5 py-0.5 text-[0.8125rem]">E</span>
          </button>
        )}
        {started && !panelOpen && !hud?.inCourse && (
          <button
            type="button"
            aria-label={`エモート「${hud?.emoteName ?? ""}」（Gキー）`}
            title={hud?.emoteName}
            onClick={() => (hud?.ownedEmotes.length ?? 0) > 0
              ? setEmoteWheel(true)
              : gameRef.current?.playEmote()}
            className={`cg-emote absolute ${bulk ? "hidden" : isMobileKeys ? `${hud?.interact ? "bottom-[15.75rem]" : "bottom-[14.25rem]"} left-[62%] h-11 -translate-x-1/2 px-3` : "bottom-24 left-3 h-14 px-4"} flex items-center gap-1.5 rounded-full bg-[#00695c]/78 text-[0.90625rem] font-black text-white ring-1 ring-white/40 active:bg-[#00695c] max-sm:bottom-[10.75rem] max-sm:left-2 max-sm:h-10 max-sm:translate-x-0 max-sm:px-2.5 max-sm:text-[0.84375rem]`}
          >
            <span aria-hidden="true" className="text-lg leading-none text-[#ffd93b]">★</span>
            エモート
            <span className="rounded-md bg-white/20 px-1 py-px text-[0.75rem]">G</span>
          </button>
        )}

        {emoteWheel && (
          <div className="absolute inset-0 z-50 flex items-end justify-center bg-[#1d2b45]/45 p-4 pb-safe" role="dialog" aria-label="エモート選択盤">
            <div className="w-full max-w-md rounded-[1.6rem] bg-white/97 p-4 ">
              <div className="text-[1.0625rem] font-black text-[#1d2b45]">エモートを選ぶ</div>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button type="button" aria-label="いつものあいさつを発動"
                  className="rounded-2xl bg-[#eceff1] px-3 py-3 text-left text-[0.96875rem] font-black text-[#1d2b45] active:scale-[0.98]"
                  onClick={() => { setEmoteWheel(false); gameRef.current?.playGreeting(); }}>
                  ★ いつものあいさつ
                </button>
                {EMOTE_SHOP.filter((d) => (hud?.emoteSlots ?? []).includes(d.id)).map((d) => (
                  <button key={d.id} type="button" aria-label={`エモート「${d.name}」を発動`}
                    className={`rounded-2xl px-3 py-3 text-left text-[0.96875rem] font-black active:scale-[0.98] ${hud?.equippedEmote === d.id ? "bg-[#00695c] text-white" : "bg-[#e0f2f1] text-[#1d2b45]"}`}
                    onClick={() => { setEmoteWheel(false); gameRef.current?.playEmoteById(d.id); }}>
                    ★ {d.name}
                  </button>
                ))}
              </div>
              <button type="button" aria-label="エモート選択盤を閉じる"
                className="mt-3 w-full rounded-full bg-[#37474f] py-3 text-[0.96875rem] font-black text-white active:scale-[0.98]"
                onClick={() => setEmoteWheel(false)}>
                閉じる
              </button>
            </div>
          </div>
        )}

        {/* 試し跳びの庭の道具（2026-12-24 便利化）: 庭の中
            だけで出る。武器一覧・技の入切・練習場所への
            移動・帰還が、入って2手以内で全部届く。 */}
        {started && !panelOpen && hud?.inPractice && (
          <button
            type="button"
            aria-label="試し跳びの庭の武器と技と場所を開く"
            onClick={() => setPracticePanel(true)}
            className={`absolute ${isMobileKeys ? "bottom-[11.75rem]" : "bottom-24"} left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-emerald-700/90 px-5 py-3 text-[0.96875rem] font-black text-white ring-1 ring-white/40 active:bg-emerald-700`}
          >
            武器と技と場所
          </button>
        )}
        {hud?.inPractice && practicePanel && (
          <div className="absolute inset-0 z-50 flex items-end justify-center bg-[#1d2b45]/45 p-3 pb-safe sm:items-center" role="dialog" aria-label="試し跳びの庭の武器と技と場所">
            <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-[1.6rem] bg-white/97 p-4">
              <div className="text-[1.125rem] font-black text-[#1d2b45]">
                試し跳びの庭
              </div>
              <p className="mt-0.5 text-[0.875rem] font-bold leading-snug text-[#607d8b]">
                武器も技も全部試せる。コインも所持状態も変わらない。Fキーは武器の攻撃、Qキーは星屑ロープ。被らない。
              </p>
              <div className="mt-3 text-[0.96875rem] font-black text-[#37474f]">
                庭で試す技（押すと入切が変わる）
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(hud?.abilities ?? []).map((a) => (
                  <button key={a.id} type="button"
                    aria-label={`技「${a.name}」は${a.on ? "ON" : "OFF"}。押すと切り替え`}
                    aria-pressed={a.on}
                    className={`rounded-full px-3.5 py-2 text-[0.90625rem] font-black active:scale-[0.97] ${a.on ? "bg-[#ffd93b] text-[#5d4037]" : "bg-[#eceff1] text-[#90a4ae] line-through"}`}
                    onClick={() => gameRef.current?.toggleTech(a.id)}>
                    {a.name} {a.on ? "ON" : "OFF"}
                  </button>
                ))}
              </div>
              <div className="mt-4 text-[0.96875rem] font-black text-[#37474f]">
                練習場所へ移動
              </div>
              <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {PRACTICE_ZONES.map((z) => (
                  <button key={z.id} type="button"
                    aria-label={`練習場所「${z.name}」へ移動する`}
                    className="rounded-2xl bg-[#e0f2f1] px-3 py-2 text-left text-[0.90625rem] font-black leading-tight text-[#1d2b45] active:scale-[0.98]"
                    onClick={() => {
                      gameRef.current?.warpPracticeZone(z.id);
                      setPracticePanel(false);
                    }}>
                    {z.name}
                    <span className="block text-[0.78125rem] font-bold text-[#607d8b]">
                      {z.desc}
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" aria-label="庭の入口へ戻る"
                  className="rounded-full bg-[#37474f] py-3 text-[0.9375rem] font-black text-white active:scale-[0.98]"
                  onClick={() => {
                    gameRef.current?.resetPractice();
                    setPracticePanel(false);
                  }}>
                  庭の入口へ戻る
                </button>
                <button type="button" aria-label="集いの広間へ戻る"
                  className="rounded-full bg-emerald-700 py-3 text-[0.9375rem] font-black text-white active:scale-[0.98]"
                  onClick={() => {
                    gameRef.current?.returnToWorkshop();
                    setPracticePanel(false);
                  }}>
                  集いの広間へ戻る
                </button>
              </div>
              <div className="mt-4 text-[0.96875rem] font-black text-[#37474f]">
                武器を試す（押すとすぐ手に持つ）
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {WEAPONS.map((w) => {
                  const current = hud?.weapon === w.id;
                  const owned = hud?.ownedWeapons.includes(w.id) ?? false;
                  return (
                    <button key={w.id} type="button"
                      aria-label={`武器「${w.name}」を試し使いする`}
                      className={`rounded-2xl px-3 py-2 text-left text-[0.90625rem] font-black leading-tight text-[#1d2b45] active:scale-[0.98] ${current ? "bg-emerald-700 text-white" : "bg-[#eceff1]"}`}
                      onClick={() => {
                        gameRef.current?.trialEquipWeapon(w.id);
                        setPracticePanel(false);
                      }}>
                      {w.name}
                      <span className={`block text-[0.78125rem] font-bold ${current ? "text-white/85" : "text-[#607d8b]"}`}>
                        {current ? "試し使い中" : owned ? "所持" : "未所持・無料で試せる"}
                      </span>
                    </button>
                  );
                })}
              </div>
              <button type="button" aria-label="試し跳びの庭のパネルを閉じる"
                className="mt-2 w-full rounded-full bg-[#eceff1] py-3 text-[0.9375rem] font-black text-[#37474f] active:scale-[0.98]"
                onClick={() => setPracticePanel(false)}>
                閉じる
              </button>
            </div>
          </div>
        )}

        {/* bulk buying by the speech bubble: x10 / x100 /
            as many as affordable, each with its exact
            sequential total and the next price, then a
            confirm step before anything is spent.
            cg-bulk-nofade-1228: the bulk bar is a purchase
            control with prices to read, and the fox stands
            on the workshop ground (the fade band) exactly
            while it is open, so the narrow-screen fade
            left it at 18% opacity and unreadable at 390px
            (measured on screen, all three review AIs
            flagged it). Interactive price UI never fades. */}
        {bulk && (
          <div className={`cg-bulk absolute ${isMobileKeys ? "bottom-[11.75rem] flex items-center gap-1.5 px-2 py-1" : "bottom-3 px-2.5 py-1.5"} left-1/2 w-[min(96vw,28rem)] -translate-x-1/2 rounded-2xl bg-[#141c3d]/88 text-white ring-1 ring-[#ffd93b]/60`}>
            <div className={`flex items-center justify-between gap-x-2 ${isMobileKeys ? "min-w-0 shrink gap-y-0" : "flex-wrap gap-y-1"}`}>
              <span className={`flex items-center gap-1.5 font-black text-[#ffe082] ${isMobileKeys ? "min-w-0 text-[0.78125rem]" : "flex-wrap text-[0.90625rem]"}`}>
                <span className={isMobileKeys ? "max-w-[6rem] truncate" : undefined}>{isMobileKeys ? bulk.title : `まとめ買い ・ ${bulk.title}`}</span>
                <span
                  className={`${isMobileKeys ? "hidden" : ""} rounded-full px-2 py-0.5 text-[0.78125rem] font-black text-white ring-1 ring-white/70 ${bulk.scope === "all" ? "bg-[#1b5e20]" : "bg-[#01579b]"}`}
                >
                  {bulk.scopeLabel}
                </span>
              </span>
              <span className={`${isMobileKeys ? "hidden" : ""} text-[0.8125rem] font-bold tabular-nums text-white/70`}>
                所持 {fmtLog10(bulk.purseLog)}枚
              </span>
            </div>
            {bulkSel ? (
              <div className={isMobileKeys ? "flex min-w-0 flex-1 items-center gap-1.5" : "mt-1.5"}>
                <div className="text-[0.90625rem] font-black leading-tight">
                  ×{fmtCoins(bulkSel.count)} 合計{fmtLog10(bulkSel.totalLog)}枚で買う？
                  <span className="ml-1.5 text-[0.8125rem] font-bold tabular-nums text-white/70">
                    次は{fmtLog10(bulkSel.nextLog)}枚
                  </span>
                </div>
                <div className={isMobileKeys ? "grid shrink-0 grid-cols-2 gap-1.5" : "mt-1.5 grid grid-cols-2 gap-2"}>
                  <button
                    type="button"
                    aria-label="まとめ買いをやめる"
                    onClick={() => setBulkConfirm(null)}
                    className="rounded-full bg-white/15 py-2 text-[0.9375rem] font-black text-white active:bg-white/30"
                  >
                    やめる
                  </button>
                  <button
                    type="button"
                    aria-label={`${bulk.title}（${bulk.scopeLabel}。${bulk.scopeDetail}）を${fmtCoins(bulkSel.count)}回ぶん、合計${fmtLog10(bulkSel.totalLog)}枚で買う`}
                    onClick={() => {
                      gameRef.current?.buyBulk(bulkSel.kind, bulkSel.ref, bulkSel.count);
                      setBulkConfirm(null);
                    }}
                    className="rounded-full bg-[#ffd93b] py-2 text-[0.9375rem] font-black text-[#5d4037] active:scale-[0.98]"
                  >
                    買う
                  </button>
                </div>
              </div>
            ) : (
              <div className={`${isMobileKeys ? "min-w-0 flex-1" : "mt-1"} grid grid-cols-3 gap-1.5`}>
                {bulk.options.map((o, oi) => {
                  const isMax = oi === bulk.options.length - 1;
                  const label = isMax
                    ? `買えるだけ ×${fmtCoins(o.count)}`
                    : `×${o.count}`;
                  return (
                    <button
                      key={`${o.count}-${isMax ? "max" : "fixed"}`}
                      type="button"
                      disabled={!o.affordable}
                      aria-label={`${bulk.title}（${bulk.scopeLabel}。${bulk.scopeDetail}）を${label}、合計${fmtLog10(o.totalLog)}枚で買う。買ったあとの次は${fmtLog10(o.nextLog)}枚`}
                      onClick={() =>
                        setBulkConfirm({
                          kind: bulk.kind, ref: bulk.ref,
                          count: o.count, total: o.total, next: o.next,
                          totalLog: o.totalLog, nextLog: o.nextLog,
                        })
                      }
                      className={`rounded-xl bg-[#f57c00]/90 leading-tight text-white active:scale-[0.98] disabled:bg-white/12 disabled:text-white/45 ${isMobileKeys ? "px-0.5 py-1" : "px-2 py-1.5"}`}
                    >
                      <span className={`block font-black ${isMobileKeys ? "whitespace-nowrap text-[0.75rem]" : "text-[0.9375rem]"}`}>{label}</span>
                      <span className={`block font-bold tabular-nums opacity-90 ${isMobileKeys ? "whitespace-nowrap text-[0.65625rem]" : "text-[0.78125rem]"}`}>
                        合計{fmtLog10(o.totalLog)}枚
                      </span>
                      <span className={`font-bold tabular-nums opacity-75 ${isMobileKeys ? "hidden" : "block text-[0.75rem]"}`}>
                        {o.affordable
                          ? `次は${fmtLog10(o.nextLog)}枚`
                          : o.count === 0
                            ? "1回も買えない"
                            : "コイン不足"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* spectate camera bar: mode, follow target, zoom, exit.
            Fighter touch pads hide while spectating — dragging
            the screen pans the free camera instead */}
        {started && hud?.inArena &&
          hud?.arenaMode === "spectate" && (
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-1.5 p-3 pb-safe">
            <div className="flex overflow-hidden rounded-full bg-[#1d2b45]/78 ring-1 ring-white/35" role="radiogroup" aria-label="観戦カメラの視点">
              {([
                ["all", "全体"],
                ["follow", "追従"],
                ["free", "自由"],
              ] as const).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={hud.specMode === mode}
                  aria-label={`観戦カメラを${label}視点にする`}
                  onClick={() => gameRef.current?.spectateSetMode(mode)}
                  className={`px-3.5 py-2.5 text-[0.9375rem] font-black ${
                    hud.specMode === mode
                      ? "bg-[#ffd93b] text-[#4e2a00]"
                      : "text-white active:bg-white/20"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label="前の選手を追う（Qキー）"
              onClick={() => gameRef.current?.spectateCycleTarget(-1)}
              className="rounded-full bg-[#1d2b45]/78 px-3 py-2.5 text-[0.9375rem] font-black text-white ring-1 ring-white/35 active:bg-[#1d2b45]"
            >
              ◀選手
            </button>
            <span className="max-w-[26vw] truncate rounded-full bg-black/45 px-2.5 py-2 text-[0.875rem] font-black text-[#ffe082]" aria-label="追従中の選手">
              {hud.specMode === "follow" && hud.specTarget
                ? hud.specTarget
                : hud.specMode === "free" ? "自由視点" : "全体"}
            </span>
            <button
              type="button"
              aria-label="次の選手を追う（Tabキー）"
              onClick={() => gameRef.current?.spectateCycleTarget(1)}
              className="rounded-full bg-[#1d2b45]/78 px-3 py-2.5 text-[0.9375rem] font-black text-white ring-1 ring-white/35 active:bg-[#1d2b45]"
            >
              選手▶
            </button>
            <button
              type="button"
              aria-label="観戦カメラをズームアウトする"
              onClick={() => gameRef.current?.spectateZoomBy(1 / 1.25)}
              className="h-10 w-10 rounded-full bg-[#1d2b45]/78 text-[1.125rem] font-black text-white ring-1 ring-white/35 active:bg-[#1d2b45]"
            >
              −
            </button>
            <span className="rounded-full bg-black/45 px-2 py-2 text-[0.84375rem] font-black tabular-nums text-white/90" aria-label={`観戦ズーム ${hud.specZoom}%`}>
              {hud.specZoom}%
            </span>
            <button
              type="button"
              aria-label="観戦カメラをズームインする"
              onClick={() => gameRef.current?.spectateZoomBy(1.25)}
              className="h-10 w-10 rounded-full bg-[#1d2b45]/78 text-[1.125rem] font-black text-white ring-1 ring-white/35 active:bg-[#1d2b45]"
            >
              ＋
            </button>
            <button
              type="button"
              aria-label="観戦をやめて決闘ロビーへ戻る（Escキー）"
              onClick={() => {
                if (gameRef.current?.leaveArena()) {
                  lockDuelInput();
                  openOnline("arena");
                }
              }}
              className="rounded-full bg-[#ffd93b] px-4 py-2.5 text-[0.96875rem] font-black text-[#4e2a00] ring-2 ring-white/70 active:scale-[0.97]"
            >
              ロビーへ戻る
            </button>
          </div>
        )}

        {/* touch controls: big keys, sized in vw with a cap
            so the left/right clusters can never overlap on a
            narrow phone, and grow on landscape/tablet.
            上 (jump/glide-rise) sits over ◀▶ on the left and
            again as the big right key — no missing up key. */}
        {started && !panelOpen && hud?.arenaMode !== "spectate" && isMobileKeys && (
          <div className="cg-touch absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-2.5 pb-safe">
            <div className="flex flex-col items-start gap-2">
              <button type="button" aria-label="上（↑キー・Wキー・跳ぶ・滑空で上昇）" className={`${touchBtn} flex ${isMobileKeys ? "h-[min(4.25rem,15vw)] w-[min(10rem,36vw)] whitespace-nowrap text-[1.6875rem] max-sm:h-[13vw] max-sm:w-[34vw] max-sm:text-[1.375rem]" : "h-14 w-36 text-xl"} flex-col items-center justify-center bg-[#f57c00]/85 leading-none active:bg-[#f57c00] max-sm:bg-[#f57c00]/65`} {...bind("jump")}>
                ↑ 上・跳ぶ
                <span className={`mt-0.5 font-black opacity-95 ${isMobileKeys ? "text-[0.9375rem]" : "text-[0.71875rem]"}`}>↑ / W</span>
              </button>
              <div className="flex gap-2">
                <button type="button" aria-label="左へ移動（←キー・Aキー）" className={`${touchBtn} flex ${isMobileKeys ? "h-[min(5.75rem,20vw)] w-[min(5.25rem,19vw)] text-5xl max-sm:h-[17vw] max-sm:w-[17vw] max-sm:text-4xl" : "h-16 w-16 text-2xl"} flex-col items-center justify-center leading-none`} {...bind("left")}>
                  ◀
                  <span className={`mt-1 font-black tracking-wide opacity-90 ${isMobileKeys ? "text-[0.9375rem]" : "text-[0.75rem]"}`}>← / A</span>
                </button>
                <button type="button" aria-label="右へ移動（→キー・Dキー）" className={`${touchBtn} flex ${isMobileKeys ? "h-[min(5.75rem,20vw)] w-[min(5.25rem,19vw)] text-5xl max-sm:h-[17vw] max-sm:w-[17vw] max-sm:text-4xl" : "h-16 w-16 text-2xl"} flex-col items-center justify-center leading-none`} {...bind("right")}>
                  ▶
                  <span className={`mt-1 font-black tracking-wide opacity-90 ${isMobileKeys ? "text-[0.9375rem]" : "text-[0.75rem]"}`}>→ / D</span>
                </button>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-end gap-2">
                <button type="button" aria-label="下（↓キー・Sキー）" className={`${touchBtn} flex ${isMobileKeys ? "h-[min(5rem,17vw)] w-[min(5rem,17vw)] text-4xl max-sm:h-[15vw] max-sm:w-[15vw] max-sm:text-3xl" : "h-14 w-14 text-lg"} flex-col items-center justify-center leading-none`} {...bind("down")}>
                  ↓
                  <span className="mt-0.5 text-[0.75rem] font-black opacity-90">下 / S</span>
                </button>
                {hud?.inPractice && (
                  <button type="button" aria-label="次の武器を試し使いする（]キー）" className={`${touchBtn} flex h-14 w-14 flex-col items-center justify-center bg-[#00838f]/85 text-[0.8125rem] font-black leading-none active:bg-[#00838f]`} onClick={() => gameRef.current?.cycleTrialWeapon(1)}>
                    武器切替
                    <span className="mt-1 text-[0.75rem] font-black opacity-90">]キー</span>
                  </button>
                )}
                {(hud?.inArena || hud?.inPractice) && hud.weapon2 && (
                  <button type="button" aria-label="武器を持ち替える（Rキー）" className={`${touchBtn} flex h-14 w-14 flex-col items-center justify-center bg-[#6a1b9a]/80 text-[0.8125rem] font-black leading-none active:bg-[#6a1b9a]`} onClick={() => gameRef.current?.switchWeapon()}>
                    持ち替え
                    <span className="mt-1 text-[0.75rem] font-black opacity-90">Rキー</span>
                  </button>
                )}
                {(hud?.inPractice ||
                  (hud?.abilities ?? []).some((a) => a.id === "rope" && a.owned)) && (
                  <button type="button" aria-label="星屑ロープ（Qキー）" className={`${touchBtn} flex ${isMobileKeys ? "h-[min(5.5rem,19vw)] w-[min(5.5rem,19vw)] text-[1.0625rem] max-sm:h-[18vw] max-sm:w-[18vw]" : "h-16 w-16 text-[0.9375rem]"} flex-col items-center justify-center bg-[#00838f]/80 font-black leading-none active:bg-[#00838f]`} {...bind("rope")}>
                    ロープ
                    <span className="mt-1 text-[0.75rem] font-black opacity-90">Qキー</span>
                  </button>
                )}
                {(hud?.inArena || hud?.inPractice) && (
                  <button type="button" aria-label="攻撃（Fキー）" className={`${touchBtn} flex ${isMobileKeys ? "h-[min(5.5rem,19vw)] w-[min(5.5rem,19vw)] text-[1.0625rem] max-sm:h-[18vw] max-sm:w-[18vw]" : "h-16 w-16 text-[0.9375rem]"} flex-col items-center justify-center bg-[#e53935]/80 font-black leading-none active:bg-[#e53935]`} {...bind("attack")}>
                    攻撃
                    <span className="mt-1 text-[0.75rem] font-black opacity-90">Fキー</span>
                  </button>
                )}
              </div>
              <div className="flex items-end gap-2">
                {(hud?.inArena || hud?.inPractice ||
                  (hud?.abilities ?? []).some((a) => a.id === "dash" && a.owned)) && (
                <button type="button" aria-label="ダッシュ（Shiftキー）" className={`${touchBtn} flex ${isMobileKeys ? "h-[min(6rem,21vw)] w-[min(6rem,21vw)] text-[1.0625rem] max-sm:h-[18vw] max-sm:w-[18vw]" : "h-14 w-16 text-[0.75rem]"} flex-col items-center justify-center font-black leading-none`} {...bind("dash")}>
                  <span>ダッシュ</span>
                  <span className="mt-1 text-[0.75rem] font-black opacity-90">Shift</span>
                </button>
                )}
                <button type="button" aria-label="ジャンプ（↑キー・Wキー・Space）" className={`${touchBtn} flex ${isMobileKeys ? "h-[min(6.5rem,23vw)] w-[min(6.5rem,23vw)] whitespace-nowrap text-[1.4375rem] max-sm:h-[20vw] max-sm:w-[20vw] max-sm:text-[1.25rem]" : "h-[4.25rem] w-20 text-base"} flex-col items-center justify-center bg-[#f57c00]/85 leading-none active:bg-[#f57c00] max-sm:bg-[#f57c00]/65`} {...bind("jump")}>
                  ↑ 跳ぶ
                  <span className={`mt-1 font-black opacity-90 ${isMobileKeys ? "text-[0.8125rem]" : "text-[0.71875rem]"}`}>上 ↑/W/Space</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* title / start overlay */}
        {!started && !panelOpen && (
          <div className={`cg-title-wrap absolute inset-0 flex overflow-y-auto px-4 pb-safe-offset-4 pt-safe-offset-4`}>
            <div className="cg-title-panel m-auto w-full max-w-md border border-[#c9a227]/80 bg-[#0d1230]/95 px-5 py-4 text-center text-white sm:px-7">
              <div className="mx-auto mb-3 flex items-center justify-center gap-3 text-[#c9a227]">
                <span className="h-px w-12 bg-[#c9a227]/70" />
                <span className="text-[0.9375rem] font-black tracking-[0.35em]">星屑の塔</span>
                <span className="h-px w-12 bg-[#c9a227]/70" />
              </div>
              <div className="cg-title-name font-display text-[2.0625rem] font-black leading-[1.15] sm:text-[2.75rem]">
                <span className="title-ink">コインゴースト</span>
                <br />
                <span className="title-ink">アスレワールド</span>
              </div>
              {wakingServer && (
                <div
                  className="mx-auto mt-4 max-w-sm border border-[#e3c565]/70 bg-[#e3c565]/10 px-4 py-3 text-[0.9375rem] font-black leading-relaxed text-[#f4ecd8]"
                  role="status"
                >
                  サーバーを起こしているよ…
                  <br />
                  誰も遊んでいないあいだ眠っているから、
                  最初の1回だけ1分くらい待ってね。
                </div>
              )}
              {bootError && (
                <div
                  className="mx-auto mt-4 max-w-sm border border-[#ef9a9a]/80 bg-[#c62828]/15 px-4 py-3 text-[0.9375rem] font-black leading-relaxed text-[#ffccbc]"
                  role="alert"
                >
                  読み込みでつまずいたから、塔の入口だけ先に開けたよ。
                  セーブは消えていない。遊んだ分は今回だけ保存されないから、
                  あとで開き直してね。
                </div>
              )}
              <button
                type="button"
                disabled={!loaded || googleAuth === null || googleReloginNeeded}
                onClick={start}
                className="cg-title-start font-display mt-4 w-full border border-[#e3c565] bg-gradient-to-b from-[#a8841c] to-[#6e5510] py-3.5 text-[1.375rem] font-black tracking-[0.2em] text-[#fff8e1] transition active:scale-[0.98] disabled:opacity-50"
              >
                {!loaded
                  ? "読み込み中…"
                  : googleAuth === null
                    ? "ログイン確認中…"
                    : googleReloginNeeded
                      ? "Googleで再ログインしてね"
                      : hasSave
                        ? `スロット${saveSlot}のつづきから遊ぶ`
                        : "塔へ入る"}
              </button>
              {googleReloginNeeded && (
                <p className="mx-auto mt-2 max-w-sm text-[0.90625rem] font-bold leading-relaxed text-[#ffccbc]">
                  Googleのログインが切れているよ。下のボタンで
                  もう一度ログインすると、セーブの続きから遊べる。
                </p>
              )}
              <div className="cg-title-entries mx-auto mt-3 grid max-w-sm grid-cols-3 gap-2">
                {hud?.duelUnlocked && (
                <button
                  type="button"
                  aria-label={`決闘場を開く（機械戦・オンライン戦・レート戦・武器${WEAPONS.length}種）`}
                  onClick={() => openOnline("arena")}
                  className="border border-[#ffd54f]/80 bg-[#283593]/92 px-1 py-3 text-[1rem] font-black text-white active:scale-[0.97] sm:text-[1.0625rem]"
                >
                  <span className="whitespace-nowrap">⚔ 決闘場</span>
                  <span className="block text-[0.71875rem] font-bold leading-snug text-white/85 sm:text-[0.78125rem]">
                    {onlineEnabled && onlineCount > 0
                      ? `いま${onlineCount}人オンライン`
                      : "機械戦とレート"}
                  </span>
                </button>
                )}
                <button
                  type="button"
                  aria-label="ギャンブルホール（独立した賭け場・777は777倍・パチンコ）へ行く"
                  onClick={() => openGamble()}
                  className="border border-[#ffd54f]/80 bg-[#6a1b9a]/90 px-1 py-3 text-[1rem] font-black text-white active:scale-[0.97] sm:text-[1.0625rem]"
                >
                  <span className="whitespace-nowrap">ギャンブル</span>
                  <span className="block text-[0.71875rem] font-bold leading-snug text-white/85 sm:text-[0.78125rem]">
                    777は777倍
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="遊び広場（厳選9種類・勝負レート・コイン道具屋）へ行く"
                  onClick={() => openPlay()}
                  className="border border-[#a5d6a7]/80 bg-[#2e7d32]/90 px-1 py-3 text-[1rem] font-black text-white active:scale-[0.97] sm:text-[1.0625rem]"
                >
                  <span className="whitespace-nowrap">遊び広場</span>
                  <span className="block text-[0.71875rem] font-bold leading-snug text-white/85 sm:text-[0.78125rem]">
                    9種類・勝負
                  </span>
                </button>
              </div>
              <div className="mx-auto mt-3 flex max-w-sm flex-wrap items-center justify-center gap-1.5 sm:gap-2" role="radiogroup" aria-label="操作する端末（タイトル）">
                <span className="shrink-0 whitespace-nowrap text-[0.875rem] font-black text-white/70">操作</span>
                {([["auto", "自動"], ["mobile", "携帯キー"], ["pc", "鍵盤操作"]] as const).map(([id, name]) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={deviceMode === id}
                    aria-label={`操作する端末を${name}にする（タイトル）`}
                    onClick={() => pickDeviceMode(id)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-3 py-2 text-[0.84375rem] font-black active:scale-[0.97] sm:px-3.5 sm:text-[0.90625rem] ${deviceMode === id ? "bg-[#ffd93b] text-[#4e2a00]" : "bg-white/12 text-white/85"}`}
                  >
                    {name}
                  </button>
                ))}
              </div>
              {/* 設定の入口はタイトル1画面目に置く (2026-12-28:
                  以前は引き継ぎコードとセーブスロットの下に
                  あって、タイトルから設定を開けないと
                  判定された) */}
              <button
                type="button"
                aria-label="タイトルから設定を開く"
                onClick={() => openSettings("title")}
                className="mx-auto mt-3 flex items-center justify-center gap-2 rounded-full border border-white/35 bg-white/12 px-6 py-2.5 text-[1rem] font-black text-white active:scale-[0.98]"
              >
                設定（画質・音量・技の入切）
              </button>
              {guardSettings(() => transferPanel(true),
                () => settingsSectionFallback("引き継ぎコード"))}
              {guardSettings(() => slotPicker(true),
                () => settingsSectionFallback("セーブスロット"))}
              {googleAuth?.configured && (
                googleAuth.loggedIn ? (
                  <p className="mt-2 text-center text-[0.875rem] font-bold text-[#a5d6a7]">
                    Googleログイン中{googleAuth.email ? `（${googleAuth.email}）` : ""}
                    ・セーブもログイン中のアカウントに残るから、別の端末でも続きが遊べる
                  </p>
                ) : (
                  <button
                    type="button"
                    aria-label="Googleでログインして今の狐を紐付ける"
                    onClick={() => void googleLogin()}
                    className="mx-auto mt-2 flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-[0.96875rem] font-black text-[#1d2b45] active:scale-[0.98]"
                  >
                    <span aria-hidden="true" className="font-black">
                      <span className="text-[#4285f4]">G</span>
                      <span className="text-[#ea4335]">o</span>
                      <span className="text-[#fbbc05]">o</span>
                      <span className="text-[#4285f4]">g</span>
                      <span className="text-[#34a853]">l</span>
                      <span className="text-[#ea4335]">e</span>
                    </span>
                    Googleでログイン（端末が変わっても同じ狐）
                  </button>
                )
              )}
              {shareMode && (
                <div className="mx-auto mt-4 max-w-sm border border-[#80deea]/60 bg-[#80deea]/10 px-4 py-3 text-left text-[0.90625rem] font-bold leading-relaxed text-[#e0f7fa]">
                  <div className="text-[0.96875rem] font-black text-[#80deea]">
                    共有版で遊んでいるよ
                  </div>
                  塔・工房{hud?.rebirthUnlocked ? "・転生" : ""}・ショップ{hud?.duelFound ? "・機械決闘" : ""}は
                  全部変わらず遊べる。{hud?.duelFound ? "オンライン決闘・" : ""}チャット・
                  ランキング・取引所・レートは共有版にはない。
                  セーブは今の端末のブラウザの中だけに残るから、
                  ブラウザのデータを消すとセーブも消える。
                  上の引き継ぎコードを作れば、サーバー版や別の
                  端末へセーブを移せるよ。
                </div>
              )}
              <div className="mx-auto mt-4 flex max-w-sm flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[0.9375rem] font-black text-[#e8ddc4]/80">
                {["翡翠", "黄昏", "蒼氷", "深淵", "紫苑", "星冠階段"]
                  .map((name, i) => ({ name, i }))
                  .filter(({ i }) => hud?.discovered.includes(i + 1) ?? i === 0)
                  .map(({ name, i }) => (
                    <span key={name} className={(hud?.emblems ?? 0) > i ? "text-[#e3c565]" : ""}>
                      {(hud?.emblems ?? 0) > i ? "◆" : "◇"} {name}
                    </span>
                  ))}
                {(hud?.crown || hud?.discovered.includes(8)) && (
                  <span className="text-[#e3c565]">◆ {hud?.crown ? "星冠" : "頂上"}</span>
                )}
                {hud?.hiddenFound && <span className="text-[#e58ab8]">◆ 秘回廊</span>}
              </div>
              {hud && hud.sealsTotal > 0 && (
                <p className="mt-2 text-[0.9375rem] font-black text-white/55">
                  集めた印 {hud.sealsTotal}個
                  {hud.starShards > 0 ? ` ・ 星のかけら ${hud.starShards}個` : ""}
                </p>
              )}
              {hud && hud.rebirthUnlocked && (hud.rebirths > 0 || hud.rebirthGain > 0) && (
                <p className="mx-auto mt-2 w-fit border border-[#a87fc4]/70 px-3.5 py-1.5 text-[0.9375rem] font-black text-[#d8c2ec]">
                  {hud.rebirths > 0
                    ? `転生${hud.rebirths}回 ・ 星の欠片${fmtCoins(hud.shards)}個 ・ すべてのコイン${fmtMul(hud.rebirthMul)}`
                    : `転生できる：星の欠片+${fmtCoins(hud.rebirthGain)}個（ポーズ画面か工房の転生ブロックから）`}
                </p>
              )}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-label="タイトルからマップを開く"
                  onClick={openMap}
                  className="border border-[#c9a227]/60 bg-white/8 py-3 text-[1.0625rem] font-black text-[#e8ddc4] active:scale-[0.97]"
                >
                  地図
                  <span className="block text-[0.78125rem] font-bold text-white/65">塔の断面図</span>
                </button>
                <button
                  type="button"
                  aria-label="タイトルからチャットを開く"
                  onClick={() => openOnline("chat")}
                  className="relative border border-[#c9a227]/60 bg-[#173a47] py-3 text-[1.0625rem] font-black text-white active:scale-[0.97]"
                >
                  チャット
                  <span className="block text-[0.78125rem] font-bold text-white/75">
                    {onlineCount > 0 ? `いま${onlineCount}人オンライン` : "みんなと話そう"}
                  </span>
                  {chatUnread > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 rounded-full bg-[#c0392b] px-2 py-0.5 text-[0.8125rem] font-black text-white">
                      {chatUnread}
                    </span>
                  )}
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openSettings("title")}
                  className="flex flex-1 items-center justify-center gap-2 border border-white/25 bg-white/8 py-2 pl-2 pr-3 text-[0.9375rem] font-black text-white active:scale-[0.98]"
                >
                  <span className="h-8 w-8 shrink-0">
                    <CharacterPreview skin={skinById(hud?.skin ?? "akagitsune")} />
                  </span>
                  {playerName} ・ 設定
                </button>
                <button
                  type="button"
                  aria-label={hud?.shopUnlocked ? "タイトルからショップを開く" : "ショップは2階クリアで開放"}
                  onClick={() => openShop()}
                  className={hud?.shopUnlocked
                    ? "shrink-0 border border-[#f57c00]/80 bg-[#f57c00]/85 px-4 py-2 text-[0.9375rem] font-black text-white active:scale-[0.98]"
                    : "shrink-0 border border-white/35 bg-white/15 px-4 py-2 text-[0.9375rem] font-black text-white/70 active:scale-[0.98]"}
                >
                  {hud?.shopUnlocked ? "ショップ" : "🔒 ？？？"}
                </button>
                {hud?.practiceUnlocked && (
                <button
                  type="button"
                  aria-label="試し跳びの庭へ行く"
                  onClick={() => enterPracticeFromUi()}
                  className="shrink-0 border border-emerald-300/70 bg-emerald-600/80 px-4 py-2 text-[0.9375rem] font-black text-white active:scale-[0.98]"
                >
                  試し跳びの庭
                </button>
                )}
                <button
                  type="button"
                  aria-label="星屑グランプリ（8人対戦ドリフトレース）へ行く"
                  onClick={openRace}
                  className="shrink-0 border border-[#ffd54f]/80 bg-[#c62828]/85 px-4 py-2 text-[0.9375rem] font-black text-white active:scale-[0.98]"
                >
                  星屑グランプリ
                </button>
                <button
                  type="button"
                  aria-label="勝負アリーナ（遊び広場の中・機械と直接対決するエアホッケー・バッティング・キック対決・ボクシング）へ直接行く"
                  onClick={() => openPlay(true)}
                  className="shrink-0 border border-[#f8bbd0]/80 bg-[#ad1457]/90 px-4 py-2 text-[0.9375rem] font-black text-white active:scale-[0.98]"
                >
                  勝負アリーナ
                </button>
                <button
                  type="button"
                  aria-label="ランキングを開く"
                  onClick={() => openOnline("ranking")}
                  className="shrink-0 border border-white/25 bg-white/8 px-4 py-2 text-[0.9375rem] font-black text-white active:scale-[0.98]"
                >
                  ランキング
                </button>
              </div>
              {deletedNotice && (
                <p className="mt-3 bg-[#f6dcdc] px-4 py-1.5 text-[0.96875rem] font-black text-[#8e2438]">
                  セーブデータを消した。値段も最初に戻ったよ
                </p>
              )}
              <p className="mt-3 text-[0.90625rem] font-bold text-white/50">
                {[
                  "←→ 移動", "上キー／Wキー ジャンプ", "Shiftキー ダッシュ", "↓ しゃがむ／なれ合い",
                  ...(hud?.abilities.some((a) => a.owned)
                    ? [`能力 ON/OFF ${hud.abilities.filter((a) => a.owned).map((a) => a.name).join("・")}`]
                    : []),
                  "E 入口と店",
                  hud?.shopUnlocked ? "B ショップ" : "B ？？？（2階クリアで開放）",
                  "G エモート", "M 地図", "T チャット",
                ].join(" ・ ")}
              </p>
            </div>
          </div>
        )}

        {/* offline earnings */}
        {offline !== null && started && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#1d2b45]/45 p-4">
            <div className="w-full max-w-sm rounded-[2rem] bg-white/97 p-6 text-center ">
              <div className="flex justify-center">
                <ItemIcon id="ghost" size={64} main="#0d3b4c" accent="#00acc1" />
              </div>
              <div className="mt-1 font-display text-[1.5rem] font-black text-[#1d2b45]">影狐の持ち帰り</div>
              <p className="mt-2 text-[1.0625rem] font-bold text-[#455a75]">
                留守のあいだも影狐が走り続けて
                <br />
                （表示の速さの75%ぶん）
              </p>
              {/* cg-no-earn-display: amount lives in the top-left total only */}
              <button
                type="button"
                className="mt-5 w-full rounded-full bg-[#039be5] py-3.5 text-base font-black text-white active:scale-[0.98]"
                onClick={() => setOffline(null)}
              >
                受け取る
              </button>
            </div>
          </div>
        )}

        {/* pause */}
        {paused && (
          <div data-cg-panel="pause" className="absolute inset-0 flex items-center justify-center bg-[#1d2b45]/55 p-4">
            <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-[2rem] bg-white/97 p-6 ">
              <div className="text-[1.75rem] font-black tracking-wide text-[#1d2b45]">ポーズ</div>
              <p className="mt-1 text-[1rem] font-bold leading-relaxed text-[#607d8b]">
                {hud ? hud.place + (hud.objective ? ` ・ ${hud.objective}` : "") : ""}
              </p>
              {/* stuck escape first: visible without scrolling */}
              <button
                type="button"
                aria-label="目覚めの場所へ戻る（コインと進み具合は変わらない）"
                className="mt-3 w-full rounded-full bg-[#2d6a80] py-3 text-[1rem] font-black text-white active:scale-[0.98]"
                onClick={() => {
                  if (hud?.onlineLocked) {
                    showToast("試合中は抜けられない。相手の切断か決着まで戦おう");
                    return;
                  }
                  closePause();
                  gameRef.current?.returnToSpawn();
                }}
              >
                目覚めの場所へ戻る
              </button>
              <div className="mt-2">
                <button
                  type="button"
                  className="w-full rounded-full bg-[#eceff1] py-3 text-[0.96875rem] font-black text-[#37474f] active:scale-[0.98]"
                  onClick={() => {
                    if (hud?.onlineLocked) {
                      showToast("試合中は抜けられない。相手の切断か決着まで戦おう");
                      return;
                    }
                    closePause();
                    gameRef.current?.returnToStage1();
                  }}
                >
                  1ステージへ戻る
                </button>
              </div>
              <button
                type="button"
                aria-label={inMatch ? "ショップは試合中使えない" : shopUnlocked ? "ポーズからショップを開く" : "ショップは2階クリアで開放"}
                disabled={inMatch}
                onClick={() => openShop()}
                className="mt-2 w-full rounded-full bg-[#f57c00] py-3 text-[1rem] font-black text-white active:scale-[0.98] disabled:opacity-40"
              >
                {inMatch ? "ショップは試合中使えない" : shopUnlocked ? "ショップを開く（どこからでも・Bキー）" : "🔒 ？？？（2階クリアで開放）"}
              </button>
              {(hud?.practiceUnlocked || hud?.inPractice) && (
              <button
                type="button"
                aria-label={hud?.inPractice ? "試し跳びの庭の入口へ戻る" : "試し跳びの庭へ行く"}
                disabled={inMatch}
                onClick={() => {
                  if (hud?.inPractice) {
                    closePause();
                    gameRef.current?.resetPractice();
                  } else enterPracticeFromUi();
                }}
                className="mt-2 w-full rounded-full bg-emerald-600 py-3 text-[1rem] font-black text-white active:scale-[0.98] disabled:opacity-40"
              >
                {hud?.inPractice
                  ? "試し跳びの庭の入口へ戻る（リセット）"
                  : "試し跳びの庭で練習する（技は全部使える）"}
              </button>
              )}
              <div className="mt-3 flex flex-wrap gap-1.5" aria-label="覚えた技">
                {(hud?.abilities ?? []).filter((a) => a.owned).length === 0 && (
                  <span className="flex h-8 items-center whitespace-nowrap rounded-lg bg-[#eceff1] px-2 text-[0.90625rem] font-black text-[#90a4ae]">
                    技はまだ覚えていない
                  </span>
                )}
                {(hud?.abilities ?? []).filter((a) => a.owned).map((a) => (
                  <button
                    key={a.name}
                    type="button"
                    aria-label={`${a.name}は${a.on ? "ON" : "OFF"}。タップで切り替え`}
                    aria-pressed={a.on}
                    onClick={() => gameRef.current?.toggleTech(a.id)}
                    className={`flex h-8 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[0.90625rem] font-black active:scale-[0.97] ${a.on ? "bg-[#ffd93b] text-[#5d4037]" : "bg-[#eceff1] text-[#90a4ae] line-through"}`}
                  >
                    <ItemIcon id={a.id} size={20} />
                    {a.name} {a.on ? "ON" : "OFF"}
                  </button>
                ))}
              </div>
              {hud && (hud.starShards > 0 || hud.discovered.length > 1) && (
                <p className="mt-2 text-[0.9375rem] font-black text-[#6a1b9a]">
                  探索の記録：見つけた場所{hud.discovered.length}か所
                  {hud.starShards > 0
                    ? ` ・ 星のかけら${hud.starShards}個（すべてのコイン+${hud.starShards}%）`
                    : ""}
                </p>
              )}
              <p className="mt-3 text-[0.96875rem] font-bold leading-relaxed text-[#607d8b]">
                技は新しい動きを覚えるもの。足の速さと跳ぶ高さは、
                設定で買えるスキン・ペット・エフェクト・帽子・服装のスキルで少しずつ上がる。
                {hud && (hud.gearSpeed > 0 || hud.gearJump > 0 || hud.gearCoin > 0)
                  ? `いまの合計は移動+${hud.gearSpeed}%・跳躍+${hud.gearJump}%・コイン+${hud.gearCoin}%。`
                  : ""}
              </p>
              <div className="mt-4 rounded-2xl bg-[#eceff1] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[1rem] font-black text-[#37474f]">セーブデータ</span>
                  <span
                    className={`text-right text-[0.90625rem] font-bold ${
                      saveStatus.kind === "error" ? "text-[#c62828]" : "text-[#607d8b]"
                    }`}
                    role="status"
                  >
                    {saveStatus.kind === "saving"
                      ? "保存中…"
                      : saveStatus.kind === "saved"
                        ? `${shareMode ? "今の端末に保存済み" : "保存済み"} ${new Date(saveStatus.at).toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
                        : saveStatus.kind === "error"
                          ? saveStatus.message
                          : "ふだんは自動で保存される"}
                  </span>
                </div>
                {!confirmDelete ? (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      className="rounded-full bg-[#039be5] py-3 text-[1.03125rem] font-black text-white active:scale-[0.98] disabled:opacity-50"
                      disabled={saveStatus.kind === "saving"}
                      onClick={() => void manualSave()}
                    >
                      今すぐ保存
                    </button>
                    <button
                      type="button"
                      className="rounded-full bg-white py-3 text-[1.03125rem] font-black text-[#c62828] ring-2 ring-[#ef9a9a] active:scale-[0.98]"
                      onClick={() => setConfirmDelete(true)}
                    >
                      セーブデータを消す
                    </button>
                  </div>
                ) : (
                  <div className="mt-2">
                    <p className="text-[0.96875rem] font-black leading-relaxed text-[#c62828]">
                      コイン・技・紋章・影狐{hud?.rebirthUnlocked ? "・転生と星の欠片" : ""}・スキン・ペット・エフェクト・帽子・服装、すべて消えて最初からになる。本当に消す？
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        className="rounded-full bg-white py-3 text-[1.03125rem] font-black text-[#37474f] ring-2 ring-[#cfd8dc] active:scale-[0.98]"
                        disabled={deleting}
                        onClick={() => setConfirmDelete(false)}
                      >
                        やめる
                      </button>
                      <button
                        type="button"
                        className="rounded-full bg-[#c62828] py-3 text-[1.03125rem] font-black text-white active:scale-[0.98] disabled:opacity-50"
                        disabled={deleting}
                        onClick={() => void deleteSaveData()}
                      >
                        {deleting ? "消している…" : "本当に消す"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
              {guardSettings(() => slotPicker(false), () => (
                <div className="mt-4 rounded-2xl bg-[#fff8e1] p-3.5 text-[0.9375rem] font-black text-[#6d5a1f] ring-1 ring-[#c9a227]">
                  セーブスロットの表示でつまずいた。セーブは消えていないよ。設定を閉じて開き直してみてね。
                </div>
              ))}
              {guardSettings(() => transferPanel(false), () => (
                <div className="mt-4 rounded-2xl bg-[#e1f5fe] p-3.5 text-[0.9375rem] font-black text-[#01579b] ring-1 ring-[#0277bd]">
                  引き継ぎコードの表示でつまずいた。セーブは消えていないよ。設定を閉じて開き直してみてね。
                </div>
              ))}
              {/* rebirth: opens at the first summit clear and
                  stays open; before that the panel, its name
                  and the blessings are all hidden. The trade
                  is spelled out and confirmed before anything
                  is given up; shards and blessings remain. */}
              {hud && hud.rebirthUnlocked && (
                <div id="rebirth-panel" className="mt-4 rounded-2xl bg-[#f3e5f5] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <span className="min-w-0 text-[1.0625rem] font-black text-[#4a148c]">
                      転生{hud.rebirths > 0 ? `（${hud.rebirths}回）` : ""}
                    </span>
                    <span className="min-w-0 text-right text-[0.90625rem] font-black text-[#6a1b9a]">
                      星の欠片 {fmtCoins(hud.shards)}個 ・ コイン{fmtMul(hud.rebirthMul)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[0.9375rem] font-bold leading-relaxed text-[#5e35b1]">
                    いまの人生を手放して、塔のふもとから新しい人生を始める。
                    コイン・技・工房の強化・刻印・影狐・紋章・星冠・最速記録はリセット。
                    集めた印・星の欠片と転生の特典は残り、欠片1個につきすべてのコインが永久に+20%になる。
                    稼いだコイン・紋章・印・星冠・隠し回廊が多いほど、もらえる欠片は増える。
                    転生は塔を1周クリア（頂上到達）で開放され、転生した後も開放済みのまま。
                    条件は星の欠片が1個以上集まること（紋章1つ、または生涯コイン12億枚で欠片1個）。
                  </p>
                  {!confirmRebirth ? (
                    <button
                      type="button"
                      disabled={hud.rebirthGain <= 0}
                      className="mt-2.5 w-full rounded-full bg-[#8e24aa] py-3 text-[1.0625rem] font-black text-white active:scale-[0.98] disabled:bg-[#ce93d8] disabled:opacity-70"
                      onClick={() => setConfirmRebirth(true)}
                    >
                      {hud.rebirthGain > 0
                        ? `転生する（星の欠片+${fmtCoins(hud.rebirthGain)}個 → コイン${fmtMul(1 + 0.2 * (hud.totalShards + hud.rebirthGain))}）`
                        : "まだ転生できない：星の欠片1個以上が条件（紋章1つ、または生涯12億枚）"}
                    </button>
                  ) : (
                    <div className="mt-2.5">
                      <p className="text-[0.96875rem] font-black leading-relaxed text-[#6a1b9a]">
                        本当に転生する？ いまの人生の進みはすべてリセットされて、
                        星の欠片+{fmtCoins(hud.rebirthGain)}個と引き換えに{hud.rebirths + 2}周目が始まる。
                      </p>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          className="rounded-full bg-white py-3 text-[1.03125rem] font-black text-[#37474f] ring-2 ring-[#cfd8dc] active:scale-[0.98]"
                          onClick={() => setConfirmRebirth(false)}
                        >
                          やめる
                        </button>
                        <button
                          type="button"
                          className="rounded-full bg-[#8e24aa] py-3 text-[1.03125rem] font-black text-white active:scale-[0.98]"
                          onClick={doRebirth}
                        >
                          本当に転生する
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="mt-3 space-y-2">
                    <div className="text-[0.9375rem] font-black text-[#4a148c]">
                      転生の特典（欠片で買う・一回限りのものと何段でも磨けるもの）
                    </div>
                    {hud.rebirthPerks.map((p) => (
                      <div key={p.id} className="grid gap-1">
                      <div
                        className="flex items-center gap-2.5 rounded-xl bg-white/85 px-3 py-2"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f3e5f5]">
                          <ItemIcon id={p.id} size={26} main="#4a148c" accent="#8e24aa" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[0.96875rem] font-black leading-tight text-[#37474f]">
                            {p.name}{p.once ? "（一回限り）" : ` 段階${fmtCoins(p.lv)}`}
                          </span>
                          <span className="block text-[0.875rem] font-bold leading-tight text-[#78909c]">
                            {p.desc}
                            {p.lv > 0 ? `（いま合計 ${p.total}）` : ""}
                          </span>
                        </span>
                        <button
                          type="button"
                          aria-label={`${p.name}を星の欠片${fmtCoins(p.cost)}個で買う`}
                          disabled={hud.shards < p.cost || (p.once && p.lv > 0)}
                          className="min-w-0 shrink rounded-full bg-[#6a1b9a] px-3 py-2 text-[0.90625rem] font-black tabular-nums text-white active:scale-[0.97] disabled:bg-[#b39ddb] disabled:opacity-70"
                          onClick={() => gameRef.current?.buyRebirthPerk(p.id)}
                        >
                          {p.once && p.lv > 0 ? "購入済み" : `欠片${fmtCoins(p.cost)}個`}
                        </button>
                      </div>
                      {!p.once && (() => {
                        const def = REBIRTH_PERKS.find((d) => d.id === p.id);
                        if (!def) return null;
                        return (
                          <BulkRow options={[10, 100, -1].map((want) => {
                            const q = rebirthPerkBulkQuote(def, p.lv, want, hud.shards);
                            return {
                              label: want < 0 ? `買えるだけ×${fmtCoins(q.count)}`
                                : q.count < want ? `×${want}→${fmtCoins(q.count)}段` : `×${want}`,
                              count: q.count,
                              totalText: q.count > 0 ? `欠片${fmtCoins(q.total)}個` : "足りない",
                              aria: `${p.name}を${fmtCoins(q.count)}段まとめて買う（欠片${fmtCoins(q.total)}個・買ったあとの次は欠片${fmtCoins(q.next)}個）`,
                              onBuy: () => gameRef.current?.buyRebirthPerk(p.id, want),
                            };
                          })} />
                        );
                      })()}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="rounded-full bg-[#eceff1] py-3.5 text-[1rem] font-black text-[#37474f] active:scale-[0.98]"
                  onClick={() => {
                    closePause();
                    setHelp(true);
                  }}
                >
                  旅の手引き
                </button>
                <button
                  type="button"
                  className="rounded-full bg-[#eceff1] py-3.5 text-[1rem] font-black text-[#37474f] active:scale-[0.98]"
                  onClick={() => openSettings("pause")}
                >
                  設定（スキン・ペット・エフェクト・帽子・服装）
                </button>
                <button
                  type="button"
                  className="rounded-full bg-[#f57c00] py-3.5 text-[1.0625rem] font-black text-white active:scale-[0.98]"
                  onClick={closePause}
                >
                  つづける
                </button>
              </div>
            </div>
          </div>
        )}

        {/* settings: skins / pets / effects for coins, render quality, sound.
            The panel JSX is built through guardSettings: its
            expressions run during App's own render, where the
            SettingsBoundary cannot catch them, and one bad
            value in a mature save took the whole game to the
            error screen on open (2026-12-28). A throw now
            degrades to the fallback panel below, game alive. */}
        {settings && guardSettings(() => (
          <SettingsBoundary onClose={closeSettings}>
          <div data-cg-panel="settings" className="absolute inset-0 z-[80] flex items-center justify-center bg-[#1d2b45]/55 p-4">
            <div className="max-h-full w-full max-w-lg touch-pan-y overflow-y-auto overscroll-contain rounded-[2rem] bg-white/97 p-6 pt-0 ">
              <div className="cg-settings-head sticky top-0 z-10 -mx-6 flex items-center justify-between gap-3 bg-white px-6 pb-2 pt-5">
                <div className="font-display text-[1.5rem] font-black text-[#1d2b45]">設定</div>
                <button
                  type="button"
                  aria-label="設定を閉じる"
                  className="shrink-0 rounded-full bg-[#f57c00] px-5 py-2 text-[0.9375rem] font-black text-white active:scale-[0.97]"
                  onClick={closeSettings}
                >
                  閉じる
                </button>
              </div>
              {/* cheat code entry first in settings (2026-12-30
                  user: 「チートの欄がなくなっている」— it was
                  buried at the bottom under volume/autosave) */}
              {guardSettings(() => (<>
              <div className="mt-3 rounded-2xl bg-[#263238] p-3.5 text-white">
                <div className="text-[1.03125rem] font-black">チートコード（開発者専用）</div>
                {!devUnlocked ? (
                  <>
                    <p className="mt-1 text-[0.875rem] font-bold leading-relaxed text-white/65">
                      チートコードを入れるとチートが使える
                    </p>
                    <div className="mt-2 flex gap-2">
                      <input
                        {...FIELDS.devCheat.code}
                        type="password"
                        inputMode="numeric"
                        autoComplete="off"
                        value={devCode}
                        onChange={(e) => { setDevCode(e.target.value); setDevError(""); }}
                        onKeyDown={(e) => { if (e.key === "Enter") unlockDev(); }}
                        aria-label="チートコード"
                        placeholder="チートコード"
                        className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2.5 text-[0.96875rem] font-bold text-white placeholder:text-white/40 ring-1 ring-white/25"
                      />
                      <button
                        type="button"
                        aria-label="開発者モードを解錠する"
                        className="shrink-0 rounded-full bg-[#ffd93b] px-4 py-2.5 text-[0.96875rem] font-black text-[#4e2a00] active:scale-[0.97]"
                        onClick={unlockDev}
                      >
                        解錠
                      </button>
                    </div>
                    {devError && <p className="mt-1.5 text-[0.875rem] font-black text-[#ff8a80]">{devError}</p>}
                  </>
                ) : (
                  <>
                    <p className="mt-1 text-[0.875rem] font-bold leading-relaxed text-white/65">
                      チート有効中。押すとすぐ反映する（再読み込みなし）
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {([
                        { label: "コイン+1億枚", kind: "coins1m" },
                        { label: "コイン+100億枚", kind: "coins100m" },
                        { label: "コイン+1兆枚", kind: "coins10b" },
                        { label: "全武器入手・全段階+10", kind: "weapons" },
                        { label: "体力強化+10・ブーツ/羽根最大", kind: "hp" },
                        { label: "全ての技を習得", kind: "abilities" },
                        { label: "全ステージ解放・クリア済み", kind: "unlock" },
                        { label: "星の欠片+100・祭壇段階+1", kind: "shards" },
                        { label: "印を全部ゲット・報酬刻印段階+10", kind: "seals" },
                      ] as const).map((c) => (
                        <button
                          key={c.label}
                          type="button"
                          aria-label={`チート：${c.label}`}
                          onClick={() => void runDevCheat(c.kind)}
                          className="min-h-11 rounded-xl bg-white/12 px-2 py-2 text-[0.90625rem] font-black text-white ring-1 ring-white/25 active:brightness-150"
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                    {devError && <p className="mt-1.5 text-[0.875rem] font-black text-[#ff8a80]">{devError}</p>}
                    <button
                      type="button"
                      aria-label="開発者モードを閉じる"
                      className="mt-2 w-full rounded-full bg-white/10 py-2 text-[0.875rem] font-black text-white/70 active:brightness-150"
                      onClick={() => {
                        localStorage.removeItem("dev-code");
                        setDevUnlocked(false);
                      }}
                    >
                      開発者モードを閉じる
                    </button>
                  </>
                )}
              </div>
              </>), () => settingsSectionFallback("チートコード"))}
              {guardSettings(() => (<>
              <div className="mt-3 text-[1.0625rem] font-black text-[#37474f]">
                携帯モード／パソコンモード
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="操作する端末">
                {([
                  ["auto", "自動", "端末に合わせる"],
                  ["mobile", "携帯", "操作キーを大きく"],
                  ["pc", "パソコン", "キーボードで操作"],
                ] as const).map(([id, name, desc]) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={deviceMode === id}
                    aria-label={`操作する端末を${name}にする`}
                    onClick={() => pickDeviceMode(id)}
                    className={`rounded-2xl px-2 py-2.5 text-center active:scale-[0.97] ${
                      deviceMode === id
                        ? "bg-[#1d2b45] text-white ring-4 ring-[#ffd93b]"
                        : "bg-[#eceff1] text-[#37474f]"
                    }`}
                  >
                    <span className="block text-[1.0625rem] font-black">{name}</span>
                    <span className={`mt-0.5 block text-[0.78125rem] font-bold leading-snug ${deviceMode === id ? "text-white/75" : "text-[#78909c]"}`}>
                      {desc}
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[0.875rem] font-bold leading-snug text-[#78909c]">
                携帯では左右・上（跳ぶ）・下・ダッシュのキーが大きくなる。パソコンでは画面のキーを消してキーボード操作に集中できる。
              </p>
              </>), () => settingsSectionFallback("操作する端末"))}
              {guardSettings(() => slotPicker(false), () => (
                <div className="mt-4 rounded-2xl bg-[#fff8e1] p-3.5 text-[0.9375rem] font-black text-[#6d5a1f] ring-1 ring-[#c9a227]">
                  セーブスロットの表示でつまずいた。セーブは消えていないよ。設定を閉じて開き直してみてね。
                </div>
              ))}
              {guardSettings(() => transferPanel(false), () => (
                <div className="mt-4 rounded-2xl bg-[#e1f5fe] p-3.5 text-[0.9375rem] font-black text-[#01579b] ring-1 ring-[#0277bd]">
                  引き継ぎコードの表示でつまずいた。セーブは消えていないよ。設定を閉じて開き直してみてね。
                </div>
              ))}
              {guardSettings(() => (<>
              <div className="mt-4 rounded-2xl bg-[#f4ecd8] px-3.5 py-3 ring-1 ring-[#c9a227]/60">
                <label htmlFor="account-name" className="text-[1rem] font-black text-[#3d2f08]">
                  アカウント名（オンライン・チャット・ランキングに表示）
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="account-name"
                    value={playerName}
                    maxLength={12}
                    onChange={(e) => changePlayerName(e.target.value)}
                    onBlur={() => {
                      if (!playerName.trim()) changePlayerName("名無しの狐");
                      commitPlayerName();
                    }}
                    aria-label="アカウント名"
                    className="min-w-0 flex-1 rounded-full bg-white px-4 py-2.5 text-[1.0625rem] font-black text-[#1d2b45] outline-none ring-[#c9a227] focus:ring-2"
                  />
                  <button
                    type="button"
                    className="shrink-0 rounded-full bg-[#a8841c] px-4 py-2.5 text-[0.96875rem] font-black text-white active:scale-[0.97]"
                    onClick={() => {
                      if (!playerName.trim()) changePlayerName("名無しの狐");
                      commitPlayerName();
                      showToast(`名前を「${playerName.trim() || "名無しの狐"}」にした`);
                    }}
                  >
                    決定
                  </button>
                </div>
                <p className="mt-1 text-[0.875rem] font-bold text-[#8a7a4a]">
                  変更はすぐ保存され、オンラインの表示にも反映される。
                  再読み込み・再入場しても同じアカウントで戻れる。
                </p>
                <p className="mt-1 text-[0.875rem] font-bold tabular-nums text-[#8a7a4a]">
                  公開ID {String(playerId ?? "").slice(0, 8)}…
                  {accountInfo
                    ? ` ・ レート ${hud?.rating ?? accountInfo.rating}（${hud?.ratedWins ?? accountInfo.ratedWins}勝${hud?.ratedLosses ?? accountInfo.ratedLosses}敗） ・ 取引所 ${fmtCoins(accountInfo.wallet)}枚`
                    : " ・ サーバーと照合中…"}
                </p>
              </div>
              {googleAuth?.configured && (
                <div className="mt-3 rounded-2xl bg-white px-3.5 py-3 ring-1 ring-[#cfd8dc]">
                  <div className="text-[1rem] font-black text-[#1d2b45]">
                    Googleアカウント
                  </div>
                  {googleAuth.loggedIn ? (
                    <>
                      <p className="mt-0.5 text-[0.875rem] font-bold leading-relaxed text-[#607d8b]">
                        {googleAuth.email || "Google"} でログイン中。
                        セーブ（3スロット）・名前・レート・財布・取引は
                        Googleアカウントに紐付いて保存される。別の端末でも
                        同じGoogleで入れば続きが遊べる。ログアウトしても
                        セーブは消えず、今の端末の狐で変わらず遊べる。
                      </p>
                      <button
                        type="button"
                        aria-label="Googleからログアウトする"
                        onClick={() => void googleLogout()}
                        className="mt-2 w-full rounded-full bg-white py-2.5 text-[0.96875rem] font-black text-[#37474f] ring-1 ring-[#b0bec5] active:scale-[0.98]"
                      >
                        ログアウト
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="mt-0.5 text-[0.875rem] font-bold leading-relaxed text-[#607d8b]">
                        紐付けると、別の端末・ブラウザでも同じ狐
                        （セーブ・名前・レート・財布）で続きができる。
                        初めての紐付けでは、いまの狐が変わらずに
                        Googleアカウントの狐になる。すでに別の狐に
                        紐付いているGoogleで入ると、紐付いた狐に切り替わる
                        （心配なら先に引き継ぎコードを書き出してね）。
                      </p>
                      <button
                        type="button"
                        aria-label="Googleでログインして今の狐を紐付ける"
                        onClick={() => void googleLogin()}
                        className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-white py-2.5 text-[1rem] font-black text-[#1d2b45] ring-1 ring-[#b0bec5] active:scale-[0.98]"
                      >
                        <span aria-hidden="true" className="text-[1.125rem] font-black">
                          <span className="text-[#4285f4]">G</span>
                          <span className="text-[#ea4335]">o</span>
                          <span className="text-[#fbbc05]">o</span>
                          <span className="text-[#4285f4]">g</span>
                          <span className="text-[#34a853]">l</span>
                          <span className="text-[#ea4335]">e</span>
                        </span>
                        Googleでログイン
                      </button>
                    </>
                  )}
                </div>
              )}
              <button
                type="button"
                aria-label="ショップを開く"
                onClick={() => openShop()}
                className="mt-3 w-full rounded-full bg-[#f57c00] py-3 text-[1.0625rem] font-black text-white active:scale-[0.98]"
              >
                ショップで武器・キャラ・装備を買う
              </button>
              </>), () => settingsSectionFallback("アカウント"))}
              {guardSettings(() => (<>
              {(hud?.abilities ?? []).some((a) => a.owned) && (
              <div className="mt-4 rounded-2xl bg-[#e1f5fe] px-4 py-3.5 ring-2 ring-[#0277bd]/45">
                <span className="block text-[1.125rem] font-black text-[#01579b]">
                  能力 ON/OFF
                </span>
                <span className="mt-0.5 block text-[0.90625rem] font-bold leading-snug text-[#0277bd]">
                  OFFの能力は発動しない。1〜5キー・能力チップでも切替できる
                </span>
                <div className="mt-2.5 grid gap-2">
                  {(hud?.abilities ?? []).map((a, i) => a.owned && (
                    <div key={a.id} className="flex items-center justify-between gap-3">
                      <span className="text-[1.0625rem] font-black text-[#37474f]">
                        {a.name}
                        <span className="ml-1.5 text-[0.8125rem] font-bold text-[#90a4ae]">
                          {i + 1}キー{a.id === "glide" ? "・Vキー" : ""}
                        </span>
                      </span>
                      <button
                        type="button"
                        aria-label={`${a.name}を${a.on ? "OFF" : "ON"}にする`}
                        aria-pressed={a.on}
                        onClick={() => gameRef.current?.toggleTech(a.id)}
                        className={`min-w-[76px] shrink-0 rounded-full px-5 py-2.5 text-[1.03125rem] font-black text-white active:scale-[0.97] ${a.on ? "bg-[#0277bd]" : "bg-[#90a4ae]"}`}
                      >
                        {a.on ? "ON" : "OFF"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              )}
              </>), () => settingsSectionFallback("能力ON/OFF"))}
              {guardSettings(() => (<>
              {hud?.rebirthUnlocked && (<>
              <div className="mt-5 text-[1.0625rem] font-black text-[#37474f]">
                星屑の祭壇（余ったコインの使い道）
              </div>
              <div className="mt-2 rounded-2xl bg-[#ede7f6] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span className="flex min-w-0 items-center gap-1.5 text-[1.03125rem] font-black text-[#4527a0]">
                    <SectionBoundary><ItemIcon id="hoshi" size={20} /></SectionBoundary>
                    {(hud?.altarLv ?? 0) > 0
                      ? `祭壇 段階${fmtShort(hud?.altarLv ?? 0)} ・ すべてのコイン+${fmtLog10(Math.log10(hud?.altarLv ?? 1) + Math.log10(2))}%`
                      : "まだ注いでいない"}
                  </span>
                  {(hud?.altarDonated ?? 0) > 0 && (
                    <span className="min-w-0 text-right text-[0.84375rem] font-bold tabular-nums text-[#7e57c2]">
                      累計 {fmtPurse(hud?.altarDonated ?? 0)}枚
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[0.90625rem] font-bold leading-relaxed text-[#5e35b1]">
                  余ったコインを注ぐと、塔に灯火・旗・花火・金色のきらめきが増えて、
                  すべてのコインが永久に+2%ずつ増える。値段は1段ごとに7倍で天井なし。
                  祭壇と装飾は消えない。
                </p>
                <button
                  type="button"
                  aria-label={`星屑の祭壇にコイン${fmtLog10(hud?.altarCostLog ?? 6)}枚を注ぐ`}
                  disabled={(hud?.purseLog ?? -1) < (hud?.altarCostLog ?? 6)}
                  onClick={() => gameRef.current?.donateAltar()}
                  className="mt-2.5 w-full rounded-full bg-[#7b1fa2] py-3 text-[1.03125rem] font-black text-white active:scale-[0.98] disabled:bg-[#ce93d8] disabled:opacity-70"
                >
                  {(hud?.purseLog ?? -1) >= (hud?.altarCostLog ?? 6)
                    ? `注ぐ（${fmtLog10(hud?.altarCostLog ?? 6)}枚 → 段階${fmtShort((hud?.altarLv ?? 0) + 1)}）`
                    : `注ぐには${fmtLog10(hud?.altarCostLog ?? 6)}枚必要`}
                </button>
                <div className="mt-2">
<SectionBoundary label="星屑の祭壇のまとめ注ぎ">                  <BulkRow options={stackBulkOptions(
                    "星屑の祭壇", 30_000_000, 7, hud?.altarLv ?? 0,
                    hud?.purseLog ?? -Infinity,
                    (count) => gameRef.current?.donateAltar(count))} /></SectionBoundary>
                </div>
              </div>
              </>)}
              </>), () => settingsSectionFallback("星屑の祭壇"))}
              {guardSettings(() => (<>
              <div className="mt-5 text-[1.0625rem] font-black text-[#37474f]">
                画質とラグ
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="画質">
                {QUALITY_OPTIONS.map((q) => {
                  const selected = (hud?.quality ?? "auto") === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={`画質を${q.name}にする`}
                      onClick={() => gameRef.current?.setQuality(q.id)}
                      className={`rounded-2xl px-2 py-2.5 text-center active:scale-[0.97] ${
                        selected
                          ? "bg-[#1d2b45] text-white ring-4 ring-[#ffd93b]"
                          : "bg-[#eceff1] text-[#37474f]"
                      }`}
                    >
                      <span className="block text-[1.0625rem] font-black">{q.name}</span>
                      <span className={`mt-0.5 block text-[0.78125rem] font-bold leading-snug ${selected ? "text-white/75" : "text-[#78909c]"}`}>
                        {q.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 text-[1.0625rem] font-black text-[#37474f]">
                カートの画質
              </div>
              <p className="mt-0.5 text-[0.875rem] font-bold leading-snug text-[#78909c]">
                星屑グランプリだけの画質。最高（4K）は3840×2160相当の画素数で描き、解像度を落とさない。
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="カートの画質">
                {KART_QUALITY_OPTIONS.map((q) => {
                  const selected = (hud?.kartQuality ?? "follow") === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={`カートの画質を${q.name}にする`}
                      onClick={() => gameRef.current?.setKartQuality(q.id)}
                      className={`rounded-2xl px-2 py-2.5 text-center active:scale-[0.97] ${
                        selected
                          ? "bg-[#1d2b45] text-white ring-4 ring-[#ffd93b]"
                          : "bg-[#eceff1] text-[#37474f]"
                      }`}
                    >
                      <span className="block text-[1.0625rem] font-black">{q.name}</span>
                      <span className={`mt-0.5 block text-[0.78125rem] font-bold leading-snug ${selected ? "text-white/75" : "text-[#78909c]"}`}>
                        {q.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[0.875rem] font-bold leading-snug text-[#78909c]">
                {hud && hud.fps > 0 ? `いま毎秒約${hud.fps}コマ。` : ""}
                {hud
                  ? `内部解像度${Math.round((hud.renderScale ?? 0) * 100)}%・描画${(hud.drawMs ?? 0).toFixed(1)}ミリ秒（背景/地形/小物/狐/吹き出し ${hud.drawParts ?? ""}ミリ秒）・更新${(hud.updateMs ?? 0).toFixed(1)}ミリ秒・静止画キャッシュ${hud.cacheTiles ?? 0}枚。${hud.rawPct ?? ""}。`
                  : ""}
                {hud && hud.inputSamples > 0
                  ? `入力遅延 平均${hud.inputMs ?? 0}ミリ秒（最大${hud.inputMaxMs ?? 0}ミリ秒・${hud.inputSamples}回）＝キュー${hud.inputQueueMs ?? 0}＋フレーム待ち${hud.inputWaitMs ?? 0}＋更新${hud.inputUpdateMs ?? 0}＋描画${hud.inputDrawMs ?? 0}ミリ秒。`
                  : ""}
                影狐の稼ぎと留守中の持ち帰りはサーバーで計算して保存するので、端末は描画と操作に集中できる。
                低性能な端末では「軽量」か「パフォーマンス」がおすすめ。静止画はキャッシュ描画で、
                重いときは解像度と装飾を自動で間引いてフレームレートを守る。
              </p>
              <div className="mt-3 rounded-2xl bg-[#eef6ff] p-3 ring-1 ring-[#90caf9]">
                <div className="text-[1.03125rem] font-black text-[#0d47a1]">
                  動作の計測
                </div>
                <p className="mt-1 text-[0.875rem] font-bold leading-relaxed text-[#455a75]">
                  計測を始めて設定を閉じ、普段どおり遊んで設定へ戻ると、
                  直近60秒の画面・画質・描画回数・描画間隔・
                  入力遅延をまとめる。計測中以外は記録せず、セーブへ書かない。
                </p>
                <button
                  type="button"
                  aria-label={measurementOn
                    ? "動作の計測を止めて結果を表示する"
                    : "動作を計測する"}
                  aria-pressed={measurementOn}
                  onClick={toggleMeasurement}
                  className={`mt-2 w-full rounded-full py-2.5 text-[0.96875rem] font-black text-white active:scale-[0.98] ${measurementOn ? "bg-[#c62828]" : "bg-[#1565c0]"}`}
                >
                  {measurementOn
                    ? "計測を止めて結果を表示する"
                    : "動作を計測する"}
                </button>
                {measurementOn && (
                  <p className="mt-2 text-[0.875rem] font-black text-[#c62828]" role="status">
                    計測中。設定を閉じて遊んでね。設定へ戻ると結果が更新される。
                  </p>
                )}
                {measurementReport && (
                  <>
                    <textarea
                      ref={measurementTextRef}
                      readOnly
                      rows={6}
                      value={measurementReport.text}
                      aria-label="動作計測の結果"
                      className="mt-2 w-full min-w-0 resize-y rounded-xl bg-white px-3 py-2 text-[0.8125rem] font-bold leading-relaxed text-[#263238] outline-none ring-1 ring-[#bbdefb]"
                    />
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-label="動作計測の結果を更新する"
                        onClick={refreshMeasurement}
                        className="rounded-full bg-white px-3 py-2.5 text-[0.9375rem] font-black text-[#1565c0] ring-1 ring-[#90caf9] active:scale-[0.98]"
                      >
                        結果を更新する
                      </button>
                      <button
                        type="button"
                        aria-label="動作計測の結果をコピーする"
                        onClick={() => void copyMeasurement()}
                        className="rounded-full bg-[#1565c0] px-3 py-2.5 text-[0.9375rem] font-black text-white active:scale-[0.98]"
                      >
                        {measurementCopied
                          ? "コピーした！"
                          : "計測結果をコピーする"}
                      </button>
                    </div>
                  </>
                )}
              </div>
              <div className="mt-3 rounded-2xl bg-[#eef6ff] p-3 ring-1 ring-[#90caf9]">
                <div className="text-[1.03125rem] font-black text-[#0d47a1]">
                  自動通し計測
                </div>
                <p className="mt-1 text-[0.875rem] font-bold leading-relaxed text-[#455a75]">
                  新規150枚の計測専用状態で、頂上まで自動で進めて計測する。
                  本セーブへ書かない。実時間は2分以内が目安。
                  見本画面は実画面に表示して、カクつきの回数まで測る。
                  計測のあいだ塔の操作は止まる。
                </p>
                <button
                  type="button"
                  aria-label={autoRunning
                    ? "自動通し計測を中止する"
                    : "自動で通し計測する"}
                  aria-pressed={autoRunning}
                  onClick={() => {
                    if (autoRunning) autoCancelRef.current = true;
                    else void startAutoMeasure();
                  }}
                  className={`mt-2 w-full rounded-full py-2.5 text-[0.96875rem] font-black text-white active:scale-[0.98] ${autoRunning ? "bg-[#c62828]" : "bg-[#1565c0]"}`}
                >
                  {autoRunning ? "計測を中止する" : "自動で通し計測する"}
                </button>
                {autoRunning && autoProgress && (
                  <p className="mt-2 text-[0.875rem] font-black text-[#c62828]" role="status">
                    {autoProgress.phaseLabel}・ゲーム内
                    {Math.floor(autoProgress.gameSeconds / 3600)}時間
                    {Math.floor((autoProgress.gameSeconds % 3600) / 60)}分・
                    周回{autoProgress.laps}回
                  </p>
                )}
                {autoResult && (
                  <>
                    <textarea
                      ref={autoTextRef}
                      readOnly
                      rows={10}
                      value={autoResult.text}
                      aria-label="自動通し計測の結果"
                      className="mt-2 w-full min-w-0 resize-y rounded-xl bg-white px-3 py-2 text-[0.8125rem] font-bold leading-relaxed text-[#263238] outline-none ring-1 ring-[#bbdefb]"
                    />
                    <button
                      type="button"
                      aria-label="自動通し計測の結果をコピーする"
                      onClick={() => void copyAutoMeasure()}
                      className="mt-2 w-full rounded-full bg-[#1565c0] px-3 py-2.5 text-[0.9375rem] font-black text-white active:scale-[0.98]"
                    >
                      {autoCopied
                        ? "コピーした！"
                        : "自動通し計測の結果をコピーする"}
                    </button>
                  </>
                )}
              </div>
              <button
                type="button"
                aria-label="描画と更新の重さを計測する"
                onClick={() => gameRef.current?.benchPerf()}
                className="mt-2 w-full rounded-full bg-[#eceff1] py-2.5 text-[0.96875rem] font-black text-[#37474f] active:scale-[0.98]"
              >
                重さを計測する
              </button>
              <button
                type="button"
                aria-label="画面表示の重なりを計測する"
                onClick={() => {
                  // the HUD hides while settings is open, so
                  // close, measure the three 1F screens, reopen
                  closeSettings();
                  window.setTimeout(() => {
                    void gameRef.current?.measureOverlap().then(() => {
                      openSettings("hud");
                    });
                  }, 350);
                }}
                className="mt-2 w-full rounded-full bg-[#eceff1] py-2.5 text-[0.96875rem] font-black text-[#37474f] active:scale-[0.98]"
              >
                重なりを計測する
              </button>
              {hud?.quality === "pretty" && (
                <div className="mt-2 rounded-2xl bg-[#e3f2fd] p-3">
                  <div className="text-[0.96875rem] font-black text-[#1565c0]">
                    きれいMAX：ゲーミングパソコン向け超高画質
                  </div>
                  <p className="mt-1 text-[0.875rem] font-bold leading-relaxed text-[#455a75]">
                    解像度は200%の超解像で固定した4K級描画。背景は霧・花びら・
                    流れ星・オーロラ・光の筋まで全部動き、粒子・雲・影狐も
                    一切削らない。重くても画質は落とさないので、ゲーミングパソコン向け。
                    軽さが要る端末では「軽量」か「パフォーマンス」を選んでね。
                    いま内部解像度{Math.round((hud.renderScale ?? 0) * 100)}%・
                    描画{(hud.drawMs ?? 0).toFixed(1)}ミリ秒・更新{(hud.updateMs ?? 0).toFixed(1)}ミリ秒・
                    静止画キャッシュ{hud.cacheTiles ?? 0}枚。
                  </p>
                  <button
                    type="button"
                    aria-label="超高画質で描き直す"
                    onClick={() => gameRef.current?.resetRenderTuning()}
                    className="mt-2 w-full rounded-full bg-[#1565c0] py-2.5 text-[0.96875rem] font-black text-white active:scale-[0.98]"
                  >
                    超高画質で描き直す
                  </button>
                </div>
              )}
              </>), () => settingsSectionFallback("画質"))}
              {guardSettings(() => (<>
              <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#eceff1] px-4 py-3">
                <span className="text-[1.03125rem] font-black text-[#37474f]">効果音</span>
                <button
                  type="button"
                  aria-label={muted ? "音を出す" : "音を消す"}
                  onClick={toggleMute}
                  className={`rounded-full px-4 py-2 text-[0.96875rem] font-black text-white active:scale-[0.97] ${muted ? "bg-[#90a4ae]" : "bg-[#43a047]"}`}
                >
                  {muted ? "消えている" : "出ている"}
                </button>
              </div>
              <div className="mt-3 rounded-2xl bg-[#eceff1] px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="settings-volume"
                    className="text-[1.03125rem] font-black text-[#37474f]"
                  >
                    音量
                  </label>
                  <span className="text-[1.03125rem] font-black tabular-nums text-[#37474f]">
                    {Math.round((hud?.volume ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  id="settings-volume"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round((hud?.volume ?? 1) * 100)}
                  aria-label="効果音の音量"
                  onChange={(e) =>
                    gameRef.current?.setVolume(Number(e.target.value) / 100)}
                  className="mt-1 w-full accent-[#f57c00]"
                />
              </div>
              <div className="mt-5 rounded-2xl bg-[#e8f5e9] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[1.03125rem] font-black text-[#2e7d32]">
                    データの自動保存：オン
                  </span>
                  <span className="text-right text-[0.875rem] font-bold text-[#558b2f]" role="status">
                    {saveStatus.kind === "saving"
                      ? "保存中…"
                      : saveStatus.kind === "saved"
                        ? `${shareMode ? "今の端末に保存済み" : "保存済み"} ${new Date(saveStatus.at).toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
                        : saveStatus.kind === "error"
                          ? saveStatus.message
                          : "まだ保存されていない"}
                  </span>
                </div>
                <p className="mt-1 text-[0.90625rem] font-bold leading-relaxed text-[#558b2f]">
                  コイン・技・スキン・ペット・エフェクト・画質が変わるたび、遊んでいるあいだ15秒ごと、
                  ポーズや設定を閉じるとき、ゲームを閉じる直前に自動で保存される。
                </p>
                <button
                  type="button"
                  className="mt-2 w-full rounded-full bg-[#43a047] py-2.5 text-[0.96875rem] font-black text-white active:scale-[0.98] disabled:opacity-50"
                  disabled={saveStatus.kind === "saving"}
                  onClick={() => void manualSave()}
                >
                  今すぐ保存
                </button>
              </div>
              </>), () => settingsSectionFallback("効果音と自動保存"))}
              {guardSettings(() => (<>
              <div className="mt-5 rounded-2xl bg-[#141b3d] px-4 py-3 ring-1 ring-[#c9a227]/60">
                <div className="text-[1.0625rem] font-black text-[#e3c565]">フィードバック</div>
                <p className="mt-0.5 text-[0.875rem] font-bold leading-relaxed text-white/70">
                  バグ・気になった点・ほしい遊びを書いて送れる。名前は表示名だけ一緒に送られる。
                </p>
                <label className="mt-2 block text-[0.875rem] font-black text-white/80" htmlFor="cg-feedback">
                  フィードバックの内容
                </label>
                <textarea
                  id="cg-feedback"
                  {...FIELDS.sendFeedback.text}
                  value={feedbackText}
                  rows={3}
                  placeholder="例：2階の階段で壁に引っかかった"
                  className="mt-1 w-full rounded-xl bg-[#0d1230] px-3 py-2 text-[0.9375rem] font-bold text-white ring-1 ring-white/30"
                  onChange={(e) => { setFeedbackText(e.target.value); setFeedbackState("idle"); }}
                />
                <button
                  type="button"
                  aria-label="フィードバックを送る"
                  disabled={feedbackState === "sending" || !feedbackText.trim()}
                  className="mt-2 w-full rounded-full bg-[#2e7d32] py-3 text-[1rem] font-black text-white active:scale-[0.98] disabled:opacity-40"
                  onClick={() => {
                    setFeedbackState("sending");
                    setFeedbackReason("");
                    void netTimeout(api.sendFeedback({
                      playerId: playerIdRef.current,
                      secret: secretRef.current,
                      name: playerNameRef.current,
                      text: feedbackText.trim(),
                    }), 10000).then((r) => {
                      if (r.ok) { setFeedbackState("sent"); setFeedbackText(""); }
                      else { setFeedbackState("error"); setFeedbackReason(r.reason); }
                    }).catch(() => setFeedbackState("error"));
                  }}
                >
                  フィードバックを送る
                </button>
                {feedbackState === "sent" && (
                  <p role="status" className="mt-1.5 text-[0.90625rem] font-black text-[#69f0ae]">
                    送信した。ありがとう！
                  </p>
                )}
                {feedbackState === "error" && (
                  <p role="status" className="mt-1.5 text-[0.90625rem] font-black text-[#ff8a80]">
                    {feedbackReason || "フィードバックを送信できなかった。少し待ってからもう一度送ってほしい"}
                  </p>
                )}
              </div>
              </>), () => settingsSectionFallback("フィードバック"))}
              <button
                type="button"
                className="mt-5 w-full rounded-full bg-[#f57c00] py-3.5 text-base font-black text-white active:scale-[0.98]"
                onClick={closeSettings}
              >
                閉じる
              </button>
            </div>
          </div>
          </SettingsBoundary>
        ), () => (
          <div className="absolute inset-0 z-[80] flex items-center justify-center bg-[#1d2b45]/55 p-4">
            <div className="w-full max-w-md rounded-[2rem] bg-white/97 p-6 text-center">
              <div className="font-display text-[1.375rem] font-black text-[#1d2b45]">
                設定の表示でつまずいた
              </div>
              <p className="mt-3 text-[0.9375rem] font-bold leading-relaxed text-[#455a64]">
                セーブは消えていないよ。閉じてゲームに戻るか、もう一度開いてみてね。
              </p>
              <button
                type="button"
                aria-label="設定を閉じてゲームに戻る"
                className="mt-5 w-full rounded-full bg-[#f57c00] px-5 py-3 text-[1rem] font-black text-white active:scale-[0.97]"
                onClick={closeSettings}
              >
                閉じる
              </button>
            </div>
          </div>
        ))}

        {/* online: presence, rankings, rival ghosts, chat */}
        {mapPanel && (
          <div data-cg-panel="map" className="absolute inset-0 z-40 flex items-center justify-center bg-[#070b1e]/80 p-3">
            <div className="max-h-full w-full max-w-3xl overflow-y-auto rounded-3xl bg-[#0d1230] p-4 text-white ring-2 ring-[#c9a227]/80">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-[200px] flex-1">
                  <h2 className="font-display whitespace-nowrap text-[1.625rem] font-black leading-tight text-[#e8ddc4]">星屑の塔の地図</h2>
                  <p className="mt-0.5 text-[0.9375rem] font-bold text-white/75">
                    いまいる場所：{hud?.place ?? "翡翠の回廊"}
                    {hud ? ` ・ 紋章 ${hud.emblems}/6 ・ 印 ${hud.sealsTotal}/18` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={inMatch ? "ショップは試合中使えない" : shopUnlocked ? "マップからショップを開く" : "ショップは2階クリアで開放"}
                  disabled={inMatch}
                  className="h-10 shrink-0 rounded-full bg-[#f57c00] px-4 text-sm font-black text-white active:brightness-110 disabled:opacity-40"
                  onClick={() => openShop()}
                >
                  {shopUnlocked ? "ショップ" : "🔒 ？？？"}
                </button>
                {hud?.practiceUnlocked && (
                <button
                  type="button"
                  aria-label="マップから試し跳びの庭へ行く"
                  disabled={inMatch}
                  className="h-10 shrink-0 rounded-full bg-emerald-600 px-4 text-sm font-black text-white active:brightness-110 disabled:opacity-40"
                  onClick={() => enterPracticeFromUi()}
                >
                  試し跳びの庭
                </button>
                )}
                <button
                  type="button"
                  aria-label="マップを閉じる"
                  className="h-10 shrink-0 rounded-full bg-white/10 px-4 text-sm font-black text-white ring-1 ring-[#c9a227]/70 active:bg-white/20"
                  onClick={closeMap}
                >
                  ✕ 閉じる
                </button>
              </div>
              <div className="mt-3">
                <CathedralMap hud={hud} onSpot={teleportToSpot} />
              </div>
              <div className="mt-3 rounded-2xl bg-white/8 px-3.5 py-3 ring-1 ring-[#c9a227]/60">
                <div className="text-[1.0625rem] font-black text-[#e3c565]">ミニマップから移動</div>
                <div className="cg-map-frame mt-2 overflow-hidden">
                  <MiniMap hud={hud} tall onSpot={teleportToSpot} />
                </div>
                <p className="mt-1.5 text-[0.875rem] font-bold text-white/65">
                  行ったことのある工房へ移動できる
                </p>
                {(["workshop"] as const).map((kind) => (
                  <div key={kind} className="mt-2">
                    <div className="text-[0.875rem] font-black text-white/75">
                      工房
                    </div>
                    <div className="mt-1 grid grid-cols-4 gap-1.5">
                      {(hud?.mini.spots ?? [])
                        .filter((sp) => sp.kind === kind && sp.reached)
                        .map((sp) => (
                          <button
                            key={`${kind}-${sp.floorId}`}
                            type="button"
                            disabled={!!hud?.onlineLocked}
                            aria-label={`${sp.label}へ移動する`}
                            className="h-11 rounded-xl bg-[#e3c565] px-1 text-[0.875rem] font-black leading-tight text-[#3d2f08] active:brightness-110"
                            onClick={() => teleportToSpot(kind, sp.floorId)}
                          >
                            {sp.label}
                            <span className="block text-[0.75rem] font-bold opacity-75">
                              移動する
                            </span>
                          </button>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-2xl bg-white/8 px-3.5 py-3 ring-1 ring-[#c9a227]/60">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-[1.0625rem] font-black text-[#e3c565]">武器屋（全{WEAPONS.length}種）</div>
                  <div className="text-[0.875rem] font-black tabular-nums text-white/75">
                    所持 {hud ? hud.purseText : 0}枚
                  </div>
                </div>
                <p className="mt-0.5 text-[0.875rem] font-bold text-white/65">
                  {shopUnlocked
                    ? "1階・集いの広間のショップの武器棚。地図からでも店へ行かず買える。武器は2つまで持ててRキーで持ち替え"
                    : "🔒 ショップは2階をクリアすると開放される（初回だけ）"}
                </p>
                <div className="mt-2">
                  {shopUnlocked && <WeaponShop hud={hud} dark trial={!!hud?.inPractice}
                    onBuy={(id) => gameRef.current?.buyWeapon(id)}
                    onEquip={(id) => gameRef.current?.equipWeapon(id)}
                    onEquip2={(id) => gameRef.current?.equipWeapon2(id)}
                    onUpgrade={(id, count) => gameRef.current?.upgradeWeapon(id, count ?? 1)} />}
                </div>
              </div>
              {hud?.duelUnlocked && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1">
                <span className="text-[0.875rem] font-bold text-white/55">地下の決闘場（寄り道）機械：</span>
                {["弱い", "ふつう", "強い", "鬼"].map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    aria-label={hud?.duelUnlocked ? `機械戦（${label}）を始める` : `機械戦（${label}）は3ステージ到達で解放`}
                    disabled={!hud?.duelUnlocked}
                    className={`h-9 rounded-full px-3 text-[0.875rem] font-bold active:brightness-125 disabled:opacity-40 ${
                      cpuDifficulty === i
                        ? "bg-white/25 text-white"
                        : "bg-white/8 text-white/65 ring-1 ring-white/25"
                    }`}
                    onClick={() => startCpuBattle(i)}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label={hud?.duelUnlocked ? "オンラインで戦う" : "オンライン戦は3ステージ到達で解放"}
                  disabled={!hud?.duelUnlocked}
                  className="h-9 rounded-full bg-white/8 px-3 text-[0.875rem] font-bold text-white/65 ring-1 ring-white/25 active:brightness-125 disabled:opacity-40"
                  onClick={() => startOnlineBattle()}
                >
                  オンライン
                </button>
                <button
                  type="button"
                  aria-label={hud?.duelUnlocked ? "決闘を観戦する" : "観戦は3ステージ到達で解放"}
                  disabled={!hud?.duelUnlocked}
                  className="h-9 rounded-full bg-[#4a2a5a] px-3 text-[0.875rem] font-bold text-[#e1bee7] ring-1 ring-[#ce93d8]/60 active:brightness-125 disabled:opacity-40"
                  onClick={startSpectate}
                >
                  👀 観戦する
                </button>
              </div>
              )}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="h-11 rounded-full bg-white/10 text-[0.9375rem] font-black text-white ring-1 ring-[#c9a227]/60 active:bg-white/20 disabled:opacity-40"
                  disabled={!started}
                  onClick={() => {
                    if (hud?.onlineLocked) {
                      showToast("試合中は抜けられない。相手の切断か決着まで戦おう");
                      return;
                    }
                    closeMap();
                    gameRef.current?.returnToStage1();
                  }}
                >
                  1階へ戻る
                </button>
                <button
                  type="button"
                  className="h-11 rounded-full bg-[#2d6a80] text-[0.9375rem] font-black text-white active:brightness-125"
                  onClick={() => {
                    closeMap();
                    openOnline("chat");
                  }}
                >
                  チャット
                </button>
              </div>
              <button
                type="button"
                aria-label="目覚めの場所へ戻る（コインと進み具合は変わらない）"
                className="mt-2 h-11 w-full rounded-full bg-[#2d6a80] text-[0.9375rem] font-black text-white active:brightness-125 disabled:opacity-40"
                disabled={!started}
                onClick={() => {
                  if (hud?.onlineLocked) {
                    showToast("試合中は抜けられない。相手の切断か決着まで戦おう");
                    return;
                  }
                  closeMap();
                  gameRef.current?.returnToSpawn();
                }}
              >
                目覚めの場所へ戻る
              </button>
            </div>
          </div>
        )}

        {onlinePanel && (
          <div data-cg-panel="online" className="cg-duel-wrap absolute inset-0 flex items-center justify-center bg-[#1d2b45]/55 p-4" onKeyDownCapture={guardHeldEnter}>
            <div className="cg-duel-panel flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-[2rem] bg-white/97 ">
              <div className="cg-duel-head p-5 pb-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-[1.5rem] font-black text-[#1d2b45]">
                    オンライン
                  </div>
                  <span
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.875rem] font-black ${
                      onlineStatus === "online"
                        ? "bg-[#e8f5e9] text-[#2e7d32]"
                        : onlineStatus === "error"
                          ? "bg-[#ffebee] text-[#c62828]"
                          : "bg-[#eceff1] text-[#607d8b]"
                    }`}
                    role="status"
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        onlineStatus === "online"
                          ? "bg-[#43a047]"
                          : onlineStatus === "error"
                            ? "bg-[#e53935]"
                            : "bg-[#90a4ae]"
                      }`}
                    />
                    {shareMode
                      ? "共有版"
                      : !onlineEnabled
                        ? "オフ"
                      : onlineStatus === "online"
                        ? `接続中・いま${Math.max(onlineCount, 1)}人`
                        : onlineStatus === "error"
                          ? "接続できない（オフラインで遊べる）"
                          : started
                            ? "接続中…"
                            : "塔に入ると接続する"}
                  </span>
                </div>
                {shareMode && (
                  <p className="cg-duel-note mt-3 rounded-2xl bg-[#e0f7fa] px-4 py-3 text-[0.90625rem] font-bold leading-relaxed text-[#006064]">
                    いまは共有版。{hud?.duelFound ? "オンライン決闘・" : ""}チャット・
                    ランキング・取引所・レートはないけれど、
                    塔{hud?.duelFound ? "と機械決闘" : ""}は全部遊べる。セーブは使用中の端末の
                    ブラウザの中だけに残る。
                  </p>
                )}
                <button
                  type="button"
                  aria-label={inMatch ? "ショップは試合中使えない" : shopUnlocked ? "オンライン画面からショップを開く" : "ショップは2階クリアで開放"}
                  disabled={inMatch}
                  onClick={() => openShop()}
                  className="cg-duel-shop mt-3 w-full rounded-full bg-[#f57c00] py-2.5 text-[0.96875rem] font-black text-white active:scale-[0.98] disabled:opacity-40"
                >
                  {inMatch ? "ショップは試合中使えない" : shopUnlocked ? "ショップを開く（Bキーでも開く）" : "🔒 ？？？（2階クリアで開放）"}
                </button>
                <div className="cg-duel-name mt-3 flex items-center gap-2">
                  <label
                    htmlFor="player-name"
                    className="shrink-0 text-[0.9375rem] font-black text-[#37474f]"
                  >
                    名前
                  </label>
                  <input
                    id="player-name"
                    value={playerName}
                    {...FIELDS.onlineSync.me.name}
                    onChange={(e) => changePlayerName(e.target.value)}
                    onBlur={() => {
                      if (!playerName.trim())
                        changePlayerName(
                          `星狐${Math.floor(1000 + Math.random() * 9000)}`,
                        );
                      commitPlayerName();
                    }}
                    className="min-w-0 flex-1 rounded-full bg-[#eceff1] px-3.5 py-2 text-[1rem] font-black text-[#1d2b45] outline-none ring-[#039be5] focus:ring-2"
                    aria-label="オンラインでの名前"
                  />
                  <button
                    type="button"
                    aria-label={onlineEnabled ? "オンラインを切る" : "オンラインに接続する"}
                    onClick={() => toggleOnline(!onlineEnabledRef.current)}
                    className={`shrink-0 rounded-full px-3.5 py-2 text-[0.90625rem] font-black text-white active:scale-[0.97] ${
                      onlineEnabled ? "bg-[#43a047]" : "bg-[#90a4ae]"
                    }`}
                  >
                    {onlineEnabled ? "オンライン中" : "オフライン"}
                  </button>
                </div>
                <div
                  className={`cg-duel-tabs mt-3 grid gap-1.5 ${hud?.duelUnlocked ? "grid-cols-4" : "grid-cols-3"}`}
                  role="tablist"
                  aria-label="オンラインの画面"
                >
                  {(
                    [
                      ["players", "みんな"],
                      ...(hud?.duelUnlocked ? [["arena", "決闘"]] as const : []),
                      ["ranking", "ランキング"],
                      ["chat", "チャット"],
                    ] as const
                  ).map(([tab, label]) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={onlineTab === tab}
                      onClick={() => {
                        setOnlineTab(tab);
                        onlineTabRef.current = tab;
                        if (tab === "chat") setChatUnread(0);
                        if (tab === "ranking" || tab === "arena") void refreshRankings();
                      }}
                      className={`whitespace-nowrap rounded-full px-0.5 py-2.5 text-[0.8125rem] font-black active:scale-[0.98] sm:text-[0.90625rem] ${
                        onlineTab === tab
                          ? "bg-[#1d2b45] text-white"
                          : "bg-[#eceff1] text-[#37474f]"
                      }`}
                    >
                      {label}
                      {tab === "chat" && chatUnread > 0 && (
                        <span className="ml-1 rounded-full bg-[#e53935] px-1.5 py-0.5 text-[0.75rem] font-black text-white">
                          {chatUnread}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cg-duel-scroll min-h-0 flex-1 overflow-y-auto p-5 pt-3">

                {onlineTab === "arena" && (
                  <div className="space-y-3">
                    <div className="cg-duel-lobby rounded-2xl bg-gradient-to-b from-[#6e1430] to-[#311b4d] p-3.5 text-white ring-2 ring-[#ffd93b]/60">
                      <div className="flex items-center justify-between gap-2">
                        <div className="shrink-0 whitespace-nowrap text-[1.1875rem] font-black text-[#ffd93b]">⚔ 決闘ロビー</div>
                        <div className="min-w-0 text-right text-[0.8125rem] font-bold leading-tight text-white/75">
                          {hud?.inArena
                            ? hud.arenaMode === "cpu"
                              ? `機械戦（${["弱い", "ふつう", "強い", "鬼"][hud.cpuDifficulty] ?? ""}）・${hud.arenaMapName}`
                              : `いま${Math.max(1, hud.arenaCount)}人が戦闘中・${hud.arenaMapName}`
                            : "マップでも場所を確認できる"}
                        </div>
                      </div>
                      <details className="cg-duel-rules mt-1">
                        <summary className="cursor-pointer text-[0.875rem] font-black text-[#ffe082]">決闘の進み方</summary>
                        <p className="mt-1 text-[0.90625rem] font-bold leading-relaxed text-white/85">
                          武器はショップで買えて2つまで持てる（Rキーで持ち替え）。キャラの決闘性能も効く。
                          オンライン1対1は相手が来てから、8人乱戦とチーム戦は人を20秒募集してから、3・2・1のカウントダウンで始まる（募集のあいだは撃てないし当たらないし、自由に出られる）。右上のマップで全員の位置が見える。
                          1対1は先に3回、8人乱戦とチーム戦は先に5回倒して決着し、勝者が表示されてから集いの広間へ戻る。
                        </p>
                      </details>
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[0.90625rem] font-black tabular-nums">
                        <span>体力 {hud ? `${Math.max(0, Math.ceil(hud.hp))}/${hud.maxHp}` : "-"}</span>
                        <span>{hud ? `${hud.pvpKills}勝 ${hud.pvpDeaths}敗` : ""}</span>
                        <span>スコア {hud ? fmtCoins(hud.pvpScore) : 0}</span>
                        {hud && hud.pvpStreak >= 2 && <span className="text-[#ffd93b]">{hud.pvpStreak}連勝中！</span>}
                        {hud && <span>{skinById(hud.skin).name}：{duelStatsText(skinById(hud.skin))}</span>}
                      </div>
                      {hud?.inArena ? (
                        <button
                          type="button"
                          aria-label={hud.onlineLocked ? "試合中は決闘場を出られない" : "決闘場を出る"}
                          disabled={hud.onlineLocked}
                          onClick={() => {
                            if (gameRef.current?.leaveArena()) {
                              lockDuelInput();
                              closeOnline();
                            }
                          }}
                          className="mt-3 w-full rounded-full bg-white py-3 text-[1.0625rem] font-black text-[#311b4d] active:scale-[0.98] disabled:opacity-50"
                        >
                          {hud.onlineLocked
                            ? "試合中は抜けられない（相手の切断か決着まで）"
                            : hud.arenaMode === "rated" && hud.matchState === "waiting"
                              ? "対戦相手を探し中…（募集画面から取りやめられる）"
                              : "決闘場を出て塔へ戻る"}
                        </button>
                      ) : (
                        <>
                          <div className="cg-duel-weaponbox mt-3 rounded-2xl bg-black/25 p-2.5 ring-1 ring-white/20">
                            <div className="text-[0.9375rem] font-black">戦う場所</div>
                            <div className="mt-2 grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="戦う場所">
                              <button type="button" role="radio"
                                aria-checked={arenaMapSel === -1}
                                aria-label="戦う場所をおまかせにする"
                                onClick={() => setArenaMapSel(-1)}
                                className={`rounded-2xl py-2.5 text-[1rem] font-black active:scale-[0.97] ${
                                  arenaMapSel === -1
                                    ? "bg-[#ffd93b] text-[#4e2a00]"
                                    : "bg-white/14 text-white ring-1 ring-white/30"
                                }`}>
                                おまかせ
                                <span className="block text-[0.75rem] font-bold opacity-80">三つの場所から抽選</span>
                              </button>
                              {ARENA_MAPS.map((m) => (
                                <button key={m.id} type="button" role="radio"
                                  aria-checked={arenaMapSel === m.id}
                                  aria-label={`戦う場所を${m.name}にする`}
                                  onClick={() => setArenaMapSel(m.id)}
                                  className={`rounded-2xl py-2.5 text-[1rem] font-black active:scale-[0.97] ${
                                    arenaMapSel === m.id
                                      ? "bg-[#ffd93b] text-[#4e2a00]"
                                      : "bg-white/14 text-white ring-1 ring-white/30"
                                  }`}>
                                  {m.name}
                                  <span className="block text-[0.75rem] font-bold opacity-80">{m.desc}</span>
                                </button>
                              ))}
                            </div>
                            <p className="mt-2 text-[0.875rem] font-bold leading-relaxed text-white/75">
                              オンライン戦と観戦は、選んだ場所ごとに相手と観客が分かれる。おまかせは開始時に場所が決まる。
                            </p>
                            <div className="mt-3 text-[0.9375rem] font-black">武器のルール</div>
                            <div className="cg-duel-weaponrule mt-2 grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="武器のルール">
                              {([
                                ["all", "自由", "銃も剣も"],
                                ["gun", "銃だけ", "遠距離のみ"],
                                ["sword", "剣だけ", "近距離のみ"],
                                ["random", "ランダム武器", "全武器から抽選"],
                              ] as const).map(([rule, label, sub]) => (
                                <button key={rule} type="button" role="radio"
                                  aria-checked={weaponRuleSel === rule}
                                  aria-label={`武器ルールを${label}にする`}
                                  onClick={() => setWeaponRuleSel(rule)}
                                  className={`rounded-2xl py-2.5 text-[1rem] font-black active:scale-[0.97] ${
                                    weaponRuleSel === rule
                                      ? "bg-[#ffd93b] text-[#4e2a00]"
                                      : "bg-white/14 text-white ring-1 ring-white/30"
                                  }`}>
                                  {label}
                                  <span className="block text-[0.75rem] font-bold opacity-80">{sub}</span>
                                </button>
                              ))}
                            </div>
                            {weaponRuleSel === "sword" && (
                              <p className="mt-2 text-[0.875rem] font-bold leading-relaxed text-[#ffe082]">
                                剣だけでは、装備の移動速度・跳躍・俊足ブーツ・跳躍の羽根などの身体能力強化スキルが無効になる（技とキャラの決闘性能は変わらない）。決着が長引かないためのルールだよ。近距離武器を1つも持っていないと入れない。
                              </p>
                            )}
                            {weaponRuleSel === "gun" && (
                              <p className="mt-2 text-[0.875rem] font-bold leading-relaxed text-white/75">
                                銃だけでは近距離武器へ持ち替えられない。手持ちも背負いも銃になる。
                              </p>
                            )}
                            {weaponRuleSel === "random" && (
                              <p className="mt-2 text-[0.875rem] font-bold leading-relaxed text-[#ffe082]">
                                ランダム武器バトルでは、開始のときに全{WEAPONS.length}種の武器から1つ抽選されて、抽選された武器だけで戦う。持っていない武器でも進行中の試合だけ使えて、所持や購入の状態は変わらない。機械も同じ抽選で武器を持つ。
                              </p>
                            )}
                            <button type="button"
                              aria-pressed={equalStatsSel}
                              aria-label={`体力とステータスをそろえる選択を${equalStatsSel ? "切る" : "入れる"}`}
                              onClick={() => setEqualStatsSel((v) => !v)}
                              className={`mt-2.5 w-full rounded-2xl px-3 py-2.5 text-left text-[0.9375rem] font-black active:scale-[0.98] ${
                                equalStatsSel
                                  ? "bg-[#ffd93b] text-[#4e2a00]"
                                  : "bg-white/14 text-white ring-1 ring-white/30"
                              }`}>
                              体力とステータスをそろえる：{equalStatsSel ? "する" : "しない"}
                              <span className="block text-[0.78125rem] font-bold leading-relaxed opacity-80">
                                すると両者とも体力100・武器の段階0・キャラの攻撃と被ダメージの補正なし・身体能力強化なしで始まる。しないと各自の体力とステータスのまま戦う。
                              </span>
                            </button>
                            <div className="mt-3 rounded-2xl bg-gradient-to-r from-[#4a2a5a] to-[#6e1430] p-3 ring-1 ring-[#ffd93b]/50">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <div className="text-[1.0625rem] font-black text-[#ffd93b]">レートマッチ</div>
                                <div className="text-[0.9375rem] font-black tabular-nums">
                                  レート {hud?.rating ?? 1500}（{ratingTitle(hud?.rating ?? 1500)}）
                                  <span className="ml-2 text-white/75">
                                    {hud?.ratedWins ?? 0}勝 {hud?.ratedLosses ?? 0}敗
                                  </span>
                                </div>
                              </div>
                              <p className="mt-1 text-[0.875rem] font-bold leading-relaxed text-white/80">
                                レートの近い相手と1対1、先に3回倒して決着。勝つとレートが上がり、負けると下がる（格上を倒すほど大きく動く）。相手を探しているあいだも自由に動けて、20秒募集して見つからなければレートに合った強さの機械戦になり、機械戦の勝敗でもレートが動く（通常の機械戦では動かない）。相手が切断したら勝ちになる。試合中は退出もショップもできない。武器ルールは上の選択が効く。
                              </p>
                              <button type="button"
                                disabled={!hud?.duelUnlocked || !onlineEnabled}
                                aria-label={`レートマッチ（${WEAPON_RULE_LABEL[weaponRuleSel]}）を始める`}
                                onClick={() => startOnlineBattle("rated")}
                                className="mt-2 w-full rounded-2xl bg-[#ffd93b] py-3 text-[1.0625rem] font-black text-[#4e2a00] active:scale-[0.97] disabled:opacity-40">
                                レートマッチ開始（{WEAPON_RULE_LABEL[weaponRuleSel]}）
                                <span className="block text-[0.75rem] font-bold opacity-80">近いレート同士を優先して探す</span>
                              </button>
                              <button type="button"
                                disabled={!hud?.duelUnlocked || !onlineEnabled || cpuRatedBusy}
                                aria-label="機械レート戦を始める（レート相当の機械と戦い、勝敗でレートが動く）"
                                onClick={() => void startCpuRatedBattle()}
                                className="mt-1.5 w-full rounded-2xl bg-white/16 py-3 text-[1rem] font-black text-white ring-1 ring-[#ffd93b]/60 active:scale-[0.97] disabled:opacity-40">
                                機械レート戦
                                <span className="block text-[0.75rem] font-bold opacity-80">レート相当の機械とすぐ対戦・勝敗でレートが動く</span>
                              </button>
                            </div>
                            <div className="mt-3 text-[0.9375rem] font-black">機械の強さ</div>
                            <div className="mt-2 grid grid-cols-4 gap-1.5">
                              {["弱い", "ふつう", "強い", "鬼"].map((label, i) => (
                                <button
                                  key={label}
                                  type="button"
                                  aria-label={`機械の強さを${label}にする`}
                                  aria-pressed={cpuDifficulty === i}
                                  onClick={() => setCpuDifficulty(i)}
                                  className={`rounded-2xl py-2.5 text-[1rem] font-black active:scale-[0.97] ${
                                    cpuDifficulty === i
                                      ? "bg-[#ffd93b] text-[#4e2a00]"
                                      : "bg-white/14 text-white ring-1 ring-white/30"
                                  }`}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                            <div className="mt-3 grid grid-cols-2 gap-1.5">
                              <button type="button" disabled={!hud?.duelUnlocked}
                                aria-label="オンライン1対1を始める"
                                onClick={() => startOnlineBattle("online")}
                                className="rounded-2xl bg-[#26a69a] py-3 text-[1rem] font-black text-white active:scale-[0.97] disabled:opacity-40">
                                オンライン 1対1
                                <span className="block text-[0.75rem] font-bold opacity-80">相手を募集・来たら開始・先に3回倒す</span>
                              </button>
                              <button type="button" disabled={!hud?.duelUnlocked}
                                aria-label="機械1対1を始める"
                                onClick={() => startCpuBattle(cpuDifficulty, "cpu")}
                                className="rounded-2xl bg-white/16 py-3 text-[1rem] font-black text-white ring-1 ring-white/30 active:scale-[0.97] disabled:opacity-40">
                                機械 1対1
                                <span className="block text-[0.75rem] font-bold opacity-80">先に3回倒す・レートは動かない</span>
                              </button>
                              <button type="button" disabled={!hud?.duelUnlocked || !onlineEnabled}
                                aria-label="オンライン 8人乱戦（最大8人・参加者募集中）を始める"
                                onClick={() => startOnlineBattle("ffa")}
                                className="rounded-2xl bg-[#26a69a] py-3 text-[1rem] font-black text-white active:scale-[0.97] disabled:opacity-40">
                                オンライン 8人乱戦
                                <span className="block text-[0.75rem] font-bold opacity-80">20秒募集して最大8人・先に5回倒す</span>
                              </button>
                              <button type="button" disabled={!hud?.duelUnlocked}
                                aria-label="機械 8人乱戦（8人乱戦）を始める"
                                onClick={() => startCpuBattle(cpuDifficulty, "ffaCpu")}
                                className="rounded-2xl bg-white/16 py-3 text-[1rem] font-black text-white ring-1 ring-white/30 active:scale-[0.97] disabled:opacity-40">
                                機械 8人乱戦
                                <span className="block text-[0.75rem] font-bold opacity-80">機械8人乱戦・先に5回倒す</span>
                              </button>
                            </div>
                            <div className="mt-3 text-[0.9375rem] font-black">チーム戦の人数</div>
                            <div className="mt-2 grid grid-cols-4 gap-1.5">
                              {[1, 2, 3, 4].map((n) => (
                                <button key={n} type="button"
                                  aria-label={`チーム戦を${n}対${n}にする`}
                                  aria-pressed={teamSizeSel === n}
                                  onClick={() => setTeamSizeSel(n)}
                                  className={`rounded-2xl py-2.5 text-[1rem] font-black active:scale-[0.97] ${
                                    teamSizeSel === n
                                      ? "bg-[#ffd93b] text-[#4e2a00]"
                                      : "bg-white/14 text-white ring-1 ring-white/30"
                                  }`}>
                                  {n}対{n}
                                </button>
                              ))}
                            </div>
                            <div className="mt-2 grid grid-cols-2 gap-1.5">
                              <button type="button" disabled={!hud?.duelUnlocked || !onlineEnabled}
                                aria-label={`チーム戦オンライン${teamSizeSel}対${teamSizeSel}を始める`}
                                onClick={() => startOnlineBattle("team", teamSizeSel)}
                                className="rounded-2xl bg-[#26a69a] py-3 text-[1rem] font-black text-white active:scale-[0.97] disabled:opacity-40">
                                チーム戦オンライン {teamSizeSel}対{teamSizeSel}
                                <span className="block text-[0.75rem] font-bold opacity-80">味方には当たらない・先に5回倒す</span>
                              </button>
                              <button type="button" disabled={!hud?.duelUnlocked}
                                aria-label={`チーム戦機械${teamSizeSel}対${teamSizeSel}を始める`}
                                onClick={() => startCpuBattle(cpuDifficulty, "teamCpu", teamSizeSel)}
                                className="rounded-2xl bg-white/16 py-3 text-[1rem] font-black text-white ring-1 ring-white/30 active:scale-[0.97] disabled:opacity-40">
                                チーム戦・機械 {teamSizeSel}対{teamSizeSel}
                                <span className="block text-[0.75rem] font-bold opacity-80">味方機械つき・先に5回倒す</span>
                              </button>
                            </div>
                            {hud?.duelUnlocked && !onlineEnabled && (
                              <p className="mt-2 text-[0.875rem] font-bold text-white/70">オンラインをオンにすると対人戦できる。機械戦は変わらず遊べる。</p>
                            )}
                          </div>
                          <button
                            type="button"
                            aria-label={hud?.duelUnlocked ? "決闘を観戦する" : "観戦は3ステージ到達で解放"}
                            disabled={!hud?.duelUnlocked}
                            onClick={startSpectate}
                            className="mt-2 w-full rounded-full bg-[#4a2a5a] py-3 text-[1.0625rem] font-black text-[#e1bee7] ring-1 ring-[#ce93d8]/70 active:scale-[0.98] disabled:opacity-40"
                          >
                            👀 観戦する（観戦席から戦いを追う）
                          </button>
                        </>
                      )}
                      <p className="mt-2 text-[0.84375rem] font-bold leading-relaxed text-white/70">
                        照準は自分で向ける：マウスはポインタの位置、スマホは画面をドラッグ、キーボードは , と . キー（Qでも左へ）で照準を回す。クリック／Fキー／攻撃ボタンで向いた方向に攻撃する（遠距離は撃ち、近距離は振る）。戦闘中は決闘画面を閉じてね。
                        戦う場所は円形の闘技場・月明かりの回廊・星降る塔群の三つ。
                        どの場所にも遮蔽と高低差と転送パッドとトゲ床があり、
                        出直しは相手と鏡合わせの位置に立つ。
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#f4ecd8] px-3.5 py-2.5 ring-1 ring-[#c9a227]/70">
                      <div className="text-[1.125rem] font-black text-[#3d2f08]">
                        ショップの武器棚 — コインで買える（所持 {hud ? hud.purseText : 0}枚・全{WEAPONS.length}種）
                      </div>
                      <div className="text-[0.875rem] font-bold text-[#8a7a4a]">
                        {shopUnlocked
                          ? "2つまで持てる。手持ちと背負いを選んで、Rキーで持ち替え。強化も何度でも。"
                          : "🔒 ショップは2階をクリアすると開放される（初回だけ）"}
                      </div>
                    </div>
                    {shopUnlocked && <WeaponShop hud={hud} trial={!!hud?.inPractice}
                      onBuy={(id) => gameRef.current?.buyWeapon(id)}
                      onEquip={(id) => gameRef.current?.equipWeapon(id)}
                    onEquip2={(id) => gameRef.current?.equipWeapon2(id)}
                      onUpgrade={(id, count) => gameRef.current?.upgradeWeapon(id, count ?? 1)} />}

                    <div className="text-[0.9375rem] font-black text-[#37474f]">体の強化（決闘場だけ）</div>
                    <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-3">
                      {[
                        {
                          icon: "shield", name: "体力強化",
                          desc: `体力の上限 ${hud?.maxHp ?? 100} → ${maxHpFor((hud?.hpLv ?? 0) + 1)}`,
                          lv: hud?.hpLv ?? 0, max: 0,
                          cost: hpUpgradeCost(hud?.hpLv ?? 0),
                          base: 5000, growth: 2.6,
                          buy: (count = 1) => gameRef.current?.buyHpUpgrade(count),
                        },
                        {
                          icon: "dash", name: "俊足ブーツ",
                          desc: `移動速度 +${(hud?.bootsLv ?? 0) * 5}% → +${((hud?.bootsLv ?? 0) + 1) * 5}%`,
                          lv: hud?.bootsLv ?? 0, max: 0,
                          cost: bootsCost(hud?.bootsLv ?? 0),
                          base: 15000, growth: 2.8,
                          buy: (count = 1) => gameRef.current?.buyBoots(count),
                        },
                        {
                          icon: "glide", name: "跳躍の羽根",
                          desc: `空中ジャンプ +${hud?.featherLv ?? 0}回 → +${(hud?.featherLv ?? 0) + 1}回`,
                          lv: hud?.featherLv ?? 0, max: 0,
                          cost: featherCost(hud?.featherLv ?? 0),
                          base: 100000, growth: 4.5,
                          buy: (count = 1) => gameRef.current?.buyFeather(count),
                        },
                      ].map((it) => {
                        const maxed = it.max > 0 && it.lv >= it.max;
                        return (
                          <div key={it.name} className="rounded-2xl bg-[#f5f7fa] p-3">
                            <div className="flex items-center gap-2">
                              <ItemIcon id={it.icon} size={26} />
                              <span className="text-[0.96875rem] font-black text-[#1d2b45]">{it.name}</span>
                              <span className="text-[0.8125rem] font-black text-[#7e57c2]" >段階{it.lv}{it.max > 0 ? `/${it.max}` : ""}</span>
                            </div>
                            <div className="mt-1 text-[0.84375rem] font-bold text-[#607d8b]">{it.desc}</div>
                            <button
                              type="button"
                              aria-label={`${it.name}を買う`}
                              disabled={maxed || (hud?.coins ?? 0) < it.cost}
                              onClick={() => it.buy()}
                              className="mt-2 w-full rounded-full bg-[#ffd93b] py-2 text-[0.875rem] font-black tabular-nums text-[#5d4037] active:scale-[0.97] disabled:bg-[#eceff1] disabled:text-[#b0bec5]"
                            >
                              {maxed ? "最大まで強化済み" : `${fmtPrice(it.cost)}枚で強化`}
                            </button>
                            <div className="mt-1.5">
                              <BulkRow options={stackBulkOptions(
                                it.name, it.base, it.growth, it.lv,
                                hud?.purseLog ?? -Infinity,
                                (count) => it.buy(count))} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[0.84375rem] font-bold leading-relaxed text-[#90a4ae]">
                      武器・体力・ブーツ・羽根と戦績は消えない。セーブデータを消すと一緒に消える。
                    </p>

                    <div className="text-[0.9375rem] font-black text-[#37474f]">
                      決闘ランキング
                      {rankings && rankings.myPvpRank > 0 && (
                        <span className="ml-2 text-[#7e57c2]">自分は{rankings.myPvpRank}位</span>
                      )}
                    </div>
                    {rankings && rankings.pvp.length > 0 ? (
                      <div className="space-y-1.5">
                        {rankings.pvp.map((r) => (
                          <div
                            key={r.playerId}
                            className={`flex items-center gap-2.5 rounded-2xl px-3 py-2 ${r.isMe ? "bg-[#ede7f6] ring-1 ring-[#7e57c2]" : "bg-[#f5f7fa]"}`}
                          >
                            <span className="w-7 shrink-0 text-center text-[1rem] font-black tabular-nums text-[#455a75]">{r.rank}位</span>
                            <ItemIcon id={r.weapon} size={24} />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[0.96875rem] font-black text-[#1d2b45]">
                                {r.name}
                                {r.inArena && <span className="ml-1.5 rounded-full bg-[#e53935] px-1.5 py-0.5 text-[0.71875rem] font-black text-white">戦闘中</span>}
                                {r.online && !r.inArena && <span className="ml-1.5 text-[0.75rem] font-black text-[#43a047]">オンライン</span>}
                              </div>
                              <div className="text-[0.8125rem] font-bold tabular-nums text-[#607d8b]">
                                {weaponById(r.weapon).name} 段階{r.weaponLv} ・ 決闘 {r.wins}勝{r.losses}敗
                                {r.wins + r.losses > 0
                                  ? ` ・ 勝率${r.winRate}%`
                                  : ""}
                                {` ・ レート${r.rating} ・ ${r.kills}回倒した`}
                                {r.ecoLog > 0 ? <> ・ <EcoCoins log={r.ecoLog} /></> : ""}
                              </div>
                            </div>
                            <span className="shrink-0 text-[1rem] font-black tabular-nums text-[#6a1b9a]">{fmtCoins(r.score)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-2xl bg-[#f5f7fa] p-3 text-[0.90625rem] font-bold text-[#607d8b]">
                        まだ誰も戦っていない。最初の勝者になろう。
                      </p>
                    )}
                  </div>
                )}

                {onlineTab === "players" && (
                  <div>
                    <p className="text-[0.9375rem] font-bold leading-relaxed text-[#607d8b]">
                      同じ塔にいる狐の姿は画面に見える。名前と緑の輪が目印。
                      スタンプを押すと自分の頭の上に吹き出しが出て、みんなに見えるよ。
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5" aria-label="スタンプ">
                      {STAMPS.map((stamp) => (
                        <button
                          key={stamp}
                          type="button"
                          aria-label={`スタンプ「${stamp}」を出す`}
                          onClick={() => sendStamp(stamp)}
                          className="rounded-full bg-[#fff3e0] px-3 py-2 text-[0.9375rem] font-black text-[#e65100] ring-1 ring-[#ffcc80] active:scale-[0.96]"
                        >
                          {stamp}
                        </button>
                      ))}
                    </div>
                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center gap-2.5 rounded-2xl bg-[#e8f5e9] px-3 py-2">
                        <span className="h-9 w-9 shrink-0">
                          <CharacterPreview skin={skinById(hud?.skin ?? "akagitsune")} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[1rem] font-black text-[#1d2b45]">
                            {playerName || "名無しの狐"}（自分）
                            {hud?.crown ? " ★" : ""}
                          </span>
                          <span className="block text-[0.84375rem] font-bold text-[#607d8b]">
                            {hud?.place ?? "塔のふもと"} ・ 紋章{hud?.emblems ?? 0}/6
                          </span>
                        </span>
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#43a047]" />
                      </div>
                      {onlinePlayers.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center gap-2.5 rounded-2xl bg-[#eceff1] px-3 py-2"
                        >
                          <span className="h-9 w-9 shrink-0">
                            <CharacterPreview skin={skinById(p.skin)} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[1rem] font-black text-[#1d2b45]">
                              {p.name}
                              {p.crown ? " ★" : ""}
                            </span>
                            <span className="block text-[0.84375rem] font-bold text-[#607d8b]">
                              {visiblePlaceFor(p.place, !!hud?.duelFound, !!hud?.practiceUnlocked)} ・ 紋章{p.emblems}/6
                              {p.emote && p.emote !== "\u0001" ? ` ・ 「${p.emote}」` : ""}
                            </span>
                          </span>
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#43a047]" />
                        </div>
                      ))}
                      {onlinePlayers.length === 0 && (
                        <p className="rounded-2xl bg-[#eceff1] px-3.5 py-3 text-[0.9375rem] font-bold leading-relaxed text-[#607d8b]">
                          {onlineEnabled
                            ? "いま塔にいるのは自分だけ。友達が同じ塔を開くと、名簿に名前が出て画面にも狐が見える。ランキングとライバルゴーストは、相手がオフラインでも競えるよ。"
                            : "オンラインはオフになっている。上のボタンで接続すると、みんなの狐が見えるようになる。"}
                        </p>
                      )}
                    </div>
                    {rival && (
                      <div className="mt-3 flex items-center gap-2 rounded-2xl bg-[#f3e5f5] px-3.5 py-2.5">
                        <span className="min-w-0 flex-1 text-[0.9375rem] font-black text-[#6a1b9a]">
                          ライバル競争中：
                          {ALL_COURSES.find((c) => c.id === rival.courseId)?.name ?? ""}
                          「{rival.name}」{rival.time.toFixed(2)}秒
                        </span>
                        <button
                          type="button"
                          onClick={clearRival}
                          className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[0.875rem] font-black text-[#6a1b9a] ring-1 ring-[#ce93d8] active:scale-[0.97]"
                        >
                          やめる
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {onlineTab === "ranking" && (
                  <div>
                    <div className="flex flex-wrap gap-1.5" aria-label="ランキングの種類">
                      <button
                        type="button"
                        aria-pressed={rankingCourse === 0}
                        onClick={() => setRankingCourse(0)}
                        className={`rounded-full px-3 py-2 text-[0.90625rem] font-black active:scale-[0.97] ${
                          rankingCourse === 0
                            ? "bg-[#f57c00] text-white"
                            : "bg-[#eceff1] text-[#37474f]"
                        }`}
                      >
                        総合
                      </button>
                      {ALL_COURSES.filter(
                        (c) =>
                          c.id < 7 ||
                          (hud?.hiddenFound ?? false) ||
                          (hud?.discovered.includes(7) ?? false),
                      ).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={rankingCourse === c.id}
                          onClick={() => setRankingCourse(c.id)}
                          className={`rounded-full px-3 py-2 text-[0.90625rem] font-black active:scale-[0.97] ${
                            rankingCourse === c.id
                              ? "bg-[#f57c00] text-white"
                              : "bg-[#eceff1] text-[#37474f]"
                          }`}
                        >
                          {hud?.discovered.includes(c.id) || c.id === 1
                            ? c.short
                            : "？？？"}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => void refreshRankings()}
                        className="rounded-full bg-[#e3f2fd] px-3 py-2 text-[0.90625rem] font-black text-[#1565c0] active:scale-[0.97]"
                      >
                        {rankingsLoading ? "読み込み中…" : "更新"}
                      </button>
                    </div>

                    {rankingCourse === 0 ? (
                      <div className="mt-3 space-y-1.5">
                        {(rankings?.overall ?? []).map((e) => (
                          <div
                            key={e.playerId}
                            className={`flex items-center gap-2.5 rounded-2xl px-3 py-2 ${
                              e.isMe ? "bg-[#fff3e0] ring-2 ring-[#f57c00]" : "bg-[#eceff1]"
                            }`}
                          >
                            <span
                              className={`w-8 shrink-0 text-center text-[1.0625rem] font-black tabular-nums ${
                                e.rank === 1
                                  ? "text-[#f9a825]"
                                  : e.rank === 2
                                    ? "text-[#90a4ae]"
                                    : e.rank === 3
                                      ? "text-[#a1887f]"
                                      : "text-[#607d8b]"
                              }`}
                            >
                              {e.rank}
                            </span>
                            <span className="h-8 w-8 shrink-0">
                              <CharacterPreview skin={skinById(e.skin)} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[0.96875rem] font-black text-[#1d2b45]">
                                {e.name}
                                {e.crown ? " ★" : ""}
                                {e.isMe ? "（自分）" : ""}
                              </span>
                              <span className="block truncate text-[0.8125rem] font-bold text-[#607d8b]">
                                紋章{e.emblems}/6 ・ 印{e.seals}
                                {hud?.rebirthUnlocked ? ` ・ 転生${e.rebirths}回` : ""}
                                {hud?.rebirthUnlocked && e.altarLv > 0 ? ` ・ 祭壇段階${e.altarLv}` : ""}
                              </span>
                              <span className="block text-[0.8125rem] font-bold tabular-nums text-[#7e57c2]">
                                {hud?.duelUnlocked ? `決闘 ${e.pvpWins}勝${e.pvpLosses}敗${e.pvpWins + e.pvpLosses > 0 ? ` ・ 勝率${e.pvpWinRate}%` : ""} ・ レート${e.rating}` : ""}
                                {e.ecoLog > 0 ? <>{hud?.duelUnlocked ? " ・ " : ""}<EcoCoins log={e.ecoLog} /></> : ""}
                              </span>
                            </span>
                            {e.online && (
                              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#43a047]" aria-label="オンライン中" />
                            )}
                            <span className="shrink-0 text-[1rem] font-black tabular-nums text-[#37474f]">
                              {fmtCoins(e.score)}
                            </span>
                          </div>
                        ))}
                        {rankings && rankings.overall.length === 0 && (
                          <p className="rounded-2xl bg-[#eceff1] px-3.5 py-3 text-[0.9375rem] font-bold text-[#607d8b]">
                            まだ誰もいない。塔に入ると自分の名前が刻まれる。
                          </p>
                        )}
                        {rankings && (
                          <p className="pt-1 text-[0.875rem] font-bold text-[#78909c]">
                            全{rankings.totalPlayers}人
                            {rankings.myOverallRank > 0
                              ? ` ・ 自分は${rankings.myOverallRank}位`
                              : ""}
                            。紋章・印・星冠{hud?.rebirthUnlocked ? "・転生・祭壇" : ""}で決まる総合順位。
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="mt-3 space-y-1.5">
                        {(() => {
                          const course = rankings?.courses.find(
                            (c) => c.courseId === rankingCourse,
                          );
                          const def = ALL_COURSES.find(
                            (c) => c.id === rankingCourse,
                          );
                          return (
                            <>
                              <div className="flex items-center gap-2">
                                <p className="min-w-0 flex-1 text-[0.9375rem] font-black text-[#37474f]">
                                  {def?.name ?? ""} 最速ランキング
                                  {course && course.myRank > 0
                                    ? ` ・ 自分${course.myRank}位（${course.myTime.toFixed(2)}秒）`
                                    : ""}
                                </p>
                                <button
                                  type="button"
                                  disabled={rivalBusy}
                                  onClick={() => void raceRival(rankingCourse)}
                                  className="shrink-0 rounded-full bg-[#8e24aa] px-3.5 py-2 text-[0.90625rem] font-black text-white active:scale-[0.97] disabled:opacity-60"
                                >
                                  {rivalBusy ? "呼び出し中…" : "最速のライバルと競争"}
                                </button>
                              </div>
                              {(course?.entries ?? []).map((e) => (
                                <div
                                  key={e.playerId}
                                  className={`flex items-center gap-2.5 rounded-2xl px-3 py-2 ${
                                    e.isMe
                                      ? "bg-[#fff3e0] ring-2 ring-[#f57c00]"
                                      : "bg-[#eceff1]"
                                  }`}
                                >
                                  <span
                                    className={`w-8 shrink-0 text-center text-[1.0625rem] font-black tabular-nums ${
                                      e.rank === 1
                                        ? "text-[#f9a825]"
                                        : e.rank === 2
                                          ? "text-[#90a4ae]"
                                          : e.rank === 3
                                            ? "text-[#a1887f]"
                                            : "text-[#607d8b]"
                                    }`}
                                  >
                                    {e.rank}
                                  </span>
                                  <span className="h-8 w-8 shrink-0">
                                    <CharacterPreview skin={skinById(e.skin)} />
                                  </span>
                                  <span className="min-w-0 flex-1 truncate text-[0.96875rem] font-black text-[#1d2b45]">
                                    {e.name}
                                    {e.isMe ? "（自分）" : ""}
                                  </span>
                                  {e.online && (
                                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#43a047]" aria-label="オンライン中" />
                                  )}
                                  <span className="shrink-0 text-[1.03125rem] font-black tabular-nums text-[#0277bd]">
                                    {e.time.toFixed(2)}秒
                                  </span>
                                  {!e.isMe && (
                                    <button
                                      type="button"
                                      disabled={rivalBusy}
                                      aria-label={`${e.name}のゴーストと競争する`}
                                      onClick={() =>
                                        void raceRival(rankingCourse, e.playerId)
                                      }
                                      className="shrink-0 rounded-full bg-[#f3e5f5] px-2.5 py-1.5 text-[0.84375rem] font-black text-[#6a1b9a] ring-1 ring-[#ce93d8] active:scale-[0.96] disabled:opacity-60"
                                    >
                                      競争
                                    </button>
                                  )}
                                </div>
                              ))}
                              {course && course.entries.length === 0 && (
                                <p className="rounded-2xl bg-[#eceff1] px-3.5 py-3 text-[0.9375rem] font-bold leading-relaxed text-[#607d8b]">
                                  まだ記録がない。選んだステージをクリアすると、タイムと走りのゴーストが自動で登録される。
                                </p>
                              )}
                              <p className="pt-1 text-[0.875rem] font-bold leading-relaxed text-[#78909c]">
                                「競争」を押すと、選んだ人の走りが紫のライバルゴーストとしてコースに現れて、同時にスタートする。勝てば記録も更新されるかも。
                              </p>
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                )}

                {onlineTab === "chat" && (
                  <div>
                    {!onlineEnabled && (
                      <div className="mb-2 flex items-center justify-between gap-2 rounded-2xl bg-[#fff3e0] px-3 py-2 text-[0.90625rem] font-black text-[#e65100] ring-1 ring-[#ffcc80]">
                        <span>オンラインがオフ。オンにすると塔のみんなと話せる</span>
                        <button
                          type="button"
                          className="shrink-0 rounded-full bg-[#f57c00] px-3 py-1.5 text-xs font-black text-white active:scale-[0.97]"
                          onClick={() => toggleOnline(true)}
                        >
                          オンにする
                        </button>
                      </div>
                    )}
                    <div
                      ref={chatScrollRef}
                      className="max-h-[42vh] space-y-1.5 overflow-y-auto pr-1"
                      aria-label="チャットの履歴"
                    >
                      {chatMessages.map((m) => (
                        <div
                          key={m.id}
                          className={`flex ${m.playerId === playerId ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl px-3 py-2 ${
                              m.playerId === playerId
                                ? "bg-[#039be5] text-white"
                                : "bg-[#eceff1] text-[#1d2b45]"
                            }`}
                          >
                            <span
                              className={`block text-[0.78125rem] font-black ${
                                m.playerId === playerId ? "text-white/75" : "text-[#78909c]"
                              }`}
                            >
                              {m.name} ・{" "}
                              {new Date(m.at).toLocaleTimeString("ja-JP", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <span className="block break-words text-[0.96875rem] font-bold leading-snug">
                              {m.text}
                            </span>
                          </div>
                        </div>
                      ))}
                      {chatMessages.length === 0 && (
                        <p className="rounded-2xl bg-[#eceff1] px-3.5 py-3 text-[0.9375rem] font-bold leading-relaxed text-[#607d8b]">
                          まだ何も話されていない。最初の一言をどうぞ。塔にいる全員に届くよ。
                        </p>
                      )}
                    </div>
                                        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="定型文">
                      {["こんにちは！", ...(hud?.duelUnlocked ? ["決闘しよう！⚔", "機械戦やってる"] : []), "新しい階見つけた！", "コイン貯まった！", "おつかれさま"].map((phrase) => (
                        <button
                          key={phrase}
                          type="button"
                          aria-label={`「${phrase}」を送る`}
                          onClick={() => void sendChatMessage(phrase)}
                          className="rounded-full bg-[#e3f2fd] px-3 py-2 text-[0.9375rem] font-black text-[#0277bd] ring-1 ring-[#90caf9] active:scale-[0.96]"
                        >
                          {phrase}
                        </button>
                      ))}
                    </div>
<div className="mt-3 flex flex-wrap gap-1.5" aria-label="スタンプ">
                      {STAMPS.map((stamp) => (
                        <button
                          key={stamp}
                          type="button"
                          aria-label={`スタンプ「${stamp}」を出す`}
                          onClick={() => sendStamp(stamp)}
                          className="rounded-full bg-[#fff3e0] px-3 py-2 text-[0.9375rem] font-black text-[#e65100] ring-1 ring-[#ffcc80] active:scale-[0.96]"
                        >
                          {stamp}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {onlineTab === "chat" && (
                <div className="p-5 pt-2">
                  {chatError && (
                    <p className="mb-2 text-[0.90625rem] font-black text-[#c62828]" role="alert">
                      {chatError}
                    </p>
                  )}
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      // IME変換の確定Enterで送信しない
                      if ((e.nativeEvent as { isComposing?: boolean }).isComposing) return;
                    void sendChatMessage();
                    }}
                  >
                    <input
                      value={chatInput}
                      {...FIELDS.sendChat.text}
                      autoFocus
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="みんなにメッセージ…（エンターキーで送信）"
                      aria-label="チャットメッセージ"
                      className="min-w-0 flex-1 rounded-full bg-[#eceff1] px-4 py-3 text-[1rem] font-bold text-[#1d2b45] outline-none ring-[#039be5] focus:ring-2"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim()}
                      className="shrink-0 rounded-full bg-[#039be5] px-5 py-3 text-[1rem] font-black text-white active:scale-[0.97] disabled:opacity-40"
                    >
                      送る
                    </button>
                  </form>
                </div>
              )}
              <div className="cg-duel-close p-5 pt-0">
                <button
                  type="button"
                  className="w-full rounded-full bg-[#f57c00] py-3.5 text-base font-black text-white active:scale-[0.98]"
                  onClick={closeOnline}
                >
                  閉じる
                </button>
              </div>
            </div>
          </div>
        )}


        {/* 装備ロッカー: マリオカート式。モデルそのもので
            選び、装備中がタイルに明記される。表示は着た姿
            と同じ描画 (characterDataUrl)。 */}
        {lockerPanel && (
          <div data-cg-panel="locker" className="absolute inset-0 z-50 flex items-center justify-center bg-[#1d2b45]/60 p-3">
            <div className="max-h-full w-full max-w-xl overflow-y-auto rounded-[2rem] bg-white/97 p-4 ">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[1.5rem] font-black text-[#1d2b45]">装備ロッカー</h2>
                <span className="text-[0.9375rem] font-black tabular-nums text-[#e65100]">所持 {hud?.purseText ?? 0}枚</span>
              </div>
              <div className="mt-3 flex items-stretch gap-3 rounded-3xl bg-[#eceff1] px-3 py-2">
                <span className="relative block h-28 w-24 shrink-0 sm:h-36 sm:w-32" role="img"
                  aria-label={`現在の姿。キャラ${skinById(hud?.skin ?? "akagitsune").name}、帽子${hatById(hud?.hat ?? "none").name}、服装${outfitById(hud?.outfit ?? "none").name}、武器${weaponById(hud?.weapon ?? "pachinko").name}`}>
                  <CharacterPreview
                    skin={skinById(hud?.skin ?? "akagitsune")}
                    hat={hud?.hat ?? "none"}
                    outfit={hud?.outfit ?? "none"}
                  />
                </span>
                <div className="min-w-[9rem] flex-1 text-[0.9375rem] font-bold leading-relaxed text-[#37474f]">
                  <div className="text-[1.1875rem] font-black text-[#1d2b45]">
                    {skinById(hud?.skin ?? "akagitsune").name}
                  </div>
                  {([
                    ["帽子", hatById(hud?.hat ?? "none").name],
                    ["服装", outfitById(hud?.outfit ?? "none").name],
                    ["武器", weaponById(hud?.weapon ?? "pachinko").name +
                      (hud?.weapon2 ? ` ・ 背負い ${weaponById(hud.weapon2).name}` : "")],
                    ["ペット", PETS.find((x) => x.id === hud?.pet)?.name ?? "なし"],
                    ["軌跡", EFFECTS.find((x) => x.id === hud?.effect)?.name ?? "なし"],
                  ] as const).map(([label, value]) => (
                    <div key={label} className="mt-1 flex items-baseline gap-2">
                      <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[0.78125rem] font-black text-[#607d8b]">{label}</span>
                      <span className="min-w-0 break-keep font-black text-[#1d2b45]">{value}</span>
                    </div>
                  ))}
                </div>
                {(hud?.pet && hud.pet !== "none") ? (
                  <img src={petDataUrl(hud.pet)} alt="" aria-hidden="true" draggable={false} className="hidden h-20 w-20 shrink-0 select-none self-end sm:block" />
                ) : null}
              </div>
              <div className="mt-3 grid grid-cols-4 gap-1.5" role="tablist" aria-label="装備の種類">
                {([
                  ["skin", "キャラ"], ["pet", "ペット"],
                  ["hat", "帽子"], ["outfit", "服装"],
                  ["weapon", "武器"], ["effect", "エフェクト"],
                  ["emote", "エモート"],
                ] as const).map(([tab, label]) => (
                  <button key={tab} type="button" role="tab"
                    aria-selected={lockerTab === tab}
                    aria-label={`${label}の棚を開く`}
                    className={`rounded-full py-2 text-[0.90625rem] font-black active:scale-[0.98] ${
                      lockerTab === tab
                        ? "bg-[#1d2b45] text-white"
                        : "bg-[#eceff1] text-[#37474f]"
                    }`}
                    onClick={() => setLockerTab(tab)}>
                    {label}
                  </button>
                ))}
              </div>
              {lockerTab === "skin" && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {SKINS.filter((x) => hud?.ownedSkins.includes(x.id)).map((x) => (
                    <LockerTile key={x.id} name={x.name}
                      img={characterDataUrl(x.id, "none", "none")}
                      current={hud?.skin === x.id}
                      label={`キャラ「${x.name}」にする`}
                      onPick={() => gameRef.current?.lockerSet("skin", x.id)} />
                  ))}
                </div>
              )}
              {lockerTab === "pet" && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {PETS.filter((x) => hud?.ownedPets.includes(x.id)).map((x) => (
                    <LockerTile key={x.id} name={x.name}
                      img={x.id === "none" ? null : petDataUrl(x.id)}
                      current={hud?.pet === x.id}
                      label={`ペット「${x.name}」を連れる`}
                      onPick={() => gameRef.current?.lockerSet("pet", x.id)} />
                  ))}
                </div>
              )}
              {lockerTab === "hat" && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {HATS.filter((x) => hud?.ownedHats.includes(x.id)).map((x) => (
                    <LockerTile key={x.id} name={x.name}
                      img={characterDataUrl(hud?.skin ?? "akagitsune", x.id, hud?.outfit ?? "none")}
                      current={hud?.hat === x.id}
                      label={`帽子「${x.name}」をかぶる`}
                      onPick={() => gameRef.current?.lockerSet("hat", x.id)} />
                  ))}
                </div>
              )}
              {lockerTab === "outfit" && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {OUTFITS.filter((x) => hud?.ownedOutfits.includes(x.id)).map((x) => (
                    <LockerTile key={x.id} name={x.name}
                      img={characterDataUrl(hud?.skin ?? "akagitsune", hud?.hat ?? "none", x.id)}
                      current={hud?.outfit === x.id}
                      label={`服装「${x.name}」を着る`}
                      onPick={() => gameRef.current?.lockerSet("outfit", x.id)} />
                  ))}
                </div>
              )}
              {lockerTab === "weapon" && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {WEAPONS.filter((x) => hud?.ownedWeapons.includes(x.id))
                    .sort((a, b) => Number(!!b.exploreOnly) - Number(!!a.exploreOnly))
                    .map((x) => (
                      <LockerTile key={x.id} name={x.name}
                        img={iconDataUrl(x.id, x.color, "#ffd93b")}
                        current={hud?.weapon === x.id}
                        label={`武器「${x.name}」を手に持つ`}
                        onPick={() => gameRef.current?.equipWeapon(x.id)} />
                    ))}
                </div>
              )}
              {lockerTab === "effect" && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {EFFECTS.filter((x) => hud?.ownedEffects.includes(x.id)).map((x) => (
                    <LockerTile key={x.id} name={x.name}
                      img={x.id === "none" ? null : effectDataUrl(x.id)}
                      current={hud?.effect === x.id}
                      label={`エフェクト「${x.name}」にする`}
                      onPick={() => gameRef.current?.lockerSet("effect", x.id)} />
                  ))}
                </div>
              )}
              {lockerTab === "emote" && (
                <div className="mt-3">
                  <div className="text-[0.9375rem] font-black text-[#37474f]">
                    エモート5枠（Gキーで選んで発動）
                  </div>
                  <div className="mt-1.5 grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="エモート枠">
                    {[0, 1, 2, 3, 4].map((i) => {
                      const id = hud?.emoteSlots[i] ?? "";
                      const name = EMOTE_SHOP.find((d) => d.id === id)?.name ?? "空き";
                      return (
                        <button key={i} type="button" role="radio" aria-checked={lockerSlot === i}
                          aria-label={`エモート枠${i + 1}（${name}）を選ぶ`}
                          className={`rounded-2xl px-1 py-2.5 text-[0.8125rem] font-black leading-tight active:scale-[0.98] ${lockerSlot === i ? "bg-[#00695c] text-white" : "bg-[#e0f2f1] text-[#1d2b45]"}`}
                          onClick={() => setLockerSlot(i)}>
                          {i + 1}
                          <span className="block">{name}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {EMOTE_SHOP.map((d) => {
                      const owned = hud?.ownedEmotes.includes(d.id) ?? false;
                      const inSlot = hud?.emoteSlots[lockerSlot] === d.id;
                      return (
                        <button key={d.id} type="button"
                          aria-label={owned ? `エモート「${d.name}」を枠${lockerSlot + 1}へ入れる` : `エモート「${d.name}」をコイン${fmtPrice(d.price)}枚で買う`}
                          className={`rounded-2xl px-3 py-2.5 text-left text-[0.90625rem] font-black text-[#1d2b45] active:scale-[0.98] ${inSlot ? "bg-[#fff3e0] ring-4 ring-[#f57c00]" : "bg-[#eceff1]"}`}
                          onClick={() => owned
                            ? gameRef.current?.setEmoteSlot(lockerSlot, d.id)
                            : gameRef.current?.buyEmote(d.id)}>
                          ★ {d.name}
                          <span className="block text-[0.78125rem] font-bold text-[#78909c]">{d.desc}</span>
                          <span className="block text-[0.8125rem] font-bold text-[#607d8b]">
                            {inSlot
                              ? `枠${lockerSlot + 1}に装備中`
                              : owned
                                ? `枠${lockerSlot + 1}へ入れる`
                                : `${fmtCoins(d.price)}枚で買う`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <button type="button" aria-label="装備ロッカーを閉じる"
                className="mt-4 w-full rounded-full bg-[#37474f] py-3.5 text-[1rem] font-black text-white active:scale-[0.98]"
                onClick={() => setLockerPanel(false)}>
                閉じる
              </button>
            </div>
          </div>
        )}

        {guidePanel && (
          <div data-cg-panel="guide" className="absolute inset-0 z-40 flex items-start justify-center overflow-y-auto bg-[#070b1e]/70 p-3 sm:items-center">
            <div className="my-auto max-h-[calc(100svh-1.5rem)] w-full max-w-md overflow-y-auto rounded-3xl bg-[linear-gradient(168deg,#141b42_0%,#0d1230_55%,#070b1e_100%)] p-5 text-white ring-2 ring-[#c9a227]/80"
              style={{ outline: "1px solid rgba(227,197,101,0.5)", outlineOffset: 3, boxShadow: "0 18px 44px rgba(0,0,0,0.55)" }}>
              <h2 className="font-display text-[1.75rem] font-black text-[#f4ecd8]">案内広場</h2>
              <p className="mt-1 text-[0.96875rem] font-bold leading-relaxed text-white/80">
                塔の遊び場の説明。遊びと台は1つずつ解説があり、解説から直接遊びに行ける。
              </p>
              {guideDetailOf(guideDetail) ? (
                <div className="mt-4">
                  <GuideSections
                    entry={guideDetailOf(guideDetail)!}
                    perf={hud?.quality === "performance"}
                  />
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button"
                      aria-label={`${guideDetailOf(guideDetail)!.name}へ行く`}
                      className="flex-1 rounded-full bg-[linear-gradient(120deg,#8d6e00_0%,#c9a227_55%,#e3c565_100%)] px-6 py-3.5 text-[1.125rem] font-black text-[#241a00] active:scale-[0.98]"
                      onClick={() => {
                        const entry = guideDetailOf(guideDetail)!;
                        const isPlay = PLAY_GUIDES.some((g) => g.id === entry.id);
                        const action = isPlay ? "play" as const : "gamble" as const;
                        const open = isPlay
                          ? () => openPlay(false, entry.id as PlayKind)
                          : () => openGamble(entry.id);
                        if (gameRef.current?.inMatch()) { open(); return; }
                        const next = startGuideEntry(guideFlowRef.current, action, { duelFound: !!hud?.duelFound, shopUnlocked, practiceUnlocked: !!hud?.practiceUnlocked });
                        if (next === guideFlowRef.current) return;
                        applyGuideFlow(next);
                        setGuideDetail((st) => closeGuideDetail(st));
                        if (lobbyPausedRef.current) { lobbyPausedRef.current = false; gameRef.current?.setPaused(false); }
                        open();
                      }}>
                      {guideDetailOf(guideDetail)!.name}へ行く
                    </button>
                    <button type="button" aria-label="案内の一覧へ戻る"
                      className="rounded-full bg-white/10 px-6 py-3.5 text-[1.0625rem] font-black text-white ring-1 ring-[#c9a227]/70 active:bg-white/20"
                      onClick={() => setGuideDetail((st) => closeGuideDetail(st))}>
                      一覧へ戻る
                    </button>
                  </div>
                </div>
              ) : (
              <>
              <div className="mt-4 rounded-2xl bg-white/8 px-4 py-3 ring-1 ring-[#c9a227]/60">
                <div className="text-[1.0625rem] font-black text-[#e3c565]">技のキー</div>
                <ul className="mt-1 grid gap-1 text-[0.9375rem] font-bold leading-relaxed text-white/85">
                  <li>ジャンプ・二段ジャンプ・三段ジャンプ：上キー／Wキー（空中でもう一度）</li>
                  <li>ダッシュ：Shiftキー</li>
                  <li>滑空：空中で上キーを押し直して翼を開く、下キーで急降下</li>
                  <li>壁キック：二段・三段ジャンプを使い切ったあと、空中で壁に触れた状態で上キーを押し直す（最初から使える移動補助）</li>
                  <li>星屑ロープ：掛けたい向きへ左右・上キーを押しながらQキー。地形・足場・壁・建物に掛かる。画面を押した場所へも掛かる。上キーを押し続けると登り、下キーで伸ばし、左右キーで振れる。Qキーでいつでも離れ、上キーを押し直すと跳んで離れる。攻撃はFキーで、ロープとは被らない</li>
                  {(hud?.duelFound || hud?.practiceUnlocked) && (
                  <li>武器の攻撃：Fキー（{hud?.duelFound ? "決闘" : ""}{hud?.duelFound && hud?.practiceUnlocked ? "と" : ""}{hud?.practiceUnlocked ? "試し跳びの庭" : ""}だけ）</li>
                  )}
                  <li>入口・施設：Eキー、エモート：Gキー、地図：Mキー{shopUnlocked ? "、ショップ：Bキー" : ""}</li>
                </ul>
              </div>
              <div className="mt-4 grid gap-3">
                {shownGuideEntries({
                  duelFound: !!hud?.duelFound,
                  shopUnlocked,
                  practiceUnlocked: !!hud?.practiceUnlocked,
                }).map((g) => (
                  <div key={g.name} className="rounded-3xl px-4 py-4 ring-1 ring-[#c9a227]/50" style={{ background: `linear-gradient(150deg, ${g.color} 0%, #101736 130%)` }}>
                    <div className="font-display text-[1.3125rem] font-black text-white">{g.name}</div>
                    <p className="mt-1 text-[0.9375rem] font-bold leading-relaxed text-white/88">{g.guideDesc}</p>
                    <button type="button" aria-label={`${g.name}のゲームを遊ぶ`}
                      className="mt-2.5 rounded-full bg-white px-5 py-2.5 text-[1rem] font-black text-[#1d2b45] active:scale-[0.98]"
                      onClick={() => { const open = ({ race: () => openRace(), play: () => openPlay(), gamble: () => openGamble(), arena: () => openOnline("arena"), shop: () => openShop(), practice: () => enterPracticeFromUi() })[g.action]; if (g.action !== "arena" && gameRef.current?.inMatch()) { open(); return; } const next = startGuideEntry(guideFlowRef.current, g.action, { duelFound: !!hud?.duelFound, shopUnlocked, practiceUnlocked: !!hud?.practiceUnlocked }); if (next === guideFlowRef.current) return; applyGuideFlow(next); if (lobbyPausedRef.current) { lobbyPausedRef.current = false; gameRef.current?.setPaused(false); } open(); }}>
                      ゲームを遊ぶ
                    </button>
                    {(g.action === "play" || g.action === "gamble") && (
                      <div className="mt-3 grid gap-2">
                        <div className="text-[0.9375rem] font-black text-[#e3c565]">
                          {g.action === "play" ? "遊びごとの解説" : "台ごとの解説"}
                        </div>
                        {(g.action === "play" ? PLAY_GUIDES : GAMBLE_GUIDES).map((entry: PlayGuideEntry) => (
                          <GuideListButton
                            key={entry.id}
                            entry={entry}
                            perf={hud?.quality === "performance"}
                            onOpen={() => setGuideDetail((st) => openGuideDetail(st, entry.id))}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              </>
              )}
              <button type="button" aria-label="案内広場を閉じる"
                className="mt-4 w-full rounded-full bg-white/10 py-3 text-[1.0625rem] font-black text-white ring-1 ring-[#c9a227]/70 active:bg-white/20"
                onClick={() => { setGuideDetail((st) => closeGuideDetail(st)); applyGuideFlow(closeGuidePanel(guideFlowRef.current)); if (lobbyPausedRef.current) { lobbyPausedRef.current = false; gameRef.current?.setPaused(false); } }}>
                閉じる
              </button>
            </div>
          </div>
        )}

        {lobbyPanel === "shop" && (
          <div data-cg-panel="shop" className="absolute inset-0 z-50 flex items-center justify-center bg-[#1d2b45]/55 p-4">
            <div className="max-h-full w-full max-w-xl overflow-y-auto rounded-[2rem] bg-white/97 p-5 ">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="font-display text-[1.5rem] font-black text-[#1d2b45]">ショップ</div>
                <div className="text-[0.90625rem] font-black tabular-nums text-[#e65100]">
                  所持 {hud ? hud.purseText : 0}枚
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1.5" role="tablist" aria-label="ショップの棚">
                {([
                  ["weapon", "武器"], ["skin", "キャラ"], ["pet", "ペット"],
                  ["effect", "エフェクト"], ["hat", "帽子"], ["outfit", "服装"],
                  ["emote", "エモート"],
                ] as const).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={shopTab === tab}
                    aria-label={`ショップの${label}の棚`}
                    onClick={() => setShopTab(tab)}
                    className={`rounded-full py-2.5 text-[0.96875rem] font-black active:scale-[0.98] ${
                      shopTab === tab ? "bg-[#1d2b45] text-white" : "bg-[#eceff1] text-[#37474f]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {seasonNow() && (
                <div className={`mt-3 rounded-2xl bg-gradient-to-r px-4 py-3 text-white ring-2 ring-[#ffd54f] ${seasonNow() === "newyear" ? "from-[#8e0000] via-[#c62828] to-[#f9a825]" : "from-[#b71c1c] via-[#c62828] to-[#2e7d32]"}`} role="status">
                  <div className="text-[1.1875rem] font-black">★ {seasonNow() === "christmas" ? "クリスマス限定の目玉" : seasonNow() === "newyear" ? "新年限定の目玉" : SEASON_LABEL[seasonNow() as keyof typeof SEASON_LABEL]}</div>
                  <div className="mt-0.5 text-[0.90625rem] font-bold text-white/90">期間限定の品は各棚の先頭に並ぶ。価格は固定で、所持金では上がらない。</div>
                  {(() => { const sw = seasonWindow(new Date()); return sw ? (
                    <div className="mt-0.5 text-[0.90625rem] font-black tabular-nums text-[#ffd54f]">販売は{sw.endMonth}月{sw.endDay}日まで・あと{sw.daysLeft}日</div>
                  ) : null; })()}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {([["skin", "キャラ"], ["pet", "ペット"], ["hat", "帽子"], ["outfit", "服装"], ["weapon", "武器"]] as const).map(([tab, label]) => (
                      <button key={tab} type="button" aria-label={`期間限定の${label}の棚へ`}
                        className="rounded-full bg-white px-4 py-2 text-[0.9375rem] font-black text-[#b71c1c] active:scale-[0.98]"
                        onClick={() => setShopTab(tab)}>{label}の目玉を見る</button>
                    ))}
                  </div>
                </div>
              )}
              <div className="mt-3 rounded-2xl bg-[#1d2b45] px-3.5 py-3 ring-1 ring-[#c9a227]/70">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-[1.03125rem] font-black text-[#e3c565]">
                    {hud?.secret.owned
                      ? "秘密のアイテム「星冠の残光」入手済み"
                      : hud?.secret.unlocked
                        ? "秘密のアイテムが現れた！エフェクトの棚へ"
                        : "秘密のアイテム ？？？"}
                  </span>
                  <span className="text-[0.84375rem] font-bold text-white/65">
                    {hud?.secret.conditions.filter((c) => c.done).length ?? 0}/
                    {hud?.secret.conditions.length ?? 6} 達成
                  </span>
                </div>
                <div className="mt-1.5 grid gap-0.5">
                  {(hud?.secret.conditions ?? []).map((c) => (
                    <div key={c.label} className="flex items-center justify-between gap-2 text-[0.875rem] font-bold">
                      <span className={c.done ? "text-[#69f0ae]" : "text-white/70"}>
                        {c.done ? "✓" : "・"} {c.label}
                      </span>
                      <span className="tabular-nums text-white/55">{c.detail}</span>
                    </div>
                  ))}
                </div>
                {!hud?.secret.unlocked && (
                  <p className="mt-1 text-[0.84375rem] font-bold text-white/50">
                    アイテムをすべて入手すると、ショップに秘密のアイテムが現れる
                  </p>
                )}
              </div>
              {shopTab === "weapon" && (
                <>
                  <p className="mt-3 text-[0.90625rem] font-bold leading-relaxed text-[#607d8b]">
                    {hud?.inPractice
                      ? "試し跳びの庭では全武器を試し使いできる。未所持でも手持ち・背負いにできて、コインも所持状態も変わらない。Fキーは武器の攻撃、Qキーは星屑ロープ。被らない。R持ち替え、[ ]で武器切替。東の的ダミーで間合いを確認しよう。"
                      : `武器は2つまで持てる。手持ちと背負いを選んで、${hud?.duelFound ? "決闘中は" : ""}Rキー（スマホは持ち替えボタン）で持ち替える。`}
                    いまは手持ち「{weaponById(hud?.weapon ?? "pachinko").name}」
                    {hud?.weapon2 ? `・背負い「${weaponById(hud.weapon2).name}」` : "・背負いなし"}。
                    威力は単発（散弾は全弾合計も）、射程とリーチはメートル表示。連射・弾速・範囲も性能欄のとおり。{hud?.inPractice ? "" : "強化は何度でも。" }
                  </p>
                  {!hud?.inPractice && (
                    <button type="button"
                      aria-label="武器の棚の品を買えるだけまとめて買う"
                      className="mt-2 w-full rounded-full bg-[#2e7d32] py-3 text-[1rem] font-black text-white active:scale-[0.98]"
                      onClick={() => gameRef.current?.buyShelfBulk("weapon")}>
                      武器をまとめ買い（買える品を全部・表示価格の合計）
                    </button>
                  )}
                  <div className="mt-3">
                    <WeaponShop hud={hud} trial={!!hud?.inPractice}
                      onBuy={(id) => gameRef.current?.buyWeapon(id)}
                      onEquip={(id) => gameRef.current?.equipWeapon(id)}
                      onEquip2={(id) => gameRef.current?.equipWeapon2(id)}
                      onUpgrade={(id, count) => gameRef.current?.upgradeWeapon(id, count ?? 1)} />
                  </div>
                </>
              )}
              {shopTab !== "weapon" && (<>
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-[#fff3e0] px-3.5 py-2.5">
                <span className="flex items-center gap-1.5 text-[1.0625rem] font-black tabular-nums text-[#5d4037]">
                  <ItemIcon id="coin" size={22} />
                  {hud?.purseText ?? "0"}枚
                </span>
                <span className="text-[0.90625rem] font-black text-[#e65100]">
                  スキル合計 移動+{hud?.gearSpeed ?? 0}% ・ 跳躍+{hud?.gearJump ?? 0}%
                  ・ コイン+{hud?.gearCoin ?? 0}%
                </span>
              </div>
              <button type="button"
                aria-label="開いている棚の品を買えるだけまとめて買う"
                className="mt-2 w-full rounded-full bg-[#2e7d32] py-3 text-[1rem] font-black text-white active:scale-[0.98]"
                onClick={() => gameRef.current?.buyShelfBulk(
                  shopTab as "skin" | "pet" | "hat" | "outfit" | "effect" | "emote")}>
                開いている棚をまとめ買い（買える品を全部・表示価格の合計）
              </button>
              <p className="mt-1.5 text-[0.90625rem] font-bold leading-relaxed text-[#78909c]">
                キャラ・ペット・エフェクト・帽子・服装はコインで買えて、品ごとに移動速度や
                ジャンプ力などのスキルがついている。{hud?.duelFound ? "キャラには決闘の性能（体力・攻撃・被ダメージ）もついている。" : ""}
                買うと直後に装備され、影狐の見た目もキャラに合わせて変わる。跳躍の合計は+8%まで、移動は+20%まで。
              </p>
                            </>)}
              {shopTab === "skin" && (<>
<div className="mt-4 text-[1.0625rem] font-black text-[#37474f]">
                キャラ（スキン）
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="キャラのスキン">
                {SKINS.filter((skin) => seasonalVisible(skin, new Date(), hud?.ownedSkins.includes(skin.id) ?? false)).sort((a, b) => Number(!!b.season) - Number(!!a.season)).map((skin) => (
                  <GearCard
                    key={skin.id}
                    name={skin.name}
                    desc={skin.desc}
                    stats={`${statsText(skin.stats)}${hud?.duelFound ? ` ${duelStatsText(skin)}` : ""}`}
                    price={skin.price}
                    owned={hud?.ownedSkins.includes(skin.id) ?? skin.price === 0}
                    selected={(hud?.skin ?? "akagitsune") === skin.id}
                    coins={hud?.coins ?? 0}
                    showName={!!skin.season}
                    badge={skin.season ? "期間限定" : undefined}
                    onPick={() => gameRef.current?.buySkin(skin.id)}
                  >
                    <span className="block h-16 w-16">
                      <CharacterPreview skin={skin} />
                    </span>
                  </GearCard>
                ))}
              </div>
                            </>)}
              {shopTab === "pet" && (<>
<div className="mt-5 text-[1.0625rem] font-black text-[#37474f]">
                ペット
              </div>
              <p className="mt-0.5 text-[0.9375rem] font-bold text-[#78909c]">
                後ろをついてくる相棒。スキルはキャラと合算される。
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="ペット">
                {PETS.filter((pet) => seasonalVisible(pet, new Date(), hud?.ownedPets.includes(pet.id) ?? false)).sort((a, b) => Number(!!b.season) - Number(!!a.season)).map((pet) => (
                  <GearCard
                    key={pet.id}
                    name={pet.name}
                    desc={pet.desc}
                    stats={statsText(pet.stats)}
                    price={pet.price}
                    owned={hud?.ownedPets.includes(pet.id) ?? pet.price === 0}
                    selected={(hud?.pet ?? "none") === pet.id}
                    coins={hud?.coins ?? 0}
                    showName={!!pet.season}
                    badge={pet.season ? "期間限定" : undefined}
                    onPick={() => gameRef.current?.buyPet(pet.id)}
                  >
                    {pet.id === "none" ? (
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[0.9375rem] font-black text-[#90a4ae]">
                        なし
                      </span>
                    ) : (
                      <img
                        src={petDataUrl(pet.id)}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="h-16 w-16 select-none"
                      />
                    )}
                  </GearCard>
                ))}
              </div>
                            </>)}
              {shopTab === "effect" && (<>
<div className="mt-5 text-[1.0625rem] font-black text-[#37474f]">
                エフェクト
              </div>
              <p className="mt-0.5 text-[0.9375rem] font-bold text-[#78909c]">
                走った軌跡に残る光。軌跡エフェクトもスキル付き。
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="エフェクト">
                {EFFECTS.filter((fx) => !fx.secret || hud?.secret.unlocked || hud?.secret.owned).map((fx) => (
                  <GearCard
                    key={fx.id}
                    name={fx.name}
                    desc={fx.desc}
                    stats={statsText(fx.stats)}
                    price={fx.price}
                    owned={hud?.ownedEffects.includes(fx.id) ?? fx.price === 0}
                    selected={(hud?.effect ?? "none") === fx.id}
                    coins={hud?.coins ?? 0}
                    onPick={() => gameRef.current?.buyEffect(fx.id)}
                  >
                    {fx.id === "none" ? (
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[0.9375rem] font-black text-[#90a4ae]">
                        なし
                      </span>
                    ) : (
                      <img
                        src={effectDataUrl(fx.id)}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="h-16 w-16 select-none"
                      />
                    )}
                  </GearCard>
                ))}
              </div>
                            </>)}
              {shopTab === "hat" && (<>
<div className="mt-5 text-[1.0625rem] font-black text-[#37474f]">
                帽子
              </div>
              <p className="mt-0.5 text-[0.9375rem] font-bold text-[#78909c]">
                どのキャラにもかぶれる飾り。スキル付きで、取引所でも売買できる。
                いまは{hatById(hud?.hat ?? "none").name}。
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="帽子">
                {HATS.filter((hat) => seasonalVisible(hat, new Date(), hud?.ownedHats.includes(hat.id) ?? false)).sort((a, b) => Number(!!b.season) - Number(!!a.season)).map((hat) => (
                  <GearCard
                    key={hat.id}
                    name={hat.name}
                    desc={hat.desc}
                    stats={statsText(hat.stats)}
                    price={hat.price}
                    owned={hud?.ownedHats.includes(hat.id) ?? hat.price === 0}
                    selected={(hud?.hat ?? "none") === hat.id}
                    coins={hud?.coins ?? 0}
                    showName={!!hat.season}
                    badge={hat.season ? "期間限定" : undefined}
                    onPick={() =>
                      (hud?.ownedHats.includes(hat.id) ?? hat.price === 0)
                        ? gameRef.current?.setHat(hat.id)
                        : gameRef.current?.buyHat(hat.id)
                    }
                  >
                    {hat.id === "none" ? (
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[0.9375rem] font-black text-[#90a4ae]">
                        なし
                      </span>
                    ) : (
                      /* 着用姿そのもの (ロッカーと同じ描画)。
                         簡略アイコンは色・模様・形が着た姿と
                         食い違った (2026-12-25指摘) */
                      <span className="block h-16 w-16 overflow-hidden [&>img]:translate-y-[16%] [&>img]:scale-[2.7]">
                        <CharacterPreview
                          skin={skinById(hud?.skin ?? "akagitsune")}
                          hat={hat.id}
                          outfit={hud?.outfit ?? "none"}
                        />
                      </span>
                    )}
                  </GearCard>
                ))}
              </div>
                            </>)}
              {shopTab === "outfit" && (<>
<div className="mt-5 text-[1.0625rem] font-black text-[#37474f]">
                服装
              </div>
              <p className="mt-0.5 text-[0.9375rem] font-bold text-[#78909c]">
                胴にまとう飾り。服装もスキル付きで取引できる。
                いまは{outfitById(hud?.outfit ?? "none").name}。
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="服装">
                {OUTFITS.filter((outfit) => seasonalVisible(outfit, new Date(), hud?.ownedOutfits.includes(outfit.id) ?? false)).sort((a, b) => Number(!!b.season) - Number(!!a.season)).map((outfit) => (
                  <GearCard
                    key={outfit.id}
                    name={outfit.name}
                    desc={outfit.desc}
                    stats={statsText(outfit.stats)}
                    price={outfit.price}
                    owned={hud?.ownedOutfits.includes(outfit.id) ?? outfit.price === 0}
                    selected={(hud?.outfit ?? "none") === outfit.id}
                    coins={hud?.coins ?? 0}
                    showName={!!outfit.season}
                    badge={outfit.season ? "期間限定" : undefined}
                    onPick={() =>
                      (hud?.ownedOutfits.includes(outfit.id) ?? outfit.price === 0)
                        ? gameRef.current?.setOutfit(outfit.id)
                        : gameRef.current?.buyOutfit(outfit.id)
                    }
                  >
                    {outfit.id === "none" ? (
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[0.9375rem] font-black text-[#90a4ae]">
                        なし
                      </span>
                    ) : (
                      /* 着用姿そのもの (ロッカーと同じ描画)。
                         簡略アイコンは色・模様・形が着た姿と
                         食い違った (2026-12-25指摘) */
                      <span className="block h-16 w-16 overflow-hidden [&>img]:-translate-y-[20%] [&>img]:scale-[2.7]">
                        <CharacterPreview
                          skin={skinById(hud?.skin ?? "akagitsune")}
                          hat={hud?.hat ?? "none"}
                          outfit={outfit.id}
                        />
                      </span>
                    )}
                  </GearCard>
                ))}
              </div>
              </>)}
              {shopTab === "emote" && (<>
              <div className="mt-5 text-[1.0625rem] font-black text-[#37474f]">エモート</div>
              <p className="mt-0.5 text-[0.9375rem] font-bold text-[#78909c]">
                買った動きはストックされ、Gキーの選択盤から選んで発動できる。吹き出しは出ず、動きだけ。
                いまのストック {hud?.ownedEmotes.length ?? 0}種。
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2" role="radiogroup" aria-label="購入エモート">
                {EMOTE_SHOP.map((d) => {
                  const owned = hud?.ownedEmotes.includes(d.id) ?? false;
                  const equipped = hud?.equippedEmote === d.id;
                  return (
                    <button key={d.id} type="button" role="radio" aria-checked={equipped}
                      aria-label={owned ? `エモート「${d.name}」を選ぶ` : `エモート「${d.name}」をコイン${fmtPrice(d.price)}枚で買う`}
                      onClick={() => gameRef.current?.buyEmote(d.id)}
                      className={`rounded-2xl px-3 py-3 text-left active:scale-[0.98] ${equipped ? "bg-[#00695c] text-white" : owned ? "bg-[#e0f2f1] text-[#1d2b45]" : "bg-[#eceff1] text-[#1d2b45]"}`}>
                      <span className="block text-[1rem] font-black">★ {d.name}</span>
                      <span className={`mt-0.5 block text-[0.84375rem] font-bold ${equipped ? "text-white/85" : "text-[#607d8b]"}`}>{d.desc}</span>
                      <span className="mt-1 block text-[0.875rem] font-black tabular-nums">
                        {equipped ? "選択中" : owned ? "ストック済み・選ぶ" : (hud?.coins ?? 0) < d.price ? `${fmtCoins(d.price)}枚（あと${fmtCoins(d.price - (hud?.coins ?? 0))}枚）` : `${fmtCoins(d.price)}枚で買う`}
                      </span>
                    </button>
                  );
                })}
              </div>
              </>)}
              <button
                type="button"
                className="mt-4 w-full rounded-full bg-[#f57c00] py-3.5 text-base font-black text-white active:scale-[0.98]"
                onClick={closeShop}
              >
                ショップを離れる
              </button>
            </div>
          </div>
        )}

        {/* 集いの広間: 取引所 */}
        {lobbyPanel === "trade" && (
          <div data-cg-panel="trade" className="absolute inset-0 z-50 flex items-center justify-center bg-[#1d2b45]/55 p-4">
            <div className="max-h-full w-full max-w-xl overflow-y-auto rounded-[2rem] bg-white/97 p-5 ">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display text-[1.375rem] font-black text-[#1d2b45]">取引所</div>
                <button
                  type="button"
                  aria-label="取引所からショップを開く"
                  onClick={() => openShop()}
                  className="shrink-0 rounded-full bg-[#f57c00] px-4 py-2 text-[0.9375rem] font-black text-white active:scale-[0.97]"
                >
                  ショップ
                </button>
              </div>
              <p className="mt-1 text-[0.90625rem] font-bold leading-relaxed text-[#607d8b]">
                財布に預けたコインは、ほかの狐へ送ったり、掲示板で帽子・服装・武器を
                買い合ったりできる。手持ちとは別に数える。
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-2xl bg-[#fff3e0] px-3 py-2.5 ring-1 ring-[#ffcc80]">
                  <div className="text-[0.8125rem] font-black text-[#e65100]">手持ち</div>
                  <div className="text-[1.1875rem] font-black tabular-nums text-[#5d4037]">
                    {hud ? hud.purseText : 0}枚
                  </div>
                </div>
                <div className="rounded-2xl bg-[#e8f5e9] px-3 py-2.5 ring-1 ring-[#a5d6a7]">
                  <div className="text-[0.8125rem] font-black text-[#2e7d32]">取引所の財布</div>
                  <div className="text-[1.1875rem] font-black tabular-nums text-[#1b5e20]">
                    {trade ? fmtPurse(trade.wallet) : "…"}枚
                  </div>
                </div>
              </div>
              {tradeError && (
                <p className="mt-2 rounded-2xl bg-[#ffebee] px-3.5 py-2 text-[0.90625rem] font-black text-[#c62828]" role="alert">
                  {tradeError}
                </p>
              )}

              <div className="mt-4 grid gap-3 min-[480px]:grid-cols-2">
                <div>
                  <div className="mb-1 text-[0.875rem] font-black text-[#2e7d32]">
                    手持ち → 財布へ預ける
                  </div>
                  <form
                    className="flex gap-1.5"
                    onSubmit={(e) => { e.preventDefault(); doDeposit(); }}
                  >
                    <input
                      {...FIELDS.walletDeposit.amount}
                      type="text"
                      inputMode="text"
                      value={depositAmt}
                      onChange={(e) => setDepositAmt(e.target.value)}
                      placeholder="預ける額（例 100万）"
                      aria-label="財布へ預けるコインの額"
                      className="min-w-0 flex-1 rounded-full bg-[#eceff1] px-3.5 py-2.5 text-[0.96875rem] font-bold tabular-nums text-[#1d2b45] outline-none ring-[#43a047] focus:ring-2"
                    />
                    <button type="submit" disabled={tradeBusy}
                      className="shrink-0 rounded-full bg-[#43a047] px-4 py-2.5 text-[0.9375rem] font-black text-white active:scale-[0.97] disabled:opacity-50">
                      預ける
                    </button>
                  </form>
                  <div className="mt-1 flex min-h-[18px] items-center justify-between gap-2">
                    <span className="text-[0.84375rem] font-bold tabular-nums text-[#607d8b]">
                      {amountReading(depositAmt) ?? ""}
                    </span>
                    <button type="button"
                      disabled={tradeBusy || (hud?.coins ?? 0) < 1}
                      aria-label="手持ちのコインを全額財布へ預ける"
                      onClick={doDepositAll}
                      className="shrink-0 rounded-full bg-[#e8f5e9] px-3 py-1 text-[0.875rem] font-black tabular-nums text-[#2e7d32] ring-1 ring-[#a5d6a7] active:scale-[0.97] disabled:opacity-45">
                      全額預ける（{hud?.purseText ?? "0"}枚）
                    </button>
                  </div>
                </div>
                <div>
                  <div className="mb-1 text-[0.875rem] font-black text-[#e65100]">
                    財布 → 手持ちへ引き出す
                  </div>
                  <form
                    className="flex gap-1.5"
                    onSubmit={(e) => { e.preventDefault(); doWithdraw(); }}
                  >
                    <input
                      {...FIELDS.walletWithdraw.amount}
                      type="text"
                      inputMode="text"
                      value={withdrawAmt}
                      onChange={(e) => setWithdrawAmt(e.target.value)}
                      placeholder="引き出す額（例 100万）"
                      aria-label="財布から引き出すコインの額"
                      className="min-w-0 flex-1 rounded-full bg-[#eceff1] px-3.5 py-2.5 text-[0.96875rem] font-bold tabular-nums text-[#1d2b45] outline-none ring-[#f57c00] focus:ring-2"
                    />
                    <button type="submit" disabled={tradeBusy}
                      className="shrink-0 rounded-full bg-[#f57c00] px-4 py-2.5 text-[0.9375rem] font-black text-white active:scale-[0.97] disabled:opacity-50">
                      引き出す
                    </button>
                  </form>
                  <div className="mt-1 flex min-h-[18px] items-center justify-between gap-2">
                    <span className="text-[0.84375rem] font-bold tabular-nums text-[#607d8b]">
                      {amountReading(withdrawAmt) ?? ""}
                    </span>
                    <button type="button"
                      disabled={tradeBusy || !trade || trade.wallet < 1}
                      aria-label="財布のコインを全額引き出す"
                      onClick={doWithdrawAll}
                      className="shrink-0 rounded-full bg-[#f57c00] px-3.5 py-1.5 text-[0.90625rem] font-black tabular-nums text-white active:scale-[0.97] disabled:opacity-45">
                      全額引き出す（{trade ? fmtPurse(trade.wallet) : "…"}枚）
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5 text-[1.0625rem] font-black text-[#37474f]">コインを送る</div>
              {onlinePlayers.filter((pl) => pl.id !== playerId).length === 0 ? (
                <p className="mt-1 text-[0.90625rem] font-bold text-[#90a4ae]">
                  いま塔にほかの狐がいない。誰か来たらチャット欄から送れる。
                </p>
              ) : (
                <form
                  className="mt-2 flex flex-wrap gap-1.5"
                  onSubmit={(e) => { e.preventDefault(); doSend(); }}
                >
                  <select
                    value={sendTo}
                    onChange={(e) => setSendTo(e.target.value)}
                    aria-label="送り先の狐"
                    className="min-w-0 flex-1 rounded-full bg-[#eceff1] px-3.5 py-2.5 text-[0.96875rem] font-bold text-[#1d2b45] outline-none ring-[#039be5] focus:ring-2"
                  >
                    <option value="">送り先を選ぶ</option>
                    {onlinePlayers
                      .filter((pl) => pl.id !== playerId)
                      .map((pl) => (
                        <option key={pl.id} value={pl.id}>
                          {pl.name}（{visiblePlaceFor(pl.place, !!hud?.duelFound, !!hud?.practiceUnlocked)}）
                        </option>
                      ))}
                  </select>
                  <input
                    {...FIELDS.walletSend.amount}
                    type="text"
                    value={sendAmt}
                    onChange={(e) => setSendAmt(e.target.value)}
                    placeholder="額（例 100万）"
                    aria-label="送るコインの額"
                    className="w-28 rounded-full bg-[#eceff1] px-3.5 py-2.5 text-[0.96875rem] font-bold tabular-nums text-[#1d2b45] outline-none ring-[#039be5] focus:ring-2"
                  />
                  <button type="submit" disabled={tradeBusy || !sendTo}
                    className="shrink-0 rounded-full bg-[#039be5] px-4 py-2.5 text-[0.9375rem] font-black text-white active:scale-[0.97] disabled:opacity-50">
                    送る
                  </button>
                </form>
              )}

              <div className="mt-5 text-[1.0625rem] font-black text-[#37474f]">掲示板</div>
              <div className="mt-2 grid gap-1.5">
                {(trade?.offers ?? []).length === 0 && (
                  <p className="rounded-2xl bg-[#eceff1] px-3.5 py-3 text-[0.90625rem] font-bold text-[#607d8b]">
                    まだ出品がない。下から自分の品を出してみよう。
                  </p>
                )}
                {(trade?.offers ?? []).map((offer) => (
                  <div key={offer.id} className="flex items-center gap-2.5 rounded-2xl bg-[#f5f7fa] px-3 py-2">
                    <ItemIcon
                      id={offer.itemId}
                      size={32}
                      main={
                        offer.kind === "hat" ? hatById(offer.itemId).main
                        : offer.kind === "outfit" ? outfitById(offer.itemId).main
                        : weaponById(offer.itemId).color
                      }
                      accent={
                        offer.kind === "hat" ? hatById(offer.itemId).accent
                        : offer.kind === "outfit" ? outfitById(offer.itemId).accent
                        : weaponById(offer.itemId).glow
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[0.96875rem] font-black text-[#1d2b45]">
                        {tradeItemName(offer.kind, offer.itemId)}
                        <span className="ml-1.5 rounded-full bg-[#eceff1] px-1.5 py-px text-[0.71875rem] font-black text-[#607d8b]">
                          {offer.kind === "hat" ? "帽子" : offer.kind === "outfit" ? "服装" : "武器"}
                        </span>
                      </div>
                      <div className="text-[0.84375rem] font-bold text-[#90a4ae]">
                        {offer.mine ? "自分の出品" : `${offer.sellerName}の出品`}
                      </div>
                    </div>
                    <div className="shrink-0 text-[0.9375rem] font-black tabular-nums text-[#5d4037]">
                      {fmtPrice(offer.price)}枚
                    </div>
                    {offer.mine ? (
                      <button type="button" disabled={tradeBusy}
                        aria-label={`${tradeItemName(offer.kind, offer.itemId)}の出品を取り下げる`}
                        onClick={() => doCancelOffer(offer.id)}
                        className="shrink-0 rounded-full bg-white px-3 py-2 text-[0.875rem] font-black text-[#c62828] ring-1 ring-[#ef9a9a] active:scale-[0.97] disabled:opacity-50">
                        取り下げる
                      </button>
                    ) : (
                      <button type="button" disabled={tradeBusy || (trade?.wallet ?? 0) < offer.price}
                        aria-label={`${tradeItemName(offer.kind, offer.itemId)}をコイン${fmtCoins(offer.price)}枚で買う`}
                        onClick={() => doBuyOffer(offer.id, offer.kind, offer.itemId)}
                        className="shrink-0 rounded-full bg-[#ffd93b] px-3.5 py-2 text-[0.90625rem] font-black text-[#5d4037] active:scale-[0.97] disabled:opacity-45">
                        財布で買う
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-5 text-[1.0625rem] font-black text-[#37474f]">自分の品を出す</div>
              <p className="mt-0.5 text-[0.875rem] font-bold text-[#90a4ae]">
                装備していない帽子・服装・武器だけ出せる（8つまで）。売れたら代金が財布へ入り、品は相手へ渡る。
              </p>
              <div className="mt-2 flex gap-1.5">
                <input
                  {...FIELDS.tradePost.price}
                  type="text"
                  value={postPrice}
                  onChange={(e) => setPostPrice(e.target.value)}
                  placeholder="出品価格（例 100万）"
                  aria-label="出品価格"
                  className="min-w-0 flex-1 rounded-full bg-[#eceff1] px-3.5 py-2.5 text-[0.96875rem] font-bold tabular-nums text-[#1d2b45] outline-none ring-[#8e24aa] focus:ring-2"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(() => {
                  const listed = new Set(
                    (trade?.offers ?? [])
                      .filter((o) => o.mine)
                      .map((o) => `${o.kind}:${o.itemId}`),
                  );
                  const candidates: { kind: "hat" | "outfit" | "weapon"; id: string; name: string }[] = [
                    ...(hud?.ownedHats ?? [])
                      .filter((id) => id !== "none" && id !== hud?.hat && !listed.has(`hat:${id}`))
                      .map((id) => ({ kind: "hat" as const, id, name: hatById(id).name })),
                    ...(hud?.ownedOutfits ?? [])
                      .filter((id) => id !== "none" && id !== hud?.outfit && !listed.has(`outfit:${id}`))
                      .map((id) => ({ kind: "outfit" as const, id, name: outfitById(id).name })),
                    ...(hud?.ownedWeapons ?? [])
                      .filter((id) => id !== hud?.weapon && !listed.has(`weapon:${id}`)
                        && !weaponById(id).gambleOnly && !weaponById(id).exploreOnly)
                      .map((id) => ({ kind: "weapon" as const, id, name: weaponById(id).name })),
                  ];
                  if (candidates.length === 0)
                    return (
                      <p className="text-[0.90625rem] font-bold text-[#90a4ae]">
                        出せる品がない。帽子や服装、武器を買って、装備を外してから出そう。
                      </p>
                    );
                  return candidates.map((c) => (
                    <button
                      key={`${c.kind}:${c.id}`}
                      type="button"
                      disabled={tradeBusy}
                      aria-label={`${c.name}を出品する`}
                      onClick={() => doPost(c.kind, c.id)}
                      className="flex items-center gap-1.5 rounded-full bg-[#f3e5f5] py-1.5 pl-2 pr-3 text-[0.90625rem] font-black text-[#6a1b9a] ring-1 ring-[#ce93d8] active:scale-[0.97] disabled:opacity-50"
                    >
                      <ItemIcon id={c.id} size={20} />
                      {c.name}を出す
                    </button>
                  ));
                })()}
              </div>

              {hud?.rebirthUnlocked && (
              <div className="mt-5 rounded-2xl bg-[#ede7f6] px-3.5 py-3 ring-1 ring-[#b39ddb]">
                <div className="text-[1rem] font-black text-[#4527a0]">
                  星の欠片の両替（いま{fmtCoins(hud?.shards ?? 0)}個）
                </div>
                <p className="mt-0.5 text-[0.875rem] font-bold leading-relaxed text-[#5e35b1]">
                  買い取りは安く、売値は高い。星の欠片を金に換える最後の手段。
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button"
                    aria-label={`星の欠片をコイン${fmtCoins(Game.SHARD_BUY)}枚で買う`}
                    disabled={(hud?.coins ?? 0) < Game.SHARD_BUY}
                    onClick={() => gameRef.current?.buyShard()}
                    className="rounded-full bg-[#7b1fa2] py-2.5 text-[0.90625rem] font-black tabular-nums text-white active:scale-[0.97] disabled:opacity-45">
                    買う {fmtPurse(Game.SHARD_BUY)}枚
                  </button>
                  <button type="button"
                    aria-label={`星の欠片をコイン${fmtCoins(Game.SHARD_SELL)}枚で売る`}
                    disabled={(hud?.shards ?? 0) < 1}
                    onClick={() => gameRef.current?.sellShard()}
                    className="rounded-full bg-white py-2.5 text-[0.90625rem] font-black tabular-nums text-[#6a1b9a] ring-1 ring-[#ce93d8] active:scale-[0.97] disabled:opacity-45">
                    売る {fmtPurse(Game.SHARD_SELL)}枚
                  </button>
                </div>
                <div className="mt-2 grid gap-1.5">
                  <BulkRow options={[10, 100, -1].map((want) => {
                    const rateLog = Math.log10(Game.SHARD_BUY);
                    const purseLog = hud?.purseLog ?? -Infinity;
                    const maxLog = purseLog - rateLog;
                    const max = maxLog < 0 ? 0
                      : maxLog > 300 ? 1e300 : Math.floor(Math.pow(10, maxLog));
                    const n = want < 0 ? max : Math.min(want, max);
                    const totalLog = n > 0 ? rateLog + Math.log10(n) : -1;
                    return {
                      label: want < 0 ? `買えるだけ×${fmtCoins(n)}`
                        : n < want ? `×${want}→${fmtCoins(n)}個` : `×${want}`,
                      count: n,
                      totalText: n > 0 ? `${fmtLog10(totalLog)}枚` : "足りない",
                      aria: `星の欠片を${fmtCoins(n)}個まとめて買う（合計${fmtLog10(totalLog)}枚）`,
                      onBuy: () => gameRef.current?.buyShard(want),
                    };
                  })} />
                  <BulkRow options={[10, 100, -1].map((want) => {
                    const held = hud?.shards ?? 0;
                    const n = want < 0 ? held : Math.min(want, held);
                    const totalLog = n > 0
                      ? Math.log10(Game.SHARD_SELL) + Math.log10(n) : -1;
                    return {
                      label: want < 0 ? `全部売る×${fmtCoins(n)}`
                        : n < want ? `×${want}→${fmtCoins(n)}個` : `×${want}`,
                      count: n,
                      totalText: n > 0 ? `${fmtLog10(totalLog)}枚` : "なし",
                      aria: `星の欠片を${fmtCoins(n)}個まとめて売る（合計${fmtLog10(totalLog)}枚）`,
                      onBuy: () => gameRef.current?.sellShard(want),
                    };
                  })} />
                </div>
              </div>
              )}

              <button
                type="button"
                className="mt-4 w-full rounded-full bg-[#f57c00] py-3.5 text-base font-black text-white active:scale-[0.98]"
                onClick={closeLobby}
              >
                取引所を離れる
              </button>
            </div>
          </div>
        )}

        {/* help */}
        {help && (
          <div data-cg-panel="help" className="absolute inset-0 flex items-center justify-center bg-[#1d2b45]/50 p-4">
            <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-[2rem] bg-white/97 p-6 ">
              <div className="font-display text-[1.5rem] font-black text-[#1d2b45]">旅の手引き</div>
              <div className="mt-3 space-y-3 text-[1.0625rem] font-bold leading-relaxed text-[#455a75]">
                <p><span className="text-[#f57c00]">塔の歩き方</span><br />
                  塔は真上に積み重ならず、階ごとに右へずれる階段状。1階は左側が集いの広間で、広間の右に強化の工房、アスレの順。ほかの階は左から強化の工房、アスレの順。次の階へはアスレの囲いの屋根の上から登り続けて進み、直接次の階の床へ着く。下の階へは工房の西端から降りるか、登り口の雲棚から下りると着く。登りは登る階で覚えた技を使うアスレで、階ごとに登り方が違い、落ちても直前の棚か屋根に戻るだけ。頂上には星冠があって、着くたび報酬と記録が増える。
                  アスレへは西の足元の入口からだけ入れて、東の壁と天井は抜けられない。
                  クリアの定義は階ごとに決まっている：技が売っている階（1〜5階）は工房で階の技を覚えること、技のない6階はアスレを一周すること。
                  金棚から囲いの屋根へ渡り、登りアスレを登り続けると次の階の床へ着く。
                  周回が終わると結果画面は出ず、報酬を受け取って続けて次の
                  周回が始まる。工房へはアスレの入口を左へ抜けて歩いて戻る。
                  対象の階の技を取るとクリア扱いになり（技が用意されていない階はアスレ1周でクリア）、行ったことのある階の工房へは地図からいつでも直接移動できる。
                  どこかで詰んだらポーズ画面から「目覚めの場所へ戻る」か
                  「1ステージへ戻る」でいつでも抜け出せる。</p>
                <p><span className="text-[#2e7d32]">集いの広間</span><br />
                  1階の左側が集いの広間。左から{hud?.duelFound ? "決闘場、" : ""}ショップ、星屑グランプリの展示カート、取引所、遊び広場、ギャンブルホール、案内広場の順に並んでいて、並びの右に工房とアスレがある。ショップは2階をクリアすると開放され（初回だけの条件）、開放後はBキーでどこからでも開ける{hud?.duelFound ? "（決闘試合中は不可）" : ""}。
                  近づいてEキーで開く。ショップでは武器・キャラ・ペット・エフェクト・帽子・服装を
                  まとめて買って着替えられる。取引所では財布にコインを預けて、ほかの狐へ送ったり、
                  帽子・服装・武器を掲示板で買い合ったりできる。
                  {hud?.practiceUnlocked ? "試し跳びの庭では技も武器も全部試せる。Bキーでショップを開くと未所持武器も試し使いできて、[ ]キーでも全武器を順に試せる。東の的ダミーで射程・リーチ・威力を確認できる。集いの広間へはポーズ画面から戻れる。" : ""}
                  {hud?.duelFound ? "決闘場は3階の工房の西側と、1階の集いの広間の西端から入れる。" : ""}</p>
                <p><span className="text-[#00695c]">エモート</span><br />
                  Gキー（スマホは★エモートボタン）でエモートが出る。
                  キャラ15種とペット11種の組み合わせで全165通り。回る・跳ねる・転がる・遠吠えなど、
                  キャラごとに行動自体が違い、走り方や立ち姿のモーションもキャラごとに違う。
                  文字や吹き出しは出ず、動きだけで伝わる。オンラインの狐の画面でも同じ踊りを再演する。しゃがみ続けのなれ合いも同じで、名前や説明は出ない。</p>
                <p><span className="text-[#ab47bc]">隠し要素</span><br />
                  アスレの東の吹き抜けや頂上の段のまわりには、立て札、
                  隠れたコインの山、そして「星のかけら」が隠れている。
                  星のかけらは1個ごとに、すべてのコインが+1%増える。
                  技を覚えてから戻った場所にも隠れていることがある。
                  立て札は近づくと読める。トゲは赤い先端が目印で、触れると
                  足場へ戻される（試練ではスタートへ）。</p>
                <p><span className="text-[#f57c00]">工房の札</span><br />
                  ブロックに近づくと札が開いて、技の効き目や使い方、値段、あと何枚足りないかが読める。
                  ブロックの上には、効く範囲の札と名前、下には値段。緑の「全階に効く」「全階で使える」は、買った階だけでなくすべての階に効く品と技。
                  青の「1階だけ」のような札は、札の階だけに効く品で、ほかの階は変わらない。報酬の刻印・影狐の速さ・影狐は青い札、小さな強化品と技は緑の札だよ。
                  顔の絵で何の品か分かる。買うときは頭で叩く。
                  何度も買える品のそばでは、画面の下にまとめ買いの札も開く。×10・×100・買えるだけの合計と、買ったあとの次の値段を見て、確認してから一気に買える。
                  工房は強化ブロック、アスレの順（1階は広間の右）。地面の列には何度も買う品が並ぶ。階の稼ぎを支える品、影狐の速さ、影狐、報酬の刻印の順で、周回から戻ってすぐ叩ける。技のブロックは金棚の上の列の東端にあり、ほかの小さな品と並ぶ。1階の金棚へは左端の雲の段から登れる。
                  {hud?.duelFound ? "3階の決闘場は工房の西側にあり、地面の列とは離れているので、決闘場も地面の列も常時使える。" : ""}
                  コインは小さく始まる。最初のステージの周回報酬は30枚ほどで、
                  報酬の刻印は120枚から。新しい技は本当に高価で、二段ジャンプは90万枚。
                  買う前に「本当に大丈夫か」と迷うくらいの重さだよ。
                  ステージが進むと報酬が跳ね上がるぶん、工房の値段もステージごとに
                  インフレする。新しい場所を見つけるたび、工房全体の値段の水準が
                  跳ね上がる。だから
                  下のステージの値段のまま上の稼ぎで買い占めてすぐ終わることはない。
                  刻印は1段ごとにステージ報酬が×1.5に増えていくから、
                  刻印や影狐や小さな品を先にそろえて稼ぎ自体を育てながら、
                  じっくり技の値段まで登っていこう。
                  技を覚えること自体が階のクリアになる。覚えたら工房の金棚から囲いの屋根へ渡り、続けて登って次の階へ。
                  品は2回目から値段が激しく上がっていく。強化の幅が大きい品ほど
                  値上がりは激しく、報酬の刻印やまるもうけ袋、値引きの札は特に跳ね上がる。
                  同じ品を連打しても一気には強くなれないから、いろいろな品に分けて育てよう。
                  同じステージの中では、稼ぎが増えても、ほかの品を買っても値段は
                  上がらない。上がるのは、品自身を買って段が進んだときと、
                  新しいステージを見つけたときだけ。ブロックの下で↑を押し続ければ、跳び続けて
                  何度でも買える。買うほど品の値段は段ごとに上がっていく。
                  売り切れることはなく、何段でも磨き続けられる。
                  {hud?.rebirthUnlocked ? "転生すれば値段も元に戻る。" : ""}
                  セーブデータを消すと、値段も塔の最初と同じ
                  状態に戻る。</p>
                <p><span className="text-[#f57c00]">技</span><br />
                  {(() => {
                    const how: Record<string, string> = {
                      double: "二段ジャンプ：空中でもう一度↑。高い棚の向こうへ届く。",
                      triple: "三段ジャンプ：空中で↑を2回。さらに高い場所へ届く。",
                      dash: "ダッシュ：Shift／ダッシュボタンで横へ飛び出す。空中では1回まで、滑空中は何度でも使える（短い間隔が空く）。岩の下の長いトゲ床は、跳んで空中ダッシュで平らに一気に渡ろう。",
                      glide: "滑空：落下が速くなってから↑を押すと翼が開く（二段・三段は頂点付近で押す）。滑空中に↓で急降下して速度をため、↑に切り替えると下降したぶんほぼ下降分だけ大きく上昇できる。滑空中はダッシュも何度でも使えて、急降下でためた勢いのぶん急上昇できる。滑空OFFでは翼が開かない。",
                      wallkick: "壁キック：二段・三段ジャンプを使い切ったあと、空中で壁に触れた状態で↑を押し直すと壁を蹴って離れる。壁に触れただけ・↑を押し続けただけでは蹴らない。壁に張り付いて落ちると、ゆっくり滑り降りる。",
                    };
                    const owned = (hud?.abilities ?? []).filter((a) => a.owned);
                    return owned.length === 0
                      ? "技は工房で覚える。ブロックに近づくと札に効き目と使い方が書いてある。"
                      : owned.map((a) => how[a.id] ?? a.name).join(" ");
                  })()}
                  {hud?.duelFound ? "決闘場の柱でも、空中ジャンプを使い切って壁に触れた状態で↑を押し直せば壁キックできる。" : ""}
                  能力はチップ・1〜5キー・設定でON/OFFできる。
                  技は一度覚えたら終わりで、壁キックは最初から使える移動補助。壁を登る技は星屑ロープ。足の速さと跳ぶ高さは技では変わらず、
                  スキン・ペット・エフェクト・帽子・服装のスキルで少しずつ上がる。
                  次の階のコースは、前の階で覚えた技がないと物理的に
                  越えられない形をしている。装備のスキルを最大まで積んでも、技なしでは越えられない。</p>
                <p><span className="text-[#0277bd]">影狐と影狐の速さ</span><br />
                  影狐はいつでも工房で呼べる（有料・呼ぶたび値段は上がるが、何体でも呼べる）。
                  クリア前は目安タイムの走りで周回し、最速を出すと最速の走りをなぞるようになる。
                  羽の絵のブロックで影狐自体の速さも上げられる。影狐の見た目は、いまのスキンと同じ姿になる。最速を塗り替えるほど影狐も速くなる。
                  後半の強化は値が張る。影狐を増やしておくと、自分が走っていないあいだも
                  コインが集まり、留守の持ち帰りも大きな助けになる。
                  影狐の稼ぎは画面の「約○枚/分」の速さで、実時間どおりに少しずつ入る。
                  ラグいときも、ポーズや設定を開いているあいだも、影狐の速さは落ちない。
                  ゲームを閉じているあいだだけ、表示の75%の速さになる（月影の札で増える）。</p>
                <p><span className="text-[#f57c00]">速さの褒美と三つの印</span><br />
                  速さの褒美は目安タイムの9割より速いぶんが大きく効く。
                  速く周回するほど報酬が増え（最大で基礎報酬の+75%ぶん）、
                  最速記録が速いほど影狐の稼ぎも増える。遅くても
                  マイナスにはならない。左上の「周回効率」がいまの目安だ。
                  印は各ステージ3つ（紋章／韋駄天＝表示秒数以内／無傷＝ミスなし）、全部で18。</p>
                {hud?.rebirthUnlocked && (
                <p><span className="text-[#8e24aa]">転生</span><br />
                  転生は塔を1周クリア（頂上到達）で開放され、転生した後も開放済みのまま。条件は星の欠片が1個以上集まること（紋章1つ、または生涯コイン12億枚で欠片1個）。ポーズ画面、または最初の工房の上の転生ブロックから。スキン・ペット・エフェクト・帽子・服装・武器・決闘場の強化と戦績、集めた印は消えない。
                  転生すると、コイン・技・工房の強化・刻印・影狐・紋章・星冠・最速記録は
                  リセットされて、塔のふもとから新しい人生が始まる。代わりに、今生で稼いだ
                  コイン・紋章・印・星冠・隠し回廊の発見に応じた「星の欠片」がもらえる。
                  欠片は使う・使わないにかかわらず、累計1個につきすべてのコインが永久に+20%。
                  星の欠片自体は転生の特典（星の加護＝すべてのコイン+15%／影の記憶＝影狐の
                  持ち帰り+15%／商いの記憶＝工房の値段が下がる）に使えて、特典も何段でも
                  磨き続けられる。人生を重ねるほど稼ぎは跳ね上がって、塔の登り直しは
                  どんどん速くなる。転生は強制じゃない。長く稼いでから大きくもらうも、
                  早めに転生して倍率を積むも自由だ。</p>
                )}
                <p><span className="text-[#f57c00]">ショップと装備</span><br />
                  ショップはどこからでも開ける（画面の「ショップ B」ボタン、Bキー、タイトル・ポーズ・設定・地図・オンライン・手引き・取引所の中からも）。{hud?.duelFound ? "ただし決闘の試合中だけは使えない。" : ""}武器・キャラ・
                  ペット・エフェクト・帽子・服装をコインで買って着替えられる。どれにも移動速度・
                  ジャンプ力・コインのスキルがついていて、全部合算される
                  （跳躍は+8%まで、移動は+20%まで）。
                  {hud?.duelFound ? "キャラには決闘の性能（体力の上限・攻撃・受けるダメージ）もついている。" : ""}ペットは後ろをついてきて、
                  エフェクトは走った軌跡に光を残す。キャラを変えると影狐の姿も同じになる。
                  工房のブロックも、技・強化・影狐・刻印{hud?.rebirthUnlocked ? "・転生" : ""}で絵柄が違う。
                  ラグが気になるときは設定の画質を「軽量」か「パフォーマンス」に。
                  「軽量」は見た目を残して軽くしたモードで、背景・キャラ・ペットは描くが装飾と粒子は控えめ、解像度も絞る。
                  「普通」は軽量より上のグラフィックで、背景と装飾があり粒子は控えめ。
                  「自動」は重いときだけ解像度と物理を落としてなめらかさを守る。
                  重いときは解像度・装飾・粒子を自動で間引いて毎秒60コマを守る。
                  「パフォーマンス」はいちばん軽いモードで、背景を真っ白にして一切描かず、キャラも
                  地形も単色の図形だけ。ペット・粒子・装飾は消え（エモートとなれ合いのときだけ簡易表示）、
                  遊ぶのに必要な文字（名前・値段・看板・報酬）と形だけが大きくくっきり残る。
                  設定画面にはいまの毎秒コマ数・内部解像度・描画と更新のミリ秒が出ている。
                  各階の空・渓谷・氷晶・オーロラ・星空は「パフォーマンス」以外で見える。「きれいMAX」はゲーミングパソコン向けの
                  4K級超高画質モード。解像度は200%の超解像で固定し、背景は霧・
                  花びら・流れ星・オーロラ・光の筋まで全部動き、粒子・雲・影狐も
                  一切削らない。文字も「きれいMAX」だけ大きく、グラデーションや縁取り付きで
                  高解像度に描き直される。重い端末では「軽量」「パフォーマンス」へ。
                  ジャンプ・二段・三段・ダッシュ・滑空・壁キックには技ごとに専用の
                  モーションがあって、ペットも種類ごとに違う動きでついてくる。
                  いまのフレームレートは画面左上の場所名の横に出ている。工房の強化には、自分のクリア報酬を1段ごとに×1.35ずつ増やす「まるもうけ袋」もあって、自分で周回する稼ぎが影狐任せよりずっと実る。</p>
                {hud?.rebirthUnlocked && (
                <p><span className="text-[#7b1fa2]">星屑の祭壇（余ったコインの使い道）</span><br />
                  設定画面の「星屑の祭壇」に余ったコインを注げる。1段目は3,000万枚で、
                  値段は1段ごとに7倍、天井なし。注ぐたび塔に灯籠・旗・花火・
                  金色のきらめきが増え、すべてのコインが永久に+2%ずつ増える。
                  祭壇と装飾は消えないから、稼ぎ切ったあとの目標になる。</p>
                )}
                <p><span className="text-[#2e7d32]">オンライン</span><br />
                  画面右上の「オンライン」から、同じ塔にいるみんなの狐が見える。
                  名前と緑の輪が目印で、スタンプを押すと頭の上に吹き出しが出る。
                  チャットは塔にいる全員に届き、未読は赤いバッジで分かる。
                  {hud?.duelFound ? "スタンプは決闘のあいさつ用も増えた。" : ""}ステージをクリアするとタイムと
                  走りのゴーストが自動でランキングに登録されて、総合順位は
                  紋章・印・星冠{hud?.rebirthUnlocked ? "・転生・祭壇" : ""}で決まる。ランキングの「競争」を押すと
                  選んだ人の走りが紫のライバルゴーストとしてコースに現れ、同時に
                  スタートして競える。相手がオフラインでもゴーストとは競争できる。
                  オンラインを切りたいときはオンライン画面のボタンでオフにできる
                  （ゲーム自体はオフラインでも全部遊べる）。</p>
                <p><span className="text-[#2e7d32]">遊び広場</span><br />
                  集いの広間の東の屋台、タイトルの「遊び広場」、画面上のボタンから入れるコイン遊び厳選9種類。機械と直接対決する勝負アリーナ（エアホッケー・バッティング・キック対決・ボクシング）、武器で戦う討伐戦（防衛戦・ボス討伐・剣戟アリーナ）、星屑釣り、星屑パット（全18コース）だけを公開している。毎回ライバルと対戦して、ライバルを超えれば参加費より多く戻ってレートも上がり、届かなければ参加費の一部だけ戻る。参加費と報酬は巨大な所持金でも額面どおりの大きさで動く。コイン道具屋の道具は消えない。スロットやパチンコなどのギャンブルは、集いの広間にある建物「ギャンブルホール」に入って、ゲームセンターみたいに台を選んで座って遊ぶ。所持金の一部や全部を賭けて配当がコインで跳ね返り、メインスロットは強化なしで777が777倍・★★★50倍・◆◆◆10倍・●▲■✦4倍、ほかの台はオートで速く回せる。ギャンブルでしか落ちない限定アイテムも48種ある。{hud?.duelUnlocked ? "決闘武器も2種だけギャンブル限定で、メインスロットの「777の星砲」とパチンコの「金のパチンコ」は店でも取引でも手に入らず、出れば消えない。" : ""}</p>
                <div>
                  <span className="text-[#2e7d32]">遊びと台の個別解説</span>
                  <p className="mt-1">遊び広場の9種類と、ギャンブルホールの14台は、1つずつ進め方・勝ち方・賭け方・報酬の解説がある。名前を押すと解説が開く。</p>
                  {guideDetailOf(helpGuideDetail) ? (
                    <div className="mt-3">
                      <GuideSections
                        entry={guideDetailOf(helpGuideDetail)!}
                        perf={hud?.quality === "performance"}
                        light
                      />
                      <button type="button" aria-label="個別解説の一覧へ戻る"
                        className="mt-3 rounded-full bg-[#37474f] px-6 py-3 text-[1rem] font-black text-white active:scale-[0.98]"
                        onClick={() => setHelpGuideDetail((st) => closeGuideDetail(st))}>
                        一覧へ戻る
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 grid gap-4">
                      <div className="grid gap-2">
                        <div className="font-black text-[#2e7d32]">遊び広場・勝負アリーナの解説</div>
                        {PLAY_GUIDES.map((entry: PlayGuideEntry) => (
                          <GuideListButton
                            key={entry.id}
                            entry={entry}
                            perf={hud?.quality === "performance"}
                            light
                            onOpen={() => setHelpGuideDetail((st) => openGuideDetail(st, entry.id))}
                          />
                        ))}
                      </div>
                      <div className="grid gap-2">
                        <div className="font-black text-[#6a1b9a]">ギャンブルホールの台の解説</div>
                        {GAMBLE_GUIDES.map((entry: PlayGuideEntry) => (
                          <GuideListButton
                            key={entry.id}
                            entry={entry}
                            perf={hud?.quality === "performance"}
                            light
                            onOpen={() => setHelpGuideDetail((st) => openGuideDetail(st, entry.id))}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <p><span className="text-[#c62828]">星屑グランプリ（レース）</span><br />
                  集いの広間の展示カート（ショップと取引所のあいだ）か、タイトルの
                  「星屑グランプリ」から出られる8人対戦・3周のカートレース。
                  アイテムもチャージジャンプもなく、勝負はドリフトだけ。
                  カーブでハンドルを切りながらShift／ドリフトボタンを押し続けると
                  横滑りして火花が青→橙→紫に溜まり、離した瞬間にブーストが効く。
                  ←→ハンドル、↓ブレーキ。ゴール順位でコイン報酬がもらえる寄り道で、
                  塔の効率化が本筋なのは変わらない。</p>
                {hud?.duelFound && (
                <p><span className="text-[#6a1b9a]">決闘場</span><br />
                  塔の地下の決闘場。入口は3階の工房の西側と、1階の集いの広間の西端にある。
                  上部の「決闘」ボタンやマップからもロビーへ行ける。
                  戦う場所は円形の闘技場・月明かりの回廊・星降る塔群から選べて、おまかせ抽選もある。
                  オンライン戦と観戦は選んだ場所ごとに分かれる。
                  形式は1対1、8人乱戦（機械あり／なし）、チーム戦1対1〜4対4
                  （オンライン／機械）。機械は弱い／ふつう／強い／鬼の4段階。
                  試合は3・2・1のカウントダウンで始まり、右上のマップに全員の位置が出る。
                  1対1は先に3回、ほかは先に5回倒して決着し、勝者が表示されてから集いの広間へ戻る。
                  武器は2つまで持ててRキーで持ち替え。キャラの決闘性能も効く。
                  体力強化・俊足ブーツ・跳躍の羽根も決闘場だけに効く。
                  武器は遠距離と近距離の両方ある。近距離武器は塔の中でも
                  体から刃を出したまま歩ける。刃先の届く範囲が
                  当たる範囲で、弧を描いて振り、踏み込みながら当てるぶん
                  威力と吹き飛ばしが大きい。振る・撃つときは体も腕も
                  一緒に動き、銃は反動で跳ねて銃口が光る。
                  銃の照準は自分で向ける。マウスはポインタの位置、スマホは画面をドラッグ、キーボードは , と . キーで照準を回して、左クリック／Fキー／攻撃ボタンで撃つ。照準が敵の近くにあるときだけ、弾が少しだけ敵の移動先へ寄る補正がかかる（自動照準ではない）。オンラインでは相手の位置を予測表示して、撃った弾もすぐ相手へ届くよう同期するので、ラグがあっても見えた敵を狙えば当たりやすい。剣など近距離武器は狙いを付けなくても、向いている先の敵へ自然に振れる。武器ルールは自由・銃だけ・剣だけ・ランダム武器から選べて、剣だけでは身体能力強化系スキルが無効になる。ランダム武器バトルでは開始のときに全武器から1つ抽選されて抽選された武器だけで戦い、持っていない武器でも進行中の試合だけ使えて所持は変わらない。体力とステータスをそろえる選択をすると、両者とも体力100・武器の段階0・キャラの補正なし・身体能力強化なしで始まる。床は見た目どおりで、金の帯の薄い棚と雲は下から通り抜けて下キーで降りられ、厚い石の床は通り抜けられない。レートマッチは近いレート同士の1対1で、勝敗でレートが増減して保存される。相手を探しているあいだも動けて、20秒募集して見つからなければレートに合った強さの機械戦に切り替わり、機械戦の勝敗でもレートが増減して保存される（通常の機械戦・気軽な対戦・8人乱戦・チーム戦ではレートは動かない）。途中で抜けると負けになる。機械の強さはレートが高いほど反応・照準・判断・武器・体力が上がるが、即反応のような理不尽さはない。通常のオンライン戦は従来どおり相手探しと退出ができる。オンライン試合中は相手の切断か決着まで抜けられず、ショップも使えない。観戦ではドラッグや矢印キーでカメラを動かし、ホイールや＋－ボタンでズーム、Tabキーや選手ボタンで追従対象を切り替え、全体／追従／自由視点を選べる。観戦バーからいつでもロビーへ戻れる。出直しは敵から離れた場所に立つ。
                  バネで高所へ、巡回フェリーも乗りこなそう。
                  倒すとコインとスコア（連勝・高難易度で増える）、倒されても2.2秒で復活する。</p>
                )}
                <p><span className="text-[#0277bd]">共有版とサーバー版</span><br />
                  コインゴーストには2つの遊び方がある。サーバー版は
                  セーブがサーバーに残り、{hud?.duelFound ? "オンライン決闘・" : ""}チャット・
                  ランキング・取引所・レートが全部使える。LINEで
                  サーバー版のURLを送れば、開いた人もすぐ
                  オンラインで遊べる（セーブは開いた端末ごとに
                  分かれる）。誰も遊んでいないあいだサーバーが
                  眠っていることがあって、寝ていた場合は最初の1回だけ
                  起きるまで1分くらい待つ。LINEなどで共有された
                  ファイルから開く共有版は、塔・工房・
                  ショップ{hud?.duelFound ? "・機械決闘" : ""}が全部遊べる
                  代わりに、オンラインの機能はない。共有版の
                  セーブは開いた端末のブラウザの中だけに残るので、
                  ブラウザのデータを消すとセーブも消える。
                  セーブスロットの下にある引き継ぎコードで、
                  共有版・サーバー版・別の端末のあいだを
                  セーブだけ移せる（名前・レート・財布は移らない）。
                  影狐の稼ぎは共有版でもサーバー版でも書いてある速さで入る。</p>
                <p><span className="text-[#0277bd]">地図と💬チャット</span><br />
                  上部の「地図」で塔全体・現在地が一目で分かる（Mキー）。
                  対象の階の技を取るとクリア扱いになり（技が用意されていない階はアスレ1周でクリア）、地図からいつでも直接移動できる。
                  「チャット」で塔のみんなと話せる（Tキー）。定型文とスタンプも使える。
                  チャットは15分たつか、塔に誰もいなくなると消える。
                  アカウント名は保存され、次に開いても保存した名前が使われる。</p>
                <p><span className="text-[#e65100]">コースの仕掛け</span><br />
                  アスレは石の囲いの中。次の階へは工房の金棚から棚を登り、囲いの屋根を渡って登り続けた先の床へ上がる。
                  技が要る仕掛けが階ごとに待っている。
                  赤いバネは高く跳ねて空中ジャンプとダッシュも回復する。
                  リフトは乗ると上がり、乗っている間にShiftキーを押すたび漕いで速く上がる。最速ラインを狙おう。</p>
                <p><span className="text-[#f57c00]">操作</span><br />
                  ←→/A・D 移動、上キー／Wキーとスペースは跳ぶキー。↑を押し続けると、着地するたびに
                  跳び直して永遠に跳び続ける（ブロックの下なら買い続ける）。短く押すと低く跳んで、
                  ↑長押しでは滑空は開かず跳び続ける。滑空は落下が速くなってから↑を押し直したとき開き、滑空中の↓で急降下して速度をため、↓から↑で勢いよく大きく上昇できる（下降したぶんほぼ同じ高さまで登り返せる）。滑空中のダッシュでも、ためた勢いを使って急上昇できる。Vキーか画面上の「滑空 ON/OFF」ボタンで自動発動を切ると、空中で↑を押しても翼が開かず、二段・三段や上長押しの跳び直しだけになる。二段・三段ジャンプは跳びの頂点付近でもう一度押したとき出る。
                  Shiftキー ダッシュ、↓/S しゃがむ（地面で押し続けるとペットとなれ合いが深まる。ペットなしでも伸び・ほりほり・眠るなど。空中では早落下、水色の薄いガラス棚では一瞬押すと下へ抜ける。厚い石の床は抜けられない）、E 入口と店、B ショップ、G エモート、
                  {hud?.duelFound ? "決闘中はF／左クリックで攻撃、Rで武器持ち替え、決闘以外のRはコースのやり直し、" : "Rはコースのやり直し、"}Esc／P ポーズ。スマホは画面の「↑ 跳ぶ」ボタンの長押しでも跳び続ける。
                  進みは自動で保存される。コインや設定が変わるたび、遊んでいるあいだ15秒ごと、
                  ゲームを閉じる直前にも保存されるから、保存し忘れはない。
                  ポーズ画面では今すぐ保存と、セーブデータの削除もできる。</p>
              </div>
              {hud?.practiceUnlocked && (
              <button
                type="button"
                aria-label="手引きから試し跳びの庭へ行く"
                className="mt-5 w-full rounded-full bg-emerald-600 py-3.5 text-base font-black text-white active:scale-[0.98]"
                onClick={() => enterPracticeFromUi()}
              >
                試し跳びの庭で練習する（技は全部使える）
              </button>
              )}
              <button
                type="button"
                aria-label={shopUnlocked ? "手引きからショップを開く" : "ショップは2階クリアで開放"}
                className="mt-2 w-full rounded-full bg-[#f57c00] py-3.5 text-base font-black text-white active:scale-[0.98]"
                onClick={() => openShop()}
              >
                {shopUnlocked ? "ショップを開く（Bキーでもどこからでも）" : "🔒 ？？？（2階クリアで開放）"}
              </button>
              <button
                type="button"
                className="mt-2 w-full rounded-full bg-[#eceff1] py-3.5 text-base font-black text-[#37474f] active:scale-[0.98]"
                onClick={() => setHelp(false)}
              >
                閉じる
              </button>
            </div>
          </div>
        )}
        {raceOpen && (
          <RaceScreen
            rebirthUnlocked={hud?.rebirthUnlocked ?? false}
            playerId={playerId}
            secret={secretRef.current}
            onlineEnabled={onlineEnabled}
            playerSkin={hud?.skin ?? "akagitsune"}
            playerName={playerName}
            quality={hud?.quality ?? "auto"}
            kartQuality={hud?.kartQuality ?? "follow"}
            volume={hud?.volume ?? 1}
            onSetKartQuality={(q) => gameRef.current?.setKartQuality(q)}
            onSetVolume={(v) => gameRef.current?.setVolume(v)}
            clearedCount={hud?.cleared.length ?? 0}
            coins={hud?.coins ?? 0}
            ownedSkins={hud?.ownedSkins ?? ["akagitsune"]}
            raceKart={hud?.raceKart ?? "standard"}
            ownedRaceKarts={hud?.ownedRaceKarts ?? ["standard"]}
            raceTire={hud?.raceTire ?? "standard"}
            ownedRaceTires={hud?.ownedRaceTires ?? ["standard"]}
            raceKite={hud?.raceKite ?? "standard"}
            ownedRaceKites={hud?.ownedRaceKites ?? ["standard"]}
            raceTrack={hud?.raceTrack ?? "stardust"}
            ownedRaceTracks={hud?.ownedRaceTracks ?? ["stardust"]}
            onBuySkin={(id) => gameRef.current?.buySkin(id, true) ?? false}
            onSelectSkin={(id) => gameRef.current?.setSkin(id, true)}
            onBuyGear={(kind, id) => gameRef.current?.buyRaceGear(kind, id) ?? false}
            onSelectGear={(kind, id) => gameRef.current?.setRaceGear(kind, id)}
            onReward={(coins, place) => {
              gameRef.current?.grantRaceReward(coins);
              void coins; showToast(`星屑グランプリ ${place}位！`);
            }}
            onClose={closeRace}
          />
        )}
        {playOpen && (
          <PlayScreen
            rebirthUnlocked={hud?.rebirthUnlocked ?? false}
            initialVersus={playVersusFirst}
            initialKind={playInitialKind}
            coins={hud?.coins ?? 0}
            purseLog={hud?.purseLog ?? -Infinity}
            purseText={hud?.purseText ?? "0"}
            playerId={playerId}
            secret={secretRef.current}
            playerName={playerName}
            skin={hud?.skin ?? "akagitsune"}
            onlineEnabled={onlineEnabled}
            quality={hud?.quality ?? "auto"}
            playGear={hud?.playGear ?? {}}
            ownedPlayGear={hud?.ownedPlayGear ?? []}
            playBest={hud?.playBest ?? {}}
            playPlays={hud?.playPlays ?? {}}
            playEarned={hud?.playEarned ?? 0}
            playRating={hud?.playRating ?? 1500}
            playWins={hud?.playWins ?? 0}
            playLosses={hud?.playLosses ?? 0}
            playDraws={hud?.playDraws ?? 0}
            playStreak={hud?.playStreak ?? 0}
            playBestStreak={hud?.playBestStreak ?? 0}
            ownedPlayCollection={hud?.ownedPlayCollection ?? []}
            gambleItems={hud?.gambleItems ?? {}}
            ownedWeapons={hud?.ownedWeapons ?? []}
            weaponLv={hud?.weaponLv ?? {}}
            equippedWeapon={hud?.weapon ?? "pachinko"}
            equippedWeapon2={hud?.weapon2 ?? ""}
            muted={muted}
            defenseShards={hud?.defenseShards ?? 0}
            defenseUpgrades={hud?.defenseUpgrades ?? {}}
            defenseBestWave={hud?.defenseBestWave ?? 0}
            onBuyDefenseUpgrade={(id) =>
              gameRef.current?.buyDefenseUpgrade(id) ?? false}
            onDefenseRun={(shards, wavesCleared) =>
              gameRef.current?.grantDefenseRun(shards, wavesCleared)}
            boxingShards={hud?.boxingShards ?? 0}
            boxingUpgrades={hud?.boxingUpgrades ?? {}}
            boxingBestTier={hud?.boxingBestTier ?? 0}
            boxingChampWins={hud?.boxingChampWins ?? 0}
            boxingBestKoSec={hud?.boxingBestKoSec ?? 0}
            boxingTierWins={hud?.boxingTierWins ?? {}}
            boxingStreakBest={hud?.boxingStreakBest ?? 0}
            boxingShinBestTier={hud?.boxingShinBestTier ?? 0}
            onBuyBoxingUpgrade={(id) =>
              gameRef.current?.buyBoxingUpgrade(id) ?? false}
            onBoxingRun={(shards, tierBeaten, champWin, koSec, extra) =>
              gameRef.current?.grantBoxingRun(shards, tierBeaten, champWin, koSec, extra)}
            battingShards={hud?.battingShards ?? 0}
            battingUpgrades={hud?.battingUpgrades ?? {}}
            battingBestTier={hud?.battingBestTier ?? 0}
            battingBestDist={hud?.battingBestDist ?? 0}
            battingTierWins={hud?.battingTierWins ?? {}}
            battingStreakBest={hud?.battingStreakBest ?? 0}
            battingShinBestTier={hud?.battingShinBestTier ?? 0}
            onBuyBattingUpgrade={(id) =>
              gameRef.current?.buyBattingUpgrade(id) ?? false}
            onBattingRun={(shards, tierBeaten, bestDist, extra) =>
              gameRef.current?.grantBattingRun(shards, tierBeaten, bestDist, extra)}
            pkShards={hud?.pkShards ?? 0}
            pkUpgrades={hud?.pkUpgrades ?? {}}
            pkBestTier={hud?.pkBestTier ?? 0}
            pkBestGoals={hud?.pkBestGoals ?? 0}
            pkTierWins={hud?.pkTierWins ?? {}}
            pkStreakBest={hud?.pkStreakBest ?? 0}
            pkShinBestTier={hud?.pkShinBestTier ?? 0}
            onBuyPkUpgrade={(id) =>
              gameRef.current?.buyPkUpgrade(id) ?? false}
            onPkRun={(shards, tierBeaten, goals, extra) =>
              gameRef.current?.grantPkRun(shards, tierBeaten, goals, extra)}
            hockeyShards={hud?.hockeyShards ?? 0}
            hockeyUpgrades={hud?.hockeyUpgrades ?? {}}
            hockeyBestTier={hud?.hockeyBestTier ?? 0}
            hockeyBestWinSec={hud?.hockeyBestWinSec ?? 0}
            hockeyTierWins={hud?.hockeyTierWins ?? {}}
            hockeyStreakBest={hud?.hockeyStreakBest ?? 0}
            hockeyShinBestTier={hud?.hockeyShinBestTier ?? 0}
            onBuyHockeyUpgrade={(id) =>
              gameRef.current?.buyHockeyUpgrade(id) ?? false}
            onHockeyRun={(shards, tierBeaten, winSec, extra) =>
              gameRef.current?.grantHockeyRun(shards, tierBeaten, winSec, extra)}
            pongShards={hud?.pongShards ?? 0}
            pongUpgrades={hud?.pongUpgrades ?? {}}
            pongBestTier={hud?.pongBestTier ?? 0}
            pongBestWinSec={hud?.pongBestWinSec ?? 0}
            pongTierWins={hud?.pongTierWins ?? {}}
            pongStreakBest={hud?.pongStreakBest ?? 0}
            pongShinBestTier={hud?.pongShinBestTier ?? 0}
            onBuyPongUpgrade={(id) =>
              gameRef.current?.buyPongUpgrade(id) ?? false}
            onPongRun={(shards, tierBeaten, winSec, extra) =>
              gameRef.current?.grantPongRun(shards, tierBeaten, winSec, extra)}
            ropeShards={hud?.ropeShards ?? 0}
            ropeUpgrades={hud?.ropeUpgrades ?? {}}
            ropeBestTier={hud?.ropeBestTier ?? 0}
            ropeBestClearSec={hud?.ropeBestClearSec ?? 0}
            ropeTierWins={hud?.ropeTierWins ?? {}}
            ropeStreakBest={hud?.ropeStreakBest ?? 0}
            ropeShinBestTier={hud?.ropeShinBestTier ?? 0}
            onBuyRopeUpgrade={(id) =>
              gameRef.current?.buyRopeUpgrade(id) ?? false}
            onRopeRun={(shards, tierCleared, clearSec, extra) =>
              gameRef.current?.grantRopeRun(shards, tierCleared, clearSec, extra)}
            slashShards={hud?.slashShards ?? 0}
            slashUpgrades={hud?.slashUpgrades ?? {}}
            slashBestTier={hud?.slashBestTier ?? 0}
            slashBestWinSec={hud?.slashBestWinSec ?? 0}
            slashTierWins={hud?.slashTierWins ?? {}}
            slashStreakBest={hud?.slashStreakBest ?? 0}
            slashShinBestTier={hud?.slashShinBestTier ?? 0}
            onBuySlashUpgrade={(id) =>
              gameRef.current?.buySlashUpgrade(id) ?? false}
            onSlashRun={(shards, tierBeaten, winSec, extra) =>
              gameRef.current?.grantSlashRun(shards, tierBeaten, winSec, extra)}
            bossShards={hud?.bossShards ?? 0}
            bossUpgrades={hud?.bossUpgrades ?? {}}
            bossBestTier={hud?.bossBestTier ?? 0}
            bossBestWinSec={hud?.bossBestWinSec ?? 0}
            bossTierWins={hud?.bossTierWins ?? {}}
            bossStreakBest={hud?.bossStreakBest ?? 0}
            bossShinBestTier={hud?.bossShinBestTier ?? 0}
            onBuyBossUpgrade={(id) =>
              gameRef.current?.buyBossUpgrade(id) ?? false}
            onBossRun={(shards, tierBeaten, winSec, extra) =>
              gameRef.current?.grantBossRun(shards, tierBeaten, winSec, extra)}
            puttShards={hud?.puttShards ?? 0}
            puttUpgrades={hud?.puttUpgrades ?? {}}
            puttBestTier={hud?.puttBestTier ?? 0}
            puttBestStrokes={hud?.puttBestStrokes ?? 0}
            puttTierWins={hud?.puttTierWins ?? {}}
            puttStreakBest={hud?.puttStreakBest ?? 0}
            puttShinBestTier={hud?.puttShinBestTier ?? 0}
            onBuyPuttUpgrade={(id) =>
              gameRef.current?.buyPuttUpgrade(id) ?? false}
            onPuttRun={(shards, tierBeaten, totalStrokes, extra) =>
              gameRef.current?.grantPuttRun(
                shards, tierBeaten, totalStrokes, extra)}
            fishShards={hud?.fishShards ?? 0}
            fishUpgrades={hud?.fishUpgrades ?? {}}
            fishBestTier={hud?.fishBestTier ?? 0}
            fishTierWins={hud?.fishTierWins ?? {}}
            fishDex={hud?.fishDex ?? {}}
            fishStreakBest={hud?.fishStreakBest ?? 0}
            fishShinBestTier={hud?.fishShinBestTier ?? 0}
            onBuyFishUpgrade={(id) =>
              gameRef.current?.buyFishUpgrade(id) ?? false}
            onFishRun={(shards, tierBeaten, caughtIds, extra) =>
              gameRef.current?.grantFishRun(shards, tierBeaten, caughtIds, extra)}
            onGambleDrop={(outcome, ratio) =>
              gameRef.current?.rollGambleDrops(outcome, ratio) ?? []}
            onBuyGear={(id) => gameRef.current?.buyPlayGear(id) ?? false}
            onBuyGearAll={(kind) => gameRef.current?.buyPlayGearAll(kind) ?? 0}
            onBuyCollection={(id) => gameRef.current?.buyPlayCollection(id) ?? false}
            onExchangeGambleItems={(onlyId) =>
              gameRef.current?.exchangeGambleDuplicates(onlyId) ?? -1}
            clearedCount={hud?.cleared.length ?? 0}
            onSelectGear={(id) => gameRef.current?.setPlayGear(id)}
            onPayFee={(kind, feeLog, allIn) => gameRef.current?.payPlayFeeLog10(kind, feeLog, allIn) ?? -1}
            onReward={(kind, score, rewardLog, match) => {
              const delta =
                gameRef.current?.grantPlayRewardLog10(kind, score, rewardLog, match) ?? 0;
              showToast("遊び広場の報酬を受け取った");
              return delta;
            }}
            onClose={closePlay}
            onOpenGamble={() => { closePlay(); openGamble(); }}
          />
        )}
        {gambleOpen && (
          <GambleHall
            saveSlot={saveSlot}
            initialCabinet={gambleInitialCabinet}
            perf={hud?.quality === "performance"}
            pretty={hud?.quality === "pretty"}
            quality={hud?.quality ?? "auto"}
            fps={hud?.fps ?? 0}
            inputMs={hud?.inputMs ?? 0}
            inputMaxMs={hud?.inputMaxMs ?? 0}
            purseText={hud?.purseText ?? fmtCoinsExp(hud?.coins ?? 0, hud?.coinExp ?? 0)}
            purseLog={hud?.purseLog ?? -Infinity}
            gambleLv={hud?.gambleLv ?? {}}
            jackpotLog={hud?.gambleJackpotLog ?? JACKPOT_EMPTY_LOG}
            spins={hud?.gambleSpins ?? 0}
            wonLog={hud?.gambleWonLog ?? JACKPOT_EMPTY_LOG}
            itemKinds={Object.keys(hud?.gambleItems ?? {}).length}
            onBet={(betLog) => gameRef.current?.gambleBetLog10(betLog) ?? false}
            onWin={(winLog) => gameRef.current?.gambleWinLog10(winLog)}
            onJackpot={(log) => gameRef.current?.setGambleJackpotLog(log)}
            onBuyUpgrade={(id, count) =>
              gameRef.current?.buyGambleUpgrade(id, count) ?? 0}
            onDrop={(outcome, ratio) =>
              gameRef.current?.rollGambleDrops(outcome, ratio) ?? []}
            duelPity={hud?.gambleDuelPity ?? { slot: 0, pachinko: 0 }}
            duelUnlocked={hud?.duelUnlocked ?? false}
            ownedWeapons={hud?.ownedWeapons ?? []}
            onDuelDrop={(source) =>
              gameRef.current?.rollGambleDuelDrop(source) ?? null}
            onClose={closeGamble}
          />
        )}
        {duelInputLock && (
          <div aria-hidden className="absolute inset-0 z-[999]" />
        )}
      </OneScreen.Fill>
    </OneScreen>
  );
}
