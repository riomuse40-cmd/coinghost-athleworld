// 遊び広場 PVE shelf: weapon modes against monsters —
// 星屑防衛戦 (defend the castle), 星屑ボス討伐 (boss
// fight), 星屑弾幕サバイバル (bullet-hell survival),
// 星屑狙撃ミッション (sniping) and 星屑剣戟アリーナ
// (one-on-one sword duels). The fox fights with the duel arsenal
// itself: two owned weapons carried (hand + back, swapped
// with R / Tab / the switch button exactly like the duel
// arena), gunshots bend slightly in flight through the
// same homingTurn the duel uses, and a melee weapon hits
// exactly the reach sector drawn on screen (the weapon's
// own range, body edge included, like the duel). Unowned
// weapons cannot be carried here at all — trying every
// weapon belongs to 試し跳びの庭, and the select screen
// shows owned / unowned side by side so the line is plain.
// Stronger loadouts draw stronger monsters (threatFor):
// enemy toughness grows with the pair's damage output, so
// a dear weapon tilts the fight without erasing losing,
// and idle play earns nothing (auto fire in the boss and
// danmaku modes only runs while the player keeps moving).
// Same plaza rules: entry fee in, prize by score out,
// rival match + rating on top.
import {
useEffect, useRef, useState, type ReactNode,
} from "react";
import {
WEAPONS, fmtShort, homingTurn, isMelee, playWeaponDamage,
type WeaponDef,
} from "./game";
import type { CardGameProps } from "./cards-ui";
import {
defAvoidLane, defCounterKinds, defLaneWeights, defLearnFresh,
defPickLane, defPreviewText, defSynergyForBuild, defSynergyMods,
defTacticForWave, defWeakMul,
DEF_LANE_Y, type DefAttack, type DefLearn, type DefSynergyMods,
type DefTactic,
} from "./adapt-core";
import { stageFinish, stageHitRing, stageShadow } from "./mini-stage";
import {
DEFENSE_UPGRADES, defenseConvertScore, defenseFrostSec, defenseHarvestMul,
defensePowerMul, defenseRepairHeal, defenseSupportMul,
defenseUpgradeCost, defenseUpgradeText, defenseWallBonus,
BOSS_OPPONENTS, BOSS_PATTERN_NAME, BOSS_UPGRADES, BOSS_ARMOR_MUL,
BOSS_TIME_SEC, BOSS_WEAK_RECOVER_MUL, BOSS_WEAK_COUNTER_MUL,
BOSS_PLAIN_RECOVER_MUL, BOSS_PLAIN_COUNTER_MUL, bossComboChance,
BOSS_COMBO_TELE_MUL, BOSS_COMBO_RECOVER_MUL, BOSS_COMBO_COUNTER_MUL,
BOSS_INTRO_SEC, BOSS_ROAR_SEC, bossAttackSec,
bossBodyBonus, bossCoreBonusSec,
bossDodgeSec, bossFangMul, bossFootMul, bossGuardChipMul,
bossHarvestMul, bossRecoverSec, bossRematchScale, bossScore,
bossShardGain, bossTelegraphSec, bossUpgradeCost, bossUpgradeText,
bossConvertScore, bossRematchDmgScale,
BOSS_STREAK_HEAL, bossStreakScore, bossStreakBonusShards,
BOSS_SHIN_REMATCH_BONUS, BOSS_SHIN_SHARD_MUL, BOSS_SHIN_SCORE_DIV,
type BossDef, type BossPattern,
SLASH_OPPONENTS, SLASH_UPGRADES, slashBladeMul, slashBodyBonus,
slashCounterP, slashCounterSec, slashDodgeSec, slashFeintP,
slashFootMul, slashGuardChipMul, slashGuardP, slashHarvestMul,
slashConvertScore, slashMindBonus, slashRematchScale, slashScoreMul, slashShardGain,
slashTelegraphSec, slashUpgradeCost, slashUpgradeText,
SLASH_STREAK_HEAL, slashStreakScore, slashStreakBonusShards,
SLASH_SHIN_REMATCH_BONUS, SLASH_SHIN_SHARD_MUL, SLASH_SHIN_SCORE_DIV,
type SlashOpponentDef,
} from "./play";

export interface PveGameProps extends CardGameProps {
  ownedWeapons: string[];
  weaponLv: Record<string, number>;
  // the duel loadout: weapon in hand and on the back.
  // PVE starts from the same pair the duel carries.
  equippedWeapon: string;
  equippedWeapon2: string;
  // global mute setting: BGM and effects obey it
  muted?: boolean;
  // 星屑防衛戦 permanent layer (survives rebirth)
  defenseShards?: number;
  defenseUpgrades?: Record<string, number>;
  defenseBestWave?: number;
  onBuyDefenseUpgrade?: (id: string) => boolean;
  onDefenseRun?: (shards: number, wavesCleared: number) => void;
  // 星屑剣戟アリーナ permanent layer (survives rebirth)
  slashShards?: number;
  slashUpgrades?: Record<string, number>;
  slashBestTier?: number;
  slashBestWinSec?: number;
  slashTierWins?: Record<string, number>;
  slashStreakBest?: number;
  slashShinBestTier?: number;
  onBuySlashUpgrade?: (id: string) => boolean;
  onSlashRun?: (
    shards: number, tierBeaten: number, winSec: number,
    extra?: { beatenTiers?: number[]; streakWins?: number; shinTier?: number },
  ) => void;
  // 星屑ボス討伐 permanent layer (survives rebirth)
  bossShards?: number;
  bossUpgrades?: Record<string, number>;
  bossBestTier?: number;
  bossBestWinSec?: number;
  bossTierWins?: Record<string, number>;
  bossStreakBest?: number;
  bossShinBestTier?: number;
  onBuyBossUpgrade?: (id: string) => boolean;
  onBossRun?: (
    shards: number, tierBeaten: number, winSec: number,
    extra?: { beatenTiers?: number[]; streakWins?: number; shinTier?: number },
  ) => void;
}

interface WeaponPick {
  id: string;
  name: string;
  kind: "ranged" | "melee";
  lv: number;
  dmg: number; // duel damage at the owned strengthening level
  cd: number;
  pellets: number;
  spread: number;
  speed: number;
  range: number; // melee reach px / projectile travel px
  splash: number;
  slow: number;
  color: string;
}

const toPick = (def: WeaponDef, lv: number): WeaponPick => ({
  id: def.id,
  name: def.name,
  kind: isMelee(def) ? "melee" : "ranged",
  lv,
  dmg: playWeaponDamage(def, lv),
  cd: def.cd,
  pellets: def.pellets,
  spread: def.spread,
  speed: def.speed,
  range: def.range,
  splash: def.splash,
  slow: def.slow,
  color: def.color,
});

const dpsOf = (w: WeaponPick) => (w.dmg * w.pellets) / w.cd;

// How hard the monsters push back against a loadout.
// r is the pair's damage output against the starting
// slingshot (25 dps), gear included. Enemy toughness
// grows as r^0.72 — a stronger pair still kills faster
// (time-to-kill shrinks as r^0.28) — while enemy speed,
// damage and spawn pressure grow logarithmically, and
// kill score is divided down a little, so score cannot
// saturate just because every monster melts on sight.
// Simulated 2026-12-20 (see DATA-PLAN.md): the strongest
// purchasable pair wins each mode well under 85% and
// idle play returns ~0% at every tier.
export interface Threat {
  r: number;
  hp: number; // enemy toughness multiplier
  off: number; // enemy offense multiplier
  killDiv: number; // kill-score divisor
  snipeMul: number; // sniper score multiplier
}
function threatFor(pair: WeaponPick[], power: number, hpExp = 0.72): Threat {
  const dps = Math.max(...pair.map(dpsOf)) * (1 + power * 0.12);
  const r = Math.max(1, dps / 25) * (1 + power * 0.06);
  const log = Math.log10(r);
  return {
    r,
    hp: Math.pow(r, hpExp) * Math.pow(Math.max(1, r / 10), 0.35),
    off: Math.min(2.1, 1 + 0.42 * log),
    killDiv: 1 + 0.3 * log,
    snipeMul: Math.min(1.35, 1 + 0.22 * Math.log10(r / (1 + power * 0.06))),
  };
}

function Hud(props: { perf: boolean; children: ReactNode }) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl px-4 py-2 font-black tabular-nums ${
        props.perf
          ? "bg-[#eceff1] text-[1.25rem] text-[#102027]"
          : "mini-hud bg-white/12 text-[1.125rem] text-white"
      }`}
      role="status"
    >
      {props.children}
    </div>
  );
}

function Msg(props: { perf: boolean; children: ReactNode }) {
  return (
    <p
      key={String(props.children)}
      className={`mt-2 text-center font-black ${
        props.perf ? "text-[1.25rem] text-[#102027]" : "mini-msg text-[1.125rem] text-white"
      }`}
      role="status"
    >
      {props.children}
    </p>
  );
}

const btnCls = (perf: boolean) =>
  `rounded-2xl px-5 py-3 font-black active:scale-[0.98] ${
    perf ? "bg-[#102027] text-[1.3125rem] text-white" : "bg-white/15 text-[1.1875rem] text-white"
  }`;

const W = 720;
const H = 420;

// ---------- loadout: select two owned, swap in play ----------

export interface Loadout {
  pair: WeaponPick[]; // [hand, back?]
  currentRef: { current: WeaponPick };
  swapAtRef: { current: number };
  threat: Threat;
}

// Weapon select before the fight, then the fight itself
// with a swap bar. Selection only ever offers owned
// weapons as carryable; unowned rows are shown disabled
// with their price. The pair starts as the duel loadout.
function PveGate(props: {
  game: PveGameProps;
  title: string;
  // enemy toughness exponent per mode: count-based modes
  // (defense / danmaku) soften it so a strong pair still
  // clears the field, the boss keeps the full exponent
  hpExp?: number;
  // extra panel on the select screen (defense permanent
  // upgrades live there, before the fight starts)
  header?: ReactNode;
  children: (loadout: Loadout) => ReactNode;
}) {
  const { perf, power, ownedWeapons, weaponLv } = props.game;
  const owned = new Set(ownedWeapons);
  const pickOf = (id: string) => {
    const def = WEAPONS.find((w) => w.id === id);
    return def && owned.has(id) ? toPick(def, weaponLv[id] ?? 0) : null;
  };
  const [handId, setHandId] = useState<string>(() =>
    pickOf(props.game.equippedWeapon)?.id ??
    WEAPONS.find((w) => owned.has(w.id))?.id ?? "");
  const [backId, setBackId] = useState<string>(() => {
    const back = pickOf(props.game.equippedWeapon2)?.id ?? "";
    return back && back !== handId ? back : "";
  });
  const [started, setStarted] = useState(false);
  const [handFirst, setHandFirst] = useState(true);
  const swapAtRef = useRef(0);
  const hand = pickOf(handId);
  const back = backId ? pickOf(backId) : null;
  const pair = [hand, back].filter((w): w is WeaponPick => !!w);
  const currentRef = useRef<WeaponPick>(
    hand ?? toPick(WEAPONS[0] as WeaponDef, 0));
  if (!started && hand) currentRef.current = handFirst ? hand : (back ?? hand);

  const swap = () => {
    if (!back) return;
    const now = performance.now();
    if (now - swapAtRef.current < 180) return; // duel swap pace
    swapAtRef.current = now;
    setHandFirst((v) => !v);
    currentRef.current = handFirst ? back : (hand as WeaponPick);
  };
  const swapRef = useRef(swap);
  swapRef.current = swap;
  useEffect(() => {
    if (!started) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "r" || e.key === "R" || e.key === "Tab") {
        e.preventDefault();
        swapRef.current();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [started]);

  if (!started) {
    const assign = (id: string, slot: "hand" | "back") => {
      if (!owned.has(id)) return;
      if (slot === "hand") {
        if (id === backId) setBackId(handId);
        setHandId(id);
      } else {
        if (id === handId) setHandId(backId || id);
        setBackId(id === handId && !backId ? "" : id);
      }
    };
    return (
      <div className="mt-3">
        <p className={`text-center font-black ${perf ? "text-[1.375rem]" : "text-[1.25rem]"}`}>
          {props.title} ・ 武器を選ぶ
        </p>
        {props.header}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2" role="status">
          <span className={`rounded-full px-4 py-2 font-black ${perf ? "bg-[#c62828] text-[1.125rem] text-white" : "bg-[#c62828] text-[1rem] text-white"}`}>
            手に持つ {hand ? `${hand.name}（威力${hand.dmg}）` : "なし"}
          </span>
          <span className={`rounded-full px-4 py-2 font-black ${perf ? "bg-[#eceff1] text-[1.125rem] text-[#102027]" : "bg-white/12 text-[1rem] text-white"}`}>
            背負う {back ? `${back.name}（威力${back.dmg}）` : "なし"}
          </span>
        </div>
        <Msg perf={perf}>
          武器を2つまで持てる。戦いの途中でRキー・持ち替えボタンで入れ替える。
          未所持の武器は討伐戦では使えない。
          強い武器を持つほど強い敵が集まる
        </Msg>
        <div
          className="mt-2 grid max-h-[44vh] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
          role="group"
          aria-label="武器の一覧。所持している武器だけ持てる"
        >
          {WEAPONS.map((def) => {
            const isOwned = owned.has(def.id);
            const pick = toPick(def, weaponLv[def.id] ?? 0);
            const slot = def.id === handId ? "手に持つ" : def.id === backId ? "背負う" : "";
            return (
              <div
                key={def.id}
                className={`flex items-center gap-2 rounded-2xl px-3 py-2 ${
                  isOwned
                    ? perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
                    : perf ? "bg-[#eceff1] text-[#78909c]" : "bg-white/5 text-white/45"
                }`}
              >
                <span className="min-w-0 flex-1 leading-tight">
                  <span className={`block truncate font-black ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
                    {def.name}
                    {slot ? `（${slot}）` : ""}
                  </span>
                  <span className={`block font-bold tabular-nums ${perf ? "text-[0.9375rem]" : "text-[0.8438rem]"} opacity-85`}>
                    {isMelee(def) ? `近距離 リーチ${(def.range / 40).toFixed(1)}メートル` : "遠距離"}
                    {" "}威力{pick.dmg}
                    {pick.lv > 0 ? ` 強化${pick.lv}` : ""}
                    {isOwned ? " ・ 所持" : ` ・ 未所持 ${fmtShort(def.price)}枚`}
                  </span>
                </span>
                {isOwned ? (
                  <>
                    <button
                      type="button"
                      aria-label={`${def.name}を手に持つ`}
                      aria-pressed={def.id === handId}
                      className={`shrink-0 rounded-full px-3 py-2 font-black ${def.id === handId ? "bg-[#c62828] text-white" : perf ? "bg-white text-[#102027] ring-2 ring-[#90a4ae]" : "bg-white/15 text-white"} ${perf ? "text-[1.0625rem]" : "text-[0.9375rem]"}`}
                      onClick={() => assign(def.id, "hand")}
                    >
                      手
                    </button>
                    <button
                      type="button"
                      aria-label={`${def.name}を背負う`}
                      aria-pressed={def.id === backId}
                      className={`shrink-0 rounded-full px-3 py-2 font-black ${def.id === backId ? "bg-[#6a1b9a] text-white" : perf ? "bg-white text-[#102027] ring-2 ring-[#90a4ae]" : "bg-white/15 text-white"} ${perf ? "text-[1.0625rem]" : "text-[0.9375rem]"}`}
                      onClick={() => assign(def.id, "back")}
                    >
                      背
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled
                    aria-label={`${def.name}は未所持のため討伐戦では使えない`}
                    className={`shrink-0 rounded-full px-3 py-2 font-black opacity-60 ${perf ? "bg-[#cfd8dc] text-[1.0625rem] text-[#455a64]" : "bg-white/10 text-[0.9375rem] text-white"}`}
                  >
                    未所持
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <button
          type="button"
          disabled={!hand}
          aria-label={hand ? `${props.title}を始める` : "所持している武器がないため始められない"}
          className={`mt-3 w-full rounded-2xl py-4 font-black ${hand ? "bg-[#f57c00] text-white active:scale-[0.99]" : "bg-[#90a4ae] text-white"} ${perf ? "text-[1.625rem]" : "text-[1.4375rem]"}`}
          onClick={() => {
            if (!hand) return;
            currentRef.current = hand;
            setHandFirst(true);
            setStarted(true);
          }}
        >
          {hand ? "戦いを始める" : "所持している武器がない"}
        </button>
      </div>
    );
  }

  const current = handFirst ? (hand as WeaponPick) : (back ?? (hand as WeaponPick));
  return (
    <div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <span
          className={`rounded-full px-4 py-2 font-black ${perf ? "bg-[#c62828] text-[1.125rem] text-white" : "bg-[#c62828] text-[1rem] text-white"}`}
          role="status"
        >
          手 {current.name}（威力{current.dmg}）
        </span>
        {back && hand && (
          <button
            type="button"
            aria-label={`武器を持ち替える（Rキー）。背負っている武器は${handFirst ? back.name : hand.name}`}
            className={`rounded-full px-4 py-2 font-black active:scale-[0.98] ${perf ? "bg-[#6a1b9a] text-[1.125rem] text-white" : "bg-[#6a1b9a] text-[1rem] text-white"}`}
            onClick={swap}
          >
            持ち替え ⇄ {handFirst ? back.name : hand.name}
          </button>
        )}
      </div>
      {props.children({
        pair,
        currentRef,
        swapAtRef,
        threat: threatFor(pair, power, props.hpExp),
      })}
    </div>
  );
}

// ---------- shared shot flight (duel homing) ----------

interface Shot {
  x: number; y: number; vx: number; vy: number;
  px: number; py: number; // position before this frame's step
  dmg: number; turned: number; travel: number;
  maxTravel: number; splash: number; slow: number;
  color: string;
  tap?: boolean; // aimed tap shot (focus fire) vs support
  pierceCap?: number; // pierce allowance for this shot
}

function makeShots(
  weapon: WeaponPick, x: number, y: number, angle: number,
  dmgScale: number, power: number,
): Shot[] {
  const speed = Math.max(420, weapon.speed * 0.62);
  const shots: Shot[] = [];
  for (let i = 0; i < weapon.pellets; i++) {
    const a = angle + (i - (weapon.pellets - 1) / 2) * weapon.spread;
    shots.push({
      x, y, px: x, py: y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      dmg: weapon.dmg * (1 + power * 0.12) * dmgScale,
      turned: 0, travel: 0,
      maxTravel: weapon.range * 1.15,
      splash: weapon.splash, slow: weapon.slow,
      color: weapon.color,
    });
  }
  return shots;
}

// Bend a shot toward a target with the duel's homing caps
// (cone, turn rate, total bend, lead by target velocity),
// then advance it. Returns false when the shot is spent.
function stepShot(
  shot: Shot, dt: number,
  target: { x: number; y: number; vx: number; vy: number } | null,
): boolean {
  const speed = Math.hypot(shot.vx, shot.vy) || 1;
  if (target) {
    const angle = Math.atan2(shot.vy, shot.vx);
    const turn = homingTurn(
      angle, shot.x, shot.y, target.x, target.y,
      dt, shot.turned, target.vx, target.vy, speed);
    if (turn !== 0) {
      shot.turned += turn;
      const a = angle + turn;
      shot.vx = Math.cos(a) * speed;
      shot.vy = Math.sin(a) * speed;
    }
  }
  shot.px = shot.x;
  shot.py = shot.y;
  shot.x += shot.vx * dt;
  shot.y += shot.vy * dt;
  shot.travel += speed * dt;
  return shot.travel <= shot.maxTravel &&
    shot.x > -60 && shot.x < W + 60 && shot.y > -60 && shot.y < H + 60;
}

// Segment hit test: at the 33ms dt cap a fast shot steps
// ~49px, wider than a small target's 52px hit circle is
// deep at a graze — an endpoint test tunnels past it on
// a lagging device. Distance from the target centre to
// the segment the shot actually travelled this frame.
function shotNear(shot: Shot, x: number, y: number, r: number): boolean {
  const dx = shot.x - shot.px;
  const dy = shot.y - shot.py;
  const len2 = dx * dx + dy * dy;
  const t = len2 > 0
    ? Math.max(0, Math.min(1,
        ((x - shot.px) * dx + (y - shot.py) * dy) / len2))
    : 0;
  return Math.hypot(x - (shot.px + dx * t), y - (shot.py + dy * t)) < r;
}

function drawShots(ctx: CanvasRenderingContext2D, shots: Shot[], perf: boolean) {
  for (const sh of shots) {
    ctx.fillStyle = perf ? "#e65100" : sh.color;
    ctx.beginPath();
    ctx.arc(sh.x, sh.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Melee reach sector, drawn exactly where the hit test
// reaches: radius = weapon range from the fox centre,
// and a target counts when its body edge enters.
function drawReach(
  ctx: CanvasRenderingContext2D, x: number, y: number,
  angle: number, range: number, splash: number, active: boolean,
) {
  const arc = 0.95 + splash / 220;
  ctx.fillStyle = active ? "rgba(249,168,37,0.45)" : "rgba(249,168,37,0.18)";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, range, angle - arc, angle + arc);
  ctx.closePath();
  ctx.fill();
}

const inReach = (
  weapon: WeaponPick, fx: number, fy: number, angle: number,
  tx: number, ty: number, targetR: number,
) => {
  const dist = Math.hypot(tx - fx, ty - fy);
  if (dist - targetR > weapon.range) return false;
  let diff = Math.atan2(ty - fy, tx - fx) - angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= 0.95 + weapon.splash / 220;
};

interface Monster {
  x: number; y: number; hp: number; maxHp: number;
  speed: number; big: boolean; slowUntil: number;
  phase: number; // personal weave / feint rhythm
}

// ---------- 星屑防衛戦 (endless, remade 2026-12-20) ----------
// Endless waves against 星屑城: every five waves the
// front changes （星屑城前 -> 凍てつく峠 -> 砂塵の平原 ->
// 霧の湿地 -> 闇の荒野） with its own terrain condition
// and enemy mix, a boss closes every fifth wave, and
// toughness / breach damage keep scaling so the castle
// always falls eventually — the record is how many waves
// were held. Between waves the fox picks one of three
// builds. Held waves carry home 守護の星屑, spent on
// permanent defense upgrades that survive rebirth
// (play.ts DEFENSE_UPGRADES); their effects taper while
// the waves scale exponentially, and kill score decays
// past wave 5, so neither the permanent wall nor a long
// run makes the rival contest a formality. Settlement,
// fees and rating are untouched. Support fire and the
// auto melee swing only run while the fox keeps tapping
// (5s grace), so idle play scores 0 and the castle falls
// on its own. Enemy kinds force different answers: fast
// weavers dodge, tanks shrug off frontal hits, splitters
// burst into children, ranged kinds stop and shell the
// castle, healers mend allies from behind.
// Curve (2026-12-21): the wave-6..15 wall is eased
// (front toughness x1.34 a front, late wave growth
// 0.11/wave, boss x1.28 a return, breach +15% a front)
// and a chain reward — 星屑の奔流 — turns dense waves
// into a rout: 10 kills inside 2.2s strike every enemy
// on screen for 3x weapon damage (boss takes a quarter,
// burst kills give no score, so the settlement ceiling
// is unchanged). Past wave 15 an extra x1.45 a front
// and build caps (power build stops being offered at
// x6 total damage, repair at +300 castle) bound even a
// maxed run: it always falls eventually. Idle hands
// still earn nothing — the chain needs kills, and
// support fire still stops 5s after the last tap.

type DefKind = "normal" | "fast" | "tank" | "split" | "child" | "ranged" | "healer" | "boss";
interface DefEnemy {
  kind: DefKind; x: number; y: number; hp: number; maxHp: number;
  speed: number; vy: number; r: number; breach: number; slowUntil: number; phase: number;
  flashUntil: number; shotAt: number; healAt: number; summoned: number;
}
const DEF_STATS: Record<DefKind, { hp: number; speed: number; r: number; score: number; breach: number; label: string; color: string }> = {
  normal: { hp: 26, speed: 46, r: 24, score: 8, breach: 9, label: "敵", color: "#43a047" },
  fast: { hp: 18, speed: 92, r: 19, score: 9, breach: 7, label: "速", color: "#fdd835" },
  tank: { hp: 140, speed: 24, r: 36, score: 20, breach: 22, label: "硬", color: "#5e35b1" },
  split: { hp: 36, speed: 42, r: 27, score: 10, breach: 10, label: "分", color: "#26a69a" },
  child: { hp: 12, speed: 66, r: 15, score: 4, breach: 5, label: "子", color: "#80cbc4" },
  ranged: { hp: 32, speed: 40, r: 23, score: 14, breach: 9, label: "射", color: "#ef6c00" },
  healer: { hp: 38, speed: 38, r: 23, score: 15, breach: 9, label: "癒", color: "#ec407a" },
  boss: { hp: 680, speed: 17, r: 52, score: 90, breach: 60, label: "王", color: "#b71c1c" },
};
const DEF_OPENING: { queue: DefKind[]; interval: number }[] = [
  { interval: 950,
    queue: ["normal","normal","normal","normal","normal","normal","normal","normal","normal","normal"] },
  { interval: 780,
    queue: ["fast","normal","fast","normal","fast","fast","normal","fast","normal","fast","normal","fast","normal","fast"] },
  { interval: 850,
    queue: ["split","normal","healer","split","normal","split","normal","healer","split","normal","split","normal","split","normal"] },
  { interval: 820,
    queue: ["tank","ranged","fast","normal","ranged","fast","tank","normal","ranged","fast","normal","ranged","fast","tank"] },
  { interval: 1100,
    queue: ["normal","fast","boss","normal","healer","fast","ranged","normal"] },
];
interface DefFront {
  name: string; note: string;
  hpMul: number; speedMul: number; breachMul: number; intervalMul: number;
  sky: [string, string, string]; ground: string; accent: string;
  mix: [DefKind, number][];
}
const DEF_FRONTS: DefFront[] = [
  { name: "星屑城前", note: "城の前で迎え撃て",
    hpMul: 1, speedMul: 1, breachMul: 1, intervalMul: 1,
    sky: ["#101b3d", "#14301f", "#0d2417"], ground: "#1b4332", accent: "#ffd54f",
    mix: [["normal", 40], ["fast", 20], ["split", 12], ["ranged", 10], ["healer", 8], ["tank", 10]] },
  { name: "凍てつく峠", note: "敵は遅いが硬い。凍結がよく効く",
    hpMul: 1.18, speedMul: 0.85, breachMul: 1.05, intervalMul: 1.05,
    sky: ["#0d2137", "#1d4e5f", "#dceef5"], ground: "#e8f4f8", accent: "#4fc3f7",
    mix: [["tank", 24], ["normal", 30], ["split", 16], ["healer", 12], ["fast", 8], ["ranged", 10]] },
  { name: "砂塵の平原", note: "速い敵が多い。蛇行に注意",
    hpMul: 1.05, speedMul: 1.16, breachMul: 1, intervalMul: 0.88,
    sky: ["#3d2c10", "#8a6220", "#c9a35c"], ground: "#d9b878", accent: "#ffecb3",
    mix: [["fast", 42], ["normal", 26], ["split", 12], ["ranged", 8], ["healer", 4], ["tank", 8]] },
  { name: "霧の湿地", note: "射手と癒し役が多い。先に倒せ",
    hpMul: 1.1, speedMul: 0.96, breachMul: 1.08, intervalMul: 0.96,
    sky: ["#16241f", "#2e4a3f", "#5f7a6a"], ground: "#33523f", accent: "#a5d6a7",
    mix: [["ranged", 26], ["healer", 20], ["normal", 24], ["split", 14], ["fast", 8], ["tank", 8]] },
  { name: "闇の荒野", note: "全てが強い。どこまで守れるか",
    hpMul: 1.25, speedMul: 1.08, breachMul: 1.15, intervalMul: 0.92,
    sky: ["#160a2e", "#2a1030", "#12081f"], ground: "#241430", accent: "#ef5350",
    mix: [["tank", 18], ["fast", 20], ["ranged", 16], ["healer", 14], ["split", 14], ["normal", 18]] },
];
const defFrontOf = (wave: number): { front: DefFront; index: number } => {
  const index = Math.floor((wave - 1) / 5);
  return { front: DEF_FRONTS[Math.min(index, DEF_FRONTS.length - 1)] as DefFront, index };
};
// kill score decays past wave 5 so a long run's total
// approaches a ceiling instead of outrunning the rival
const defScoreMul = (wave: number): number =>
  Math.pow(0.6, Math.max(0, wave - 5));

interface DefPlan {
  queue: DefKind[]; interval: number; name: string;
  tactic: DefTactic; lanes: [number, number, number]; preview: string;
}
function defWavePlan(wave: number, learn: DefLearn = defLearnFresh()): DefPlan {
  const { front } = defFrontOf(wave);
  const tactic = defTacticForWave(wave);
  const { lanes } = defLaneWeights(tactic, learn);
  const preview = defPreviewText(wave, tactic, learn);
  // the enemy answers a repeated build with counter kinds,
  // swapped into the queue so the wave size never grows
  const injectCounters = (queue: DefKind[]): DefKind[] => {
    const counters = defCounterKinds(learn) as DefKind[];
    if (counters.length === 0) return queue;
    const out = [...queue];
    let placed = 0;
    for (let i = 2; i < out.length && placed < counters.length + 1; i += 4) {
      if (out[i] === "boss") continue;
      out[i] = counters[placed % counters.length] as DefKind;
      placed += 1;
    }
    return out;
  };
  if (wave <= DEF_OPENING.length) {
    const opening = DEF_OPENING[wave - 1] as typeof DEF_OPENING[number];
    const names = [
      "第1波 星屑城へ迫る群れ",
      "第2波 疾風の群れ（速い敵が蛇行する）",
      "第3波 分裂と回復（癒し役を先に倒せ）",
      "第4波 砲撃と重装（射手は止まって城を撃つ）",
      "第5波 星屑城を狙う魔王",
    ];
    return { queue: injectCounters([...opening.queue]),
      interval: opening.interval,
      name: names[wave - 1] as string, tactic, lanes, preview };
  }
  const pick = (): DefKind => {
    // the wave tactic favours its own kinds on top of the
    // front mix, so composition itself changes wave to wave
    const weighted = front.mix.map(([kind, w]) =>
      [kind, tactic.favour.includes(kind) ? w * 2.1 : w] as [DefKind, number]);
    const total = weighted.reduce((a, [, w]) => a + w, 0);
    let roll = Math.random() * total;
    for (const [kind, w] of weighted) {
      roll -= w;
      if (roll <= 0) return kind;
    }
    return "normal";
  };
  const bossWave = wave % 5 === 0;
  const count = bossWave
    ? Math.min(16, 6 + Math.floor(wave / 2))
    : Math.min(34, 13 + wave);
  const queue: DefKind[] = [];
  let healers = 0;
  let tanks = 0;
  for (let i = 0; i < count; i++) {
    let kind = pick();
    if (kind === "healer" && healers >= 3) kind = "normal";
    if (kind === "tank" && tanks >= 5) kind = "split";
    if (kind === "healer") healers += 1;
    if (kind === "tank") tanks += 1;
    queue.push(kind);
  }
  if (bossWave) {
    queue.splice(2, 0, "boss");
    if (wave >= 10) queue.push("healer");
    return { queue: injectCounters(queue),
      interval: Math.max(520, 1050 * front.intervalMul * Math.pow(0.97, wave - 5)),
      name: `第${wave}波 魔王ふたたび（${front.name}）`,
      tactic, lanes, preview };
  }
  const newFront = (wave - 1) % 5 === 0;
  return { queue: injectCounters(queue),
    interval: Math.max(430, 880 * front.intervalMul * Math.pow(0.97, wave - 5)),
    name: newFront
      ? `戦線 ${front.name} — ${front.note}`
      : `第${wave}波 ${front.name}`,
    tactic, lanes, preview };
}

interface DefBuild { id: string; name: string; desc: string; mark: string; color: string }
const DEF_BUILDS: DefBuild[] = [
  { id: "power", name: "星屑の火薬", desc: "全ての攻撃の威力+25%", mark: "威", color: "#c62828" },
  { id: "rate", name: "疾風の引き金", desc: "攻撃の間隔-20%（連射が速くなる）", mark: "連", color: "#f9a825" },
  { id: "splash", name: "爆ぜる星弾", desc: "命中した周りにも60%の威力（範囲が広がる）", mark: "爆", color: "#ef6c00" },
  { id: "slow", name: "凍てつく星屑", desc: "当てた敵を長く速度45%に鈍らせる", mark: "凍", color: "#29b6f6" },
  { id: "pierce", name: "貫く星槍", desc: "弾が敵をさらに1体貫通する", mark: "貫", color: "#7e57c2" },
  { id: "support", name: "援護の星砲", desc: "自動援護射撃の威力+25%", mark: "援", color: "#43a047" },
  { id: "repair", name: "城壁の星屑", desc: "星屑城の体力を30回復し、上限も+15", mark: "城", color: "#00838f" },
  { id: "reach", name: "薙ぎ払う星風", desc: "近距離武器のリーチ+45・威力+15%", mark: "薙", color: "#ec407a" },
];

// permanent upgrades panel on the select screen: balance,
// record, and every upgrade's current -> next effect with
// its exact 守護の星屑 cost
function DefensePermanentPanel(props: PveGameProps) {
  const { perf } = props;
  const shards = props.defenseShards ?? 0;
  const levels = props.defenseUpgrades ?? {};
  const best = props.defenseBestWave ?? 0;
  return (
    <div
      className={`mt-2 rounded-2xl p-2 ${perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/10 text-white"}`}
      role="group"
      aria-label="防衛戦の永続強化。守護の星屑で買えて消えない"
    >
      <p className={`text-center font-black leading-tight ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
        防衛の永続強化（消えない）
        <span className="tabular-nums"> ・ 守護の星屑 {shards}個</span>
        {best > 0 && <span className="tabular-nums"> ・ 最高記録 第{best}波まで守り切った</span>}
      </p>
      <p className={`text-center font-bold leading-tight ${perf ? "text-[0.875rem]" : "text-[0.8125rem]"} opacity-85`}>
        波を守り切るたび守護の星屑を持ち帰る。5波ごとに戦線が変わり、敵は強くなり続ける。得点は永続強化と道具が強いほど割り引かれる。強化は守れる波と守護の星屑に効く
      </p>
      <div className="mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {DEFENSE_UPGRADES.map((def) => {
          const lv = levels[def.id] ?? 0;
          const cost = defenseUpgradeCost(def, lv);
          const afford = shards >= cost;
          return (
            <div key={def.id} className={`flex items-center gap-1.5 rounded-xl px-2 py-1 ${perf ? "bg-white" : "bg-white/10"}`}>
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[1rem] font-black text-white"
                style={{ background: def.color }}
                aria-hidden="true"
              >
                {def.mark}
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className={`block truncate font-black ${perf ? "text-[0.9375rem]" : "text-[0.875rem]"}`}>
                  {def.name} 段階{lv}
                </span>
                <span className={`block font-bold leading-tight ${perf ? "text-[0.7812rem]" : "text-[0.7188rem]"} opacity-85`}>
                  {defenseUpgradeText(def.id, lv)}
                  {" → "}
                  {defenseUpgradeText(def.id, lv + 1)}
                </span>
              </span>
              <button
                type="button"
                disabled={!afford}
                aria-label={`${def.name}を守護の星屑${cost}個で強化する（いま段階${lv}、${defenseUpgradeText(def.id, lv + 1)}になる）${afford ? "" : "。守護の星屑が足りない"}`}
                className={`shrink-0 rounded-full px-2.5 py-1.5 font-black tabular-nums ${afford ? "text-white active:scale-[0.97]" : perf ? "bg-[#cfd8dc] text-[#607d8b]" : "bg-white/10 text-white/45"} ${perf ? "text-[0.9375rem]" : "text-[0.875rem]"}`}
                style={afford ? { background: def.color } : undefined}
                onClick={() => props.onBuyDefenseUpgrade?.(def.id)}
              >
                {cost}個
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DefenseInner(props: PveGameProps & { loadout: Loadout }) {
  const { perf, light, power, fee, onFinish, loadout } = props;
  const muted = props.muted ?? false;
  const threat = loadout.threat;
  const perm = props.defenseUpgrades ?? {};
  const harvestMul = defenseHarvestMul(perm.harvest ?? 0);
  const repairHeal = defenseRepairHeal(perm.repair ?? 0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({
    score: 0, wave: 1, front: "星屑城前", castle: 100, castleMax: 100,
    kills: 0, left: 10, shards: 0, cleared: 0, chain: 0,
    tactic: defTacticForWave(1).name,
  });
  const [nextPreview, setNextPreview] = useState("");
  const [choices, setChoices] = useState<DefBuild[] | null>(null);
  const [builds, setBuilds] = useState<DefBuild[]>([]);
  const [musicOff, setMusicOff] = useState(false);
  const [retreatArm, setRetreatArm] = useState(false);
  const doneRef = useRef(false);
  const musicOffRef = useRef(false);
  const startBgmRef = useRef<() => void>(() => undefined);
  const castleMax0 = 100 + power * 15 + defenseWallBonus(perm.wall ?? 0);
  const stateRef = useRef({
    enemies: [] as DefEnemy[], shots: [] as Shot[],
    shells: [] as { x: number; y: number; vx: number; vy: number }[],
    pops: [] as { x: number; y: number; text: string; until: number; color: string }[],
    parts: [] as { x: number; y: number; vx: number; vy: number; until: number; color: string }[],
    score: 0, kills: 0, castle: castleMax0, castleMax: castleMax0,
    wave: 0, queue: defWavePlan(1).queue, interval: defWavePlan(1).interval,
    choosing: false, elapsed: 0, swingUntil: 0, shakeUntil: 0,
    dmgMul: defensePowerMul(perm.power ?? 0), cdMul: 1, splashAdd: 0,
    slowAdd: defenseFrostSec(perm.frost ?? 0), pierce: 0,
    supportMul: defenseSupportMul(perm.support ?? 0),
    reachAdd: 0, meleeMul: 1, bannerUntil: 0, banner: "",
    cleared: 0, shardSum: 0, waveKills0: 0, lastTapAt: 0, bossAlive: false,
    castleFlashUntil: 0, chain: 0, chainUntil: 0,
    tactic: defWavePlan(1).tactic, lanes: defWavePlan(1).lanes,
    learn: defLearnFresh(), recentTaps: [] as number[],
    buildCounts: {} as Record<string, number>,
    synergy: defSynergyMods({}) as DefSynergyMods,
    rings: [] as { x: number; y: number; until: number }[],
  });

  useEffect(() => {
    const s = stateRef.current;
    s.banner = defWavePlan(1).preview;
    s.bannerUntil = performance.now() + 3600;
    s.lastTapAt = performance.now();
    const shardsHome = () =>
      Math.floor((s.shardSum + Math.floor(s.kills / 30)) * harvestMul);
    const finish = (retreated: boolean) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const waveNo = s.wave + 1;
      const castleBonus = retreated
        ? Math.round(Math.min(60, Math.max(0, s.castle) * 0.6) * defScoreMul(waveNo))
        : 0;
      const upgradeLvTotal = DEFENSE_UPGRADES.reduce(
        (a, d) => a + (perm[d.id] ?? 0), 0);
      const score = defenseConvertScore(
        Math.round(s.score) + castleBonus, upgradeLvTotal, power);
      const shards = shardsHome();
      props.onDefenseRun?.(shards, s.cleared);
      const record = s.cleared > (props.defenseBestWave ?? 0) && s.cleared > 0
        ? ` 最高記録更新（第${s.cleared}波まで）` : "";
      onFinish(score, Math.min(1, score / 1700), retreated
        ? `防衛戦 第${waveNo}波で撤退した ${score}点（${s.kills}体撃破・守護の星屑+${shards}個）${record}`
        : `防衛戦 星屑城が落ちた… 第${waveNo}波 ${score}点（${s.kills}体撃破・守護の星屑+${shards}個）${record}`);
    };
    finishRef.current = finish;
    let raf = 0;
    let last = performance.now();
    let lastSpawn = 0;
    let lastShot = 0;
    let lastHud = 0;
    let audio: AudioContext | null = null;
    const ensureAudio = (): AudioContext | null => {
      if (perf || muted) return null;
      try {
        audio ??= new AudioContext();
        if (audio.state === "suspended") void audio.resume();
        return audio;
      } catch { return null; }
    };
    const beep = (freq: number, dur = 0.06) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = freq; o.type = "triangle";
        g.gain.setValueAtTime(0.05, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        o.connect(g).connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + dur);
      } catch { /* sound is decoration */ }
    };
    // generated BGM: a driving bass line with a pentatonic
    // arpeggio, scheduled a few notes ahead on a slow
    // interval (cheap enough for 軽量； パフォーマンス and
    // the global mute keep it silent). Tempo and density
    // rise with the wave and the boss.
    let bgmTimer: number | undefined;
    const startBgm = () => {
      if (bgmTimer !== undefined || perf || muted) return;
      const ctx = ensureAudio();
      if (!ctx) return;
      let stepIdx = 0;
      let nextAt = ctx.currentTime + 0.08;
      const bass = [55, 0, 55, 55, 65.4, 0, 55, 0, 49, 0, 49, 49, 73.4, 0, 82.4, 73.4];
      const arp = [440, 523.3, 659.3, 880, 659.3, 523.3, 440, 392,
        349.2, 440, 523.3, 698.5, 659.3, 523.3, 587.3, 659.3];
      const note = (freq: number, at: number, dur: number, gain: number, type: OscillatorType) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(gain, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + dur);
        o.connect(g).connect(ctx.destination);
        o.start(at); o.stop(at + dur + 0.02);
      };
      const tick = () => {
        if (doneRef.current) return;
        const waveNo = s.wave + 1;
        const bpm = Math.min(136, 112 + waveNo * 2 + (s.bossAlive ? 12 : 0));
        const stepDur = 60 / bpm / 2;
        while (nextAt < ctx.currentTime + 0.4) {
          if (!musicOffRef.current && !s.choosing) {
            const i = stepIdx % 16;
            const b = bass[i] as number;
            if (b > 0) note(b, nextAt, stepDur * 0.95, 0.11, "triangle");
            if (i % 2 === 0) note(arp[i] as number, nextAt, stepDur * 0.9, 0.032, "square");
            if (s.bossAlive && i % 4 === 2)
              note((arp[i] as number) * 2, nextAt, stepDur * 0.7, 0.02, "square");
            if (i % 4 === 0) note(88, nextAt, 0.12, 0.1, "sine");
            if (i === 0) {
              const root = [220, 174.6, 196, 164.8][Math.floor(stepIdx / 16) % 4] as number;
              note(root, nextAt, stepDur * 14, 0.022, "sine");
              note(root * 1.5, nextAt, stepDur * 14, 0.016, "sine");
            }
          }
          stepIdx += 1;
          nextAt += stepDur;
        }
      };
      bgmTimer = window.setInterval(tick, 160);
      tick();
    };
    startBgmRef.current = startBgm;
    startBgm();
    const foxX = 92;
    const foxY = H / 2;
    const spawn = (kind: DefKind, x = W + 30, y?: number) => {
      const st = DEF_STATS[kind];
      const waveNo = s.wave + 1;
      const { front, index } = defFrontOf(waveNo);
      const bossScale = kind === "boss"
        ? Math.pow(1.28, Math.max(0, waveNo / 5 - 1)) : 1;
      // eased mid wall (waves 6-15), steep deep fronts
      // (wave 16+) so a maxed run still ends
      const hpWave = 1 + Math.min(s.wave, 5) * 0.16 +
        Math.max(0, s.wave - 5) * 0.11;
      const hp = st.hp * hpWave * threat.hp * s.tactic.hpMul *
        front.hpMul * Math.pow(1.34, index) *
        Math.pow(1.45, Math.max(0, index - 2)) * bossScale;
      // pour down the tactic's lanes; one-lane tapping
      // teaches fresh spawns to slip to the other lanes
      const lane = defPickLane(s.lanes, defAvoidLane(s.recentTaps),
        Math.random);
      s.enemies.push({
        kind, x,
        y: y ?? (DEF_LANE_Y[lane] as number) +
          (Math.random() - 0.5) * 56,
        hp, maxHp: hp,
        speed: st.speed * (1 + Math.min(s.wave, 9) * 0.07) *
          front.speedMul * Math.pow(threat.off, 0.4),
        r: st.r,
        breach: st.breach * threat.off * front.breachMul * (1 + index * 0.15),
        vy: 0, slowUntil: 0, phase: Math.random() * 6.28,
        flashUntil: 0, shotAt: 0, healAt: 0, summoned: 0,
      });
    };
    const hurt = (m: DefEnemy, dmg: number, slow: number, now: number, frontal = true, fromChain = false, attack: DefAttack = "support") => {
      if (m.hp <= 0) return;
      // tanks shrug off frontal fire; melee and splash bite fully.
      // Hitting the wave tactic's named weakness bites harder;
      // tactic enemies are tougher by hpMul, so switching the
      // answer is rewarded without raising the score ceiling.
      const slowedHit = Math.max(slow, s.slowAdd) > 0;
      // 凍結連射の相乗: hits into an already-slowed enemy
      // bite harder while slow and rate are paired
      const real = (m.kind === "tank" && frontal ? dmg * 0.55 : dmg) *
        defWeakMul(s.tactic, attack, slowedHit) *
        (now < m.slowUntil ? s.synergy.slowedDmgMul : 1);
      m.hp -= real;
      m.flashUntil = now + 90;
      const slowSec = Math.max(slow, s.slowAdd);
      if (slowSec > 0) m.slowUntil = Math.max(m.slowUntil, now + slowSec * 1000);
      if (!perf) s.pops.push({ x: m.x, y: m.y - m.r - 6, text: `${Math.round(real)}`, until: now + 520, color: "#fff8e1" });
      if (m.hp <= 0) {
        s.kills += 1;
        // 城門の相乗: a gate swing kill mends the castle
        if (attack === "melee" && s.synergy.meleeHeal > 0)
          s.castle = Math.min(s.castleMax, s.castle + s.synergy.meleeHeal);
        const gain = fromChain ? 0
          : (DEF_STATS[m.kind].score / threat.killDiv) *
            defScoreMul(s.wave + 1);
        s.score += gain;
        if (!fromChain) {
          s.chain = now < s.chainUntil ? s.chain + 1 : 1;
          s.chainUntil = now + 2200;
          if (s.chain >= 10) {
            // 星屑の奔流: the rout moment. Every enemy on
            // screen takes 3x weapon damage (boss a
            // quarter); burst kills give no score and do
            // not extend the chain.
            s.chain = 0;
            const burst = loadout.currentRef.current.dmg *
              (1 + power * 0.12) * s.dmgMul * 3;
            if (!perf) {
              s.rings.push({ x: m.x, y: m.y, until: now + 520 });
              s.pops.push({ x: W / 2, y: 120, text: "星屑の奔流！",
                until: now + 1100, color: "#ffd54f" });
            }
            beep(1180, 0.16);
            for (const e of [...s.enemies])
              if (e.hp > 0 && e !== m)
                hurt(e, e.kind === "boss" ? burst * 0.25 : burst,
                  0, now, false, true);
          }
        }
        if (!perf) {
          if (gain > 0)
            s.pops.push({ x: m.x, y: m.y - 10, text: `+${Math.max(1, Math.round(gain))}`, until: now + 800, color: "#ffd54f" });
          for (let i = 0; i < (m.kind === "boss" ? 42 : 12); i++)
            s.parts.push({ x: m.x, y: m.y, vx: (Math.random() - 0.5) * 340, vy: (Math.random() - 0.5) * 340, until: now + 480, color: DEF_STATS[m.kind].color });
        }
        beep(m.kind === "boss" ? 880 : 520, 0.09);
        if (m.kind === "split") { spawn("child", m.x + 14, m.y - 26); spawn("child", m.x + 14, m.y + 26); }
        if (m.kind === "boss" || m.kind === "tank") s.shakeUntil = now + 220;
      }
    };
    const swing = (weapon: WeaponPick, dmgScale: number, now: number) => {
      s.swingUntil = now + 190;
      const reach = weapon.range + s.reachAdd;
      for (const m of s.enemies) {
        const dist = Math.hypot(m.x - foxX, m.y - foxY);
        if (dist - m.r <= reach && Math.abs(Math.atan2(m.y - foxY, m.x - foxX)) <= 0.95 + weapon.splash / 220)
          hurt(m, weapon.dmg * (1 + power * 0.12) * dmgScale * s.dmgMul * s.meleeMul, weapon.slow, now, false, false, "melee");
      }
    };
    swingRef.current = swing;
    const step = () => { const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      if (!s.choosing && !doneRef.current) {
        s.elapsed += dt;
        if (s.queue.length > 0 && now - lastSpawn > s.interval / Math.pow(threat.off, 0.3)) {
          lastSpawn = now;
          spawn(s.queue.shift() as DefKind);
        }
        const weapon = loadout.currentRef.current;
        const target = [...s.enemies].filter((m) => m.hp > 0).sort((a, b) => a.x - b.x)[0];
        const swapReady = now - loadout.swapAtRef.current >= 180;
        // support fire / auto swing only while the fox is
        // actually fighting: idle hands earn nothing
        const active = now - s.lastTapAt < 5000;
        if (active && swapReady && now - lastShot > weapon.cd * 1000 * s.cdMul) {
          if (weapon.kind === "ranged" && target) {
            lastShot = now;
            const flight = Math.hypot(target.x - foxX, target.y - foxY) /
              Math.max(420, weapon.speed * 0.62);
            const shots = makeShots(weapon, foxX, foxY,
              Math.atan2(target.y + target.vy * flight * 0.85 - foxY,
                target.x - target.speed * flight * 0.85 - foxX),
              s.supportMul, power);
            for (const sh of shots) {
              sh.dmg *= s.dmgMul * s.synergy.supportDmgMul;
              sh.splash = Math.max(sh.splash, s.splashAdd);
              sh.pierceCap = s.pierce + s.synergy.supportPierce;
            }
            s.shots.push(...shots);
          } else if (weapon.kind === "melee" &&
              s.enemies.some((m) => Math.hypot(m.x - foxX, m.y - foxY) - m.r <= weapon.range + s.reachAdd)) {
            lastShot = now;
            swing(weapon, 1, now);
          }
        }
        for (const m of s.enemies) {
          if (m.hp <= 0) continue;
          const slowed = now < m.slowUntil ? 0.45 : 1;
          const wounded = m.hp < m.maxHp * 0.35 ? 1.2 : 1;
          // role movement: ranged stops to shell, healer
          // keeps behind the front line, boss summons at
          // hp thresholds and charges when wounded
          if (m.kind === "ranged" && m.x < 450) {
            if (now - m.shotAt > 2600) {
              m.shotAt = now;
              s.shells.push({ x: m.x - 20, y: m.y, vx: -190, vy: (foxY - m.y) * 0.55 });
              beep(300, 0.08);
            }
          } else if (m.kind === "healer") {
            const frontX = Math.min(...s.enemies.filter((e) => e.hp > 0 && e !== m).map((e) => e.x), W);
            if (m.x > frontX + 90) m.x -= m.speed * slowed * dt;
            if (now - m.healAt > 1800) {
              m.healAt = now;
              for (const e of s.enemies)
                if (e.hp > 0 && e !== m && Math.hypot(e.x - m.x, e.y - m.y) < 150)
                  e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.08);
              if (!perf) s.pops.push({ x: m.x, y: m.y - 34, text: "回復", until: now + 700, color: "#f8bbd0" });
            }
          } else {
            const charge = m.kind === "boss" && m.hp < m.maxHp * 0.35 ? 1.9 : 1;
            m.x -= m.speed * slowed * wounded * charge * dt;
          }
          if (m.kind === "boss") {
            const stage = m.hp < m.maxHp * 0.35 ? 2 : m.hp < m.maxHp * 0.7 ? 1 : 0;
            if (stage > m.summoned) {
              m.summoned = stage;
              spawn("fast", m.x + 70, m.y - 90); spawn("normal", m.x + 70, m.y + 90);
              s.banner = stage === 2 ? "魔王が怒りで加速した" : "魔王が配下を呼んだ";
              s.bannerUntil = now + 2000;
            }
          }
          const weaveAmp = m.kind === "fast" ? 95 : m.kind === "child" ? 70 : m.kind === "boss" ? 16 : 40;
          const weave = Math.sin(s.elapsed * (m.kind === "fast" ? 3.4 : 2.2) + m.phase) * weaveAmp;
          const gatePull = m.x < 300 ? (foxY - m.y) * 0.5 : 0;
          m.vy = (weave + gatePull) * slowed;
          m.y += m.vy * dt;
          m.y = Math.max(36, Math.min(H - 36, m.y));
        }
        s.shots = s.shots.filter((shot) => {
          const near = s.enemies.filter((m) => m.hp > 0)
            .sort((a, b) => Math.hypot(a.x - shot.x, a.y - shot.y) - Math.hypot(b.x - shot.x, b.y - shot.y))[0];
          const alive = stepShot(shot, dt, near ? { x: near.x, y: near.y, vx: -near.speed, vy: near.vy } : null);
          if (!alive) return false;
          const hit = s.enemies.find((m) => m.hp > 0 && shotNear(shot, m.x, m.y, m.r + 2));
          if (hit) {
            hurt(hit, shot.dmg, shot.slow, now, true, false,
              shot.tap ? "tap" : "support");
            if (shot.splash > 0)
              for (const m of s.enemies)
                if (m !== hit && m.hp > 0 && Math.hypot(m.x - hit.x, m.y - hit.y) <= shot.splash * s.synergy.splashRangeMul)
                  hurt(m, shot.dmg * s.synergy.splashDmg, shot.slow, now, false, false, "splash");
            const pierced = (shot as Shot & { pierced?: number }).pierced ?? 0;
            if (pierced < (shot.pierceCap ?? s.pierce)) {
              (shot as Shot & { pierced?: number }).pierced = pierced + 1;
              shot.x += shot.vx * 0.06; shot.y += shot.vy * 0.06;
              return true;
            }
            return false;
          }
          return true;
        });
        s.shells = s.shells.filter((sh) => {
          sh.x += sh.vx * dt; sh.y += sh.vy * dt;
          if (sh.x < 78) {
            const { index } = defFrontOf(s.wave + 1);
            s.castle -= 6 * threat.off * (1 + index * 0.15);
            s.shakeUntil = now + 200;
            s.castleFlashUntil = now + 300;
            if (!perf) s.pops.push({ x: 90, y: sh.y, text: "星屑城に命中", until: now + 800, color: "#ef9a9a" });
            beep(160, 0.12);
            return false;
          }
          return sh.x > 0;
        });
        const reached = s.enemies.filter((m) => m.hp > 0 && m.x < 76);
        if (reached.length > 0) {
          for (const m of reached) {
            s.castle -= m.breach;
            if (!perf) s.pops.push({ x: 96, y: m.y, text: "突破された", until: now + 900, color: "#ef9a9a" });
          }
          s.shakeUntil = now + 260;
          s.castleFlashUntil = now + 400;
          beep(140, 0.14);
          s.enemies = s.enemies.filter((m) => !reached.includes(m));
        }
        s.enemies = s.enemies.filter((m) => m.hp > 0);
        s.bossAlive = s.enemies.some((m) => m.kind === "boss");
        if (s.castle <= 0) {
          finish(false);
          return;
        }
        if (s.queue.length === 0 && s.enemies.length === 0) {
          const waveNo = s.wave + 1;
          s.cleared = waveNo;
          const fought = s.kills - s.waveKills0 >= 3;
          if (fought)
            s.shardSum += 1 + Math.ceil(waveNo / 2) + (waveNo % 5 === 0 ? 6 : 0);
          if (repairHeal > 0)
            s.castle = Math.min(s.castleMax, s.castle + repairHeal);
          const bonus = (waveNo <= 5 ? 15 + waveNo * 3 : 30) * defScoreMul(waveNo);
          if (fought) s.score += bonus;
          s.choosing = true;
          setNextPreview(defWavePlan(waveNo + 1, s.learn).preview);
          const pool = DEF_BUILDS.filter((b) =>
            !(b.id === "power" && s.dmgMul >= 6) &&
            !(b.id === "repair" && s.castleMax >= castleMax0 + 300) &&
            !(b.id === "rate" && s.cdMul <= 0.36) &&
            !(b.id === "splash" && s.splashAdd >= 140) &&
            !(b.id === "slow" && s.slowAdd >= 3) &&
            !(b.id === "pierce" && s.pierce >= 3) &&
            !(b.id === "support" && s.supportMul >= 1.4));
          setChoices([...pool].sort(() => Math.random() - 0.5).slice(0, 3));
          beep(784, 0.12);
        }
      }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) drawDefense(ctx, now, dt);
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({
          score: Math.round(s.score), wave: s.wave + 1,
          front: defFrontOf(s.wave + 1).front.name,
          castle: Math.max(0, Math.round(s.castle)),
          castleMax: Math.round(s.castleMax), kills: s.kills,
          left: s.queue.length + s.enemies.length,
          shards: shardsHome(), cleared: s.cleared,
          chain: performance.now() < s.chainUntil ? s.chain : 0,
          tactic: s.tactic.name,
        });
      }
      raf = requestAnimationFrame(step);
    };

    const drawDefense = (ctx: CanvasRenderingContext2D, now: number, dt: number) => {
      const waveNo = s.wave + 1;
      const { front, index } = defFrontOf(waveNo);
      ctx.save();
      if (!perf && now < s.shakeUntil) ctx.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7);
      if (perf) {
        ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "#b0bec5";
        for (const laneY of [84, 168, 252, 336]) { ctx.beginPath(); ctx.moveTo(90, laneY); ctx.lineTo(W, laneY); ctx.stroke(); }
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, front.sky[0]);
        grad.addColorStop(0.62, front.sky[1]);
        grad.addColorStop(1, front.sky[2]);
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = front.ground;
        ctx.fillRect(0, H - 44, W, 44);
        if (!light) {
          // per-front terrain dressing, deterministic
          if (index === 0) {
            ctx.fillStyle = "rgba(255,248,225,0.85)";
            for (let i = 0; i < 46; i++) ctx.fillRect((i * 167) % W, (i * 89) % 150, 2, 2);
            ctx.strokeStyle = "rgba(255,255,255,0.10)";
            for (const laneY of [84, 168, 252, 336]) { ctx.beginPath(); ctx.moveTo(90, laneY); ctx.lineTo(W, laneY); ctx.stroke(); }
          } else if (front.name === "凍てつく峠") {
            ctx.fillStyle = "rgba(255,255,255,0.9)";
            for (let i = 0; i < 60; i++) {
              const sx = ((i * 131 + now / 28) % (W + 20)) - 10;
              ctx.fillRect(sx, (i * 67 + now / 16) % H, 3, 3);
            }
            ctx.fillStyle = "#1d4e5f";
            for (let i = 0; i < 7; i++) {
              const tx = 130 + i * 92;
              ctx.beginPath();
              ctx.moveTo(tx, H - 44); ctx.lineTo(tx + 16, H - 108); ctx.lineTo(tx + 32, H - 44);
              ctx.closePath(); ctx.fill();
            }
          } else if (front.name === "砂塵の平原") {
            ctx.fillStyle = "rgba(255,236,179,0.5)";
            for (let i = 0; i < 5; i++) {
              ctx.beginPath();
              ctx.ellipse(120 + i * 150, H - 40, 110, 22, 0, Math.PI, 0);
              ctx.fill();
            }
            ctx.strokeStyle = "rgba(255,248,225,0.45)";
            ctx.lineWidth = 2;
            for (let i = 0; i < 12; i++) {
              const dx = ((i * 173 + now / 6) % (W + 120)) - 60;
              const dy = 40 + (i * 53) % 300;
              ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + 44, dy - 6); ctx.stroke();
            }
            ctx.lineWidth = 1;
          } else if (front.name === "霧の湿地") {
            ctx.fillStyle = "rgba(220,235,225,0.16)";
            for (let i = 0; i < 4; i++) {
              const fy = 60 + i * 92;
              const off = Math.sin(now / 2400 + i * 1.7) * 46;
              ctx.beginPath();
              ctx.ellipse(W / 2 + off, fy, W * 0.55, 26, 0, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.strokeStyle = "#2e4a3f";
            ctx.lineWidth = 3;
            for (let i = 0; i < 16; i++) {
              const rx = 110 + i * 40;
              ctx.beginPath();
              ctx.moveTo(rx, H - 40);
              ctx.quadraticCurveTo(rx + 6, H - 76, rx + 12, H - 96 - (i % 3) * 12);
              ctx.stroke();
            }
            ctx.lineWidth = 1;
          } else {
            ctx.fillStyle = "#c62828";
            ctx.beginPath(); ctx.arc(W - 92, 66, 34, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "rgba(198,40,40,0.25)";
            ctx.beginPath(); ctx.arc(W - 92, 66, 52, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#0d0618";
            for (let i = 0; i < 6; i++) {
              const rx = 150 + i * 104;
              ctx.beginPath();
              ctx.moveTo(rx, H - 44); ctx.lineTo(rx + 18, H - 92 - (i % 2) * 26);
              ctx.lineTo(rx + 40, H - 44); ctx.closePath(); ctx.fill();
            }
          }
        }
      }
      // 星屑城
      const castleHurt = now < s.castleFlashUntil;
      ctx.fillStyle = perf ? "#90a4ae" : castleHurt ? "#ef9a9a" : "#8d9db6";
      ctx.fillRect(14, H / 2 - 96, 58, 192);
      ctx.fillRect(6, H / 2 - 120, 22, 60); ctx.fillRect(50, H / 2 - 120, 22, 60);
      ctx.fillStyle = "#c62828";
      for (const rx of [17, 61]) { ctx.beginPath(); ctx.moveTo(rx - 14, H / 2 - 120); ctx.lineTo(rx, H / 2 - 152); ctx.lineTo(rx + 14, H / 2 - 120); ctx.closePath(); ctx.fill(); }
      if (!perf) {
        // stone courses and battlements so the keep reads
        // as masonry, not a flat slab
        ctx.strokeStyle = "rgba(38,50,56,0.35)"; ctx.lineWidth = 1.5;
        for (let by = H / 2 - 78; by < H / 2 + 92; by += 17) {
          ctx.beginPath(); ctx.moveTo(14, by); ctx.lineTo(72, by); ctx.stroke();
        }
        for (let i = 0; i < 4; i++)
          ctx.fillRect(16 + i * 15, H / 2 - 108, 9, 12);
        ctx.lineWidth = 1;
        // gate arch with a star emblem over it
        ctx.fillStyle = "#263238";
        ctx.beginPath();
        ctx.moveTo(28, H / 2 + 96); ctx.lineTo(28, H / 2 + 52);
        ctx.quadraticCurveTo(43, H / 2 + 34, 58, H / 2 + 52);
        ctx.lineTo(58, H / 2 + 96); ctx.closePath(); ctx.fill();
        ctx.fillStyle = front.accent;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const rr = i % 2 === 0 ? 9 : 4;
          const px = 43 + Math.cos(a) * rr;
          const py = H / 2 + 24 + Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
        if (!light) {
          // torch flames either side of the gate
          for (const tx of [20, 66]) {
            const fl = Math.sin(now / 90 + tx) * 2.5;
            ctx.fillStyle = "#5d4037";
            ctx.fillRect(tx - 2, H / 2 + 58, 4, 16);
            ctx.fillStyle = "#ffb300";
            ctx.beginPath();
            ctx.ellipse(tx + fl * 0.4, H / 2 + 48, 5.5, 10 + fl, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#fff8e1";
            ctx.beginPath();
            ctx.ellipse(tx + fl * 0.4, H / 2 + 52, 2.6, 5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // lit windows, a waving banner, cracks as it weakens
        ctx.fillStyle = "#ffe082";
        for (const [wx, wy] of [[24, -64], [48, -64], [24, -30], [48, -30], [36, 6]] as const)
          ctx.fillRect(wx, H / 2 + wy, 9, 13);
        const waveFlag = Math.sin(now / 260) * 5;
        ctx.strokeStyle = "#eceff1"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(43, H / 2 - 96); ctx.lineTo(43, H / 2 - 138); ctx.stroke();
        ctx.lineWidth = 1;
        ctx.fillStyle = front.accent;
        ctx.beginPath();
        ctx.moveTo(43, H / 2 - 138);
        ctx.quadraticCurveTo(58, H / 2 - 134 + waveFlag, 72, H / 2 - 128 + waveFlag);
        ctx.quadraticCurveTo(58, H / 2 - 122 + waveFlag, 43, H / 2 - 118);
        ctx.closePath(); ctx.fill();
        if (s.castle / s.castleMax < 0.55) {
          ctx.strokeStyle = "rgba(38,50,56,0.8)"; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(20, H / 2 - 80); ctx.lineTo(30, H / 2 - 52); ctx.lineTo(24, H / 2 - 24);
          if (s.castle / s.castleMax < 0.3) {
            ctx.moveTo(62, H / 2 - 70); ctx.lineTo(52, H / 2 - 40); ctx.lineTo(60, H / 2 - 8);
          }
          ctx.stroke(); ctx.lineWidth = 1;
        }
      }
      ctx.fillStyle = "#37474f"; ctx.fillRect(28, H / 2 + 34, 30, 62);
      ctx.fillStyle = "#ffffff"; ctx.font = "900 19px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("星屑城", 43, H / 2 - 6);
      ctx.fillStyle = "#263238"; ctx.fillRect(8, H / 2 + 104, 72, 10);
      ctx.fillStyle = s.castle / s.castleMax > 0.35 ? "#66bb6a" : "#e53935";
      ctx.fillRect(8, H / 2 + 104, 72 * Math.max(0, s.castle / s.castleMax), 10);
      // low-castle warning vignette
      if (!perf && s.castle / s.castleMax <= 0.3 && s.castle > 0) {
        const pulse = 0.1 + 0.08 * Math.sin(now / 220);
        ctx.strokeStyle = `rgba(229,57,53,${pulse + 0.12})`;
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, W - 10, H - 10);
        ctx.lineWidth = 1;
      }
      const weapon = loadout.currentRef.current;
      if (weapon.kind === "melee")
        drawReach(ctx, foxX, foxY, 0, weapon.range + s.reachAdd, weapon.splash, now < s.swingUntil);
      // the fox on the gate
      ctx.fillStyle = "#e65100";
      for (const ear of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(foxX + ear * 13, foxY - 10);
        ctx.lineTo(foxX + ear * 18, foxY - 28);
        ctx.lineTo(foxX + ear * 4, foxY - 17);
        ctx.closePath(); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(foxX, foxY, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff3e0";
      ctx.beginPath(); ctx.ellipse(foxX + 6, foxY + 7, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.font = "900 16px sans-serif";
      ctx.fillText("狐", foxX - 3, foxY + 2);
      ctx.fillStyle = weapon.color;
      ctx.beginPath(); ctx.arc(foxX + 20, foxY + 10, 6, 0, Math.PI * 2); ctx.fill();
      for (const m of s.enemies) drawDefEnemy(ctx, m, now);
      drawShots(ctx, s.shots, perf);
      ctx.fillStyle = "#ff7043";
      for (const sh of s.shells) {
        ctx.beginPath(); ctx.arc(sh.x, sh.y, 7, 0, Math.PI * 2); ctx.fill();
        if (!light) {
          ctx.fillStyle = "rgba(255,112,67,0.35)";
          ctx.beginPath(); ctx.arc(sh.x + 12, sh.y, 5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ff7043";
        }
      }
      const boss = s.enemies.find((m) => m.kind === "boss");
      if (boss) {
        ctx.fillStyle = "rgba(13,18,38,0.78)";
        ctx.fillRect(150, 10, W - 300, 30);
        ctx.fillStyle = "#e53935";
        ctx.fillRect(154, 24, (W - 308) * Math.max(0, boss.hp / boss.maxHp), 11);
        ctx.fillStyle = "#ffcdd2"; ctx.font = "900 16px sans-serif";
        ctx.fillText(`魔王 ${Math.max(0, Math.ceil(boss.hp))}`, W / 2, 23);
      }
      if (!perf) {
        s.parts = s.parts.filter((p) => now < p.until);
        for (const p of s.parts) { p.x += p.vx * dt; p.y += p.vy * dt; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 5, 5); }
        s.rings = s.rings.filter((r) => now < r.until);
        for (const r of s.rings) {
          const t = 1 - (r.until - now) / 520;
          ctx.strokeStyle = `rgba(255,213,79,${0.85 * (1 - t)})`;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(r.x, r.y, 30 + t * 560, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 1;
        }
        s.pops = s.pops.filter((p) => now < p.until);
        ctx.font = "900 19px sans-serif";
        for (const p of s.pops) { ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y - (p.until - now) / 28); }
        if (now < s.bannerUntil) {
          // wave preview banner: tactic, pour and weakness
          // wrap to two lines so the threat stays readable
          const lines = s.banner.split("。").filter(Boolean)
            .map((t) => `${t}。`);
          const shown = lines.length <= 1 ? lines
            : [lines[0] as string, lines.slice(1).join("")];
          const bh = shown.length > 1 ? 74 : 52;
          ctx.fillStyle = "rgba(13,18,38,0.78)";
          ctx.fillRect(60, 40, W - 120, bh);
          ctx.strokeStyle = front.accent; ctx.lineWidth = 2;
          ctx.strokeRect(60, 40, W - 120, bh); ctx.lineWidth = 1;
          ctx.fillStyle = "#ffe082";
          shown.forEach((line, i) => {
            const size = line.length > 30 ? 17 : line.length > 22 ? 20 : 24;
            ctx.font = `900 ${size}px sans-serif`;
            ctx.fillText(line, W / 2, 40 + (i + 1) * (bh / (shown.length + 0.4)));
          });
        }
      }
      stageFinish(ctx, W, H, perf, light, front.accent, now);
      ctx.restore();
    };

    const drawDefEnemy = (ctx: CanvasRenderingContext2D, m: DefEnemy, now: number) => {
      const st = DEF_STATS[m.kind];
      const body = now < m.flashUntil ? "#ffffff"
        : now < m.slowUntil ? "#4fc3f7" : st.color;
      // marching bob (draw only; the hit circle is m.r)
      const bob = perf ? 0 : Math.sin(now / 170 + m.phase * 3) * 2.2;
      const cy = m.y + bob;
      if (!perf) {
        // soft contact under the body
        ctx.fillStyle = "rgba(4,8,20,0.30)";
        ctx.beginPath();
        ctx.ellipse(m.x, m.y + m.r * 0.95, m.r * 0.85, m.r * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!light && now >= m.flashUntil) {
        const glow = ctx.createRadialGradient(m.x, cy, m.r * 0.4, m.x, cy, m.r * 1.9);
        glow.addColorStop(0, `${st.color}55`);
        glow.addColorStop(1, `${st.color}00`);
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(m.x, cy, m.r * 1.9, 0, Math.PI * 2); ctx.fill();
      }
      // body with a top-lit gradient below きれいMAX's
      // neighbours: light keeps the flat fill, perf too
      if (!light && now >= m.flashUntil && now >= m.slowUntil) {
        const grad = ctx.createLinearGradient(m.x, cy - m.r, m.x, cy + m.r);
        grad.addColorStop(0, st.color);
        grad.addColorStop(1, "rgba(10,14,28,0.55)");
        ctx.fillStyle = grad;
      } else ctx.fillStyle = body;
      ctx.beginPath();
      if (m.kind === "tank") {
        // armoured hexagon
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const px = m.x + Math.cos(a) * m.r;
          const py = cy + Math.sin(a) * m.r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else if (m.kind === "boss") {
        ctx.rect(m.x - m.r, cy - m.r, m.r * 2, m.r * 2);
      } else if (m.kind === "fast" || m.kind === "child") {
        ctx.moveTo(m.x - m.r, cy);
        ctx.lineTo(m.x + m.r, cy - m.r * 0.85);
        ctx.lineTo(m.x + m.r * 0.55, cy);
        ctx.lineTo(m.x + m.r, cy + m.r * 0.85);
        ctx.closePath();
      } else if (m.kind === "healer" || m.kind === "ranged") {
        ctx.moveTo(m.x, cy - m.r); ctx.lineTo(m.x + m.r, cy);
        ctx.lineTo(m.x, cy + m.r); ctx.lineTo(m.x - m.r, cy);
        ctx.closePath();
      } else if (m.kind === "split") {
        ctx.arc(m.x - m.r * 0.38, cy, m.r * 0.72, 0, Math.PI * 2);
        ctx.moveTo(m.x + m.r * 0.38 + m.r * 0.72, cy);
        ctx.arc(m.x + m.r * 0.38, cy, m.r * 0.72, 0, Math.PI * 2);
      } else {
        ctx.arc(m.x, cy, m.r, 0, Math.PI * 2);
      }
      ctx.fill();
      if (!perf) {
        // kind tells at a glance, beyond the silhouette:
        // horns, ears, visors, hoods, robes, a glowing core
        const eye = (ex: number, ey: number, r: number) => {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#102027";
          ctx.beginPath(); ctx.arc(ex - r * 0.35, ey, r * 0.52, 0, Math.PI * 2); ctx.fill();
        };
        if (m.kind === "normal") {
          ctx.fillStyle = "#2e7d32";
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(m.x + dir * m.r * 0.55, cy - m.r * 0.72);
            ctx.lineTo(m.x + dir * m.r * 0.85, cy - m.r * 1.25);
            ctx.lineTo(m.x + dir * m.r * 0.2, cy - m.r * 0.88);
            ctx.closePath(); ctx.fill();
          }
          ctx.fillStyle = "rgba(255,248,225,0.75)";
          ctx.beginPath();
          ctx.ellipse(m.x, cy + m.r * 0.42, m.r * 0.5, m.r * 0.36, 0, 0, Math.PI * 2);
          ctx.fill();
          eye(m.x - 8, cy - 8, 4.6); eye(m.x + 8, cy - 8, 4.6);
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.moveTo(m.x - 5, cy + 3); ctx.lineTo(m.x - 1, cy + 3);
          ctx.lineTo(m.x - 3, cy + 9); ctx.closePath(); ctx.fill();
        } else if (m.kind === "tank") {
          ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 3;
          ctx.strokeRect(m.x - m.r * 0.62, cy - m.r * 0.62, m.r * 1.24, m.r * 1.24);
          ctx.lineWidth = 1;
          ctx.fillStyle = "#4527a0";
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(m.x + dir * m.r * 0.92, cy - m.r * 0.55, m.r * 0.34, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = "#12081f";
          ctx.fillRect(m.x - m.r * 0.5, cy - m.r * 0.34, m.r, m.r * 0.3);
          ctx.fillStyle = "#ff5252";
          ctx.fillRect(m.x - m.r * 0.42, cy - m.r * 0.26, m.r * 0.84, 4);
          ctx.fillStyle = "#d1c4e9";
          for (const [rx, ry] of [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]] as const) {
            ctx.beginPath(); ctx.arc(m.x + rx * m.r, cy + ry * m.r, 3.5, 0, Math.PI * 2); ctx.fill();
          }
        } else if (m.kind === "fast") {
          ctx.strokeStyle = "rgba(255,248,225,0.9)"; ctx.lineWidth = 3;
          for (const off of [-9, 0, 9]) {
            ctx.beginPath();
            ctx.moveTo(m.x + m.r + 4, cy + off);
            ctx.lineTo(m.x + m.r + 22, cy + off);
            ctx.stroke();
          }
          ctx.lineWidth = 1;
          ctx.fillStyle = "#f9a825";
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(m.x + m.r * 0.25, cy + dir * m.r * 0.5);
            ctx.lineTo(m.x + m.r * 0.75, cy + dir * m.r * 1.05);
            ctx.lineTo(m.x + m.r * 0.8, cy + dir * m.r * 0.35);
            ctx.closePath(); ctx.fill();
          }
          eye(m.x - m.r * 0.35, cy - 4, 4.2);
        } else if (m.kind === "ranged") {
          ctx.fillStyle = "#37474f";
          ctx.fillRect(m.x - m.r - 16, cy - 5, 22, 10);
          ctx.fillStyle = "#ffccbc";
          ctx.beginPath(); ctx.arc(m.x - m.r - 16, cy, 6, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#bf360c"; ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(m.x, cy - 2, m.r * 0.62, Math.PI * 0.95, Math.PI * 2.05);
          ctx.stroke(); ctx.lineWidth = 1;
          ctx.fillStyle = "#5d4037";
          ctx.fillRect(m.x + m.r * 0.55, cy - m.r * 0.7, 7, m.r * 1.1);
          eye(m.x - 6, cy - 5, 4);
        } else if (m.kind === "healer") {
          ctx.strokeStyle = "rgba(248,187,208,0.95)"; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(m.x, cy - m.r - 8, 13, 4.5, 0, 0, Math.PI * 2);
          ctx.stroke(); ctx.lineWidth = 1;
          ctx.fillStyle = "rgba(255,255,255,0.85)";
          ctx.beginPath();
          ctx.moveTo(m.x - m.r * 0.7, cy + m.r * 0.95);
          ctx.lineTo(m.x, cy + m.r * 0.1);
          ctx.lineTo(m.x + m.r * 0.7, cy + m.r * 0.95);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "#8d6e63"; ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(m.x + m.r * 0.85, cy + m.r * 0.9);
          ctx.lineTo(m.x + m.r * 0.85, cy - m.r * 0.9);
          ctx.stroke(); ctx.lineWidth = 1;
          ctx.fillStyle = "#f8bbd0";
          ctx.beginPath(); ctx.arc(m.x + m.r * 0.85, cy - m.r * 0.95, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(m.x - 3, cy - 11, 6, 22);
          ctx.fillRect(m.x - 11, cy - 3, 22, 6);
        } else if (m.kind === "boss") {
          ctx.fillStyle = "#4a0d0d";
          ctx.beginPath();
          ctx.moveTo(m.x + m.r, cy - m.r * 0.6);
          ctx.lineTo(m.x + m.r + 30, cy + m.r);
          ctx.lineTo(m.x + m.r * 0.4, cy + m.r);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#3e2723";
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(m.x + dir * m.r * 0.8, cy - m.r * 0.75);
            ctx.quadraticCurveTo(m.x + dir * m.r * 1.45, cy - m.r * 1.15,
              m.x + dir * m.r * 1.3, cy - m.r * 0.35);
            ctx.quadraticCurveTo(m.x + dir * m.r * 1.05, cy - m.r * 0.8,
              m.x + dir * m.r * 0.55, cy - m.r * 0.55);
            ctx.closePath(); ctx.fill();
          }
          ctx.fillStyle = "#ffd54f";
          ctx.beginPath();
          ctx.moveTo(m.x - 32, cy - m.r); ctx.lineTo(m.x - 16, cy - m.r - 26);
          ctx.lineTo(m.x, cy - m.r - 7); ctx.lineTo(m.x + 16, cy - m.r - 26);
          ctx.lineTo(m.x + 32, cy - m.r); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(255,205,210,0.5)"; ctx.lineWidth = 3;
          for (const off of [-0.45, 0, 0.45]) {
            ctx.beginPath();
            ctx.moveTo(m.x - m.r * 0.85, cy + off * m.r);
            ctx.lineTo(m.x + m.r * 0.85, cy + off * m.r);
            ctx.stroke();
          }
          ctx.lineWidth = 1;
          const pulse = 0.75 + 0.25 * Math.sin(now / 240);
          ctx.fillStyle = `rgba(255,213,79,${pulse})`;
          ctx.beginPath(); ctx.arc(m.x, cy + m.r * 0.28, 11, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffeb3b";
          for (const ex of [-17, 17]) {
            ctx.beginPath(); ctx.arc(m.x + ex, cy - 14, 6, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = "#102027";
          for (const ex of [-19, 15]) {
            ctx.beginPath(); ctx.arc(m.x + ex, cy - 14, 2.8, 0, Math.PI * 2); ctx.fill();
          }
        } else if (m.kind === "split") {
          eye(m.x - m.r * 0.38 - 5, cy - 6, 3.8);
          eye(m.x - m.r * 0.38 + 6, cy - 6, 3.8);
          eye(m.x + m.r * 0.38 - 5, cy - 6, 3.8);
          eye(m.x + m.r * 0.38 + 6, cy - 6, 3.8);
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          ctx.beginPath();
          ctx.ellipse(m.x - m.r * 0.55, cy - m.r * 0.4, 6, 3.5, -0.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (m.kind === "child") {
          eye(m.x - 4, cy - 3, 3.2);
          ctx.fillStyle = "rgba(255,255,255,0.55)";
          ctx.beginPath();
          ctx.ellipse(m.x - m.r * 0.3, cy - m.r * 0.45, 4.5, 2.6, -0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        if (now < m.slowUntil) {
          ctx.strokeStyle = "rgba(179,229,252,0.95)"; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(m.x, cy, m.r + 5, 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 1;
        }
      }
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${m.kind === "boss" ? 34 : 20}px sans-serif`;
      ctx.textAlign = "center";
      if (perf || (m.kind !== "healer" && m.kind !== "normal" && m.kind !== "split"))
        ctx.fillText(st.label, m.x, cy + 8);
      const barW = Math.max(40, m.r * 1.5);
      ctx.fillStyle = "#263238";
      ctx.fillRect(m.x - barW / 2, m.y - m.r - 15, barW, 7);
      ctx.fillStyle = m.hp / m.maxHp > 0.35 ? "#66bb6a" : "#e53935";
      ctx.fillRect(m.x - barW / 2, m.y - m.r - 15,
        barW * Math.max(0, m.hp / m.maxHp), 7);
    };

    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      if (bgmTimer !== undefined) window.clearInterval(bgmTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const swingRef = useRef<(w: WeaponPick, scale: number, now: number) => void>(() => undefined);
  const finishRef = useRef<(retreated: boolean) => void>(() => undefined);
  const tapAtRef = useRef(0);
  const pickBuild = (b: DefBuild) => {
    const s = stateRef.current;
    const synergyBefore = s.synergy.active
      .reduce((a, x) => a + x.level, 0);
    s.buildCounts[b.id] = (s.buildCounts[b.id] ?? 0) + 1;
    s.synergy = defSynergyMods(s.buildCounts);
    if (b.id === "power") s.dmgMul *= 1.25;
    else if (b.id === "rate") s.cdMul = Math.max(0.35, s.cdMul * 0.8);
    else if (b.id === "splash") s.splashAdd += 35;
    else if (b.id === "slow") s.slowAdd = Math.min(3, s.slowAdd + 0.6);
    else if (b.id === "pierce") s.pierce += 1;
    else if (b.id === "support") s.supportMul = Math.min(1.4, s.supportMul + 0.25);
    else if (b.id === "repair") { s.castleMax += 15; s.castle = Math.min(s.castleMax, s.castle + 30 * s.synergy.repairMul); }
    else if (b.id === "reach") { s.reachAdd += 45; s.meleeMul *= 1.15; }
    setBuilds((prev) => [...prev, b]);
    const synergyAfter = s.synergy.active
      .reduce((a, x) => a + x.level, 0);
    const synergyNote = synergyAfter > synergyBefore
      ? `${defSynergyForBuild(b.id)?.name ?? "相乗"}が発動！ ${defSynergyForBuild(b.id)?.text ?? ""}。`
      : "";
    // the enemy remembers the build: repeating it invites
    // counter kinds next wave, switching keeps them away
    s.learn.buildStreak = s.learn.lastBuild === b.id
      ? s.learn.buildStreak + 1 : 1;
    s.learn.lastBuild = b.id;
    s.waveKills0 = s.kills;
    s.wave += 1;
    const plan = defWavePlan(s.wave + 1, s.learn);
    s.queue = plan.queue;
    s.interval = plan.interval;
    s.tactic = plan.tactic;
    s.lanes = plan.lanes;
    s.learn.waveTaps = [0, 0, 0];
    s.recentTaps = [];
    s.banner = synergyNote + plan.preview;
    s.bannerUntil = performance.now() + 3600;
    s.lastTapAt = performance.now();
    s.choosing = false;
    setChoices(null);
  };
  const tapShoot = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || doneRef.current || stateRef.current.choosing) return;
    const now = performance.now();
    stateRef.current.lastTapAt = now;
    const weapon = loadout.currentRef.current;
    if (now - tapAtRef.current < weapon.cd * 900 * stateRef.current.cdMul) return;
    if (now - loadout.swapAtRef.current < 180) return;
    tapAtRef.current = now;
    const s = stateRef.current;
    const x = ((clientX - rect.left) / rect.width) * W;
    const y = ((clientY - rect.top) / rect.height) * H;
    // remember which lane the player is covering: the
    // next wave pours away from a one-lane defence, and
    // fresh spawns slip lanes inside this wave too
    const lane = y < H / 3 ? 0 : y < (H * 2) / 3 ? 1 : 2;
    s.learn.waveTaps[lane] = (s.learn.waveTaps[lane] as number) + 1;
    s.recentTaps = [...s.recentTaps.slice(-11), lane];
    if (weapon.kind === "melee") {
      swingRef.current(weapon, 1.4, now);
      s.enemies = s.enemies.filter((m) => m.hp > 0);
      return;
    }
    // tapping on or near an enemy aims at where it will be
    // when the shot arrives — weaving enemies otherwise
    // sidestep every honestly-aimed tap during the flight
    const marked = s.enemies.filter((m) => m.hp > 0)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    let aimX = x;
    let aimY = y;
    if (marked && Math.hypot(marked.x - x, marked.y - y) < 110) {
      const flight = Math.hypot(marked.x - 92, marked.y - H / 2) /
        Math.max(420, weapon.speed * 0.62);
      aimX = marked.x - marked.speed * flight * 0.85;
      aimY = marked.y + marked.vy * flight * 0.85;
    }
    const shots = makeShots(weapon, 92, H / 2, Math.atan2(aimY - H / 2, aimX - 92), 2.4 / weapon.pellets, power);
    for (const sh of shots) {
      sh.dmg *= s.dmgMul;
      sh.splash = Math.max(sh.splash, s.splashAdd);
      sh.tap = true;
      sh.pierceCap = s.pierce;
    }
    s.shots.push(...shots);
  };
  const toggleMusic = () => {
    const next = !musicOff;
    setMusicOff(next);
    musicOffRef.current = next;
    if (!next) startBgmRef.current();
  };
  return (
    <div className="mt-2">
      <Hud perf={perf}>
        <span>第{hud.wave}波 ・ {hud.front} ・ 敵の寄せ方「{hud.tactic}」</span>
        <span>得点 {hud.score}</span>
        <span>星屑城 {hud.castle}/{hud.castleMax}</span>
        <span>残り敵 {hud.left}</span>
        <span>撃破 {hud.kills}</span>
        {hud.chain >= 3 && <span>連鎖 {hud.chain}/10</span>}
        <span>持ち帰り予定 守護の星屑{hud.shards}個</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <div className="mt-1 flex flex-wrap items-center gap-1">
        {builds.length > 0 && (
          <span className="flex flex-wrap gap-1" role="status" aria-label="選んだ強化">
            {builds.slice(-8).map((b, i) => (
              <span key={i} className="rounded-full px-2.5 py-0.5 text-[0.8125rem] font-black text-white" style={{ background: b.color }}>
                {b.mark} {b.name}
              </span>
            ))}
            {builds.length > 8 && (
              <span className={`rounded-full px-2.5 py-0.5 text-[0.8125rem] font-black ${perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/15 text-white"}`}>
                強化 合計{builds.length}個
              </span>
            )}
          </span>
        )}
        <span className="ml-auto flex gap-1">
          {!perf && !muted && (
            <button
              type="button"
              aria-label={musicOff ? "防衛戦の音楽を出す" : "防衛戦の音楽を消す"}
              aria-pressed={!musicOff}
              className="rounded-full bg-[#37474f] px-3 py-1 text-[0.875rem] font-black text-white active:scale-[0.97]"
              onClick={toggleMusic}
            >
              音楽 {musicOff ? "消" : "出"}
            </button>
          )}
          <button
            type="button"
            aria-label={retreatArm
              ? "本当に撤退して精算する（守護の星屑は持ち帰れる）"
              : "撤退して精算する（もう一度押すと確定）"}
            className={`rounded-full px-3 py-1 text-[0.875rem] font-black text-white active:scale-[0.97] ${retreatArm ? "bg-[#c62828]" : "bg-[#6a1b9a]"}`}
            onClick={() => {
              if (retreatArm) finishRef.current(true);
              else {
                setRetreatArm(true);
                window.setTimeout(() => setRetreatArm(false), 3000);
              }
            }}
          >
            {retreatArm ? "本当に撤退する" : "撤退して精算"}
          </button>
        </span>
      </div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="mt-2 w-full touch-none rounded-2xl"
          role="img"
          aria-label="防衛戦の画面。星屑城を守る。タップした方向へ撃つ。近距離武器は黄色い範囲を薙ぐ。城の体力が0になると負け。波ごとに敵の寄せ方と弱点が変わり、同じ場所ばかり守ると敵は別の場所から寄せてくる"
          onPointerDown={(e) => tapShoot(e.clientX, e.clientY)}
        />
        {choices && (
          <div className={`absolute inset-0 mt-2 flex flex-col items-center justify-start gap-1 overflow-y-auto rounded-2xl p-2 ${perf ? "bg-white/95 text-[#102027]" : "bg-[#0d1226]/88 text-white"}`} role="dialog" aria-label={`第${hud.cleared}波を守り切った。強化を1つ選ぶ`}>
            <p className={`font-black leading-tight ${perf ? "text-[1.25rem]" : "text-[1.125rem]"}`}>
              第{hud.cleared}波を守り切った！ 強化を1つ選ぼう
            </p>
            {nextPreview && (
              <p className={`max-w-xl text-center font-bold leading-tight ${perf ? "text-[0.9375rem]" : "text-[0.875rem]"}`} role="status">
                {nextPreview}同じ強化を続けると、敵は対策の編成を用意してくる
              </p>
            )}
            {(() => {
              const counts: Record<string, number> = {};
              for (const x of builds) counts[x.id] = (counts[x.id] ?? 0) + 1;
              const active = defSynergyMods(counts).active;
              return active.length > 0 ? (
                <p className={`max-w-xl text-center font-black leading-tight ${perf ? "text-[0.875rem]" : "text-[0.8125rem]"}`} role="status">
                  発動中の相乗: {active.map((a) => `${a.synergy.name}${a.level > 1 ? ` ${a.level}段` : ""}`).join("・")}
                </p>
              ) : null;
            })()}
            <div className="grid w-full max-w-xl grid-cols-3 gap-2">
              {choices.map((b) => {
                const syn = defSynergyForBuild(b.id);
                const partnerId = syn
                  ? syn.pair[0] === b.id ? syn.pair[1] : syn.pair[0]
                  : "";
                const partner = DEF_BUILDS.find((x) => x.id === partnerId);
                const held = builds.filter((x) => x.id === partnerId).length;
                const mine = builds.filter((x) => x.id === b.id).length;
                const completes = syn !== null && held > mine && mine < 2;
                return (
                <button key={b.id} type="button" aria-label={`強化 ${b.name}（${b.desc}）を選んで次の波へ${syn && partner ? `。${partner.name}と組むと${syn.name}。${syn.text}${completes ? "。選ぶと相乗が発動する" : ""}` : ""}`}
                  className="rounded-2xl p-2 text-center font-black leading-tight text-white active:scale-[0.98]"
                  style={{ background: b.color, outline: completes ? "3px solid #ffd54f" : undefined }} onClick={() => pickBuild(b)}>
                  <span className="block text-[1.375rem] leading-none">{b.mark}</span>
                  <span className={`mt-0.5 block ${perf ? "text-[1rem]" : "text-[0.9375rem]"}`}>{b.name}</span>
                  <span className={`block font-bold leading-tight ${perf ? "text-[0.8125rem]" : "text-[0.75rem]"}`}>{b.desc}</span>
                  {syn && partner && (
                    <span className={`mt-0.5 block rounded-lg bg-black/25 px-1 py-0.5 font-black leading-tight ${perf ? "text-[0.7812rem]" : "text-[0.7188rem]"}`}>
                      {completes
                        ? `選ぶと${syn.name}が発動！`
                        : `${partner.mark}と組むと${syn.name}`}
                    </span>
                  )}
                </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <Msg perf={perf}>星屑城の体力が0になると負け。波ごとに敵の寄せ方と弱点が変わり、次の波は強化選択で予告される。同じ場所ばかり守ると敵は別の場所から寄せ、同じ強化を続けると敵は対策の編成を用意する。遠距離武器はタップ狙い撃ち（威力2.4倍）が本命、近距離武器は城門前を薙ぐのが役目。自動援護はタップで戦っている間だけ撃つ。強化は相方と組むと相乗が発動して組み合わせで伸びる。2.2秒の間に10体倒すと星屑の奔流が画面の敵全てを打つ</Msg>
    </div>
  );
}

export function DefenseGame(props: PveGameProps) {
  return (
    <PveGate
      game={props}
      title="星屑防衛戦"
      hpExp={0.45}
      header={<DefensePermanentPanel {...props} />}
    >
      {(loadout) => <DefenseInner {...props} loadout={loadout} />}
    </PveGate>
  );
}

// ---------- 星屑ボス討伐 (remade 2026-12-21) ----------
// Eight named bosses on a ladder (play.ts BOSS_OPPONENTS).
// Every attack is telegraphed with its name and a warning
// zone, then the boss hangs exposed: damage outside the
// opening is armored to 34%, into the core about 3.7-4.9x, so
// the loop is read -> dodge/guard -> counter. At 66% and
// 33% health the boss roars (invulnerable, harmless),
// gains a pattern and quickens. Score is an integer from
// whole counts (bossScore); the old fractional survival
// drip is gone, and never moving scores exactly 0.

type BossFightMode = "single" | "streak" | "shin";

function BossPermanentPanel(props: PveGameProps & {
  tier: number; setTier: (t: number) => void;
  mode: BossFightMode; setMode: (m: BossFightMode) => void;
}) {
  const { perf } = props;
  // local mirror so a purchase shows at once even while
  // the plaza session keeps the props it opened with
  const [spent, setSpent] = useState(0);
  const [bought, setBought] = useState<Record<string, number>>({});
  const shards = Math.max(0, (props.bossShards ?? 0) - spent);
  const levels = { ...(props.bossUpgrades ?? {}), ...bought };
  const best = props.bossBestTier ?? 0;
  const unlocked = Math.min(8, best + 1);
  const opp = BOSS_OPPONENTS[props.tier - 1] as BossDef;
  const rematchLv = props.bossTierWins?.[String(props.tier)] ?? 0;
  const patternNames = [...opp.patterns, opp.phase2, opp.phase3]
    .filter((p, i, a) => a.indexOf(p) === i)
    .map((p) => BOSS_PATTERN_NAME[p]).join("・");
  return (
    <div
      className={`mt-2 rounded-2xl p-2 ${perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/10 text-white"}`}
      role="group"
      aria-label="ボス討伐の相手選択と永続強化。討伐の星屑で買えて消えない"
    >
      <p className={`text-center font-black leading-tight ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
        ボスを選ぶ（勝つと次のボスと舞台が開く）
        <span className="tabular-nums"> ・ 討伐の星屑 {shards}個</span>
        {best > 0 && (
          <span className="tabular-nums">
            {" "}・ 最高到達 {BOSS_OPPONENTS[best - 1]?.name}討伐
          </span>
        )}
        {(props.bossBestWinSec ?? 0) > 0 && (
          <span className="tabular-nums">
            {" "}・ 最速勝利 {Math.round(props.bossBestWinSec as number)}秒
          </span>
        )}
        {(props.bossStreakBest ?? 0) > 0 && (
          <span className="tabular-nums">
            {" "}・ 連戦最高{props.bossStreakBest}連勝
          </span>
        )}
        {(props.bossShinBestTier ?? 0) > 0 && (
          <span>
            {" "}・ 真剣勝負の最高討伐{" "}
            {BOSS_OPPONENTS[(props.bossShinBestTier as number) - 1]?.name}
          </span>
        )}
      </p>
      <div className="mt-1 grid grid-cols-4 gap-1.5" role="group" aria-label="ボスの一覧">
        {BOSS_OPPONENTS.map((o) => {
          const locked = o.tier > unlocked;
          const wins = props.bossTierWins?.[String(o.tier)] ?? 0;
          return (
            <button
              key={o.tier}
              type="button"
              disabled={locked}
              aria-pressed={o.tier === props.tier}
              aria-label={locked
                ? `${o.title} ${o.name}はまだ開いていない。前のボスに勝つと開く`
                : `${o.title} ${o.name}と戦う。舞台は${o.stage}${wins > 0 ? `。再戦学習の段階${wins}` : ""}`}
              className={`rounded-xl px-1 py-1.5 font-black leading-tight ${
                o.tier === props.tier
                  ? "bg-[#f9a825] text-[#263238]"
                  : locked
                    ? perf ? "bg-[#cfd8dc] text-[#78909c]" : "bg-white/5 text-white/40"
                    : perf ? "bg-white text-[#102027]" : "bg-white/12 text-white"
              } ${perf ? "text-[1rem]" : "text-[0.9062rem]"}`}
              onClick={() => props.setTier(o.tier)}
            >
              <span className="block text-[0.6875rem] font-black opacity-80">{o.tier}人目{o.tier < 8 ? " →" : ""}</span>
              {locked ? "？？？" : o.name}
              <span className="block text-[0.7188rem] font-bold opacity-85">
                {locked ? "未解放" : wins > 0 ? `再戦の段階${wins}` : o.title}
              </span>
            </button>
          );
        })}
      </div>
      <p className={`mt-1 text-center font-bold leading-tight ${perf ? "text-[0.9375rem]" : "text-[0.8438rem]"}`} role="status">
        {opp.title} {opp.name} ・ 舞台 {opp.stage} ・ 技 {patternNames}
        {rematchLv > 0 ? ` ・ 再戦学習の段階${rematchLv}（体と一撃が重く、予告と隙が短い）` : ""}
        <span className="block opacity-85">{opp.trait}</span>
        <span className="block opacity-85">
          予告を見て回避かガード、隙に核を撃ち込む反撃が一番重い。隙の外は装甲で威力が落ちる
        </span>
        <span className="block opacity-85">
          弱点技は{BOSS_PATTERN_NAME[opp.weak]}。{opp.weakText}。
          体力が減って怒ると{BOSS_PATTERN_NAME[opp.combo[0]]}から
          {BOSS_PATTERN_NAME[opp.combo[1]]}へ続く連撃も混ざり、よけ切ったあとの反撃も重い
        </span>
      </p>
      <div className="mt-1.5 grid grid-cols-3 gap-1.5" role="group" aria-label="戦い方を選ぶ">
        {([
          ["single", "一騎打ち", "選んだボスと1戦"],
          ["streak", "連戦挑戦", "体力を引き継いで8体目まで"],
          ["shin", "真剣勝負", "一度勝ったボスに再戦学習+1段階"],
        ] as const).map(([m, label, sub]) => (
          <button
            key={m}
            type="button"
            aria-pressed={props.mode === m}
            aria-label={`${label}。${sub}`}
            className={`rounded-xl px-1 py-1.5 font-black leading-tight ${
              props.mode === m
                ? "bg-[#c62828] text-white"
                : perf ? "bg-white text-[#102027]" : "bg-white/12 text-white"
            } ${perf ? "text-[1rem]" : "text-[0.9062rem]"}`}
            onClick={() => props.setMode(m)}
          >
            {label}
            <span className="block text-[0.7188rem] font-bold opacity-85">{sub}</span>
          </button>
        ))}
      </div>
      <p className={`mt-1 text-center font-bold leading-tight ${perf ? "text-[0.9375rem]" : "text-[0.8438rem]"}`} role="status">
        {props.mode === "streak"
          ? `${opp.name}から上のボスへ進む。勝つたびに体力が3割戻り、切り上げるか続けるか選べる。負けると終わりで、得点は勝った戦いの平均に連勝の上乗せ。討伐の星屑は連勝の分だけ余分に持ち帰る`
          : props.mode === "shin"
            ? props.tier <= best
              ? `真剣勝負は${opp.name}が再戦学習を1段階多く積んだ状態で挑んでくる。討伐の星屑は1.5倍持ち帰れる`
              : `真剣勝負は一度勝ったボスだけに挑める。${opp.name}にはまだ勝っていないため一騎打ちになる`
            : "一騎打ちは選んだボスとの1戦。勝つと次のボスと舞台が開く"}
      </p>
      <p className={`mt-0.5 text-center font-bold leading-tight opacity-85 ${perf ? "text-[0.875rem]" : "text-[0.7812rem]"}`}>
        得点は永続強化と道具の分だけ割り引いて換算する。強化は勝ちやすさと討伐の星屑に効く
      </p>
      <div className="mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {BOSS_UPGRADES.map((def) => {
          const lv = levels[def.id] ?? 0;
          const cost = bossUpgradeCost(def, lv);
          const afford = shards >= cost;
          return (
            <div key={def.id} className={`flex items-center gap-1.5 rounded-xl px-2 py-1 ${perf ? "bg-white" : "bg-white/10"}`}>
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[1rem] font-black text-white"
                style={{ background: def.color }}
                aria-hidden="true"
              >
                {def.mark}
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className={`block truncate font-black ${perf ? "text-[0.9375rem]" : "text-[0.875rem]"}`}>
                  {def.name} 段階{lv}
                </span>
                <span className={`block font-bold leading-tight ${perf ? "text-[0.7812rem]" : "text-[0.7188rem]"} opacity-85`}>
                  {bossUpgradeText(def.id, lv)}
                  {" → "}
                  {bossUpgradeText(def.id, lv + 1)}
                </span>
              </span>
              <button
                type="button"
                disabled={!afford}
                aria-label={`${def.name}を討伐の星屑${cost}個で強化する（いま段階${lv}、${bossUpgradeText(def.id, lv + 1)}になる）${afford ? "" : "。討伐の星屑が足りない"}`}
                className={`shrink-0 rounded-full px-2.5 py-1.5 font-black tabular-nums ${afford ? "text-white active:scale-[0.97]" : perf ? "bg-[#cfd8dc] text-[#607d8b]" : "bg-white/10 text-white/45"} ${perf ? "text-[0.9375rem]" : "text-[0.875rem]"}`}
                style={afford ? { background: def.color } : undefined}
                onClick={() => {
                  if (props.onBuyBossUpgrade?.(def.id)) {
                    setSpent((v) => v + cost);
                    setBought((v) => ({ ...v, [def.id]: lv + 1 }));
                  }
                }}
              >
                {cost}個
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface BossBullet { x: number; y: number; vx: number; vy: number; r: number }
interface BossRing { x: number; dir: number; hitDone: boolean }
interface BossPart {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; color: string; size: number;
}
interface BossPopup {
  x: number; y: number; text: string; color: string; size: number; life: number;
}
type BossMode = "intro" | "idle" | "telegraph" | "attack" | "recover" | "roar" | "done";

function BossInner(props: PveGameProps & {
  loadout: Loadout; tier: number; fightMode: BossFightMode;
}) {
  const { perf, light, power, fee, loadout, fightMode } = props;
  const muted = props.muted ?? false;
  const [boutTier, setBoutTier] = useState(props.tier);
  const [between, setBetween] = useState(false);
  const oppNow = BOSS_OPPONENTS[boutTier - 1] as BossDef;
  const opp = BOSS_OPPONENTS[props.tier - 1] as BossDef;
  const up = props.bossUpgrades ?? {};
  const threat = loadout.threat;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [msg, setMsg] = useState(`${opp.stage}。${opp.title} ${opp.name}が現れた`);
  const [musicOff, setMusicOff] = useState(false);
  const [retreatArm, setRetreatArm] = useState(false);
  const musicOffRef = useRef(false);
  const myMax0 = 100 + power * 6 + bossBodyBonus(up["body"] ?? 0);
  const [hud, setHud] = useState({
    time: BOSS_TIME_SEC, bossPct: 100, myHp: myMax0, myMax: myMax0,
    score: 0, phase: 1, counters: 0, shards: 0,
  });
  const doneRef = useRef(false);
  const actRef = useRef<(a: string) => void>(() => undefined);
  const sRef = useRef({
    mode: "intro" as BossMode, modeT: 0, elapsed: 0,
    x: W / 2, prevX: W / 2, playerVx: 0, faceDir: 1,
    bossX: W / 2, bossY: 118, bossVx: 0,
    bossHp: 1, bossMax: 1, myHp: myMax0, myMax: myMax0,
    shots: [] as Shot[], bullets: [] as BossBullet[],
    rings: [] as BossRing[], parts: [] as BossPart[],
    popups: [] as BossPopup[],
    keys: new Set<string>(), guarding: false,
    moved: false, lastInputAt: 0, idleSince: 0,
    pattern: "fan" as BossPattern, phase: 1, phaseBreaks: 0,
    counters: 0, recoverHit: false, dealt: 0,
    comboStage: 0, recoverMul: 1, weakOpening: false, comboOpening: false, teleNow: 0.6,
    volleys: [] as { at: number; kind: BossPattern }[],
    zoneX: W / 2, rainXs: [] as number[], chargeDir: 1,
    dodgeUntil: 0, dodgeCdUntil: 0, dodgeDir: 1,
    invulnUntil: 0, hurtAt: -9999, leapAt: -9999, slowUntil: 0,
    banner: "", bannerUntil: 0, shakeUntil: 0, flashUntil: 0,
    // run totals across fights （連戦挑戦）
    tier: props.tier, between: false, boutEnding: false,
    wins: 0, wonScores: [] as number[], beatenTiers: [] as number[],
    totalShards: 0, totalCounters: 0, fastestWinSec: 0,
    stars: Array.from({ length: 70 }, (_, i) => ({
      x: (i * 137.5) % W, y: (i * 89.3) % 300, r: 1 + (i % 3) * 0.7,
    })),
  });

  useEffect(() => {
    const s = sRef.current;
    let opp = BOSS_OPPONENTS[props.tier - 1] as BossDef;
    let rematchLv = 0;
    let teleSec = 0.6;
    let recoverSec = 2;
    let hitDmg = 10;
    const fangMul = bossFangMul(up["fang"] ?? 0);
    const footMul = bossFootMul(up["foot"] ?? 0);
    const dodgeSec = bossDodgeSec(up["foot"] ?? 0);
    const chipMul = bossGuardChipMul(up["guard"] ?? 0);
    const harvestMul = bossHarvestMul(up["harvest"] ?? 0);
    s.myMax = myMax0;
    s.myHp = myMax0;
    // One fight's setup; 連戦挑戦 calls it again for the
    // next boss with the fox's health carried over.
    const setupBout = (tier: number, heal: boolean) => {
      s.tier = tier;
      opp = BOSS_OPPONENTS[tier - 1] as BossDef;
      rematchLv = (props.bossTierWins?.[String(tier)] ?? 0) +
        (fightMode === "shin" ? BOSS_SHIN_REMATCH_BONUS : 0);
      const scale = bossRematchScale(rematchLv);
      s.bossMax = opp.hpSec * 25 * threat.hp * scale;
      s.bossHp = s.bossMax;
      teleSec = bossTelegraphSec(opp.telegraphSec, rematchLv);
      recoverSec = bossRecoverSec(
        opp.recoverSec, bossCoreBonusSec(up["core"] ?? 0), rematchLv);
      hitDmg = Math.min(
        opp.dmg * bossRematchDmgScale(rematchLv), s.myMax * 0.16);
      if (heal)
        s.myHp = Math.min(s.myMax, s.myHp + s.myMax * BOSS_STREAK_HEAL);
      s.mode = "intro";
      s.modeT = 0;
      s.elapsed = 0;
      s.phase = 1;
      s.phaseBreaks = 0;
      s.counters = 0;
      s.dealt = 0;
      s.recoverHit = false;
      s.comboStage = 0;
      s.recoverMul = 1;
      s.weakOpening = false;
      s.comboOpening = false;
      s.bossX = W / 2;
      s.bossY = 118;
      s.bossVx = 0;
      s.shots = [];
      s.bullets = [];
      s.rings = [];
      s.volleys = [];
      s.guarding = false;
      s.moved = false;
      s.between = false;
      s.boutEnding = false;
      s.lastInputAt = performance.now();
      s.idleSince = performance.now();
      setBoutTier(tier);
      setBetween(false);
      setMsg(`${opp.stage}。${opp.title} ${opp.name}が現れた` +
        (fightMode === "shin" ? "。真剣勝負" : ""));
    };
    setupBout(props.tier, false);
    let raf = 0;
    let last = performance.now();
    let lastShot = 0;
    let lastHud = 0;
    // generated sound: BGM plucks + drum, pattern cues,
    // counter chime. パフォーマンス and mute stay silent;
    // 軽量 keeps a sparse line.
    let audio: AudioContext | null = null;
    const ensureAudio = (): AudioContext | null => {
      if (perf || muted) return null;
      try {
        audio ??= new AudioContext();
        if (audio.state === "suspended") void audio.resume();
        return audio;
      } catch { return null; }
    };
    const tone = (freq: number, dur: number, gain: number,
      type: OscillatorType = "triangle", slideTo = 0) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, ctx.currentTime);
        if (slideTo > 0)
          o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
        g.gain.setValueAtTime(gain, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        o.connect(g).connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + dur + 0.02);
      } catch { /* sound is decoration */ }
    };
    let bgmTimer: number | undefined;
    const startBgm = () => {
      if (bgmTimer !== undefined || perf || muted) return;
      const ctx = ensureAudio();
      if (!ctx) return;
      let stepIdx = 0;
      let nextAt = ctx.currentTime + 0.08;
      const pluck = [220, 0, 261.6, 0, 329.6, 0, 261.6, 246.9,
        220, 0, 196, 0, 220, 0, 164.8, 0];
      const note = (freq: number, at: number, dur: number, gain: number,
        type: OscillatorType) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(gain, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + dur);
        o.connect(g).connect(ctx.destination);
        o.start(at); o.stop(at + dur + 0.02);
      };
      const tick = () => {
        if (doneRef.current) return;
        const stepDur = 60 / (104 + s.phase * 12) / 2;
        while (nextAt < ctx.currentTime + 0.4) {
          if (!musicOffRef.current && s.mode !== "done") {
            const i = stepIdx % 16;
            const p = pluck[i] as number;
            if (p > 0 && (!light || i % 4 === 0))
              note(p, nextAt, stepDur * 1.7, 0.04, "triangle");
            if (i % 8 === 0) note(55, nextAt, 0.2, 0.13, "sine");
            if (i % 8 === 4 && !light) note(82.4, nextAt, 0.12, 0.07, "sine");
            if (s.phase >= 3 && i % 4 === 2 && !light)
              note(440, nextAt, 0.08, 0.025, "square");
          }
          stepIdx += 1;
          nextAt += stepDur;
        }
      };
      bgmTimer = window.setInterval(tick, 160);
      tick();
    };
    startBgm();
    const burst = (x: number, y: number, color: string, n: number, spd: number) => {
      if (light || perf) return;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = spd * (0.3 + Math.random() * 0.7);
        s.parts.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
          life: 0, max: 0.4 + Math.random() * 0.4, color,
          size: 2 + Math.random() * 3.5,
        });
      }
    };
    const popup = (x: number, y: number, text: string, color: string, size = 30) => {
      s.popups.push({ x, y, text, color, size, life: 0 });
    };
    const upgradeLvTotal = Object.values(up)
      .reduce((a, v) => a + Math.max(0, v ?? 0), 0);
    // score measures the play, not the build: permanent
    // upgrades and gear divide it back down (play.ts)
    const scoreNow = (win: boolean) => bossConvertScore(bossScore(
      opp.tier, win, s.bossMax > 0 ? s.dealt / s.bossMax : 0,
      s.counters, s.phaseBreaks,
      Math.max(0, BOSS_TIME_SEC - s.elapsed), s.moved),
      upgradeLvTotal, power);
    const shardsNow = (win: boolean) => Math.floor(
      bossShardGain(opp.tier, win, s.counters, s.phaseBreaks, s.moved) *
      harvestMul);
    const shardsEstimate = () => {
      const cur = s.between || doneRef.current
        ? 0 : shardsNow(s.bossHp <= 0);
      const total = s.totalShards + cur +
        (fightMode === "streak" ? bossStreakBonusShards(s.wins) : 0);
      return fightMode === "shin"
        ? Math.floor(total * BOSS_SHIN_SHARD_MUL) : total;
    };
    const finishRun = (
      score: number, shards: number, note: string, win: boolean,
    ) => {
      if (doneRef.current) return;
      doneRef.current = true;
      s.mode = "done";
      s.between = false;
      setBetween(false);
      const highest = s.beatenTiers.length > 0
        ? Math.max(...s.beatenTiers) : 0;
      props.onBossRun?.(shards, highest, s.fastestWinSec, {
        beatenTiers: [...s.beatenTiers],
        streakWins: fightMode === "streak" ? s.wins : 0,
        shinTier: fightMode === "shin" && win ? opp.tier : 0,
      });
      props.onFinish(score, Math.min(1, score / 1500), note);
    };
    // One fight ends: fold it into the run totals, then
    // either settle, offer the 連戦 choice, or finish.
    const endBout = (win: boolean, how: string) => {
      if (doneRef.current || s.boutEnding) return;
      s.boutEnding = true;
      const score = scoreNow(win);
      const shards = shardsNow(win);
      s.totalShards += shards;
      s.totalCounters += s.counters;
      if (win) {
        s.wins += 1;
        s.wonScores.push(score);
        s.beatenTiers.push(opp.tier);
        const winSec = Math.max(1, s.elapsed);
        if (s.fastestWinSec <= 0 || winSec < s.fastestWinSec)
          s.fastestWinSec = winSec;
      }
      if (fightMode === "streak") {
        const totalShards =
          s.totalShards + bossStreakBonusShards(s.wins);
        if (win && opp.tier < 8) {
          s.between = true;
          setBetween(true);
          const next = BOSS_OPPONENTS[opp.tier] as BossDef;
          setMsg(`${opp.name}を討伐。${s.wins}連勝。次は${next.title} ${next.name}` +
            `（${next.stage}）。体力が3割戻る。続けるか切り上げるか選ぼう`);
          tone(659, 0.3, 0.09); tone(880, 0.4, 0.09);
          return;
        }
        const finalScore = bossStreakScore(
          s.wonScores, win ? null : score);
        const note = win
          ? `星屑ボス討伐 連戦挑戦 ${s.wins}連勝で完走` +
            `（反撃${s.totalCounters}回・討伐の星屑+${totalShards}個） ${finalScore}点`
          : `星屑ボス討伐 連戦挑戦 ${s.wins}連勝で${opp.title} ${opp.name}に${how}` +
            `（反撃${s.totalCounters}回・討伐の星屑+${totalShards}個） ${finalScore}点`;
        finishRun(finalScore, totalShards, note, win);
        return;
      }
      const finalScore = fightMode === "shin"
        ? Math.round(score / BOSS_SHIN_SCORE_DIV) : score;
      const finalShards = fightMode === "shin"
        ? Math.floor(s.totalShards * BOSS_SHIN_SHARD_MUL)
        : s.totalShards;
      const label = win ? "討伐成功！" : "討伐失敗…";
      finishRun(finalScore, finalShards,
        `星屑ボス討伐 ${fightMode === "shin" ? "真剣勝負 " : ""}` +
        `${opp.name} ${label} ${how}` +
        `（反撃${s.counters}回・討伐の星屑+${finalShards}個） ${finalScore}点`,
        win);
    };
    const cashOut = () => {
      if (doneRef.current || !s.between) return;
      const totalShards =
        s.totalShards + bossStreakBonusShards(s.wins);
      const finalScore = bossStreakScore(s.wonScores, null);
      finishRun(finalScore, totalShards,
        `星屑ボス討伐 連戦挑戦 ${s.wins}連勝で切り上げ` +
        `（反撃${s.totalCounters}回・討伐の星屑+${totalShards}個） ${finalScore}点`,
        true);
    };
    const patternsNow = (): BossPattern[] => {
      const list = [...opp.patterns];
      if (s.phase >= 2) list.push(opp.phase2);
      if (s.phase >= 3) list.push(opp.phase3);
      return list;
    };
    const setBanner = (text: string, sec = 1.6) => {
      s.banner = text;
      s.bannerUntil = performance.now() + sec * 1000;
    };
    const startTelegraph = (forced?: BossPattern, combo = false) => {
      const list = patternsNow();
      s.pattern = forced ??
        list[Math.floor(Math.random() * list.length)] as BossPattern;
      s.mode = "telegraph";
      s.modeT = 0;
      // rage quickens the telegraph; a chained technique
      // comes with a much shorter warning
      s.teleNow = teleSec * (combo ? BOSS_COMBO_TELE_MUL
        : s.phase >= 3 ? 0.9 : s.phase === 2 ? 0.96 : 1);
      s.zoneX = s.x;
      s.rainXs = Array.from({ length: 4 + s.phase }, (_, i) =>
        70 + ((s.x + i * 137 + Math.random() * 60) % (W - 140)));
      s.chargeDir = s.x >= s.bossX ? 1 : -1;
      tone(196, 0.18, 0.08, "square", 147);
      setMsg(combo
        ? `連撃！ ${BOSS_PATTERN_NAME[s.pattern]}の予告が短い。回避かガード`
        : s.pattern === opp.weak
          ? `${BOSS_PATTERN_NAME[s.pattern]}の予告！ 弱点技。よけ切れば隙が長い`
          : `${BOSS_PATTERN_NAME[s.pattern]}の予告！ 回避かガードの用意`);
    };
    const fireVolley = (kind: BossPattern, now: number) => {
      const bx = s.bossX;
      const by = s.bossY + 30;
      const spd = 185 + s.phase * 22 + rematchLv * 4;
      if (kind === "fan") {
        const n = 6 + s.phase * 2;
        for (let i = 0; i < n; i++) {
          const a = Math.PI / 2 + (i - (n - 1) / 2) * 0.21;
          s.bullets.push({
            x: bx, y: by, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 8,
          });
        }
        tone(330, 0.14, 0.06, "sawtooth", 220);
      } else if (kind === "aim") {
        const tx = s.x + s.playerVx * 0.4;
        const dx = tx - bx;
        const dy = H - 48 - by;
        const len = Math.hypot(dx, dy) || 1;
        s.bullets.push({
          x: bx, y: by,
          vx: (dx / len) * spd * 1.35, vy: (dy / len) * spd * 1.35, r: 8,
        });
        tone(880, 0.1, 0.05, "square", 660);
      } else if (kind === "rain") {
        for (const rx of s.rainXs)
          s.bullets.push({ x: rx, y: -16, vx: 0, vy: 300 + s.phase * 30, r: 9 });
        tone(523, 0.16, 0.06, "triangle", 784);
      } else if (kind === "wave") {
        s.rings.push({ x: bx, dir: -1, hitDone: false });
        s.rings.push({ x: bx, dir: 1, hitDone: false });
        tone(98, 0.3, 0.12, "sine", 55);
        s.shakeUntil = now + 180;
      } else if (kind === "beam") {
        tone(1175, 0.32, 0.07, "sawtooth", 587);
        s.shakeUntil = now + 140;
      } else if (kind === "charge") {
        tone(147, 0.3, 0.1, "sawtooth", 294);
      }
    };
    const startAttack = (now: number) => {
      s.mode = "attack";
      s.modeT = 0;
      s.recoverHit = false;
      fireVolley(s.pattern, now);
      if (s.pattern === "aim") {
        s.volleys.push({ at: 0.18, kind: "aim" });
        s.volleys.push({ at: 0.36, kind: "aim" });
        if (s.phase >= 3) s.volleys.push({ at: 0.54, kind: "aim" });
      } else if (s.pattern === "fan" && s.phase >= 2) {
        s.volleys.push({ at: 0.32, kind: "fan" });
      } else if (s.pattern === "rain" && s.phase >= 3) {
        s.volleys.push({ at: 0.42, kind: "rain" });
      } else if (s.pattern === "wave" && s.phase >= 3) {
        s.volleys.push({ at: 0.46, kind: "wave" });
      }
      setMsg(`${BOSS_PATTERN_NAME[s.pattern]}！ よけ切れば隙が来る`);
    };
    const hurtFox = (now: number) => {
      if (now < s.invulnUntil || now < s.dodgeUntil) return;
      const dmg = hitDmg * (s.guarding ? chipMul : 1);
      s.myHp -= dmg;
      s.invulnUntil = now + 650;
      s.hurtAt = now;
      s.flashUntil = now + 120;
      burst(s.x, H - 60, "#ef5350", 10, 160);
      popup(s.x, H - 110, s.guarding ? "ガード" : "被弾",
        s.guarding ? "#80deea" : "#ef9a9a", 26);
      tone(s.guarding ? 740 : 150, 0.16, 0.11, "sine", s.guarding ? 520 : 60);
      if (s.myHp <= 0) {
        s.myHp = 0;
        endBout(false, "倒れた");
      }
    };
    const hurtBoss = (rawDmg: number, slow: number, now: number): boolean => {
      if (s.mode === "roar" || s.mode === "intro" || s.mode === "done")
        return false;
      const mul = s.mode === "recover"
        ? (s.weakOpening ? BOSS_WEAK_COUNTER_MUL : BOSS_PLAIN_COUNTER_MUL) *
          (s.comboOpening ? BOSS_COMBO_COUNTER_MUL : 1)
        : BOSS_ARMOR_MUL;
      const dmg = rawDmg * fangMul * mul;
      s.bossHp -= dmg;
      s.dealt += dmg;
      if (s.mode === "recover" && !s.recoverHit) {
        s.recoverHit = true;
        s.counters += 1;
        // the counter moment: big lettering, a burst, a
        // shake and a rising chord, bigger into a weak
        // opening (burst/shake/sound already obey the
        // light and performance settings)
        popup(s.bossX, s.bossY - 92,
          s.weakOpening ? "弱点反撃！！" : s.comboOpening ? "連撃反撃！！" : "反撃！",
          "#ffd54f", s.weakOpening || s.comboOpening ? 56 : 44);
        burst(s.bossX, s.bossY + 10, "#ffd54f",
          s.weakOpening ? 34 : 20, 300);
        burst(s.bossX, s.bossY + 10, opp.accent, 14, 220);
        s.shakeUntil = now + (s.weakOpening ? 260 : 170);
        tone(1046, 0.14, 0.08);
        tone(1318, 0.16, 0.08);
        tone(1760, 0.22, 0.07);
        if (s.weakOpening) tone(2217, 0.3, 0.07);
      }
      if (slow > 0 && s.mode === "recover")
        s.slowUntil = Math.max(s.slowUntil, now + slow * 400);
      burst(s.bossX + (Math.random() - 0.5) * 70, s.bossY + 20,
        s.mode === "recover" ? "#ffd54f" : "#b0bec5",
        s.mode === "recover" ? 7 : 3, 140);
      const frac = s.bossHp / s.bossMax;
      const nextPhase = frac <= 0.33 ? 3 : frac <= 0.66 ? 2 : 1;
      if (s.bossHp <= 0) {
        burst(s.bossX, s.bossY, opp.accent, 46, 320);
        endBout(true, "核を砕いた");
        return true;
      }
      if (nextPhase > s.phase) {
        s.phase = nextPhase;
        s.phaseBreaks += 1;
        s.mode = "roar";
        s.modeT = 0;
        s.bullets = [];
        s.rings = [];
        s.volleys = [];
        setBanner(nextPhase === 2
          ? "怒り出した！ 技が増えて連撃も来る"
          : "最後の力！ 速くなって連撃が増える", 1.5);
        setMsg("咆哮の間は無敵。次の予告に備えよう");
        tone(87, 0.7, 0.14, "sawtooth", 58);
        s.shakeUntil = now + 320;
      }
      return false;
    };
    actRef.current = (a: string) => {
      const now = performance.now();
      s.moved = true;
      s.lastInputAt = now;
      s.idleSince = now;
      if (a === "dodge" && now >= s.dodgeCdUntil && !doneRef.current) {
        s.dodgeDir = s.keys.has("left") ? -1
          : s.keys.has("right") ? 1 : s.faceDir;
        s.dodgeUntil = now + dodgeSec * 1000;
        s.dodgeCdUntil = now + 1050;
        tone(660, 0.1, 0.05, "triangle", 990);
      } else if (a === "guardOn") {
        s.guarding = true;
      } else if (a === "guardOff") {
        s.guarding = false;
      } else if (a === "retreat") {
        endBout(false, "撤退した");
      } else if (a === "next") {
        if (s.between && s.tier < 8) setupBout(s.tier + 1, true);
      } else if (a === "cashout") {
        cashOut();
      }
    };
    const step = () => {
      const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      if (doneRef.current) return;
      if (s.between) {
        drawBossScene();
        raf = requestAnimationFrame(step);
        return;
      }
      s.elapsed += dt;
      s.modeT += dt;
      if (s.elapsed >= BOSS_TIME_SEC) {
        endBout(false, "時間切れ");
        return;
      }
      if (!s.moved && now - s.idleSince > 150000) {
        endBout(false, "動かない狐を見切って去った");
        return;
      }
      // fox movement: keys, drag, dodge dash, guard slows
      const moveSpd = 440 * footMul * (s.guarding ? 0.35 : 1);
      if (s.keys.has("left")) {
        s.x -= moveSpd * dt; s.faceDir = -1;
        s.moved = true; s.lastInputAt = now; s.idleSince = now;
      }
      if (s.keys.has("right")) {
        s.x += moveSpd * dt; s.faceDir = 1;
        s.moved = true; s.lastInputAt = now; s.idleSince = now;
      }
      if (now < s.dodgeUntil) s.x += s.dodgeDir * 780 * dt;
      s.x = Math.max(34, Math.min(W - 34, s.x));
      s.playerVx = dt > 0 ? (s.x - s.prevX) / dt : 0;
      s.prevX = s.x;
      // boss drift: hunts the fox loosely, charge swoops
      const slowed = now < s.slowUntil;
      if (s.mode === "attack" && s.pattern === "charge") {
        const t = Math.min(1, s.modeT / 0.62);
        s.bossY = 118 + Math.sin(t * Math.PI) * (H - 190);
        s.bossX += s.chargeDir * 560 * dt;
        s.bossX = Math.max(70, Math.min(W - 70, s.bossX));
        if (Math.abs(s.bossX - s.x) < 78 && s.bossY > H - 150)
          hurtFox(now);
        if (doneRef.current) return;
      } else {
        s.bossY += (118 - s.bossY) * Math.min(1, dt * 3);
        const sway = Math.sin(s.elapsed * (0.7 + s.phase * 0.18)) * 110;
        const wantX = Math.max(90, Math.min(W - 90,
          s.x * 0.42 + (W / 2 + sway) * 0.58));
        const accel = (s.mode === "recover" ? 60 : 300) * (slowed ? 0.4 : 1);
        s.bossVx += Math.max(-accel * dt,
          Math.min(accel * dt, (wantX - s.bossX) * dt * 6));
        s.bossVx *= Math.pow(0.1, dt);
        s.bossX = Math.max(80, Math.min(W - 80, s.bossX + s.bossVx * dt));
      }
      // state machine
      const idleDur = opp.idleSec * (s.phase >= 3 ? 0.78 : s.phase === 2 ? 0.9 : 1);
      if (s.mode === "intro" && s.modeT > BOSS_INTRO_SEC) {
        s.mode = "idle"; s.modeT = 0;
        setBanner(`${opp.title} ${opp.name}`, 1.4);
      } else if (s.mode === "idle" && s.modeT > idleDur) {
        startTelegraph();
      } else if (s.mode === "telegraph") {
        if (s.pattern === "beam" && s.modeT < s.teleNow * 0.55)
          s.zoneX += (s.x - s.zoneX) * Math.min(1, dt * 5);
        if (s.pattern === "charge")
          s.chargeDir = s.x >= s.bossX ? 1 : -1;
        if (s.modeT > s.teleNow) startAttack(now);
      } else if (s.mode === "attack") {
        for (const v of s.volleys)
          if (s.modeT >= v.at) {
            v.at = Number.POSITIVE_INFINITY;
            if (v.kind === "rain")
              s.rainXs = s.rainXs.map((rx) =>
                Math.max(60, Math.min(W - 60, rx + (Math.random() - 0.5) * 160)));
            fireVolley(v.kind, now);
          }
        s.volleys = s.volleys.filter((v) => Number.isFinite(v.at));
        if (s.pattern === "beam" && Math.abs(s.x - s.zoneX) < 52)
          hurtFox(now);
        if (doneRef.current) return;
        const atkDur = bossAttackSec(s.pattern);
        if (s.modeT > atkDur) {
          // rage chain: the combo opener sometimes runs
          // straight into its partner technique instead of
          // hanging exposed; surviving the chain earns a
          // longer opening
          if (s.comboStage === 0 && s.pattern === opp.combo[0] &&
              Math.random() < bossComboChance(s.phase)) {
            s.comboStage = 1;
            setBanner("連撃！", 0.9);
            tone(262, 0.16, 0.09, "sawtooth", 392);
            startTelegraph(opp.combo[1], true);
          } else {
            s.mode = "recover";
            s.modeT = 0;
            s.weakOpening = s.pattern === opp.weak;
            s.recoverMul = (s.weakOpening
              ? BOSS_WEAK_RECOVER_MUL : BOSS_PLAIN_RECOVER_MUL) *
              (s.comboStage === 1 ? BOSS_COMBO_RECOVER_MUL : 1);
            const chained = s.comboStage === 1;
            s.comboOpening = chained;
            s.comboStage = 0;
            setMsg(s.weakOpening
              ? "弱点技のあと！ 隙が長く反撃も重い。今が反撃"
              : chained
                ? "連撃をよけ切った！ 隙が長く反撃も重い。今が反撃"
                : "隙！ 核が光っている。今が反撃");
            tone(1046, 0.14, 0.06);
            if (s.weakOpening || chained) tone(1568, 0.18, 0.06);
          }
        }
      } else if (s.mode === "recover" &&
          s.modeT > recoverSec * s.recoverMul * (slowed ? 1.25 : 1)) {
        s.mode = "idle"; s.modeT = 0;
        setMsg("装甲が戻った。次の予告を読む");
      } else if (s.mode === "roar" && s.modeT > BOSS_ROAR_SEC) {
        s.mode = "idle"; s.modeT = 0;
      }
      // weapon fire: only while the fox keeps moving,
      // never while guarding
      const weapon = loadout.currentRef.current;
      const active = now - s.lastInputAt < 2500 && !s.guarding &&
        s.mode !== "intro" && s.mode !== "roar";
      const swapReady = now - loadout.swapAtRef.current >= 180;
      if (active && swapReady && weapon.kind === "ranged" &&
          now - lastShot > weapon.cd * 1000) {
        lastShot = now;
        s.shots.push(...makeShots(weapon, s.x, H - 76, -Math.PI / 2, 1, power));
      }
      if (active && swapReady && weapon.kind === "melee" &&
          now - lastShot > Math.max(weapon.cd * 2200, 1000)) {
        lastShot = now;
        s.leapAt = now;
        // leap damage 1.7x: counters bite harder since
        // the tempo fix, so the leap is trimmed to land
        // the strongest melee pair in the same 60-80s
        // band as the ranged route (DATA-PLAN.md)
        if (hurtBoss(weapon.dmg * (1 + power * 0.12) * 1.7, weapon.slow, now))
          return;
      }
      let bossDead = false;
      s.shots = s.shots.filter((shot) => {
        const alive = stepShot(shot, dt,
          { x: s.bossX, y: s.bossY, vx: s.bossVx, vy: 0 });
        if (!alive) return false;
        if (shotNear(shot, s.bossX, s.bossY, 76 * opp.size)) {
          if (hurtBoss(shot.dmg, shot.slow, now)) bossDead = true;
          return false;
        }
        return true;
      });
      if (bossDead || doneRef.current) return;
      for (const b of s.bullets) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (Math.hypot(b.x - s.x, b.y - (H - 48)) < 23 + b.r * 0.4) {
          b.y = H + 999;
          hurtFox(now);
          if (doneRef.current) return;
        }
      }
      s.bullets = s.bullets.filter(
        (b) => b.y < H + 30 && b.x > -40 && b.x < W + 40);
      for (const ring of s.rings) {
        ring.x += ring.dir * 300 * dt;
        if (!ring.hitDone && Math.abs(ring.x - s.x) < 26) {
          ring.hitDone = true;
          hurtFox(now);
          if (doneRef.current) return;
        }
      }
      s.rings = s.rings.filter((r) => r.x > -60 && r.x < W + 60);
      for (const p of s.parts) {
        p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
      }
      s.parts = s.parts.filter((p) => p.life < p.max);
      for (const p of s.popups) p.life += dt;
      s.popups = s.popups.filter((p) => p.life < 0.9);
      drawBossScene();
      if (now - lastHud > 180) {
        lastHud = now;
        setHud({
          time: Math.max(0, BOSS_TIME_SEC - Math.floor(s.elapsed)),
          bossPct: Math.max(0, Math.round((s.bossHp / s.bossMax) * 100)),
          myHp: Math.max(0, Math.round(s.myHp)),
          myMax: s.myMax,
          score: scoreNow(false),
          phase: s.phase,
          counters: s.counters,
          shards: shardsEstimate(),
        });
      }
      raf = requestAnimationFrame(step);
    };
    const drawBossScene = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;
      const now = performance.now();
      ctx.save();
      if (now < s.shakeUntil && !perf)
        ctx.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5);
      // stage: sky, stars, far silhouettes, ground
      if (perf) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-10, -10, W + 20, H + 20);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, opp.sky[0]);
        grad.addColorStop(1, opp.sky[1]);
        ctx.fillStyle = grad;
        ctx.fillRect(-10, -10, W + 20, H + 20);
        if (!light) {
          ctx.fillStyle = "rgba(255,248,225,0.8)";
          for (const st of s.stars) {
            ctx.beginPath();
            ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = "rgba(0,0,0,0.28)";
          ctx.beginPath();
          ctx.moveTo(0, H - 92);
          for (let i = 0; i <= 8; i++)
            ctx.lineTo((W / 8) * i, H - 92 - ((i * 53 + opp.tier * 29) % 64));
          ctx.lineTo(W, H - 92);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = opp.dark;
        ctx.fillRect(-10, H - 34, W + 20, 44);
        ctx.fillStyle = opp.accent;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(-10, H - 36, W + 20, 3);
        ctx.globalAlpha = 1;
        // stage dressing: each boss fights on its own
        // ground — quarry blocks, forest moon, cove waves,
        // castle gate, deep-sea coral, volcano, throne,
        // star void. Light keeps the silhouettes only.
        const gy = H - 34;
        ctx.save();
        if (opp.tier === 1) {
          ctx.fillStyle = "rgba(78,52,46,0.85)";
          for (const [bx2, bw, bh] of [[26, 92, 54], [118, 64, 34], [W - 150, 108, 66], [W - 62, 52, 30]] as const)
            ctx.fillRect(bx2, gy - bh, bw, bh);
          if (!light) {
            ctx.strokeStyle = "rgba(255,213,79,0.55)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(70, gy - 54); ctx.lineTo(150, gy - 150);
            ctx.lineTo(230, gy - 150); ctx.lineTo(230, gy - 104);
            ctx.stroke();
            ctx.fillStyle = "rgba(255,213,79,0.8)";
            ctx.fillRect(216, gy - 104, 28, 20);
          }
        } else if (opp.tier === 2) {
          ctx.fillStyle = "rgba(255,249,196,0.9)";
          ctx.beginPath(); ctx.arc(W - 110, 74, 34, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = opp.sky[0];
          ctx.beginPath(); ctx.arc(W - 92, 64, 30, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(10,20,24,0.85)";
          for (const tx of [36, 104, W - 180, W - 70]) {
            ctx.fillRect(tx, gy - 120, 12, 120);
            ctx.beginPath();
            ctx.moveTo(tx - 30, gy - 96); ctx.lineTo(tx + 6, gy - 190);
            ctx.lineTo(tx + 42, gy - 96); ctx.closePath(); ctx.fill();
          }
        } else if (opp.tier === 3) {
          ctx.strokeStyle = "rgba(178,223,219,0.6)";
          ctx.lineWidth = 4; ctx.lineCap = "round";
          for (let row = 0; row < (light ? 1 : 3); row++) {
            ctx.beginPath();
            for (let x = 0; x <= W; x += 24)
              ctx.lineTo(x, gy - 14 - row * 22 +
                Math.sin(x / 46 + s.elapsed * 1.6 + row) * 5);
            ctx.stroke();
          }
          if (!light) {
            ctx.fillStyle = "rgba(0,77,64,0.8)";
            ctx.beginPath();
            ctx.moveTo(52, gy - 40); ctx.lineTo(150, gy - 40);
            ctx.lineTo(128, gy - 16); ctx.lineTo(74, gy - 16);
            ctx.closePath(); ctx.fill();
            ctx.fillRect(98, gy - 96, 5, 58);
            ctx.fillStyle = "rgba(255,248,225,0.85)";
            ctx.beginPath();
            ctx.moveTo(103, gy - 96); ctx.lineTo(103, gy - 48);
            ctx.lineTo(140, gy - 48); ctx.closePath(); ctx.fill();
          }
        } else if (opp.tier === 4) {
          ctx.fillStyle = "rgba(38,50,56,0.9)";
          ctx.fillRect(30, gy - 170, 54, 170);
          ctx.fillRect(W - 84, gy - 170, 54, 170);
          ctx.fillRect(30, gy - 196, W - 60, 30);
          if (!light) {
            ctx.fillStyle = "#c62828";
            for (const fx of [57, W - 57]) {
              ctx.beginPath();
              ctx.moveTo(fx, gy - 196); ctx.lineTo(fx + 34, gy - 186);
              ctx.lineTo(fx, gy - 176); ctx.closePath(); ctx.fill();
            }
            ctx.fillStyle = "rgba(255,204,128,0.9)";
            for (const fx of [57, W - 57]) {
              ctx.beginPath(); ctx.arc(fx, gy - 120, 7, 0, Math.PI * 2); ctx.fill();
            }
          }
        } else if (opp.tier === 5) {
          if (!light) {
            ctx.strokeStyle = "rgba(252,228,236,0.55)";
            ctx.lineWidth = 2.5;
            for (let i = 0; i < 16; i++) {
              const bx2 = (i * 173) % W;
              const by2 = H - ((s.elapsed * 26 + i * 61) % (H - 60));
              ctx.beginPath(); ctx.arc(bx2, by2, 3 + (i % 3) * 2, 0, Math.PI * 2); ctx.stroke();
            }
          }
          ctx.strokeStyle = "rgba(244,143,177,0.85)";
          ctx.lineWidth = 7; ctx.lineCap = "round";
          for (const cx of [60, 130, W - 130, W - 60]) {
            ctx.beginPath();
            ctx.moveTo(cx, gy);
            ctx.quadraticCurveTo(cx - 14, gy - 44, cx - 26, gy - 62);
            ctx.moveTo(cx, gy);
            ctx.quadraticCurveTo(cx + 10, gy - 52, cx + 24, gy - 78);
            ctx.stroke();
          }
        } else if (opp.tier === 6) {
          ctx.fillStyle = "rgba(62,20,16,0.9)";
          ctx.beginPath();
          ctx.moveTo(0, gy); ctx.lineTo(150, gy - 150);
          ctx.lineTo(250, gy - 150); ctx.lineTo(360, gy);
          ctx.closePath(); ctx.fill();
          ctx.beginPath();
          ctx.moveTo(W - 330, gy); ctx.lineTo(W - 210, gy - 120);
          ctx.lineTo(W - 130, gy - 120); ctx.lineTo(W, gy);
          ctx.closePath(); ctx.fill();
          if (!light) {
            ctx.fillStyle = "rgba(255,112,67,0.9)";
            ctx.fillRect(168, gy - 156, 64, 9);
            ctx.fillRect(W - 196, gy - 126, 52, 8);
            ctx.strokeStyle = "rgba(255,138,101,0.75)";
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(200, gy - 148);
            ctx.quadraticCurveTo(186, gy - 84, 206, gy - 8);
            ctx.stroke();
          }
        } else if (opp.tier === 7) {
          ctx.fillStyle = "rgba(26,18,64,0.92)";
          for (const px of [44, 128, W - 164, W - 80])
            ctx.fillRect(px, gy - 210, 36, 210);
          ctx.fillRect(24, gy - 238, W - 48, 26);
          if (!light) {
            ctx.fillStyle = "rgba(255,224,130,0.9)";
            for (const px of [62, 146, W - 146, W - 62]) {
              ctx.beginPath(); ctx.arc(px, gy - 226, 6, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = "rgba(106,27,154,0.75)";
            ctx.beginPath();
            ctx.moveTo(W / 2 - 90, gy); ctx.lineTo(W / 2, gy - 66);
            ctx.lineTo(W / 2 + 90, gy); ctx.closePath(); ctx.fill();
          }
        } else {
          ctx.fillStyle = "rgba(227,197,101,0.16)";
          ctx.beginPath(); ctx.arc(118, 96, 56, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(227,197,101,0.65)";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(118, 96, 96, 26, -0.32, 0, Math.PI * 2);
          ctx.stroke();
          if (!light) {
            ctx.fillStyle = "rgba(255,248,225,0.85)";
            for (let i = 0; i < 7; i++) {
              const a = s.elapsed * 0.35 + i * 0.9;
              ctx.beginPath();
              ctx.arc(W / 2 + Math.cos(a) * 250, 150 + Math.sin(a) * 74,
                3.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.restore();
      }
      // telegraph warning zones
      if (s.mode === "telegraph") {
        ctx.fillStyle = perf ? "rgba(198,40,40,0.22)" : "rgba(239,83,80,0.30)";
        if (s.pattern === "beam") {
          ctx.fillRect(s.zoneX - 52, 40, 104, H - 74);
        } else if (s.pattern === "rain") {
          for (const rx of s.rainXs) ctx.fillRect(rx - 26, 0, 52, H - 34);
        } else if (s.pattern === "charge") {
          ctx.fillRect(0, H - 118, W, 84);
        } else if (s.pattern === "wave") {
          ctx.fillRect(0, H - 58, W, 24);
        } else if (s.pattern === "fan") {
          ctx.beginPath();
          ctx.moveTo(s.bossX, s.bossY + 30);
          ctx.arc(s.bossX, s.bossY + 30, 330,
            Math.PI / 2 - 0.75, Math.PI / 2 + 0.75);
          ctx.closePath();
          ctx.fill();
        } else if (s.pattern === "aim") {
          ctx.strokeStyle = "rgba(239,83,80,0.75)";
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 7]);
          ctx.beginPath();
          ctx.moveTo(s.bossX, s.bossY + 30);
          ctx.lineTo(s.x, H - 48);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        // pattern dressing so the warning reads as the
        // attack itself, not a plain red shape: fan rays
        // with arrowheads, a closing crosshair, falling
        // drop marks, ground cracks, a charging orb with
        // converging lines, dust and direction chevrons.
        if (!perf) {
          const teleP = Math.min(1, s.modeT / Math.max(0.01, teleSec));
          ctx.strokeStyle = "rgba(255,205,210,0.9)";
          ctx.fillStyle = "rgba(255,205,210,0.9)";
          ctx.lineWidth = 3.5;
          ctx.lineCap = "round";
          if (s.pattern === "fan") {
            for (let i = -3; i <= 3; i++) {
              const a = Math.PI / 2 + i * 0.21;
              const len = 120 + teleP * 190;
              const ex = s.bossX + Math.cos(a) * len;
              const ey = s.bossY + 30 + Math.sin(a) * len;
              ctx.beginPath();
              ctx.moveTo(s.bossX, s.bossY + 30);
              ctx.lineTo(ex, ey);
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(ex, ey, 5, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (s.pattern === "aim") {
            const rr = 64 - teleP * 38;
            ctx.beginPath();
            ctx.arc(s.x, H - 48, rr, 0, Math.PI * 2);
            ctx.stroke();
            for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
              ctx.beginPath();
              ctx.moveTo(s.x + dx * (rr + 4), H - 48 + dy * (rr + 4));
              ctx.lineTo(s.x + dx * (rr + 20), H - 48 + dy * (rr + 20));
              ctx.stroke();
            }
          } else if (s.pattern === "rain") {
            for (const rx of s.rainXs) {
              const dy = 40 + teleP * (H - 130);
              ctx.beginPath();
              ctx.moveTo(rx, dy);
              ctx.lineTo(rx - 7, dy + 18);
              ctx.lineTo(rx + 7, dy + 18);
              ctx.closePath();
              ctx.fill();
              ctx.beginPath();
              ctx.ellipse(rx, H - 40, 24, 6, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else if (s.pattern === "wave") {
            ctx.strokeStyle = "rgba(255,171,145,0.95)";
            for (let i = 0; i < 9; i++) {
              const cx = 50 + i * 78;
              ctx.beginPath();
              ctx.moveTo(cx, H - 36);
              ctx.lineTo(cx + 14, H - 52 - teleP * 12);
              ctx.lineTo(cx + 30, H - 38);
              ctx.stroke();
            }
          } else if (s.pattern === "beam") {
            const orbR = 12 + teleP * 26;
            ctx.fillStyle = "rgba(255,213,79,0.95)";
            ctx.beginPath();
            ctx.arc(s.zoneX, 66, orbR, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(255,213,79,0.8)";
            for (const dir of [-1, 1]) {
              ctx.beginPath();
              ctx.moveTo(s.zoneX + dir * (70 - teleP * 34), 30);
              ctx.lineTo(s.zoneX + dir * 44, H - 40);
              ctx.stroke();
            }
          } else if (s.pattern === "charge") {
            for (let i = 0; i < 4; i++) {
              const cx = s.bossX + s.chargeDir * (90 + i * 64);
              ctx.beginPath();
              ctx.moveTo(cx - s.chargeDir * 16, H - 104);
              ctx.lineTo(cx + s.chargeDir * 16, H - 76);
              ctx.lineTo(cx - s.chargeDir * 16, H - 48);
              ctx.stroke();
            }
            if (!light) {
              ctx.fillStyle = "rgba(255,248,225,0.5)";
              for (let i = 0; i < 6; i++) {
                ctx.beginPath();
                ctx.arc(s.bossX - s.chargeDir * (60 + i * 26),
                  H - 52 - (i % 3) * 14, 7 + i * 1.6, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
        ctx.fillStyle = perf ? "#b71c1c" : "#ffcdd2";
        ctx.font = "900 30px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${BOSS_PATTERN_NAME[s.pattern]}！`, W / 2, 44);
      }
      if (s.mode === "attack" && s.pattern === "beam") {
        ctx.fillStyle = perf ? "#c62828" : "rgba(255,213,79,0.85)";
        ctx.fillRect(s.zoneX - 44, 30, 88, H - 64);
        ctx.fillStyle = "#fff8e1";
        ctx.fillRect(s.zoneX - 16, 30, 32, H - 64);
      }
      // boss body: layered silhouette per shape, eyes on
      // the fox, core glowing only in the opening
      const bx = s.bossX;
      const by = s.bossY + Math.sin(s.elapsed * 2.1) * (perf ? 0 : 5);
      const R = 72 * opp.size;
      const tele = s.mode === "telegraph";
      const exposed = s.mode === "recover";
      ctx.save();
      ctx.translate(bx, by);
      if (tele && !perf) ctx.scale(1.05, 0.94);
      if (exposed && !perf) ctx.rotate(Math.sin(s.elapsed * 9) * 0.03);
      const bodyGrad = perf ? null : ctx.createRadialGradient(
        -R * 0.3, -R * 0.4, R * 0.2, 0, 0, R * 1.25);
      if (bodyGrad) {
        bodyGrad.addColorStop(0, opp.accent);
        bodyGrad.addColorStop(0.35, opp.body);
        bodyGrad.addColorStop(1, opp.dark);
      }
      ctx.fillStyle = perf ? opp.body : (bodyGrad as CanvasGradient);
      ctx.strokeStyle = opp.dark;
      ctx.lineWidth = 4;
      const blob = (rx: number, ry: number, wobble: number) => {
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const w = 1 + Math.sin(a * 3 + s.elapsed * 2.4) * wobble;
          const px = Math.cos(a) * rx * w;
          const py = Math.sin(a) * ry * w;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      if (opp.shape === "moth" || opp.shape === "dragon") {
        const flap = perf ? 0.25 : 0.25 + Math.sin(s.elapsed * 7) * 0.22;
        ctx.fillStyle = opp.dark;
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(dir * R * 0.4, -R * 0.2);
          ctx.quadraticCurveTo(dir * R * 1.9, -R * (0.9 + flap),
            dir * R * 1.65, R * 0.25);
          ctx.quadraticCurveTo(dir * R * 0.9, R * 0.1, dir * R * 0.45, R * 0.45);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = perf ? opp.body : (bodyGrad as CanvasGradient);
      }
      if (opp.shape === "jelly") {
        ctx.strokeStyle = opp.body;
        ctx.lineWidth = 9;
        ctx.lineCap = "round";
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * R * 0.32, R * 0.55);
          ctx.quadraticCurveTo(
            i * R * 0.32 + Math.sin(s.elapsed * 3 + i) * 16, R * 0.95,
            i * R * 0.38, R * 1.3);
          ctx.stroke();
        }
        ctx.lineWidth = 4;
        ctx.strokeStyle = opp.dark;
        ctx.fillStyle = perf ? opp.body : (bodyGrad as CanvasGradient);
      }
      if (opp.shape === "serpent") {
        ctx.strokeStyle = opp.body;
        ctx.lineWidth = R * 0.42;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-R * 1.7, R * 0.7);
        ctx.quadraticCurveTo(-R * 0.9, R * 1.15 + Math.sin(s.elapsed * 3) * 10,
          -R * 0.2, R * 0.55);
        ctx.stroke();
        ctx.lineWidth = 4;
        ctx.strokeStyle = opp.dark;
        ctx.fillStyle = perf ? opp.body : (bodyGrad as CanvasGradient);
      }
      blob(R, R * (opp.shape === "golem" || opp.shape === "knight" ? 0.92 : 0.84),
        perf ? 0 : 0.035);
      if (opp.shape === "golem" && !perf) {
        // rock cracks and moss flecks so the body reads as
        // quarried stone, not a plain ball
        ctx.strokeStyle = "rgba(38,28,18,0.55)";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        const cracks: [number, number, number, number, number, number][] = [
          [-0.62, -0.35, -0.38, -0.12, -0.5, 0.18],
          [0.55, -0.5, 0.36, -0.22, 0.58, 0.05],
          [-0.15, 0.55, 0.05, 0.72, -0.08, 0.88],
          [0.7, 0.35, 0.48, 0.5, 0.62, 0.72],
        ];
        for (const [x1, y1, x2, y2, x3, y3] of cracks) {
          ctx.beginPath();
          ctx.moveTo(x1 * R, y1 * R);
          ctx.lineTo(x2 * R, y2 * R);
          ctx.lineTo(x3 * R, y3 * R);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(104,159,56,0.8)";
        for (const [mx, my] of [[-0.55, -0.62], [0.3, -0.78], [0.72, -0.3]] as const) {
          ctx.beginPath();
          ctx.ellipse(mx * R, my * R, R * 0.16, R * 0.07, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // per-boss surface detail (skipped in パフォーマンス,
      // trimmed in 軽量): wing eye-spots, scale arcs, armor
      // plates and a shield, jelly spots, belly scales,
      // robe gems, a nebula swirl — each boss reads as
      // itself before the nameplate is read.
      if (!perf) {
        ctx.save();
        if (opp.shape === "moth") {
          for (const dir of [-1, 1]) {
            ctx.fillStyle = "rgba(255,249,196,0.85)";
            ctx.beginPath();
            ctx.ellipse(dir * R * 1.28, -R * 0.34, R * 0.3, R * 0.2,
              dir * 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = opp.dark;
            ctx.beginPath();
            ctx.arc(dir * R * 1.28, -R * 0.34, R * 0.11, 0, Math.PI * 2);
            ctx.fill();
            if (!light) {
              ctx.fillStyle = "rgba(255,249,196,0.5)";
              ctx.beginPath();
              ctx.ellipse(dir * R * 1.5, R * 0.12, R * 0.18, R * 0.11,
                dir * 0.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.fillStyle = "rgba(255,249,196,0.75)";
          ctx.beginPath();
          ctx.ellipse(0, R * 0.62, R * 0.34, R * 0.22, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (opp.shape === "serpent") {
          ctx.strokeStyle = "rgba(178,223,219,0.75)";
          ctx.lineWidth = 3.5;
          for (let row = 0; row < 3; row++)
            for (let i = -2; i <= 2; i++) {
              ctx.beginPath();
              ctx.arc(i * R * 0.36 + (row % 2) * R * 0.18,
                -R * 0.45 + row * R * 0.42, R * 0.17,
                0.15 * Math.PI, 0.85 * Math.PI);
              ctx.stroke();
            }
          ctx.fillStyle = "rgba(178,223,219,0.8)";
          ctx.beginPath();
          ctx.moveTo(-R * 0.5, -R * 0.72);
          ctx.quadraticCurveTo(0, -R * 1.3, R * 0.5, -R * 0.72);
          ctx.quadraticCurveTo(0, -R * 0.92, -R * 0.5, -R * 0.72);
          ctx.closePath(); ctx.fill();
        } else if (opp.shape === "knight") {
          ctx.strokeStyle = "rgba(38,50,56,0.65)";
          ctx.lineWidth = 4;
          for (const fy of [-0.42, -0.05, 0.32]) {
            ctx.beginPath();
            ctx.moveTo(-R * 0.72, fy * R);
            ctx.quadraticCurveTo(0, (fy + 0.16) * R, R * 0.72, fy * R);
            ctx.stroke();
          }
          ctx.fillStyle = "#546e7a";
          ctx.strokeStyle = opp.dark;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(-R * 1.18, -R * 0.42);
          ctx.lineTo(-R * 0.78, -R * 0.42);
          ctx.lineTo(-R * 0.82, R * 0.28);
          ctx.quadraticCurveTo(-R * 0.98, R * 0.52, -R * 1.14, R * 0.28);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#ffcc80";
          ctx.beginPath();
          ctx.arc(-R * 0.98, -R * 0.08, R * 0.11, 0, Math.PI * 2);
          ctx.fill();
          if (!light) {
            ctx.strokeStyle = "#cfd8dc";
            ctx.lineWidth = 6; ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(R * 1.02, R * 0.3);
            ctx.lineTo(R * 1.42, -R * 0.5);
            ctx.stroke();
          }
        } else if (opp.shape === "jelly") {
          ctx.fillStyle = "rgba(252,228,236,0.8)";
          for (const [sx, sy, sr] of [[-0.45, -0.5, 0.13], [0.1, -0.68, 0.1], [0.52, -0.38, 0.15], [-0.15, -0.28, 0.08]] as const) {
            ctx.beginPath();
            ctx.arc(sx * R, sy * R, sr * R, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = "#ffd54f";
          ctx.strokeStyle = opp.dark;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-R * 0.26, -R * 0.92);
          ctx.lineTo(-R * 0.26, -R * 1.14);
          ctx.lineTo(-R * 0.1, -R * 0.98);
          ctx.lineTo(0, -R * 1.2);
          ctx.lineTo(R * 0.1, -R * 0.98);
          ctx.lineTo(R * 0.26, -R * 1.14);
          ctx.lineTo(R * 0.26, -R * 0.92);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (opp.shape === "dragon") {
          ctx.fillStyle = "rgba(255,236,179,0.85)";
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.ellipse(0, R * (0.02 + i * 0.24),
              R * (0.4 - i * 0.045), R * 0.1, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          if (!light) {
            ctx.strokeStyle = "rgba(127,29,29,0.7)";
            ctx.lineWidth = 3.5;
            for (const dir of [-1, 1])
              for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(dir * R * 0.5, -R * 0.1);
                ctx.quadraticCurveTo(dir * R * (1.1 + i * 0.28),
                  -R * (0.55 - i * 0.3), dir * R * 1.62, R * (0.02 + i * 0.1));
                ctx.stroke();
              }
          }
        } else if (opp.shape === "crown") {
          ctx.fillStyle = "rgba(49,27,146,0.85)";
          ctx.beginPath();
          ctx.moveTo(-R * 0.78, R * 0.1);
          ctx.quadraticCurveTo(0, R * 0.42, R * 0.78, R * 0.1);
          ctx.lineTo(R * 0.62, R * 0.88);
          ctx.quadraticCurveTo(0, R * 1.02, -R * 0.62, R * 0.88);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#ffe082";
          for (const [gx, gy2] of [[-0.34, 0.52], [0, 0.66], [0.34, 0.52]] as const) {
            ctx.beginPath();
            ctx.arc(gx * R, gy2 * R, R * 0.07, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (opp.shape === "star") {
          if (!light) {
            ctx.strokeStyle = "rgba(227,197,101,0.55)";
            ctx.lineWidth = 4; ctx.lineCap = "round";
            for (let i = 0; i < 3; i++) {
              ctx.beginPath();
              ctx.arc(0, 0, R * (0.42 + i * 0.2),
                s.elapsed * 0.7 + i * 2.1,
                s.elapsed * 0.7 + i * 2.1 + 2.2);
              ctx.stroke();
            }
            ctx.fillStyle = "rgba(255,248,225,0.9)";
            for (let i = 0; i < 9; i++) {
              const a = i * 2.4;
              const rr = R * (0.3 + (i % 4) * 0.17);
              ctx.beginPath();
              ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr * 0.84,
                2.6, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.restore();
      }
      // shape ornaments: horns, crown, star points, helm
      ctx.fillStyle = opp.accent;
      ctx.strokeStyle = opp.dark;
      ctx.lineWidth = 3;
      if (opp.shape === "golem" || opp.shape === "dragon" ||
          opp.shape === "serpent") {
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(dir * R * 0.45, -R * 0.72);
          ctx.quadraticCurveTo(dir * R * 0.95, -R * 1.25, dir * R * 0.78, -R * 0.5);
          ctx.quadraticCurveTo(dir * R * 0.6, -R * 0.62, dir * R * 0.45, -R * 0.72);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
      } else if (opp.shape === "crown" || opp.shape === "star") {
        const spikes = opp.shape === "star" ? 7 : 5;
        ctx.beginPath();
        for (let i = 0; i < spikes; i++) {
          const a = -Math.PI / 2 + (i - (spikes - 1) / 2) * 0.42;
          const px = Math.cos(a) * R * 1.28;
          const py = Math.sin(a) * R * 1.28;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          const a2 = a + 0.21;
          ctx.lineTo(Math.cos(a2) * R * 0.88, Math.sin(a2) * R * 0.88);
        }
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (opp.shape === "knight") {
        ctx.fillRect(-R * 0.62, -R * 1.02, R * 1.24, R * 0.34);
        ctx.strokeRect(-R * 0.62, -R * 1.02, R * 1.24, R * 0.34);
        ctx.fillStyle = "#c62828";
        ctx.beginPath();
        ctx.moveTo(0, -R * 1.02);
        ctx.quadraticCurveTo(R * 0.5, -R * 1.45, R * 0.85, -R * 1.05);
        ctx.quadraticCurveTo(R * 0.4, -R * 0.92, 0, -R * 0.9);
        ctx.closePath();
        ctx.fill();
      } else if (opp.shape === "moth") {
        ctx.strokeStyle = opp.dark;
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(dir * R * 0.25, -R * 0.75);
          ctx.quadraticCurveTo(dir * R * 0.7, -R * 1.3, dir * R * 0.95, -R * 1.05);
          ctx.stroke();
          ctx.fillStyle = opp.accent;
          ctx.beginPath();
          ctx.arc(dir * R * 0.95, -R * 1.05, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // arms / claws raised in telegraph, drooping in opening
      ctx.strokeStyle = opp.dark;
      ctx.lineWidth = 13;
      ctx.lineCap = "round";
      for (const dir of [-1, 1]) {
        const lift = tele ? -R * 0.75 : exposed ? R * 0.75 : R * 0.3;
        ctx.beginPath();
        ctx.moveTo(dir * R * 0.82, R * 0.1);
        ctx.quadraticCurveTo(dir * R * 1.25, lift * 0.5,
          dir * R * 1.18, lift);
        ctx.stroke();
      }
      // eyes tracking the fox; squeezed shut in opening
      const lookX = Math.max(-7, Math.min(7, (s.x - bx) * 0.03));
      for (const dir of [-1, 1]) {
        const ex = dir * R * 0.34;
        const ey = -R * 0.28;
        if (exposed) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(ex - 11, ey);
          ctx.lineTo(ex + 11, ey);
          ctx.stroke();
        } else {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.ellipse(ex, ey, 15, tele ? 17 : 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = tele ? "#c62828" : "#102027";
          ctx.beginPath();
          ctx.arc(ex + lookX, ey + 3, tele ? 7 : 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // mouth: roar / grin / grimace
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5;
      ctx.beginPath();
      if (s.mode === "roar") {
        ctx.fillStyle = "#4e0e0e";
        ctx.ellipse(0, R * 0.18, R * 0.3, R * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (tele) {
        ctx.arc(0, R * 0.05, R * 0.34, 0.25, Math.PI - 0.25);
        ctx.stroke();
      } else {
        ctx.moveTo(-R * 0.28, R * 0.22);
        ctx.lineTo(R * 0.28, R * 0.22);
        ctx.stroke();
      }
      // core: armored plate, or glowing exposed heart
      if (exposed) {
        const pulse = perf ? 1 : 1 + Math.sin(s.elapsed * 10) * 0.14;
        if (!perf) {
          // light rays and armor plates swung open, plus a
          // ring that drains as the opening closes
          ctx.strokeStyle = "rgba(255,213,79,0.85)";
          ctx.lineWidth = 4; ctx.lineCap = "round";
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + s.elapsed * 1.4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 38, R * 0.52 + Math.sin(a) * 38);
            ctx.lineTo(Math.cos(a) * 56, R * 0.52 + Math.sin(a) * 56);
            ctx.stroke();
          }
          ctx.fillStyle = opp.dark;
          ctx.strokeStyle = opp.accent;
          ctx.lineWidth = 3;
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(dir * 40, R * 0.52, 15, 27, dir * 0.5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          }
          const left = Math.max(0, Math.min(1,
            1 - s.modeT / Math.max(0.01, recoverSec * s.recoverMul)));
          ctx.strokeStyle = "#fff8e1";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(0, R * 0.52, 44, -Math.PI / 2,
            -Math.PI / 2 + left * Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = "#fff8e1";
        ctx.beginPath();
        ctx.arc(0, R * 0.52, 24 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f9a825";
        ctx.beginPath();
        ctx.arc(0, R * 0.52, 15 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffd54f";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, R * 0.52, 32 * pulse, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = opp.dark;
        ctx.beginPath();
        ctx.arc(0, R * 0.52, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = opp.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
      // boss health bar with phase marks
      ctx.fillStyle = perf ? "#cfd8dc" : "rgba(0,0,0,0.45)";
      ctx.fillRect(90, 12, W - 180, 15);
      ctx.fillStyle = s.phase >= 3 ? "#c62828" : "#e53935";
      ctx.fillRect(90, 12,
        (W - 180) * Math.max(0, s.bossHp / s.bossMax), 15);
      ctx.fillStyle = "#ffffff";
      for (const f of [0.33, 0.66])
        ctx.fillRect(90 + (W - 180) * f - 1, 10, 3, 19);
      ctx.font = "900 17px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = perf ? "#102027" : "#ffffff";
      ctx.fillText(
        `${opp.name} ${Math.max(0, Math.round((s.bossHp / s.bossMax) * 100))}%`,
        W / 2, 44);
      if (exposed) {
        ctx.fillStyle = perf ? "#e65100" : "#ffd54f";
        ctx.font = "900 32px sans-serif";
        ctx.fillText("隙！ 反撃", bx, by - R - 26);
      }
      // fox: body, ears, tail, scarf; guard shield, dodge trail
      const leapPhase = Math.min(1, (now - s.leapAt) / 480);
      const foxY = leapPhase < 1
        ? (H - 48) - Math.sin(leapPhase * Math.PI) * (H - 48 - 170)
        : H - 48;
      const weapon = loadout.currentRef.current;
      if (weapon.kind === "melee" && leapPhase < 1)
        drawReach(ctx, s.x, foxY, -Math.PI / 2, weapon.range, weapon.splash, true);
      if (now < s.dodgeUntil && !perf) {
        ctx.fillStyle = "rgba(128,222,234,0.45)";
        ctx.beginPath();
        ctx.ellipse(s.x - s.dodgeDir * 34, foxY, 26, 17, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const blink = now < s.invulnUntil && Math.floor(now / 90) % 2 === 0;
      ctx.save();
      ctx.translate(s.x, foxY);
      ctx.scale(s.faceDir, 1);
      if (blink) ctx.globalAlpha = 0.45;
      ctx.fillStyle = "#e65100";
      ctx.beginPath();
      ctx.moveTo(-16, 6);
      ctx.quadraticCurveTo(-42, -8, -36, -30);
      ctx.quadraticCurveTo(-20, -18, -12, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff3e0";
      ctx.beginPath();
      ctx.ellipse(-34, -27, 8, 11, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ef6c00";
      ctx.beginPath();
      ctx.ellipse(0, 2, 23, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(12, -16, 15, 0, Math.PI * 2);
      ctx.fill();
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(12 + dir * 11, -26);
        ctx.lineTo(12 + dir * 15, -44);
        ctx.lineTo(12 + dir * 2, -30);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#fff3e0";
      ctx.beginPath();
      ctx.ellipse(20, -11, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#102027";
      ctx.beginPath();
      ctx.arc(16, -19, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c62828";
      ctx.fillRect(-4, -6, 24, 8);
      ctx.fillStyle = weapon.color;
      ctx.beginPath();
      ctx.arc(26, 6, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (s.guarding) {
        ctx.strokeStyle = perf ? "#00838f" : "rgba(128,222,234,0.9)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(s.x, foxY - 8, 36, -2.4, 0.9);
        ctx.stroke();
      }
      drawShots(ctx, s.shots, perf);
      for (const b of s.bullets) {
        ctx.fillStyle = perf ? "#c62828" : "#ef5350";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        if (!perf) {
          ctx.fillStyle = "#ffcdd2";
          ctx.beginPath();
          ctx.arc(b.x - 2, b.y - 2, b.r * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = perf ? "#c62828" : "#ffab91";
      ctx.lineWidth = 7;
      for (const ring of s.rings) {
        ctx.beginPath();
        ctx.arc(ring.x, H - 34, 24, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      for (const p of s.parts) {
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = "center";
      for (const p of s.popups) {
        ctx.globalAlpha = Math.max(0, 1 - p.life / 0.9);
        ctx.fillStyle = p.color;
        ctx.font = `900 ${p.size}px sans-serif`;
        ctx.fillText(p.text, p.x, p.y - p.life * 46);
      }
      ctx.globalAlpha = 1;
      if (now < s.flashUntil && !perf) {
        ctx.fillStyle = "rgba(198,40,40,0.16)";
        ctx.fillRect(-10, -10, W + 20, H + 20);
      }
      if (s.banner && now < s.bannerUntil) {
        ctx.fillStyle = perf ? "#102027" : "#fff8e1";
        ctx.font = "900 38px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(s.banner, W / 2, H / 2 - 30);
      }
      stageFinish(ctx, W, H, perf, light, opp.accent, now);
      ctx.restore();
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A")
        s.keys.add("left");
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D")
        s.keys.add("right");
      else if (e.key === "ArrowDown" || e.key === "z" || e.key === "Z" ||
          e.key === "Shift") {
        e.preventDefault();
        actRef.current("dodge");
      } else if (e.key === "ArrowUp" || e.key === "x" || e.key === "X") {
        e.preventDefault();
        actRef.current("guardOn");
      }
    };
    const upKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A")
        s.keys.delete("left");
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D")
        s.keys.delete("right");
      else if (e.key === "ArrowUp" || e.key === "x" || e.key === "X")
        actRef.current("guardOff");
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", upKey);
    return () => {
      cancelAnimationFrame(raf);
      if (bgmTimer !== undefined) window.clearInterval(bgmTimer);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", upKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveTo = (clientX: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const s = sRef.current;
    const nx = Math.max(34, Math.min(W - 34,
      ((clientX - rect.left) / rect.width) * W));
    if (Math.abs(nx - s.x) > 2) s.faceDir = nx > s.x ? 1 : -1;
    s.x = nx;
    s.moved = true;
    const now = performance.now();
    s.lastInputAt = now;
    s.idleSince = now;
  };
  const modeLabel = fightMode === "streak" ? "連戦挑戦"
    : fightMode === "shin" ? "真剣勝負" : "一騎打ち";
  return (
    <div className="mt-2">
      <Hud perf={perf}>
        <span>{modeLabel} ・ {oppNow.stage} ・ {oppNow.title} {oppNow.name} 残り{hud.time}秒</span>
        {fightMode === "streak" && <span>{sRef.current.wins}連勝中</span>}
        <span>ボス体力 {hud.bossPct}%</span>
        <span>自分の体力 {hud.myHp}/{hud.myMax}</span>
        <span>得点 {hud.score}</span>
        <span>反撃 {hud.counters}回</span>
        <span>持ち帰り予定 討伐の星屑 +{hud.shards}個</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="ボス討伐の画面。指やマウス、左右キーで狐を動かす。予告を見て回避かガード、隙に反撃する"
        onPointerDown={(e) => moveTo(e.clientX)}
        onPointerMove={(e) => { if (e.buttons > 0) moveTo(e.clientX); }}
      />
      <Msg perf={perf}>{msg}</Msg>
      {between ? (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            aria-label="次のボスへ進む。体力が3割戻る"
            className={`${btnCls(perf)} bg-[#c62828] px-5 py-3 text-white`}
            onClick={() => actRef.current("next")}
          >
            次のボスへ進む
          </button>
          <button
            type="button"
            aria-label="いま切り上げて精算する"
            className={`${btnCls(perf)} px-5 py-3`}
            onClick={() => actRef.current("cashout")}
          >
            いま切り上げる
          </button>
        </div>
      ) : (
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          aria-label="回避する（下キーでも可）。少しの間無敵になる"
          className={btnCls(perf)}
          onClick={() => actRef.current("dodge")}
        >
          回避
        </button>
        <button
          type="button"
          aria-label="ガードする（長押し、上キーでも可）。受ける傷が減るが武器は撃てない"
          className={btnCls(perf)}
          onPointerDown={() => actRef.current("guardOn")}
          onPointerUp={() => actRef.current("guardOff")}
          onPointerLeave={() => actRef.current("guardOff")}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") actRef.current("guardOn"); }}
          onKeyUp={() => actRef.current("guardOff")}
        >
          ガード（長押し）
        </button>
        <button
          type="button"
          aria-label={musicOff ? "音楽を流す" : "音楽を止める"}
          className={btnCls(perf)}
          onClick={() => {
            const next = !musicOff;
            setMusicOff(next);
            musicOffRef.current = next;
          }}
        >
          {musicOff ? "音楽を流す" : "音楽を止める"}
        </button>
        <button
          type="button"
          aria-label={retreatArm ? "本当に撤退して精算する" : "撤退して精算する"}
          className={btnCls(perf)}
          onClick={() => {
            if (retreatArm) actRef.current("retreat");
            else setRetreatArm(true);
          }}
        >
          {retreatArm ? "本当に撤退する" : "撤退"}
        </button>
      </div>
      )}
      <Msg perf={perf}>
        動いている間だけ武器が真上へ撃つ。ボスの真下へ回り込んで撃ち、予告の名前と赤い範囲を見て回避かガード、隙に核を撃ち込む。長く動かないとボスが去って得点0
      </Msg>
    </div>
  );
}

export function BossGame(props: PveGameProps) {
  const [tier, setTier] = useState(() =>
    Math.min(8, Math.max(1, (props.bossBestTier ?? 0) + 1)));
  const [mode, setMode] = useState<BossFightMode>("single");
  // 真剣勝負 only against a boss already beaten; picking
  // an unbeaten one falls back to a plain fight.
  const effectiveMode: BossFightMode =
    mode === "shin" && tier > (props.bossBestTier ?? 0)
      ? "single" : mode;
  return (
    <PveGate
      game={props}
      title="星屑ボス討伐"
      hpExp={0.85}
      header={(
        <BossPermanentPanel
          {...props} tier={tier} setTier={setTier}
          mode={mode} setMode={setMode}
        />
      )}
    >
      {(loadout) => (
        <BossInner {...props} loadout={loadout} tier={tier}
          fightMode={effectiveMode} />
      )}
    </PveGate>
  );
}

// ---------- 星屑弾幕サバイバル ----------

function DanmakuInner(props: PveGameProps & { loadout: Loadout }) {
  const { perf, power, fee, onFinish, loadout } = props;
  const threat = loadout.threat;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, time: 60, lives: 3 + Math.floor(power / 3), kills: 0 });
  const doneRef = useRef(false);
  const stateRef = useRef({
    x: W / 2, y: H - 70, enemies: [] as Monster[],
    shots: [] as Shot[],
    bullets: [] as { x: number; y: number; vx: number; vy: number }[],
    score: 0, kills: 0, lives: 3 + Math.floor(power / 3),
    invulnUntil: 0, elapsed: 0,
    lastInputAt: performance.now(), swingUntil: 0,
  });

  useEffect(() => {
    const s = stateRef.current;
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      s.score = Math.round(s.score);
      onFinish(s.score, Math.min(1, s.score / 1750), note);
    };
    let raf = 0;
    let last = performance.now();
    let lastSpawn = 0;
    let lastShot = 0;
    let lastHud = 0;
    const hurt = (m: Monster, dmg: number, slow: number, now: number) => {
      if (m.hp <= 0) return;
      m.hp -= dmg;
      if (slow > 0) m.slowUntil = Math.max(m.slowUntil, now + slow * 1000);
      if (m.hp <= 0) {
        s.kills += 1;
        s.score += Math.round(36 / threat.killDiv);
      }
    };
    const step = () => { const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      s.elapsed += dt; const elapsed = s.elapsed;
      s.score += 7 * dt;
      if (elapsed >= 60) {
        s.score += 150;
        finish(`弾幕サバイバル 60秒生き残った！ ${s.score}点（${s.kills}機撃墜）`);
        return;
      }
      if (now - lastSpawn >
          Math.max(480, 1050 - elapsed * 9) / Math.pow(threat.off, 0.35)) {
        lastSpawn = now;
        const hp = 26 * (1 + elapsed / 50) * threat.hp;
        s.enemies.push({
          x: 50 + Math.random() * (W - 100), y: -30,
          hp, maxHp: hp,
          speed: (62 + Math.random() * 46) * Math.pow(threat.off, 0.4),
          big: false, slowUntil: 0, phase: Math.random() * 6.28,
        });
      }
      const weapon = loadout.currentRef.current;
      const active = now - s.lastInputAt < 2500;
      const swapReady = now - loadout.swapAtRef.current >= 180;
      if (active && swapReady && now - lastShot > weapon.cd * 1000) {
        if (weapon.kind === "ranged") {
          lastShot = now;
          s.shots.push(...makeShots(weapon, s.x, s.y - 24, -Math.PI / 2, 1, power));
        } else if (s.enemies.some((e) =>
            inReach(weapon, s.x, s.y, -Math.PI / 2, e.x, e.y, 24))) {
          lastShot = now;
          s.swingUntil = now + 190;
          for (const e of s.enemies)
            if (inReach(weapon, s.x, s.y, -Math.PI / 2, e.x, e.y, 24))
              hurt(e, weapon.dmg * (1 + power * 0.12), weapon.slow, now);
        }
      }
      for (const e of s.enemies) {
        const slowed = now < e.slowUntil;
        e.y += e.speed * (slowed ? 0.45 : 1) * dt;
        // strafe: weave, and slide toward the player's
        // column so sitting in one lane stops working
        const hunt = Math.max(-46, Math.min(46, (s.x - e.x) * 0.35));
        e.x += (Math.sin(elapsed * 2.4 + e.phase) * 52 + hunt) *
          dt * (slowed ? 0.45 : 1);
        e.x = Math.max(30, Math.min(W - 30, e.x));
        if (Math.random() < dt * (0.16 + elapsed / 160) * Math.pow(threat.off, 0.3)) {
          const dx = s.x - e.x;
          const dy = s.y - e.y;
          const len = Math.hypot(dx, dy) || 1;
          const bSpeed = 190 * Math.pow(threat.off, 0.35);
          s.bullets.push({
            x: e.x, y: e.y + 18,
            vx: (dx / len) * bSpeed, vy: (dy / len) * bSpeed,
          });
        }
      }
      s.shots = s.shots.filter((shot) => {
        const near = s.enemies
          .filter((e) => e.hp > 0)
          .sort((a, b) => Math.hypot(a.x - shot.x, a.y - shot.y) -
            Math.hypot(b.x - shot.x, b.y - shot.y))[0];
        const alive = stepShot(shot, dt, near
          ? { x: near.x, y: near.y, vx: 0, vy: near.speed } : null);
        if (!alive) return false;
        const hit = s.enemies.find((e) =>
          e.hp > 0 && shotNear(shot, e.x, e.y, 27));
        if (hit) {
          hurt(hit, shot.dmg, shot.slow, now);
          if (shot.splash > 0)
            for (const e of s.enemies)
              if (e !== hit && e.hp > 0 &&
                  Math.hypot(e.x - hit.x, e.y - hit.y) <= shot.splash)
                hurt(e, shot.dmg * 0.6, shot.slow, now);
          return false;
        }
        return true;
      });
      s.enemies = s.enemies.filter((e) => e.hp > 0 && e.y < H + 40);
      for (const b of s.bullets) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (now > s.invulnUntil &&
            Math.hypot(b.x - s.x, b.y - s.y) < 21) {
          b.y = H + 999;
          s.lives -= 1;
          s.invulnUntil = now + 1400;
          if (s.lives <= 0) {
            finish(`弾幕サバイバル 撃墜された… ${s.score}点（${s.kills}機撃墜）`);
            return;
          }
        }
      }
      s.bullets = s.bullets.filter((b) => b.y < H + 30 && b.x > -30 && b.x < W + 30);
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.fillStyle = perf ? "#ffffff" : "#0a1030";
        ctx.fillRect(0, 0, W, H);
        for (const e of s.enemies) {
          ctx.fillStyle = now < e.slowUntil ? "#4fc3f7" : "#43a047";
          ctx.beginPath();
          ctx.arc(e.x, e.y, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "900 20px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("敵", e.x, e.y + 7);
        }
        if (weapon.kind === "melee")
          drawReach(ctx, s.x, s.y, -Math.PI / 2, weapon.range, weapon.splash, now < s.swingUntil);
        drawShots(ctx, s.shots, perf);
        ctx.fillStyle = "#ef5350";
        for (const b of s.bullets) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, 8, 0, Math.PI * 2);
          ctx.fill();
        }
        const blink = now < s.invulnUntil && Math.floor(now / 120) % 2 === 0;
        if (!blink) {
          ctx.fillStyle = "#4fc3f7";
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - 28);
          ctx.lineTo(s.x - 24, s.y + 20);
          ctx.lineTo(s.x + 24, s.y + 20);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "900 17px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("狐", s.x, s.y + 12);
        }
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({
          score: s.score, time: Math.max(0, 60 - Math.floor(elapsed)),
          lives: s.lives, kills: s.kills,
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveTo = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    stateRef.current.x = Math.max(30, Math.min(W - 30,
      ((clientX - rect.left) / rect.width) * W));
    stateRef.current.y = Math.max(60, Math.min(H - 34,
      ((clientY - rect.top) / rect.height) * H));
    stateRef.current.lastInputAt = performance.now();
  };
  return (
    <div className="mt-2">
      <Hud perf={perf}>
        <span>弾幕サバイバル 残り{hud.time}秒</span>
        <span>得点 {hud.score}</span>
        <span>ライフ {hud.lives}</span>
        <span>撃墜 {hud.kills}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="弾幕サバイバルの画面。指やマウスで自機を動かして弾をよける。動いている間だけ武器が撃つ"
        onPointerDown={(e) => moveTo(e.clientX, e.clientY)}
        onPointerMove={(e) => { if (e.buttons > 0) moveTo(e.clientX, e.clientY); }}
      />
      <Msg perf={perf}>動いている間だけ武器が撃つ。赤い弾をよけて生き残ろう。近距離武器は黄色い範囲を薙ぐ</Msg>
    </div>
  );
}

export function DanmakuGame(props: PveGameProps) {
  return (
    <PveGate game={props} title="星屑弾幕サバイバル" hpExp={0.5}>
      {(loadout) => <DanmakuInner {...props} loadout={loadout} />}
    </PveGate>
  );
}

// ---------- 星屑狙撃ミッション ----------

interface SnipeTarget { x: number; y: number; vx: number; vy: number; r: number; gold: boolean; born: number; turnAt: number }

function SniperInner(props: PveGameProps & { loadout: Loadout }) {
  const { perf, power, fee, onFinish, loadout } = props;
  const threat = loadout.threat;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, ammo: 10, time: 45, hits: 0 });
  const doneRef = useRef(false);
  const stateRef = useRef({
    targets: [] as SnipeTarget[], score: 0, hits: 0,
    ammo: 10, elapsed: 0,
    pops: [] as { x: number; y: number; text: string; until: number }[],
    slashAt: { x: 0, y: 0, until: 0, range: 0 },
  });

  useEffect(() => {
    const s = stateRef.current;
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onFinish(s.score, Math.min(1, s.score / 1200),
        `狙撃ミッション ${s.hits}発命中で${s.score}点`);
    };
    let raf = 0;
    let last = performance.now();
    let lastSpawn = 0;
    let lastHud = 0;
    const step = () => { const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      s.elapsed += dt; const elapsed = s.elapsed;
      if (elapsed >= 45) { finish(); return; }
      if (now - lastSpawn > 1550 / Math.pow(threat.off, 0.2) && s.targets.length < 3) {
        lastSpawn = now;
        const gold = Math.random() < 0.16;
        s.targets.push({
          x: 70 + Math.random() * (W - 140),
          y: 70 + Math.random() * (H - 150),
          vx: (Math.random() * 2 - 1) * (70 + elapsed * 2.4) * Math.pow(threat.off, 0.5),
          vy: (Math.random() * 2 - 1) * 46,
          r: gold ? 30 : 42, gold, born: now,
          turnAt: now + 700 + Math.random() * 900,
        });
      }
      for (const t of s.targets) {
        // targets jink: direction changes on their own
        // rhythm, faster as the mission goes on
        if (now > t.turnAt) {
          t.turnAt = now + Math.max(420, 1100 - elapsed * 14) *
            (0.6 + Math.random() * 0.8);
          const sp = (80 + elapsed * 2.6) * Math.pow(threat.off, 0.5);
          const a = Math.random() * Math.PI * 2;
          t.vx = Math.cos(a) * sp;
          t.vy = Math.sin(a) * sp * 0.55;
        }
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        if (t.x < 50 || t.x > W - 50) { t.vx = -t.vx; t.x = Math.max(50, Math.min(W - 50, t.x)); }
        if (t.y < 56 || t.y > H - 70) { t.vy = -t.vy; t.y = Math.max(56, Math.min(H - 70, t.y)); }
      }
      s.targets = s.targets.filter((t) => now - t.born < 3400 / Math.pow(threat.off, 0.3));
      s.pops = s.pops.filter((p) => p.until > now);
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.fillStyle = perf ? "#ffffff" : "#1d2b45";
        ctx.fillRect(0, 0, W, H);
        for (const t of s.targets) {
          const rings: [number, string][] = t.gold
            ? [[1, "#f9a825"], [0.66, "#fff8e1"], [0.34, "#e53935"]]
            : [[1, "#eceff1"], [0.66, "#37474f"], [0.34, "#e53935"]];
          for (const [scale, color] of rings) {
            ctx.beginPath();
            ctx.arc(t.x, t.y, t.r * scale, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
          }
        }
        if (now < s.slashAt.until) {
          ctx.fillStyle = "rgba(249,168,37,0.35)";
          ctx.beginPath();
          ctx.arc(s.slashAt.x, s.slashAt.y, s.slashAt.range * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.font = "900 28px sans-serif";
        ctx.textAlign = "center";
        for (const p of s.pops) {
          ctx.fillStyle = "#ffd54f";
          ctx.fillText(p.text, p.x, p.y);
        }
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({
          score: s.score, ammo: s.ammo,
          time: Math.max(0, 45 - Math.floor(elapsed)), hits: s.hits,
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shotAtRef = useRef(0);
  const reloadUntilRef = useRef(0);
  const shoot = (clientX: number, clientY: number) => {
    const s = stateRef.current;
    const now = performance.now();
    if (doneRef.current || s.ammo <= 0 || now < reloadUntilRef.current) return;
    const weapon = loadout.currentRef.current;
    if (now - shotAtRef.current < Math.max(550, weapon.cd * 1000)) return;
    if (now - loadout.swapAtRef.current < 180) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    shotAtRef.current = now;
    let x = ((clientX - rect.left) / rect.width) * W;
    let y = ((clientY - rect.top) / rect.height) * H;
    s.ammo -= 1;
    const hit = [...s.targets]
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (weapon.kind === "melee") {
      // the slash circle drawn on tap is the judged area:
      // a target counts when its centre ring enters it
      s.slashAt = { x, y, until: now + 240, range: weapon.range };
    } else if (hit && Math.hypot(hit.x - x, hit.y - y) <= hit.r * 1.8) {
      // slight homing, same spirit as the duel: the shot
      // bends partway toward a near target, never onto a
      // far one, so a wild tap still misses
      x += (hit.x - x) * 0.35;
      y += (hit.y - y) * 0.35;
    }
    const dist = hit
      ? Math.max(0, Math.hypot(hit.x - x, hit.y - y) -
          (weapon.kind === "melee" ? weapon.range * 0.45 : 0))
      : Infinity;
    if (hit && dist <= hit.r) {
      const d = dist / hit.r;
      const base = d < 0.34 ? 42 : d < 0.66 ? 25 : 13;
      const gained = Math.round(
        base * (hit.gold ? 2 : 1) * (1 + power * 0.008) * threat.snipeMul);
      s.score += gained;
      s.hits += 1;
      s.pops.push({
        x: hit.x, y: hit.y - hit.r - 8,
        text: d < 0.34 ? `真ん中！ +${gained}` : `+${gained}`,
        until: now + 900,
      });
      s.targets = s.targets.filter((t) => t !== hit);
    } else {
      s.pops.push({ x, y, text: "はずれ", until: now + 600 });
    }
    setHud((h) => ({ ...h, score: s.score, ammo: s.ammo, hits: s.hits }));
  };
  const reload = () => {
    const s = stateRef.current;
    if (doneRef.current) return;
    s.ammo = 10;
    s.score = Math.max(0, s.score - 120);
    reloadUntilRef.current = performance.now() + 2000;
    setHud((h) => ({ ...h, ammo: s.ammo, score: s.score }));
  };
  return (
    <div className="mt-2">
      <Hud perf={perf}>
        <span>狙撃ミッション 残り{hud.time}秒</span>
        <span>得点 {hud.score}</span>
        <span>弾 {hud.ammo}</span>
        <span>命中 {hud.hits}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="狙撃ミッションの画面。的をタップして撃つ。近距離武器はタップした場所を薙ぐ"
        onPointerDown={(e) => shoot(e.clientX, e.clientY)}
      />
      <div className="mt-2 flex justify-center">
        <button type="button" aria-label="リロードする（得点-120、2秒撃てない）" className={btnCls(perf)} onClick={reload}>
          リロード（-120点）
        </button>
      </div>
      <Msg perf={perf}>真ん中42点、金の的は2倍。弾は少しだけ的へ曲がる。強い武器ほど的が速く、得点も少し上がる</Msg>
    </div>
  );
}

export function SniperGame(props: PveGameProps) {
  return (
    <PveGate game={props} title="星屑狙撃ミッション">
      {(loadout) => <SniperInner {...props} loadout={loadout} />}
    </PveGate>
  );
}

// ---------- 星屑剣戟アリーナ ----------
// One-on-one duels against eight named swordsmen. No
// instant death either way: every hit is capped at a
// slice of the receiver's max HP, both sides carry HP
// and stamina, and the bout turns on 間合い, reading the
// 構え, guard / dodge timing, and countering into the
// recovery. The swordsman reads habits inside the bout
// (early guard, early dodge, attack spam, retreat) and
// learns across rematches (play.ts). Duel weapons stay
// usable: damage is normalised on a log scale with a
// hard cap, so a dear weapon tilts the duel without
// ending it in one swing; ranged weapons shoot and can
// be guarded more easily. 剣の星屑 carried home buys
// permanent upgrades that survive rebirth.

interface SlashParticle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; color: string; size: number;
}
interface SlashPopup { x: number; y: number; text: string; color: string; size: number; life: number }
interface SlashProj { x: number; vx: number; from: "me" | "cpu"; dmg: number }

const SLASH_TIME = 99;
const GROUND_Y = H - 84;

type SlashMode = "single" | "streak" | "shin";

function SlashPermanentPanel(props: PveGameProps & {
  tier: number; setTier: (t: number) => void;
  mode: SlashMode; setMode: (m: SlashMode) => void;
}) {
  const { perf } = props;
  const shards = props.slashShards ?? 0;
  const levels = props.slashUpgrades ?? {};
  const best = props.slashBestTier ?? 0;
  const unlocked = Math.min(8, best + 1);
  const opp = SLASH_OPPONENTS[props.tier - 1] as SlashOpponentDef;
  const rematchLv = props.slashTierWins?.[String(props.tier)] ?? 0;
  return (
    <div
      className={`mt-2 rounded-2xl p-2 ${perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/10 text-white"}`}
      role="group"
      aria-label="剣戟アリーナの相手選択と永続強化。剣の星屑で買えて消えない"
    >
      <p className={`text-center font-black leading-tight ${perf ? "text-[1.125rem]" : "text-[1rem]"}`}>
        1対1で8人の剣士に挑む。勝つと次の剣士と舞台が開く（開いている剣士 {unlocked}/8人）
        <span className="tabular-nums"> ・ 剣の星屑 {shards}個</span>
        {best > 0 && (
          <span className="tabular-nums">
            {" "}・ 最高到達 {SLASH_OPPONENTS[best - 1]?.name}撃破
          </span>
        )}
        {(props.slashBestWinSec ?? 0) > 0 && (
          <span className="tabular-nums">
            {" "}・ 最速勝利 {Math.round(props.slashBestWinSec as number)}秒
          </span>
        )}
        {(props.slashStreakBest ?? 0) > 0 && (
          <span className="tabular-nums">
            {" "}・ 勝ち抜き最高{props.slashStreakBest}連勝
          </span>
        )}
        {(props.slashShinBestTier ?? 0) > 0 && (
          <span>
            {" "}・ 真剣勝負の最高撃破{" "}
            {SLASH_OPPONENTS[(props.slashShinBestTier as number) - 1]?.name}
          </span>
        )}
      </p>
      <div className="mt-1 grid grid-cols-4 gap-1.5" role="group" aria-label="剣士の一覧">
        {SLASH_OPPONENTS.map((o) => {
          const locked = o.tier > unlocked;
          const wins = props.slashTierWins?.[String(o.tier)] ?? 0;
          return (
            <button
              key={o.tier}
              type="button"
              disabled={locked}
              aria-pressed={o.tier === props.tier}
              aria-label={locked
                ? `${o.tier}人目 ${o.title} ${o.name}はまだ開いていない。前の剣士に勝つと開く`
                : `${o.tier}人目 ${o.title} ${o.name}と1対1で戦う。舞台は${o.stage}。得意技は${o.specialName}${wins > 0 ? `。再戦学習の段階${wins}` : ""}`}
              className={`rounded-xl px-1 py-1.5 font-black leading-tight ${
                o.tier === props.tier
                  ? "bg-[#f9a825] text-[#263238]"
                  : locked
                    ? perf ? "bg-[#cfd8dc] text-[#78909c]" : "bg-white/5 text-white/40"
                    : perf ? "bg-white text-[#102027]" : "bg-white/12 text-white"
              } ${perf ? "text-[1rem]" : "text-[0.9062rem]"}`}
              onClick={() => props.setTier(o.tier)}
            >
              <span className="block text-[0.6875rem] font-black opacity-80">{o.tier}人目{o.tier < 8 ? " →" : ""}</span>
              {locked ? "？？？" : o.name}
              <span className="block text-[0.7188rem] font-bold opacity-85">
                {locked ? "未解放" : wins > 0 ? `再戦の段階${wins}` : o.title}
              </span>
            </button>
          );
        })}
      </div>
      <p className={`mt-1 text-center font-bold leading-tight ${perf ? "text-[0.9375rem]" : "text-[0.8438rem]"}`} role="status">
        {opp.tier}人目 {opp.title} {opp.name} ・ 舞台 {opp.stage} ・ 得意技 {opp.specialName}
        {rematchLv > 0 ? ` ・ 再戦学習の段階${rematchLv}（体と一太刀が重く、構えが短く、読みが鋭い）` : ""}
        <span className="block opacity-85">{opp.trait}</span>
        <span className="block opacity-85">
          間合いを測り、構えを見てガードか回避、隙に反撃。一太刀では決まらず、体力とスタミナの削り合いになる
        </span>
      </p>
      <div className="mt-1.5 grid grid-cols-3 gap-1.5" role="group" aria-label="戦い方を選ぶ">
        {([
          ["single", "一騎打ち", "選んだ剣士と1戦"],
          ["streak", "勝ち抜き挑戦", "体力を引き継いで8人目まで"],
          ["shin", "真剣勝負", "一度勝った相手に再戦学習+1段階"],
        ] as const).map(([m, label, sub]) => (
          <button
            key={m}
            type="button"
            aria-pressed={props.mode === m}
            aria-label={`${label}。${sub}`}
            className={`rounded-xl px-1 py-1.5 font-black leading-tight ${
              props.mode === m
                ? "bg-[#c62828] text-white"
                : perf ? "bg-white text-[#102027]" : "bg-white/12 text-white"
            } ${perf ? "text-[1rem]" : "text-[0.9062rem]"}`}
            onClick={() => props.setMode(m)}
          >
            {label}
            <span className="block text-[0.7188rem] font-bold opacity-85">{sub}</span>
          </button>
        ))}
      </div>
      <p className={`mt-1 text-center font-bold leading-tight ${perf ? "text-[0.9375rem]" : "text-[0.8438rem]"}`} role="status">
        {props.mode === "streak"
          ? `${opp.name}から上の剣士へ進む。勝つたびに体力が3割戻り、切り上げるか続けるか選べる。負けると終わりで、得点は勝った試合の平均に連勝の上乗せ。剣の星屑は連勝の分だけ余分に持ち帰る`
          : props.mode === "shin"
            ? props.tier <= best
              ? `真剣勝負は${opp.name}が再戦学習を1段階多く積んだ状態で挑んでくる。剣の星屑は1.5倍持ち帰れる`
              : `真剣勝負は一度勝った相手だけに挑める。${opp.name}にはまだ勝っていないため一騎打ちになる`
            : "一騎打ちは選んだ剣士との1戦。勝つと次の剣士と舞台が開く"}
      </p>
      <p className={`mt-0.5 text-center font-bold leading-tight opacity-85 ${perf ? "text-[0.875rem]" : "text-[0.7812rem]"}`}>
        得点は永続強化と道具の分だけ割り引いて換算する。強化は勝ちやすさと剣の星屑に効く
      </p>
      <div className="mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {SLASH_UPGRADES.map((def) => {
          const lv = levels[def.id] ?? 0;
          const cost = slashUpgradeCost(def, lv);
          const afford = shards >= cost;
          return (
            <div key={def.id} className={`flex items-center gap-1.5 rounded-xl px-2 py-1 ${perf ? "bg-white" : "bg-white/10"}`}>
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[1rem] font-black text-white"
                style={{ background: def.color }}
                aria-hidden="true"
              >
                {def.mark}
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className={`block truncate font-black ${perf ? "text-[0.9375rem]" : "text-[0.875rem]"}`}>
                  {def.name} 段階{lv}
                </span>
                <span className={`block font-bold leading-tight ${perf ? "text-[0.7812rem]" : "text-[0.7188rem]"} opacity-85`}>
                  {slashUpgradeText(def.id, lv)}
                  {" → "}
                  {slashUpgradeText(def.id, lv + 1)}
                </span>
              </span>
              <button
                type="button"
                disabled={!afford}
                aria-label={`${def.name}を剣の星屑${cost}個で強化する（いま段階${lv}、${slashUpgradeText(def.id, lv + 1)}になる）${afford ? "" : "。剣の星屑が足りない"}`}
                className={`shrink-0 rounded-full px-2.5 py-1.5 font-black tabular-nums ${afford ? "text-white active:scale-[0.97]" : perf ? "bg-[#cfd8dc] text-[#607d8b]" : "bg-white/10 text-white/45"} ${perf ? "text-[0.9375rem]" : "text-[0.875rem]"}`}
                style={afford ? { background: def.color } : undefined}
                onClick={() => props.onBuySlashUpgrade?.(def.id)}
              >
                {cost}個
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface SlashStyle {
  lean: number; // resting forward lean
  bladeLen: number;
  bladeW: number; // blade breadth
  curve: number; // blade curvature
  pattern: "plain" | "stripes" | "dots" | "chevron" | "waves";
  hair: "tuft" | "spike" | "long" | "smooth";
  sleeve: "wide" | "narrow";
  twin: boolean; // short blade in the off hand
  sheath: boolean; // scabbard at the waist
  tail: boolean;
  eye: "round" | "sharp" | "calm";
}
// One silhouette per swordsman: stance, blade, robe
// pattern, hair and gear differ, so the eight read as
// eight people before their name plates are read.
const SLASH_STYLES: SlashStyle[] = [
  { lean: 0.04, bladeLen: 88, bladeW: 5, curve: 4, pattern: "plain",
    hair: "tuft", sleeve: "narrow", twin: false, sheath: false,
    tail: true, eye: "round" }, // ハジメ
  { lean: 0.1, bladeLen: 80, bladeW: 4, curve: 7, pattern: "stripes",
    hair: "long", sleeve: "narrow", twin: true, sheath: false,
    tail: true, eye: "sharp" }, // ツバサ
  { lean: 0.02, bladeLen: 96, bladeW: 10, curve: 2, pattern: "chevron",
    hair: "spike", sleeve: "wide", twin: false, sheath: false,
    tail: false, eye: "sharp" }, // ゴウテツ
  { lean: -0.02, bladeLen: 90, bladeW: 6, curve: 3, pattern: "dots",
    hair: "smooth", sleeve: "wide", twin: false, sheath: true,
    tail: false, eye: "calm" }, // タテハ
  { lean: 0.08, bladeLen: 86, bladeW: 4, curve: 9, pattern: "waves",
    hair: "long", sleeve: "narrow", twin: false, sheath: true,
    tail: true, eye: "sharp" }, // カゲロウ
  { lean: 0.12, bladeLen: 82, bladeW: 4.5, curve: 6, pattern: "stripes",
    hair: "spike", sleeve: "narrow", twin: true, sheath: false,
    tail: true, eye: "sharp" }, // ライカ
  { lean: 0.05, bladeLen: 104, bladeW: 5, curve: 5, pattern: "waves",
    hair: "smooth", sleeve: "wide", twin: false, sheath: true,
    tail: false, eye: "calm" }, // ホシカゲ
  { lean: 0.03, bladeLen: 108, bladeW: 6, curve: 5, pattern: "chevron",
    hair: "long", sleeve: "wide", twin: false, sheath: true,
    tail: false, eye: "calm" }, // 星剣王
];
const FOX_STYLE: SlashStyle = {
  lean: 0.06, bladeLen: 90, bladeW: 5, curve: 5, pattern: "plain",
  hair: "tuft", sleeve: "narrow", twin: false, sheath: false,
  tail: true, eye: "round",
};

function SlashInner(props: PveGameProps & {
  loadout: Loadout; tier: number; mode: SlashMode;
}) {
  const { perf, light, power, fee, loadout, mode } = props;
  const muted = props.muted ?? false;
  const up = props.slashUpgrades ?? {};
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [boutTier, setBoutTier] = useState(props.tier);
  const [between, setBetween] = useState(false);
  const oppNow = SLASH_OPPONENTS[boutTier - 1] as SlashOpponentDef;
  const [msg, setMsg] = useState(
    `${oppNow.stage}。${oppNow.title} ${oppNow.name}と対峙する`);
  const [musicOff, setMusicOff] = useState(false);
  const musicOffRef = useRef(false);
  const [hud, setHud] = useState({
    time: SLASH_TIME, meHp: 120, meMax: 120,
    cpuHp: oppNow.hp, cpuMax: oppNow.hp,
    meStam: 100, stamMax: 100, cpuStam: 100, counters: 0,
    shards: 0, wins: 0,
  });
  const doneRef = useRef(false);
  const onFinishRef = useRef(props.onFinish);
  onFinishRef.current = props.onFinish;
  const sRef = useRef({
    clockMs: 0, boutStartMs: 0,
    phase: "intro" as "intro" | "fight" | "between" | "done",
    tier: props.tier,
    meX: 210, cpuX: 510, meHp: 120, meMax: 120,
    cpuHp: oppNow.hp, cpuMax: oppNow.hp,
    meStam: 100, stamMax: 100, cpuStam: 100,
    guarding: false, guardSince: -9999, dodgeUntil: 0, dodgeAt: -9999,
    dodgeCdUntil: 0, dodgeDir: -1, atkAt: -9999, atkAnimAt: -9999,
    hurtAt: -9999, guardHitAt: -9999, moveDir: 0, staggerUntil: 0,
    cpuMode: "idle" as
      "idle" | "telegraph" | "strike" | "recover" | "guard" | "stagger",
    cpuModeAt: 0, cpuModeDur: 1, cpuAtk: "normal" as string,
    cpuFeintRolled: false, cpuSecond: false, cpuSpecialCdUntil: 0,
    cpuHurtAt: -9999, cpuAtkAnimAt: -9999, cpuGuardHitAt: -9999,
    dealt: 0, counters: 0, perfects: 0, hitsLanded: 0, hitsTaken: 0,
    guardCount: 0, dodgeCount: 0, attackCount: 0, retreatMs: 0,
    neutralStreak: 0, earlyGuard: 0, earlyDodge: 0,
    // run totals across bouts （勝ち抜き挑戦）
    wins: 0, wonScores: [] as number[], beatenTiers: [] as number[],
    totalShards: 0, totalCounters: 0, totalPerfects: 0,
    fastestWinSec: 0, boutEnding: false,
    shakeUntil: 0, shakeMag: 0, hitstopUntil: 0,
    parts: [] as SlashParticle[], popups: [] as SlashPopup[],
    projs: [] as SlashProj[],
    rings: [] as { x: number; y: number; at: number; color: string }[],
    act: (_a: string): void => undefined,
  });

  useEffect(() => {
    const s = sRef.current;
    let opp = SLASH_OPPONENTS[props.tier - 1] as SlashOpponentDef;
    let rematchLv = 0;
    let teleBase = 0.6;
    let guardP = 0.2;
    let feintP = 0;
    let counterP = 0.3;
    let cpuDmg = 10;
    s.meMax = 120 + slashBodyBonus(up["body"] ?? 0);
    s.meHp = s.meMax;
    s.stamMax = 100 + slashMindBonus(up["mind"] ?? 0);
    s.meStam = s.stamMax;
    const harvestMul = slashHarvestMul(up["harvest"] ?? 0);
    const footMul = slashFootMul(up["foot"] ?? 0);
    const dodgeSec = slashDodgeSec(up["foot"] ?? 0);
    const chipMul = slashGuardChipMul(up["guard"] ?? 0);
    const counterBonusSec = slashCounterSec(up["mind"] ?? 0);
    const weaponDmg = () => {
      const w = loadout.currentRef.current;
      const dps = (w.dmg * w.pellets) / Math.max(0.1, w.cd);
      const bonus = Math.min(7, 4 * Math.log10(1 + dps / 25));
      return (12 + power * 0.35 + bonus) * slashBladeMul(up["blade"] ?? 0);
    };
    const setupBout = (tier: number, heal: boolean) => {
      s.tier = tier;
      opp = SLASH_OPPONENTS[tier - 1] as SlashOpponentDef;
      rematchLv = (props.slashTierWins?.[String(tier)] ?? 0) +
        (mode === "shin" ? SLASH_SHIN_REMATCH_BONUS : 0);
      const scale = slashRematchScale(rematchLv);
      s.cpuMax = Math.round(opp.hp * scale);
      s.cpuHp = s.cpuMax;
      s.cpuStam = 100;
      teleBase = slashTelegraphSec(opp.telegraphSec, power, rematchLv);
      guardP = slashGuardP(opp.guardP, rematchLv);
      feintP = slashFeintP(opp.feintP, rematchLv);
      counterP = slashCounterP(opp.counterP, rematchLv);
      cpuDmg = opp.dmg * scale;
      if (heal)
        s.meHp = Math.min(s.meMax, s.meHp + s.meMax * SLASH_STREAK_HEAL);
      s.meStam = s.stamMax;
      s.meX = 210;
      s.cpuX = 510;
      s.guarding = false;
      s.dodgeUntil = 0;
      s.staggerUntil = 0;
      s.moveDir = 0;
      s.cpuMode = "idle";
      s.cpuModeAt = s.clockMs;
      s.cpuModeDur = 1;
      s.cpuSecond = false;
      s.cpuSpecialCdUntil = 0;
      s.dealt = 0;
      s.counters = 0;
      s.perfects = 0;
      s.hitsLanded = 0;
      s.hitsTaken = 0;
      s.neutralStreak = 0;
      s.retreatMs = 0;
      s.projs = [];
      s.boutEnding = false;
      s.boutStartMs = s.clockMs;
      s.phase = "intro";
      setBoutTier(tier);
      setBetween(false);
      setMsg(`${opp.stage}。${opp.title} ${opp.name}と対峙する` +
        (mode === "shin" ? "。真剣勝負" : ""));
    };
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    let audio: AudioContext | null = null;
    let noiseBuf: AudioBuffer | null = null;
    const ensureAudio = (): AudioContext | null => {
      if (perf || muted) return null;
      try {
        audio ??= new AudioContext();
        if (audio.state === "suspended") void audio.resume();
        return audio;
      } catch { return null; }
    };
    const tone = (freq: number, dur: number, gain: number,
      type: OscillatorType = "triangle", slideTo = 0) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, ctx.currentTime);
        if (slideTo > 0)
          o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
        g.gain.setValueAtTime(gain, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        o.connect(g).connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + dur + 0.02);
      } catch { /* sound is decoration */ }
    };
    const noiseSweep = (dur: number, gain: number, from: number, to: number) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        if (!noiseBuf) {
          noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
          const d = noiseBuf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf; src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = "bandpass"; f.Q.value = 2.2;
        f.frequency.setValueAtTime(from, ctx.currentTime);
        f.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + dur * 0.35);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        src.connect(f).connect(g).connect(ctx.destination);
        src.start(); src.stop(ctx.currentTime + dur + 0.02);
      } catch { /* sound is decoration */ }
    };
    const slashSfx = () => noiseSweep(0.16, 0.14, 2600, 700);
    const clangSfx = () => { tone(1244, 0.22, 0.07, "square"); tone(1866, 0.16, 0.045, "square"); };
    const hurtSfx = () => tone(150, 0.16, 0.13, "sine", 60);
    const perfectSfx = () => { tone(1318, 0.18, 0.08); tone(1760, 0.24, 0.07); };
    // generated BGM: pentatonic plucks over a low drum.
    // 軽量 keeps drum + sparse plucks; パフォーマンス and
    // the global mute stay silent.
    let bgmTimer: number | undefined;
    const startBgm = () => {
      if (bgmTimer !== undefined || perf || muted) return;
      const ctx = ensureAudio();
      if (!ctx) return;
      let stepIdx = 0;
      let nextAt = ctx.currentTime + 0.08;
      const pluck = [440, 0, 523.3, 0, 659.3, 0, 587.3, 523.3,
        440, 0, 392, 0, 440, 0, 329.6, 0];
      const note = (freq: number, at: number, dur: number, gain: number,
        type: OscillatorType) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(gain, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + dur);
        o.connect(g).connect(ctx.destination);
        o.start(at); o.stop(at + dur + 0.02);
      };
      const tick = () => {
        if (doneRef.current) return;
        const hurt = s.meHp < s.meMax * 0.3 || s.cpuHp < s.cpuMax * 0.3;
        const stepDur = 60 / (hurt ? 132 : 112) / 2;
        while (nextAt < ctx.currentTime + 0.4) {
          if (!musicOffRef.current && s.phase === "fight") {
            const i = stepIdx % 16;
            const p = pluck[i] as number;
            if (p > 0 && (!light || i % 4 === 0))
              note(p, nextAt, stepDur * 1.6, 0.045, "triangle");
            if (i % 8 === 0) note(73.4, nextAt, 0.16, 0.12, "sine");
            if (i % 8 === 4 && !light) note(98, nextAt, 0.1, 0.06, "sine");
          }
          stepIdx += 1;
          nextAt += stepDur;
        }
      };
      bgmTimer = window.setInterval(tick, 160);
      tick();
    };
    startBgm();

    const burst = (x: number, y: number, color: string, n: number, spd: number) => {
      if (light || perf) return;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = spd * (0.3 + Math.random() * 0.7);
        s.parts.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
          life: 0, max: 0.45 + Math.random() * 0.4, color,
          size: 2 + Math.random() * 3.5,
        });
      }
    };
    const popup = (x: number, y: number, text: string, color: string, size = 34) => {
      s.popups.push({ x, y, text, color, size, life: 0 });
    };
    const ring = (x: number, y: number, color: string) => {
      if (perf) return;
      s.rings.push({ x, y, at: s.clockMs, color });
    };
    const shake = (mag: number, ms: number) => {
      if (perf) return;
      s.shakeMag = light ? mag * 0.5 : mag;
      s.shakeUntil = s.clockMs + ms;
    };
    const hitstop = (ms: number) => {
      if (perf || light) return;
      s.hitstopUntil = performance.now() + ms;
    };
    const boutShardsNow = (win: boolean) => Math.floor(
      slashShardGain(opp.tier, win, s.counters,
        s.cpuMax > 0 ? s.dealt / s.cpuMax : 0) * harvestMul);
    const shardsEstimate = () => {
      const cur = s.phase === "between" || s.phase === "done"
        ? 0 : boutShardsNow(s.cpuHp <= 0);
      const total = s.totalShards + cur +
        (mode === "streak" ? slashStreakBonusShards(s.wins) : 0);
      return mode === "shin"
        ? Math.floor(total * SLASH_SHIN_SHARD_MUL) : total;
    };
    const upgradeLvTotal = Object.values(up)
      .reduce((a, v) => a + Math.max(0, v ?? 0), 0);
    const boutScoreNow = (result: "win" | "lose" | "draw") => {
      const win = result === "win";
      const dealtCapped = Math.min(s.dealt, s.cpuMax);
      const raw = Math.round((
        dealtCapped * 0.8 + s.counters * 10 + s.perfects * 10 +
        (win ? 260 : result === "draw" ? 110 : 0) +
        (win ? Math.max(0, s.meHp) * 1.4 : 0)
      ) * slashScoreMul(opp.tier));
      // score measures the play, not the build: permanent
      // upgrades and gear divide it back down (play.ts)
      return slashConvertScore(raw, upgradeLvTotal, power);
    };
    const finishRun = (
      score: number, shards: number, note: string, win: boolean,
    ) => {
      if (doneRef.current) return;
      doneRef.current = true;
      s.phase = "done";
      setBetween(false);
      const highest = s.beatenTiers.length > 0
        ? Math.max(...s.beatenTiers) : 0;
      props.onSlashRun?.(shards, highest, s.fastestWinSec, {
        beatenTiers: [...s.beatenTiers],
        streakWins: mode === "streak" ? s.wins : 0,
        shinTier: mode === "shin" && win ? opp.tier : 0,
      });
      if (win) { tone(659, 0.3, 0.09); tone(880, 0.4, 0.09); }
      else tone(220, 0.35, 0.09, "triangle", 160);
      onFinishRef.current(score, Math.min(1, score / 1500), note);
    };
    // One bout ends: fold it into the run totals, then
    // either settle, offer the 勝ち抜き choice, or finish.
    const endBout = (result: "win" | "lose" | "draw", how: string) => {
      if (doneRef.current || s.boutEnding) return;
      s.boutEnding = true;
      const win = result === "win";
      const score = boutScoreNow(result);
      const shards = boutShardsNow(win);
      s.totalShards += shards;
      s.totalCounters += s.counters;
      s.totalPerfects += s.perfects;
      if (win) {
        s.wins += 1;
        s.wonScores.push(score);
        s.beatenTiers.push(opp.tier);
        const winSec = Math.max(1, (s.clockMs - s.boutStartMs) / 1000);
        if (s.fastestWinSec <= 0 || winSec < s.fastestWinSec)
          s.fastestWinSec = winSec;
      }
      const label = win ? "勝ち" : result === "draw" ? "引き分け" : "負け";
      if (mode === "streak") {
        const totalShards = s.totalShards + slashStreakBonusShards(s.wins);
        if (win && opp.tier < 8) {
          s.phase = "between";
          setBetween(true);
          const next = SLASH_OPPONENTS[opp.tier] as SlashOpponentDef;
          setMsg(`${opp.name}に勝ち。${s.wins}連勝。次は${next.title} ${next.name}` +
            `（${next.stage}）。体力が3割戻る。続けるか切り上げるか選ぼう`);
          tone(659, 0.3, 0.09); tone(880, 0.4, 0.09);
          return;
        }
        const finalScore = slashStreakScore(
          s.wonScores, win ? null : score);
        const note = win
          ? `剣戟アリーナ 勝ち抜き挑戦 ${s.wins}連勝で完走` +
            `（反撃${s.totalCounters}回・完璧な受け${s.totalPerfects}回・剣の星屑+${totalShards}個） ${finalScore}点`
          : `剣戟アリーナ 勝ち抜き挑戦 ${s.wins}連勝で${opp.title} ${opp.name}に${how}${label}` +
            `（反撃${s.totalCounters}回・完璧な受け${s.totalPerfects}回・剣の星屑+${totalShards}個） ${finalScore}点`;
        finishRun(finalScore, totalShards, note, win);
        return;
      }
      const finalScore = mode === "shin"
        ? Math.round(score / SLASH_SHIN_SCORE_DIV) : score;
      const finalShards = mode === "shin"
        ? Math.floor(s.totalShards * SLASH_SHIN_SHARD_MUL)
        : s.totalShards;
      finishRun(finalScore, finalShards,
        `剣戟アリーナ ${mode === "shin" ? "真剣勝負 " : ""}` +
        `${opp.title} ${opp.name}に${how}${label}` +
        `（反撃${s.counters}回・完璧な受け${s.perfects}回・剣の星屑+${finalShards}個） ${finalScore}点`,
        win);
    };
    const cashOut = () => {
      if (doneRef.current || s.phase !== "between") return;
      const totalShards = s.totalShards + slashStreakBonusShards(s.wins);
      const finalScore = slashStreakScore(s.wonScores, null);
      finishRun(finalScore, totalShards,
        `剣戟アリーナ 勝ち抜き挑戦 ${s.wins}連勝で切り上げ` +
        `（反撃${s.totalCounters}回・完璧な受け${s.totalPerfects}回・剣の星屑+${totalShards}個） ${finalScore}点`,
        true);
    };
    const cpuTo = (mode2: typeof s.cpuMode, dur: number, now: number) => {
      s.cpuMode = mode2; s.cpuModeAt = now; s.cpuModeDur = dur;
    };
    const startTelegraph = (kind: string, now: number, fast = false) => {
      s.cpuAtk = kind;
      s.cpuFeintRolled = false;
      const dur = fast ? 0.34
        : kind === "iaido" ? Math.max(0.55, teleBase + 0.3)
        : kind === "heavy" ? teleBase + 0.18
        : kind === "wave" ? teleBase + 0.16
        : kind === "sweep" ? Math.max(0.36, teleBase - 0.05)
        : teleBase;
      cpuTo("telegraph", dur, now);
      tone(988, 0.09, 0.035, "sine");
      const names: Record<string, string> = {
        normal: `${opp.name}が構えた`, thrust: `${opp.name}の踏み込み突きの構え`,
        double: `${opp.name}の二連斬の構え`, heavy: `${opp.name}の重斬の構え。ガードも崩れる`,
        sweep: `${opp.name}の払い斬の構え。ガードでは受け切れない`,
        shadow: `${opp.name}の影分身の構え`, iaido: `${opp.name}の居合の構え。一太刀が重い`,
        wave: `${opp.name}の剣気波の構え`,
      };
      setMsg(names[kind] ?? `${opp.name}が構えた`);
    };
    const hurtCpu = (rawDmg: number, counter: boolean, now: number) => {
      // hard cap: no single hit takes more than 8% of
      // the swordsman's max HP, however strong the build
      const dmg = Math.min(rawDmg, s.cpuMax * 0.08);
      s.cpuHp -= dmg;
      s.dealt += dmg;
      s.hitsLanded += 1;
      if (counter) s.counters += 1;
      s.cpuHurtAt = now;
      s.cpuX = Math.min(W - 70, s.cpuX + (counter ? 26 : 14));
      burst(s.cpuX - 30, GROUND_Y - 110, counter ? "#ffd54f" : "#fff8e1",
        counter ? 26 : 14, 300);
      ring(s.cpuX - 26, GROUND_Y - 112, counter ? "#ffd54f" : "#fff8e1");
      if (counter) { shake(7, 190); hitstop(85); } else { shake(3, 110); hitstop(25); }
      popup(s.cpuX, GROUND_Y - 190,
        counter ? `反撃！ ${Math.round(dmg)}` : `${Math.round(dmg)}`,
        counter ? "#ffd54f" : "#fff8e1", counter ? 42 : 34);
      if (counter) perfectSfx(); else tone(196, 0.12, 0.1, "sine", 90);
      if (s.cpuHp <= 0) {
        setMsg(`${opp.name}が膝をついた！ 勝ち`);
        window.setTimeout(() => endBout("win", "斬り勝って"), 900);
        cpuTo("stagger", 99, now);
      }
    };
    const resolvePlayerHit = (rawDmg: number, ranged: boolean, now: number) => {
      if (doneRef.current || s.cpuHp <= 0 || s.boutEnding) return;
      const counterWindow = s.cpuMode === "recover" || s.cpuMode === "stagger";
      const spamRead = Math.min(0.45, s.neutralStreak * 0.09);
      const guardChance = s.cpuMode === "guard" ? 1
        : counterWindow ? 0
        : Math.min(0.92, guardP + 0.3 + spamRead + (ranged ? 0.12 : 0));
      if (Math.random() < guardChance) {
        s.neutralStreak += 1;
        const chip = Math.min(rawDmg * 0.15, s.cpuMax * 0.08);
        s.cpuHp -= chip;
        s.dealt += chip;
        s.cpuStam = Math.max(0, s.cpuStam - 20);
        s.cpuGuardHitAt = now;
        hitstop(30);
        clangSfx();
        burst(s.cpuX - 44, GROUND_Y - 110, "#b0bec5", 10, 220);
        ring(s.cpuX - 44, GROUND_Y - 112, "#b0bec5");
        popup(s.cpuX, GROUND_Y - 190, `受け止めた ${Math.round(chip)}`, "#b0bec5", 28);
        if (s.cpuStam <= 0) {
          cpuTo("stagger", 1.6, now);
          setMsg(`${opp.name}の構えが崩れた！ 反撃の好機`);
          popup(s.cpuX, GROUND_Y - 240, "構え崩れ！", "#ffd54f", 40);
        } else if (Math.random() < Math.min(0.92, counterP + 0.25) && s.cpuMode !== "telegraph") {
          startTelegraph("normal", now, true);
          setMsg(`${opp.name}が受けて返してくる`);
        } else {
          setMsg(`${opp.name}に受け止められた。隙か背後を狙おう`);
        }
        if (s.cpuHp <= 0) {
          window.setTimeout(() => endBout("win", "斬り勝って"), 900);
          cpuTo("stagger", 99, now);
        }
        return;
      }
      const counter = counterWindow;
      // a swing into a ready swordsman only grazes; the
      // real damage is the counter into the recovery
      hurtCpu(rawDmg * (counter ? 1.6 : 0.45), counter, now);
      s.neutralStreak = counter ? 0 : s.neutralStreak + 1;
      if (s.cpuMode === "telegraph" && Math.random() < Math.max(0.15, 0.45 - opp.tier * 0.03)) {
        cpuTo("recover", 0.6 + counterBonusSec, now);
        setMsg("構えを潰した！ 反撃の隙");
      } else if (!counter) {
        setMsg("当たった。構えと間合いを見て次を決めよう");
      }
    };
    const hurtMe = (rawDmg: number, kind: string, now: number) => {
      if (doneRef.current || s.meHp <= 0 || s.boutEnding) return;
      if (now < s.dodgeUntil) {
        const perfect = now - s.dodgeAt < 150;
        if (perfect) {
          s.perfects += 1;
          popup(s.meX, GROUND_Y - 200, "完璧な回避！", "#80deea", 38);
          ring(s.meX, GROUND_Y - 112, "#80deea");
          hitstop(70);
          perfectSfx();
        } else {
          popup(s.meX, GROUND_Y - 200, "よけた！", "#80deea", 32);
        }
        setMsg("よけた！ 隙に反撃しよう");
        cpuTo("recover", (perfect ? 0.8 : 0.55) + counterBonusSec, now);
        return;
      }
      if (s.guarding && now >= s.staggerUntil) {
        const perfect = now - s.guardSince < 140;
        s.guardHitAt = now;
        if (perfect && kind !== "sweep" && kind !== "heavy") {
          s.perfects += 1;
          clangSfx(); perfectSfx();
          popup(s.meX, GROUND_Y - 200, "完璧な受け！", "#ffd54f", 38);
          ring(s.meX + 40, GROUND_Y - 112, "#ffd54f");
          shake(2, 120);
          hitstop(70);
          setMsg("完璧な受け！ 大きな隙に反撃しよう");
          cpuTo("recover", 0.85 + counterBonusSec, now);
          return;
        }
        const chipMulKind = kind === "sweep" || kind === "heavy" ? 2.4 : 1;
        const chip = Math.min(rawDmg * 0.3 * chipMul * chipMulKind, s.meMax * 0.14);
        s.meHp -= chip;
        s.hitsTaken += 1;
        s.meStam = Math.max(0, s.meStam - (kind === "heavy" ? 52 : 34));
        clangSfx();
        ring(s.meX + 40, GROUND_Y - 112, "#b0bec5");
        popup(s.meX, GROUND_Y - 190, `ガード ${Math.round(chip)}`, "#b0bec5", 28);
        if (s.meStam <= 0) {
          s.staggerUntil = now + 1200;
          s.guarding = false;
          setMsg("ガードが崩れた！ 動けない");
          popup(s.meX, GROUND_Y - 240, "構え崩れ…", "#ef9a9a", 38);
        } else {
          setMsg("ガードで受けた。反撃の隙は小さい");
        }
        cpuTo("recover", 0.35, now);
      } else {
        const dmg = Math.min(rawDmg, s.meMax * 0.14);
        s.meHp -= dmg;
        s.hitsTaken += 1;
        s.hurtAt = now;
        s.meX = Math.max(60, s.meX - 30);
        hurtSfx();
        burst(s.meX + 24, GROUND_Y - 110, "#ef9a9a", 16, 280);
        ring(s.meX + 20, GROUND_Y - 112, "#ef9a9a");
        if (kind === "heavy" || kind === "iaido") { shake(8, 220); hitstop(60); }
        else hitstop(35);
        popup(s.meX, GROUND_Y - 190, `${Math.round(dmg)}`, "#ef9a9a", 38);
        setMsg("斬られた！ 構えを見てガードか回避");
        cpuTo("recover", 0.45, now);
      }
      if (s.meHp <= 0) {
        setMsg("膝をついた… 負け");
        window.setTimeout(() => endBout("lose", "斬り負けて"), 900);
      }
    };
    const act = (action: string) => {
      const now = s.clockMs;
      if (doneRef.current) return;
      if (s.phase === "between") {
        if (action === "next") setupBout(s.tier + 1, true);
        else if (action === "cashout") cashOut();
        return;
      }
      if (s.phase !== "fight") return;
      if (action === "guardOn") {
        if (!s.guarding) { s.guardCount += 1; s.guardSince = now; }
        s.guarding = true;
        return;
      }
      if (action === "guardOff") { s.guarding = false; return; }
      if (now < s.staggerUntil) { setMsg("構えが崩れて動けない"); return; }
      if (action === "dodge") {
        if (now < s.dodgeUntil || now < s.dodgeCdUntil || s.meStam < 8) return;
        s.dodgeCount += 1;
        s.meStam = Math.max(0, s.meStam - 18);
        s.dodgeAt = now;
        s.dodgeUntil = now + dodgeSec * 1000;
        s.dodgeCdUntil = now + 950;
        s.dodgeDir = s.moveDir !== 0 ? s.moveDir : -1;
        noiseSweep(0.14, 0.07, 900, 2400);
        return;
      }
      if (action === "attack") {
        const w = loadout.currentRef.current;
        const exhausted = s.meStam < 26;
        const cdMs = (w.kind === "ranged"
          ? Math.max(520, Math.min(950, w.cd * 1000)) : 650) * (exhausted ? 1.5 : 1);
        if (now - s.atkAt < cdMs) return;
        if (now - loadout.swapAtRef.current < 180) return;
        s.atkAt = now;
        s.atkAnimAt = now;
        s.attackCount += 1;
        s.meStam = Math.max(0, s.meStam - 26);
        slashSfx();
        const dmg = weaponDmg() * (exhausted ? 0.55 : 1);
        const dist = Math.abs(s.cpuX - s.meX);
        if (w.kind === "ranged") {
          s.projs.push({ x: s.meX + 34, vx: 640, from: "me", dmg });
          return;
        }
        const reach = Math.max(84, Math.min(152, w.range));
        if (dist < reach + 56) s.meX = Math.min(s.cpuX - 56, s.meX + 18);
        if (dist <= reach + 34) {
          resolvePlayerHit(dmg, false, now);
        } else {
          setMsg("空振り。間合いに入ってから斬ろう");
          if (dist < reach + 110 && opp.tier >= 3 &&
              s.cpuMode === "idle" && Math.random() < 0.4) {
            startTelegraph("normal", now, true);
            setMsg(`空振りを読まれた。${opp.name}が踏み込んでくる`);
          }
        }
      }
    };
    s.act = act;
    setupBout(props.tier, false);

    // One fighter, drawn from a style table: stance lean,
    // breathing, hakama legs that step, layered robe with
    // a pattern, fluttering cords/scarf/headband tails,
    // two-segment arms, and a tapered curved blade whose
    // angle follows the pose (raise, sweep, guard, droop).
    // パフォーマンス keeps the same silhouettes flat with
    // no pattern, gradient or flutter; 軽量 skips the
    // gradient and pattern detail.
    const drawFighter = (
      ctx: CanvasRenderingContext2D, x: number, facing: 1 | -1,
      body: string, robe: string, accent: string, size: number,
      pose: string, accessory: string, fox: boolean, flash: boolean,
      style: SlashStyle, poseAge: number, kind: string,
      nowMs: number, moving: number,
    ) => {
      const gy = GROUND_Y;
      const t = nowMs / 1000;
      const bob = pose === "idle" || pose === "guard"
        ? Math.sin(t * 2.6 + x * 0.01) * 2.2 : 0;
      const crouch = pose === "telegraph" &&
        (kind === "iaido" || kind === "sweep") ? 15
        : pose === "guard" ? 6
        : pose === "dodge" ? 10 : 0;
      let lean = style.lean;
      if (pose === "strike") lean += 0.2;
      else if (pose === "attack") lean += 0.13;
      else if (pose === "dodge") lean -= 0.24;
      else if (pose === "recover") lean -= 0.07;
      else if (pose === "stagger") lean = -0.14 + Math.sin(t * 7) * 0.045;
      else if (pose === "telegraph" && kind === "thrust") lean += 0.14;
      else if (pose === "telegraph" && kind === "heavy") lean -= 0.08;
      ctx.save();
      ctx.translate(x, gy);
      ctx.scale(facing * size, size);
      ctx.rotate(lean);
      ctx.translate(0, bob + crouch * 0.55);
      const robeFill = flash ? "#ffffff"
        : !perf && !light
          ? (() => {
              const g = ctx.createLinearGradient(0, -155, 0, 0);
              g.addColorStop(0, robe);
              g.addColorStop(1, "#101623");
              return g;
            })()
          : robe;
      const bodyFill = flash ? "#ffffff" : body;
      // tail behind the robe, swaying
      if (style.tail) {
        const sway = perf ? 0 : Math.sin(t * 2.2 + x * 0.02) * 7;
        ctx.fillStyle = bodyFill;
        ctx.beginPath();
        ctx.moveTo(-14, -72);
        ctx.quadraticCurveTo(-52, -58 + sway, -58, -18 + sway);
        ctx.quadraticCurveTo(-40, -26 + sway, -26, -44);
        ctx.quadraticCurveTo(-18, -56, -8, -58);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = flash ? "#ffffff" : "#fff3e0";
        ctx.beginPath();
        ctx.ellipse(-54, -22 + sway, 9, 13, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // shield on the back （タテハ）
      if (accessory === "shield") {
        ctx.fillStyle = flash ? "#ffffff" : "#78909c";
        ctx.beginPath();
        ctx.moveTo(-40, -156); ctx.lineTo(-8, -160);
        ctx.lineTo(-10, -82); ctx.quadraticCurveTo(-24, -62, -38, -82);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = flash ? "#ffffff" : "#455a64";
        ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(-24, -118, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = flash ? "#ffffff" : "#eceff1";
        ctx.beginPath(); ctx.arc(-24, -118, 4, 0, Math.PI * 2); ctx.fill();
      }
      // hakama legs with stepping feet
      const step = moving !== 0 && !perf
        ? Math.sin(t * 11) * 9 : 0;
      const stance = pose === "guard" || pose === "telegraph" ? 30 : 24;
      ctx.fillStyle = robeFill;
      for (const side of [-1, 1] as const) {
        const fx = side * stance + (side > 0 ? step : -step);
        const lift = moving !== 0 && !perf
          ? Math.max(0, Math.sin(t * 11 + (side > 0 ? 0 : Math.PI))) * 6 : 0;
        ctx.beginPath();
        ctx.moveTo(side * 6, -92);
        ctx.lineTo(fx + side * 13, -8 - lift);
        ctx.lineTo(fx - side * 11, -8 - lift);
        ctx.lineTo(side * -2, -60);
        ctx.closePath(); ctx.fill();
        if (!perf && !light) {
          ctx.strokeStyle = "rgba(0,0,0,0.22)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(side * 3, -88);
          ctx.lineTo(fx, -12 - lift);
          ctx.stroke();
        }
        // foot with a strap
        ctx.fillStyle = "#263238";
        ctx.beginPath();
        ctx.ellipse(fx + 4, -4 - lift, 15, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = robeFill;
      }
      // robe torso: curved sides, hem sway
      const hem = perf ? 0 : Math.sin(t * 3.1 + x * 0.015) * 3;
      const robePath = () => {
        ctx.beginPath();
        ctx.moveTo(-17, -150);
        ctx.quadraticCurveTo(0, -158, 19, -150);
        ctx.quadraticCurveTo(26, -112, 34 + hem, -64);
        ctx.lineTo(10, -58);
        ctx.lineTo(1, -84);
        ctx.lineTo(-9, -58);
        ctx.lineTo(-33 - hem, -64);
        ctx.quadraticCurveTo(-25, -112, -17, -150);
        ctx.closePath();
      };
      ctx.fillStyle = robeFill;
      robePath(); ctx.fill();
      // robe pattern, clipped to the torso
      if (!perf && !light && !flash && style.pattern !== "plain") {
        ctx.save();
        robePath(); ctx.clip();
        ctx.strokeStyle = accent;
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.4;
        if (style.pattern === "stripes") {
          ctx.lineWidth = 4;
          for (let i = -3; i <= 3; i++) {
            ctx.beginPath();
            ctx.moveTo(i * 11, -156);
            ctx.lineTo(i * 13, -56);
            ctx.stroke();
          }
        } else if (style.pattern === "dots") {
          for (let r = 0; r < 5; r++)
            for (let c = 0; c < 5; c++) {
              ctx.beginPath();
              ctx.arc(-24 + c * 12 + (r % 2) * 6, -142 + r * 19, 2.6,
                0, Math.PI * 2);
              ctx.fill();
            }
        } else if (style.pattern === "chevron") {
          ctx.lineWidth = 4;
          for (let r = 0; r < 4; r++) {
            ctx.beginPath();
            ctx.moveTo(-30, -136 + r * 22);
            ctx.lineTo(0, -122 + r * 22);
            ctx.lineTo(30, -136 + r * 22);
            ctx.stroke();
          }
        } else { // waves: overlapping arcs
          ctx.lineWidth = 2.6;
          for (let r = 0; r < 5; r++)
            for (let c = 0; c < 4; c++) {
              ctx.beginPath();
              ctx.arc(-22 + c * 15 + (r % 2) * 7, -138 + r * 18, 8,
                Math.PI, 0);
              ctx.stroke();
            }
        }
        ctx.restore();
        ctx.globalAlpha = 1;
      }
      // collar layers
      ctx.strokeStyle = flash ? "#ffffff" : "#fff8e1";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-14, -149); ctx.lineTo(3, -114); ctx.lineTo(17, -149);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-15, -150); ctx.lineTo(3, -110); ctx.lineTo(18, -150);
      ctx.stroke();
      // sash, knot and hanging cords
      const sashW = accessory === "belt" ? 17 : 11;
      ctx.fillStyle = accent;
      ctx.fillRect(-20, -98, 42, sashW);
      ctx.beginPath();
      ctx.ellipse(16, -92, 7, 6, 0.4, 0, Math.PI * 2);
      ctx.fill();
      if (!perf) {
        const sway = light ? 0 : Math.sin(t * 3.4 + x * 0.02) * 4;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(18, -88);
        ctx.quadraticCurveTo(24 + sway, -70, 20 + sway, -54);
        ctx.moveTo(13, -88);
        ctx.quadraticCurveTo(10 + sway, -72, 14 + sway, -58);
        ctx.stroke();
      }
      // scabbard at the waist
      if (style.sheath) {
        ctx.save();
        ctx.translate(-4, -92);
        ctx.rotate(0.5);
        ctx.fillStyle = flash ? "#ffffff" : "#263238";
        ctx.fillRect(-52, -4, 56, 8);
        ctx.fillStyle = accent;
        ctx.fillRect(-52, -4, 7, 8);
        ctx.restore();
      }
      // head: ears, hair, muzzle, eyes
      const hy = -172 + crouch * 0.45;
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.moveTo(-21, hy - 14); ctx.lineTo(-16, hy - 44);
      ctx.lineTo(-3, hy - 22);
      ctx.moveTo(9, hy - 24); ctx.lineTo(21, hy - 46);
      ctx.lineTo(26, hy - 16);
      ctx.closePath(); ctx.fill();
      if (!perf) {
        ctx.fillStyle = flash ? "#ffffff" : fox ? "#ffccbc" : "#f8bbd0";
        ctx.beginPath();
        ctx.moveTo(-17, hy - 20); ctx.lineTo(-14, hy - 36);
        ctx.lineTo(-7, hy - 23);
        ctx.moveTo(13, hy - 25); ctx.lineTo(19, hy - 38);
        ctx.lineTo(22, hy - 20);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = bodyFill;
      ctx.beginPath(); ctx.arc(2, hy, 25, 0, Math.PI * 2); ctx.fill();
      // cheek tufts
      ctx.beginPath();
      ctx.moveTo(-20, hy + 6); ctx.lineTo(-30, hy + 16);
      ctx.lineTo(-16, hy + 16);
      ctx.moveTo(22, hy + 8); ctx.lineTo(31, hy + 18);
      ctx.lineTo(17, hy + 17);
      ctx.closePath(); ctx.fill();
      // hair
      ctx.fillStyle = flash ? "#ffffff" : robe;
      if (style.hair === "tuft") {
        ctx.beginPath();
        ctx.moveTo(-8, hy - 22);
        ctx.quadraticCurveTo(0, hy - 38, 6, hy - 24);
        ctx.quadraticCurveTo(12, hy - 34, 14, hy - 20);
        ctx.quadraticCurveTo(2, hy - 14, -8, hy - 22);
        ctx.closePath(); ctx.fill();
      } else if (style.hair === "spike") {
        ctx.beginPath();
        ctx.moveTo(-20, hy - 14);
        ctx.lineTo(-12, hy - 34); ctx.lineTo(-4, hy - 20);
        ctx.lineTo(4, hy - 38); ctx.lineTo(10, hy - 20);
        ctx.lineTo(20, hy - 32); ctx.lineTo(24, hy - 12);
        ctx.quadraticCurveTo(2, hy - 20, -20, hy - 14);
        ctx.closePath(); ctx.fill();
      } else if (style.hair === "long") {
        const sway = perf ? 0 : Math.sin(t * 2.8 + x * 0.02) * 3;
        ctx.beginPath();
        ctx.moveTo(-22, hy - 10);
        ctx.quadraticCurveTo(-26, hy + 34, -18 + sway, hy + 52);
        ctx.lineTo(-8, hy + 30);
        ctx.quadraticCurveTo(-14, hy - 6, -6, hy - 20);
        ctx.quadraticCurveTo(8, hy - 30, 20, hy - 16);
        ctx.quadraticCurveTo(26, hy + 16, 22 + sway, hy + 40);
        ctx.lineTo(13, hy + 24);
        ctx.quadraticCurveTo(16, hy - 8, 8, hy - 16);
        ctx.quadraticCurveTo(-8, hy - 22, -22, hy - 10);
        ctx.closePath(); ctx.fill();
      } else { // smooth cap
        ctx.beginPath();
        ctx.arc(2, hy - 4, 25, Math.PI * 1.02, Math.PI * 1.98);
        ctx.quadraticCurveTo(2, hy - 26, -22, hy - 6);
        ctx.closePath(); ctx.fill();
      }
      // muzzle and nose
      ctx.fillStyle = flash ? "#ffffff" : "#fff3e0";
      ctx.beginPath();
      ctx.ellipse(15, hy + 11, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#37474f";
      ctx.beginPath();
      ctx.ellipse(25, hy + 7, 3.6, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      if (pose === "strike" || pose === "attack") {
        ctx.strokeStyle = "#37474f";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(16, hy + 16); ctx.lineTo(24, hy + 14);
        ctx.stroke();
      }
      // eye and brow by pose
      ctx.fillStyle = "#102027";
      ctx.strokeStyle = "#102027";
      if (pose === "stagger") {
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(9, hy - 6); ctx.lineTo(18, hy + 2);
        ctx.moveTo(18, hy - 6); ctx.lineTo(9, hy + 2);
        ctx.stroke();
      } else if (style.eye === "calm" && pose === "idle") {
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(8, hy - 2);
        ctx.quadraticCurveTo(14, hy + 1, 20, hy - 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.ellipse(14, hy - 2, style.eye === "sharp" ? 4.6 : 3.6,
          style.eye === "sharp" ? 2.6 : 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        if (!perf) {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.arc(15.4, hy - 3.4, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = "#102027";
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      const browTilt = pose === "telegraph" || pose === "strike" ? 5 : 2;
      ctx.beginPath();
      ctx.moveTo(6, hy - 12 + browTilt * 0.4);
      ctx.lineTo(21, hy - 12 + browTilt);
      ctx.stroke();
      // accessory
      ctx.fillStyle = accent;
      if (accessory === "headband") {
        ctx.fillRect(-23, hy - 24, 50, 10);
        ctx.beginPath(); ctx.arc(2, hy - 19, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#fff8e1"; ctx.fill();
        const sway = perf ? 0 : Math.sin(t * 4.2 + x * 0.03) * 6;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(-22, hy - 22);
        ctx.quadraticCurveTo(-38, hy - 6 + sway, -34, hy + 18 + sway);
        ctx.lineTo(-25, hy + 16 + sway);
        ctx.quadraticCurveTo(-28, hy - 4, -18, hy - 14);
        ctx.closePath(); ctx.fill();
      } else if (accessory === "ribbon") {
        const sway = perf ? 0 : Math.sin(t * 3.6) * 3;
        ctx.beginPath();
        ctx.ellipse(-16, hy - 30 + sway, 12, 7, -0.6, 0, Math.PI * 2);
        ctx.ellipse(6, hy - 34 - sway, 12, 7, 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath(); ctx.arc(-5, hy - 30, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#fff8e1"; ctx.fill();
      } else if (accessory === "mask") {
        ctx.fillStyle = flash ? "#ffffff" : "#eceff1";
        ctx.beginPath();
        ctx.ellipse(4, hy - 4, 24, 15, 0, Math.PI, 0);
        ctx.lineTo(28, hy + 4);
        ctx.quadraticCurveTo(4, hy + 12, -20, hy + 4);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = "#102027";
        ctx.beginPath();
        ctx.ellipse(14, hy - 2, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        if (!perf && !light) {
          ctx.strokeStyle = accent; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-14, hy - 14);
          ctx.quadraticCurveTo(2, hy - 20, 18, hy - 13);
          ctx.stroke();
        }
      } else if (accessory === "crown" || accessory === "starcrown") {
        ctx.beginPath();
        ctx.moveTo(-20, hy - 20); ctx.lineTo(-15, hy - 48);
        ctx.lineTo(-3, hy - 28); ctx.lineTo(6, hy - 52);
        ctx.lineTo(15, hy - 28); ctx.lineTo(25, hy - 46);
        ctx.lineTo(27, hy - 20);
        ctx.quadraticCurveTo(3, hy - 13, -20, hy - 20);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#c62828";
        ctx.beginPath(); ctx.arc(3, hy - 24, 4, 0, Math.PI * 2); ctx.fill();
        if (accessory === "starcrown") {
          const tw = perf ? 6 : 6 + Math.sin(t * 5) * 1.6;
          ctx.fillStyle = "#fff8e1";
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
            const r = i % 2 === 0 ? tw + 5 : tw * 0.45;
            const px = 4 + Math.cos(a) * r;
            const py = hy - 62 + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.fill();
        }
      } else if (accessory === "scarf") {
        ctx.beginPath();
        ctx.ellipse(2, hy + 22, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        const sway = perf ? 0 : Math.sin(t * 4.6 + x * 0.03) * 8;
        ctx.beginPath();
        ctx.moveTo(-14, hy + 24);
        ctx.quadraticCurveTo(-46, hy + 30 + sway, -62, hy + 8 + sway);
        ctx.quadraticCurveTo(-44, hy + 44 + sway, -12, hy + 38);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#fff8e1";
        ctx.fillRect(-60, hy + 6 + sway, 6, 12);
      }
      // blade angle by pose, interpolated through the swing
      const ease = (v: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3);
      let ang = -0.5;
      if (pose === "telegraph") {
        const target = kind === "heavy" ? -2.55
          : kind === "sweep" ? -2.95
          : kind === "iaido" ? -0.12
          : kind === "thrust" ? -0.08
          : kind === "double" ? -1.9
          : kind === "wave" ? -2.4
          : -2.25;
        const raise = ease(poseAge / 0.22);
        ang = -0.5 + (target + 0.5) * raise +
          (perf ? 0 : Math.sin(t * 26) * 0.012 * raise);
      } else if (pose === "strike") {
        const from = kind === "sweep" ? -2.95
          : kind === "iaido" || kind === "thrust" ? -0.1 : -2.3;
        const to = kind === "sweep" ? 0.75 : 0.55;
        ang = from + (to - from) * ease(poseAge / 0.16);
      } else if (pose === "attack") {
        ang = -1.9 + 2.3 * ease(poseAge / 0.17);
      } else if (pose === "guard") {
        ang = -1.5 + (perf ? 0 : Math.sin(t * 3) * 0.03);
      } else if (pose === "recover" || pose === "stagger") {
        ang = 0.85;
      } else if (pose === "dodge") {
        ang = -0.9;
      }
      const hx = pose === "telegraph" && kind === "iaido" ? 2 : 21;
      const hyy = pose === "telegraph" && kind === "iaido" ? -88 : -126;
      const bl = style.bladeLen;
      const bx = hx + Math.cos(ang) * bl;
      const by = hyy + Math.sin(ang) * bl;
      // off arm: twin blade, sheath grip, or balance
      const offAng = pose === "guard" ? -1.35
        : pose === "telegraph" && kind === "double" ? -0.4
        : pose === "strike" || pose === "attack" ? 0.9 : -0.2;
      const ox = -6, oy = -122;
      ctx.strokeStyle = bodyFill;
      ctx.lineWidth = 10; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-8, -140);
      ctx.quadraticCurveTo(-20, -128, ox + Math.cos(offAng) * 16,
        oy + Math.sin(offAng) * 16);
      ctx.stroke();
      if (style.sleeve === "wide") {
        ctx.fillStyle = robeFill;
        ctx.beginPath();
        ctx.moveTo(-16, -146); ctx.lineTo(2, -140);
        ctx.lineTo(-2, -104); ctx.lineTo(-22, -110);
        ctx.closePath(); ctx.fill();
      }
      const drawBlade = (
        gx: number, gy2: number, a: number, len: number, wdt: number,
      ) => {
        const tx = gx + Math.cos(a) * len;
        const ty = gy2 + Math.sin(a) * len;
        const nx = -Math.sin(a), ny = Math.cos(a);
        const cxp = gx + Math.cos(a) * len * 0.55 + nx * style.curve;
        const cyp = gy2 + Math.sin(a) * len * 0.55 + ny * style.curve;
        ctx.fillStyle = flash ? "#ffffff" : perf ? "#546e7a" : "#cfd8dc";
        ctx.beginPath();
        ctx.moveTo(gx + nx * wdt * 0.5, gy2 + ny * wdt * 0.5);
        ctx.quadraticCurveTo(cxp + nx * wdt * 0.42,
          cyp + ny * wdt * 0.42, tx, ty);
        ctx.quadraticCurveTo(cxp - nx * wdt * 0.42,
          cyp - ny * wdt * 0.42, gx - nx * wdt * 0.5, gy2 - ny * wdt * 0.5);
        ctx.closePath(); ctx.fill();
        if (!perf) {
          ctx.strokeStyle = "rgba(255,255,255,0.95)";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(gx + nx * wdt * 0.34, gy2 + ny * wdt * 0.34);
          ctx.quadraticCurveTo(cxp + nx * wdt * 0.3,
            cyp + ny * wdt * 0.3, tx, ty);
          ctx.stroke();
          ctx.strokeStyle = "rgba(69,90,100,0.55)";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(gx, gy2);
          ctx.quadraticCurveTo(cxp, cyp,
            gx + Math.cos(a) * len * 0.86, gy2 + Math.sin(a) * len * 0.86);
          ctx.stroke();
        }
        // guard disc and wrapped grip
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.ellipse(gx, gy2, wdt * 1.15, wdt * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#263238";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(gx, gy2);
        ctx.lineTo(gx - Math.cos(a) * 17, gy2 - Math.sin(a) * 17);
        ctx.stroke();
        if (!perf && !light) {
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1.6;
          for (let i = 1; i <= 3; i++) {
            const px = gx - Math.cos(a) * i * 5;
            const py = gy2 - Math.sin(a) * i * 5;
            ctx.beginPath();
            ctx.moveTo(px + nx * 3, py + ny * 3);
            ctx.lineTo(px - nx * 3, py - ny * 3);
            ctx.stroke();
          }
        }
        return { tx, ty };
      };
      if (style.twin) {
        const gx = ox + Math.cos(offAng) * 16;
        const gy2 = oy + Math.sin(offAng) * 16;
        drawBlade(gx, gy2, offAng - 0.5, bl * 0.58, style.bladeW * 0.8);
      }
      // sword arm: shoulder, elbow, hand; wide sleeve over it
      ctx.strokeStyle = bodyFill;
      ctx.lineWidth = 11; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(9, -142);
      ctx.quadraticCurveTo(24, -140, hx, hyy);
      ctx.stroke();
      if (style.sleeve === "wide") {
        ctx.fillStyle = robeFill;
        ctx.beginPath();
        ctx.moveTo(2, -150); ctx.lineTo(24, -142);
        ctx.lineTo(30, -102); ctx.lineTo(6, -108);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = accent; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(6, -108); ctx.lineTo(30, -102);
        ctx.stroke();
      } else {
        ctx.strokeStyle = accent; ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(hx - 7, hyy + 5); ctx.lineTo(hx + 3, hyy - 6);
        ctx.stroke();
      }
      const tip = drawBlade(hx, hyy, ang, bl, style.bladeW);
      // telegraph glint at the blade tip
      if (pose === "telegraph" && !perf) {
        const gl = 5 + ease(poseAge / 0.3) * 7 +
          (light ? 0 : Math.sin(t * 18) * 2);
        ctx.fillStyle = "rgba(255,213,79,0.95)";
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + t * 3;
          const r = i % 2 === 0 ? gl : gl * 0.35;
          const px = tip.tx + Math.cos(a) * r;
          const py = tip.ty + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
      }
      void bx; void by;
      ctx.restore();
    };

    // Stage sets, one per swordsman. Silhouettes and a
    // few lit details; 軽量 keeps silhouettes only and
    // パフォーマンス never calls this (white field).
    const drawStage = (ctx: CanvasRenderingContext2D, nowMs: number) => {
      const t = nowMs / 1000;
      const tier = opp.tier;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, opp.sky[0]);
      sky.addColorStop(1, opp.sky[1]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      // moon (bigger over the keep) and stars
      const moonR = tier === 8 ? 46 : 30;
      ctx.fillStyle = "rgba(255,248,225,0.95)";
      ctx.beginPath(); ctx.arc(W - 110, 66, moonR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = opp.sky[0];
      ctx.beginPath();
      ctx.arc(W - 110 + moonR * 0.55, 66 - moonR * 0.3, moonR * 0.85,
        0, Math.PI * 2);
      ctx.fill();
      if (!light) {
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        for (let i = 0; i < 42; i++) {
          const sx = (i * 173) % W;
          const sy = (i * 97) % 190;
          const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
          ctx.globalAlpha = 0.35 + tw * 0.55;
          ctx.fillRect(sx, sy, 2, 2);
        }
        ctx.globalAlpha = 1;
      }
      const sil = "rgba(8,12,24,0.55)";
      const silSoft = "rgba(8,12,24,0.38)";
      const lantern = (lx: number, ly: number) => {
        ctx.fillStyle = sil;
        ctx.fillRect(lx - 3, ly, 6, GROUND_Y - ly);
        const fl = light ? 0.85 : 0.8 + Math.sin(t * 9 + lx) * 0.15;
        ctx.fillStyle = `rgba(255,193,7,${fl})`;
        ctx.beginPath();
        ctx.ellipse(lx, ly - 12, 11, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = sil;
        ctx.fillRect(lx - 13, ly - 30, 26, 5);
        if (!light) {
          const g = ctx.createRadialGradient(lx, ly - 12, 4, lx, ly - 12, 52);
          g.addColorStop(0, "rgba(255,213,79,0.30)");
          g.addColorStop(1, "rgba(255,213,79,0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(lx, ly - 12, 52, 0, Math.PI * 2); ctx.fill();
        }
      };
      const pine = (px: number, sc: number) => {
        ctx.fillStyle = sil;
        ctx.fillRect(px, GROUND_Y - 92 * sc, 10 * sc, 92 * sc);
        ctx.beginPath();
        ctx.ellipse(px + 5 * sc, GROUND_Y - 118 * sc, 52 * sc, 24 * sc,
          0, 0, Math.PI * 2);
        ctx.ellipse(px + 5 * sc, GROUND_Y - 146 * sc, 38 * sc, 19 * sc,
          0, 0, Math.PI * 2);
        ctx.fill();
      };
      if (tier === 1) {
        // dojo: shoji wall, hanging scroll, wooden beams
        ctx.fillStyle = "rgba(255,236,200,0.16)";
        ctx.fillRect(40, 56, W - 80, GROUND_Y - 56);
        ctx.strokeStyle = sil;
        ctx.lineWidth = 5;
        ctx.strokeRect(40, 56, W - 80, GROUND_Y - 56);
        ctx.lineWidth = 3;
        for (let i = 1; i < 6; i++) {
          ctx.beginPath();
          ctx.moveTo(40 + i * (W - 80) / 6, 56);
          ctx.lineTo(40 + i * (W - 80) / 6, GROUND_Y);
          ctx.stroke();
        }
        if (!light)
          for (let i = 1; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(40, 56 + i * (GROUND_Y - 56) / 4);
            ctx.lineTo(W - 40, 56 + i * (GROUND_Y - 56) / 4);
            ctx.stroke();
          }
        ctx.fillStyle = "#fff8e1";
        ctx.fillRect(W / 2 - 26, 66, 52, 118);
        ctx.fillStyle = "#263238";
        ctx.font = "900 44px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("剣", W / 2, 132);
        ctx.fillStyle = sil;
        ctx.fillRect(W / 2 - 32, 60, 64, 7);
        ctx.fillRect(W / 2 - 32, 184, 64, 7);
      } else if (tier === 2) {
        // bamboo grove with light shafts and leaves
        if (!light) {
          ctx.fillStyle = "rgba(200,255,220,0.07)";
          for (const sx of [120, 330, 540]) {
            ctx.beginPath();
            ctx.moveTo(sx, 0); ctx.lineTo(sx + 46, 0);
            ctx.lineTo(sx + 130, GROUND_Y); ctx.lineTo(sx + 40, GROUND_Y);
            ctx.closePath(); ctx.fill();
          }
        }
        for (let i = 0; i < 9; i++) {
          const bx = 26 + i * 82;
          const top = 46 + (i % 3) * 26;
          ctx.fillStyle = i % 2 ? sil : silSoft;
          ctx.fillRect(bx, top, 10, GROUND_Y - top);
          if (!light) {
            ctx.fillStyle = "rgba(255,255,255,0.18)";
            for (let y = top + 44; y < GROUND_Y; y += 52)
              ctx.fillRect(bx, y, 10, 3);
          }
          ctx.fillStyle = sil;
          for (let l = 0; l < (light ? 2 : 4); l++) {
            const ly = top + 18 + l * 34;
            const sway = light ? 0 : Math.sin(t * 1.6 + i + l) * 4;
            ctx.beginPath();
            ctx.ellipse(bx + 24 + sway, ly, 27, 8, -0.45, 0, Math.PI * 2);
            ctx.ellipse(bx - 16 - sway, ly + 14, 22, 7, 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (tier === 3) {
        // stone garden: rocks, lantern, raked rings on the floor
        pine(64, 0.9);
        pine(648, 1.05);
        ctx.fillStyle = sil;
        for (const [rx, rw, rh] of [[150, 74, 54], [520, 96, 70], [330, 52, 36]] as const) {
          ctx.beginPath();
          ctx.moveTo(rx, GROUND_Y);
          ctx.lineTo(rx + rw * 0.2, GROUND_Y - rh);
          ctx.lineTo(rx + rw * 0.62, GROUND_Y - rh * 0.82);
          ctx.lineTo(rx + rw, GROUND_Y);
          ctx.closePath(); ctx.fill();
          if (!light) {
            ctx.strokeStyle = "rgba(255,255,255,0.16)";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(rx + rw * 0.2, GROUND_Y - rh);
            ctx.lineTo(rx + rw * 0.45, GROUND_Y - rh * 0.4);
            ctx.stroke();
          }
        }
        lantern(452, GROUND_Y - 74);
      } else if (tier === 4) {
        // castle gate: great doors, banners, roof
        ctx.fillStyle = sil;
        ctx.beginPath();
        ctx.moveTo(70, 104); ctx.lineTo(W / 2, 44); ctx.lineTo(W - 70, 104);
        ctx.lineTo(W - 116, 104); ctx.lineTo(W / 2, 68); ctx.lineTo(116, 104);
        ctx.closePath(); ctx.fill();
        ctx.fillRect(118, 104, W - 236, 16);
        ctx.fillRect(140, 120, 26, GROUND_Y - 120);
        ctx.fillRect(W - 166, 120, 26, GROUND_Y - 120);
        ctx.fillStyle = silSoft;
        ctx.fillRect(196, 150, 128, GROUND_Y - 150);
        ctx.fillRect(W - 324, 150, 128, GROUND_Y - 150);
        if (!light) {
          ctx.strokeStyle = "rgba(255,255,255,0.14)";
          ctx.lineWidth = 3;
          for (let i = 0; i < 4; i++) {
            ctx.strokeRect(206 + i * 4, 162 + i * 40, 108 - i * 8, 30);
            ctx.strokeRect(W - 314 + i * 4, 162 + i * 40, 108 - i * 8, 30);
          }
        }
        for (const bx of [238, W - 262]) {
          ctx.fillStyle = "#00838f";
          ctx.fillRect(bx, 120, 24, 108);
          ctx.fillStyle = "#fff8e1";
          ctx.beginPath(); ctx.arc(bx + 12, 152, 8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#00838f";
          ctx.beginPath(); ctx.arc(bx + 12, 152, 4, 0, Math.PI * 2); ctx.fill();
        }
        lantern(96, GROUND_Y - 66);
        lantern(W - 96, GROUND_Y - 66);
      } else if (tier === 5) {
        // fog bridge: rails, lanterns, water, drifting fog
        ctx.fillStyle = sil;
        for (let i = 0; i < 6; i++)
          ctx.fillRect(40 + i * 128, GROUND_Y - 66, 12, 66);
        ctx.fillRect(0, GROUND_Y - 74, W, 10);
        ctx.fillRect(0, GROUND_Y - 40, W, 6);
        lantern(104, GROUND_Y - 92);
        lantern(W - 104, GROUND_Y - 92);
        ctx.fillStyle = "rgba(128,222,234,0.13)";
        ctx.fillRect(0, GROUND_Y + 46, W, H - GROUND_Y - 46);
        if (!light) {
          ctx.strokeStyle = "rgba(207,216,220,0.35)";
          ctx.lineWidth = 2;
          for (let i = 0; i < 7; i++) {
            const wy = GROUND_Y + 56 + i * 4;
            const off = (t * 22 + i * 90) % 160;
            ctx.beginPath();
            ctx.moveTo(off - 60, wy);
            ctx.lineTo(off + 40, wy);
            ctx.stroke();
          }
        }
        ctx.fillStyle = "rgba(207,216,220,0.16)";
        const fogOff = light ? 0 : (t * 14) % 240;
        for (let i = -1; i < 4; i++) {
          ctx.beginPath();
          ctx.ellipse(i * 240 + fogOff, 168, 150, 30, 0, 0, Math.PI * 2);
          ctx.ellipse(i * 240 + fogOff + 90, 214, 170, 24, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tier === 6) {
        // sunset hill: low sun, slope, grass, small torii
        const sun = ctx.createRadialGradient(150, 210, 8, 150, 210, 130);
        sun.addColorStop(0, "rgba(255,183,77,0.9)");
        sun.addColorStop(0.35, "rgba(255,138,101,0.45)");
        sun.addColorStop(1, "rgba(255,138,101,0)");
        ctx.fillStyle = sun;
        ctx.beginPath(); ctx.arc(150, 210, 130, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffcc80";
        ctx.beginPath(); ctx.arc(150, 210, 40, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = silSoft;
        ctx.beginPath();
        ctx.moveTo(0, GROUND_Y);
        ctx.quadraticCurveTo(220, GROUND_Y - 74, 470, GROUND_Y - 30);
        ctx.quadraticCurveTo(620, GROUND_Y - 8, W, GROUND_Y - 44);
        ctx.lineTo(W, GROUND_Y);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = sil;
        ctx.fillRect(588, GROUND_Y - 128, 12, 128);
        ctx.fillRect(648, GROUND_Y - 128, 12, 128);
        ctx.fillRect(572, GROUND_Y - 142, 104, 12);
        ctx.fillRect(584, GROUND_Y - 112, 80, 9);
        if (!light) {
          ctx.strokeStyle = "rgba(20,26,18,0.7)";
          ctx.lineWidth = 2.4;
          ctx.lineCap = "round";
          for (let i = 0; i < 26; i++) {
            const gx = (i * 61) % W;
            const sway = Math.sin(t * 2.4 + i * 1.3) * 3;
            ctx.beginPath();
            ctx.moveTo(gx, GROUND_Y + 2);
            ctx.quadraticCurveTo(gx + sway, GROUND_Y - 12,
              gx + sway * 1.8, GROUND_Y - 20 - (i % 4) * 3);
            ctx.stroke();
          }
        }
      } else if (tier === 7) {
        // shrine: torii, sacred rope, lanterns, pines
        pine(56, 1);
        pine(664, 0.9);
        ctx.fillStyle = "rgba(140,30,30,0.78)";
        ctx.fillRect(232, 128, 20, GROUND_Y - 128);
        ctx.fillRect(W - 252, 128, 20, GROUND_Y - 128);
        ctx.beginPath();
        ctx.moveTo(196, 96);
        ctx.quadraticCurveTo(W / 2, 76, W - 196, 96);
        ctx.lineTo(W - 196, 114);
        ctx.quadraticCurveTo(W / 2, 96, 196, 114);
        ctx.closePath(); ctx.fill();
        ctx.fillRect(216, 142, W - 432, 13);
        if (!light) {
          ctx.strokeStyle = "#d7ccc8";
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(252, 156);
          ctx.quadraticCurveTo(W / 2, 196, W - 252, 156);
          ctx.stroke();
          ctx.fillStyle = "#fff8e1";
          for (const px of [300, 360, 420]) {
            ctx.beginPath();
            ctx.moveTo(px, 172 + Math.abs(px - 360) * -0.08);
            ctx.lineTo(px + 12, 172 + Math.abs(px - 360) * -0.08);
            ctx.lineTo(px + 6, 196 + Math.abs(px - 360) * -0.08);
            ctx.closePath(); ctx.fill();
          }
        }
        lantern(150, GROUND_Y - 70);
        lantern(W - 150, GROUND_Y - 70);
      } else {
        // keep under the moon: tiered roofs and banners
        ctx.fillStyle = silSoft;
        ctx.fillRect(W / 2 - 150, 190, 300, GROUND_Y - 190);
        ctx.fillStyle = sil;
        for (const [ry, rw] of [[196, 360], [140, 280], [88, 196]] as const) {
          ctx.beginPath();
          ctx.moveTo(W / 2 - rw / 2, ry);
          ctx.lineTo(W / 2, ry - 42);
          ctx.lineTo(W / 2 + rw / 2, ry);
          ctx.lineTo(W / 2 + rw / 2 - 34, ry);
          ctx.lineTo(W / 2, ry - 24);
          ctx.lineTo(W / 2 - rw / 2 + 34, ry);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillRect(W / 2 - 4, 22, 8, 30);
        if (!light) {
          ctx.fillStyle = "rgba(255,213,79,0.85)";
          for (const [wx, wy] of [[-96, 238], [-40, 262], [52, 238],
            [104, 268], [0, 214]] as const)
            ctx.fillRect(W / 2 + wx, wy, 15, 20);
        }
        for (const bx of [120, W - 144]) {
          ctx.fillStyle = "#311b92";
          ctx.fillRect(bx, 150, 24, 118);
          ctx.fillStyle = "#ffe082";
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
            const r = i % 2 === 0 ? 9 : 4;
            const px = bx + 12 + Math.cos(a) * r;
            const py = 184 + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.fill();
        }
        pine(60, 0.95);
        pine(656, 0.95);
      }
      // floor per stage
      if (tier === 1) {
        ctx.fillStyle = "#8a9a5b";
        ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
        ctx.strokeStyle = "#4e5d33";
        ctx.lineWidth = 4;
        for (let i = 0; i <= 4; i++) {
          ctx.beginPath();
          ctx.moveTo(i * W / 4, GROUND_Y);
          ctx.lineTo(i * W / 4 - 26, H);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(0, GROUND_Y + 38); ctx.lineTo(W, GROUND_Y + 38);
        ctx.stroke();
      } else if (tier === 3) {
        ctx.fillStyle = "#b8ab90";
        ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
        if (!light) {
          ctx.strokeStyle = "rgba(90,76,52,0.5)";
          ctx.lineWidth = 2.4;
          for (const cx of [187, 568]) {
            for (let r = 26; r <= 78; r += 17) {
              ctx.beginPath();
              ctx.ellipse(cx, GROUND_Y + 40, r * 1.5, r * 0.42, 0,
                0, Math.PI * 2);
              ctx.stroke();
            }
          }
        }
      } else if (tier === 6) {
        ctx.fillStyle = "#3d4a26";
        ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
        ctx.fillStyle = "rgba(255,183,77,0.16)";
        ctx.fillRect(0, GROUND_Y, W, 12);
      } else if (tier === 7 || tier === 4) {
        ctx.fillStyle = "#4a4a52";
        ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        ctx.lineWidth = 3;
        for (let i = 0; i <= 6; i++) {
          ctx.beginPath();
          ctx.moveTo(i * W / 6, GROUND_Y);
          ctx.lineTo(i * W / 6 - 20, H);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(0, GROUND_Y + 40); ctx.lineTo(W, GROUND_Y + 40);
        ctx.stroke();
      } else {
        // planks (bridge, bamboo earth, keep boards)
        ctx.fillStyle = tier === 2 ? "#3e4a2e" : "#4e342e";
        ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
        ctx.fillStyle = tier === 2 ? "#4c5a38" : "#5d4037";
        for (let i = 0; i < 12; i++)
          ctx.fillRect(i * 62, GROUND_Y, 58, H - GROUND_Y);
        if (!light && tier === 2) {
          ctx.fillStyle = "rgba(200,230,160,0.35)";
          for (let i = 0; i < 18; i++) {
            ctx.beginPath();
            ctx.ellipse((i * 97) % W, GROUND_Y + 12 + (i % 4) * 16,
              9, 3.4, i, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.fillStyle = opp.accent;
      ctx.fillRect(W / 2 - 2, GROUND_Y, 4, H - GROUND_Y);
      ctx.fillStyle = "rgba(255,213,79,0.16)";
      ctx.fillRect(40, GROUND_Y - 4, W - 80, 4);
    };

    const step = () => {
      const nowReal = performance.now();
      let dt = Math.max(0, Math.min(0.033, (nowReal - last) / 1000));
      last = nowReal;
      if (nowReal < s.hitstopUntil) dt *= 0.08;
      s.clockMs += dt * 1000;
      const now = s.clockMs;
      const boutElapsed = (now - s.boutStartMs) / 1000;
      const timeLeft = SLASH_TIME - boutElapsed;
      if (s.phase === "intro" && boutElapsed > 1.2) {
        s.phase = "fight";
        setMsg(mode === "streak" && s.wins > 0
          ? `${s.wins + 1}人目。勝負開始`
          : "勝負開始。間合いを測って構えを読もう");
        tone(880, 0.18, 0.08);
      }
      if (s.phase === "fight" && !doneRef.current && !s.boutEnding) {
        if (timeLeft <= 0) {
          const meFrac = s.meHp / s.meMax;
          const cpuFrac = s.cpuHp / s.cpuMax;
          if (Math.abs(meFrac - cpuFrac) < 0.02) endBout("draw", "判定で");
          else if (meFrac > cpuFrac) endBout("win", "判定で");
          else endBout("lose", "判定で");
        }
        // player movement
        const speedMul = s.guarding ? 0.35 : 1;
        if (now < s.dodgeUntil) {
          s.meX += s.dodgeDir * 430 * dt;
        } else if (s.moveDir !== 0 && now >= s.staggerUntil) {
          s.meX += s.moveDir * 235 * footMul * speedMul * dt;
          if (s.moveDir < 0) s.retreatMs += dt * 1000;
        }
        s.meX = Math.max(56, Math.min(W - 56, s.meX));
        if (Math.abs(s.cpuX - s.meX) < 54)
          s.meX = s.cpuX - 54 * Math.sign(s.cpuX - s.meX || 1);
        // stamina regen
        s.meStam = Math.min(s.stamMax, s.meStam + dt * (s.guarding ? 5 : 14));
        s.cpuStam = Math.min(100, s.cpuStam + dt * 16);
        const dist = Math.abs(s.cpuX - s.meX);
        const dirToMe = Math.sign(s.meX - s.cpuX) || -1;
        const modeAge = (now - s.cpuModeAt) / 1000;
        if (s.cpuMode === "idle") {
          // footwork toward the preferred range
          const want = opp.prefRange;
          if (dist > want + 10) s.cpuX += dirToMe * opp.speed * dt;
          else if (dist < want - 22) s.cpuX -= dirToMe * opp.speed * 0.7 * dt;
          s.cpuX = Math.max(70, Math.min(W - 60, s.cpuX));
          if (modeAge >= s.cpuModeDur && s.cpuHp > 0) {
            const tired = s.cpuStam < 24;
            const retreatRead = Math.min(0.2, s.retreatMs / 30000);
            const aggr = Math.min(0.88, opp.aggression + retreatRead +
              Math.min(0.12, rematchLv * 0.015)) * (tired ? 0.45 : 1);
            const specialReady = now >= s.cpuSpecialCdUntil;
            const roll = Math.random();
            if (specialReady && dist > opp.reach + 60 &&
                (opp.special === "thrust" || opp.special === "wave" ||
                 opp.special === "iaido") && roll < 0.55) {
              startTelegraph(opp.special, now);
              s.cpuSpecialCdUntil = now + 5200;
            } else if (dist <= opp.reach + 76 && roll < aggr) {
              const kind = specialReady && Math.random() < 0.3
                ? opp.special : "normal";
              if (kind !== "normal") s.cpuSpecialCdUntil = now + 5200;
              s.cpuSecond = kind === "double";
              startTelegraph(kind, now);
            } else if (roll < aggr + guardP * 0.55) {
              cpuTo("guard", 0.75, now);
              setMsg(`${opp.name}が受けの構え。隙か構え崩しを狙おう`);
            } else {
              cpuTo("idle", 0.3 + Math.random() * 0.35, now);
            }
          }
        } else if (s.cpuMode === "guard") {
          if (modeAge >= s.cpuModeDur) cpuTo("idle", 0.3, now);
        } else if (s.cpuMode === "telegraph") {
          // feint: punish an early guard / dodge by
          // cancelling and striking on a shorter 構え
          if (!s.cpuFeintRolled && modeAge > s.cpuModeDur * 0.5) {
            s.cpuFeintRolled = true;
            const early = (s.guarding && now - s.guardSince > 160) ||
              (now < s.dodgeUntil && now - s.dodgeAt > 120);
            if (early && Math.random() < feintP) {
              s.earlyGuard += s.guarding ? 1 : 0;
              s.earlyDodge += now < s.dodgeUntil ? 1 : 0;
              cpuTo("idle", 0.34, now);
              setMsg(`${opp.name}の構えは誘いだった。次の一太刀に備えよう`);
              window.setTimeout(() => {
                if (!doneRef.current && s.phase === "fight" &&
                    s.cpuMode === "idle" && s.cpuHp > 0 && !s.boutEnding)
                  startTelegraph(s.cpuAtk === "shadow" ? "normal" : s.cpuAtk, s.clockMs, true);
              }, 340);
            }
          }
          if (s.cpuMode === "telegraph" && modeAge >= s.cpuModeDur) {
            cpuTo("strike", 0.18, now);
            s.cpuAtkAnimAt = now;
            s.cpuStam = Math.max(0, s.cpuStam - 16);
            slashSfx();
            const kind = s.cpuAtk;
            if (kind === "wave") {
              s.projs.push({ x: s.cpuX - 40, vx: -430, from: "cpu", dmg: cpuDmg * 1.2 });
              cpuTo("recover", 0.65, now);
            } else {
              if (kind === "thrust" || kind === "iaido")
                s.cpuX = Math.max(70, s.meX + (kind === "iaido" ? 92 : 84));
              const reach = opp.reach + (kind === "sweep" ? 30 : 22);
              const mul = kind === "iaido" ? 1.7 : kind === "heavy" ? 1.5
                : kind === "sweep" ? 1.15 : kind === "thrust" ? 1.1
                : kind === "double" ? 0.75 : kind === "shadow" ? 1.15 : 1;
              if (Math.abs(s.cpuX - s.meX) <= reach) {
                hurtMe(cpuDmg * mul, kind, now);
              } else {
                setMsg(`${opp.name}の一太刀が空を切った。隙に反撃しよう`);
                cpuTo("recover", 0.8 + counterBonusSec, now);
              }
              if (s.cpuSecond && s.cpuHp > 0 && s.meHp > 0) {
                s.cpuSecond = false;
                window.setTimeout(() => {
                  if (!doneRef.current && s.phase === "fight" &&
                      s.cpuHp > 0 && !s.boutEnding)
                    startTelegraph("normal", s.clockMs, true);
                }, 430);
              }
            }
          }
        } else if (s.cpuMode === "strike") {
          if (modeAge >= s.cpuModeDur && s.cpuMode === "strike")
            cpuTo("recover", 0.6, now);
        } else if (s.cpuMode === "recover" || s.cpuMode === "stagger") {
          if (modeAge >= s.cpuModeDur && s.cpuHp > 0 && !s.boutEnding)
            cpuTo("idle", 0.25 + Math.random() * 0.35, now);
        }
        // projectiles
        s.projs = s.projs.filter((p) => {
          p.x += p.vx * dt;
          if (p.from === "me" && p.x >= s.cpuX - 26) {
            resolvePlayerHit(p.dmg, true, now);
            return false;
          }
          if (p.from === "cpu" && p.x <= s.meX + 26) {
            hurtMe(p.dmg, "wave", now);
            return false;
          }
          return p.x > 10 && p.x < W - 10;
        });
      }
      // particles / popups / rings
      s.parts = s.parts.filter((p) => {
        p.life += dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
        return p.life < p.max;
      });
      s.popups = s.popups.filter((p) => { p.life += dt; p.y -= 42 * dt; return p.life < 0.95; });
      s.rings = s.rings.filter((r) => now - r.at < 430);
      // ----- draw -----
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.save();
        if (!perf && now < s.shakeUntil) {
          const m = s.shakeMag * (s.shakeUntil - now) / 200;
          ctx.translate((Math.random() - 0.5) * 2 * m,
            (Math.random() - 0.5) * 2 * m);
        }
        if (perf) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(-8, -8, W + 16, H + 16);
          ctx.fillStyle = "#eceff1";
          ctx.fillRect(-8, GROUND_Y, W + 16, H - GROUND_Y + 8);
          ctx.fillStyle = "#102027";
          ctx.fillRect(40, GROUND_Y - 3, W - 80, 3);
          ctx.fillRect(W / 2 - 2, GROUND_Y, 4, H - GROUND_Y);
        } else {
          drawStage(ctx, nowReal);
        }
        // reach hint: the swordsman's strike range; flat
        // red in every quality while the 構え is up, so the
        // danger band reads even in パフォーマンス
        if (s.phase === "fight") {
          ctx.fillStyle = s.cpuMode === "telegraph"
            ? perf ? "rgba(198,40,40,0.22)" : "rgba(229,57,53,0.30)"
            : perf ? "rgba(38,50,56,0.06)" : "rgba(255,213,79,0.07)";
          ctx.fillRect(s.cpuX - opp.reach - 22, GROUND_Y - 210, opp.reach + 22, 210);
          if (s.cpuMode === "telegraph") {
            ctx.fillStyle = "#c62828";
            ctx.fillRect(s.cpuX - opp.reach - 25, GROUND_Y - 210, 5, 210);
          }
        }
        // feet markers: gold ring is the fox, red is the foe
        const feetRing = (x: number, color: string) => {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(x, GROUND_Y + 10, 46, 11, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        };
        feetRing(s.meX, "#f9a825");
        feetRing(s.cpuX, "#c62828");
        const mePose = now < s.staggerUntil ? "stagger"
          : now < s.dodgeUntil ? "dodge"
          : s.guarding ? "guard"
          : now - s.atkAnimAt < 200 ? "attack" : "idle";
        const cpuPose = s.cpuMode === "telegraph" ? "telegraph"
          : s.cpuMode === "strike" ? "strike"
          : s.cpuMode === "guard" ? "guard"
          : s.cpuMode === "stagger" ? "stagger"
          : s.cpuMode === "recover" ? "recover" : "idle";
        const cpuStyle = SLASH_STYLES[opp.tier - 1] as SlashStyle;
        const cpuPoseAge = (now - s.cpuModeAt) / 1000;
        // feint double for the swordsman
        if (opp.special === "shadow" && s.cpuMode === "telegraph" && !perf) {
          ctx.globalAlpha = 0.32;
          drawFighter(ctx, s.cpuX - 120, -1, opp.body, opp.robe, opp.accent,
            opp.size * 1.18, "telegraph", opp.accessory, false, false,
            cpuStyle, cpuPoseAge, s.cpuAtk, nowReal, 0);
          if (!light) {
            ctx.globalAlpha = 0.16;
            drawFighter(ctx, s.cpuX + 96, -1, opp.body, opp.robe, opp.accent,
              opp.size * 1.18, "telegraph", opp.accessory, false, false,
              cpuStyle, cpuPoseAge, s.cpuAtk, nowReal, 0);
          }
          ctx.globalAlpha = 1;
        }
        stageShadow(ctx, s.meX, GROUND_Y + 8, 44, perf);
        stageShadow(ctx, s.cpuX, GROUND_Y + 8, 44 * opp.size, perf);
        // dodge afterimages
        if (!perf && now < s.dodgeUntil) {
          ctx.globalAlpha = 0.22;
          drawFighter(ctx, s.meX - s.dodgeDir * 38, 1, "#e65100",
            "#bf360c", "#ffd54f", 1.18, "dodge", "headband", true, false,
            FOX_STYLE, 0, "normal", nowReal, 0);
          if (!light) {
            ctx.globalAlpha = 0.12;
            drawFighter(ctx, s.meX - s.dodgeDir * 72, 1, "#e65100",
              "#bf360c", "#ffd54f", 1.18, "dodge", "headband", true, false,
              FOX_STYLE, 0, "normal", nowReal, 0);
          }
          ctx.globalAlpha = 1;
        }
        drawFighter(ctx, s.meX, 1, "#e65100", "#bf360c", "#ffd54f", 1.18,
          mePose, "headband", true, now - s.hurtAt < 140,
          FOX_STYLE, (now - s.atkAnimAt) / 1000, "normal", nowReal,
          s.phase === "fight" ? s.moveDir : 0);
        const cpuMoving = s.cpuMode === "idle" && s.phase === "fight"
          ? Math.sign(s.meX - s.cpuX) : 0;
        drawFighter(ctx, s.cpuX, -1, opp.body, opp.robe, opp.accent, opp.size * 1.18,
          cpuPose, opp.accessory, false, now - s.cpuHurtAt < 140,
          cpuStyle, cpuPoseAge, s.cpuAtk, nowReal, cpuMoving);
        // guard arcs: a steady shield arc while guarding
        // (cyan for the fox, blue-grey for the foe), flaring
        // where a blow was just received
        const guardArc = (x: number, facing: 1 | -1, at: number,
          holding: boolean, color: string) => {
          const age = now - at;
          const flare = age >= 0 && age <= 300;
          if (!holding && !flare) return;
          ctx.save();
          ctx.globalAlpha = flare ? 0.95 : 0.55;
          ctx.strokeStyle = perf ? "#102027" : color;
          ctx.lineWidth = flare ? 10 : 7;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(x + facing * 40, GROUND_Y - 122, 68,
            facing > 0 ? -1.25 : Math.PI - 0.55,
            facing > 0 ? 0.55 : Math.PI + 1.25, facing < 0);
          ctx.stroke();
          ctx.restore();
        };
        guardArc(s.meX, 1, s.guardHitAt, s.guarding, "#4dd0e1");
        guardArc(s.cpuX, -1, s.cpuGuardHitAt, s.cpuMode === "guard", "#90a4ae");
        // slash trails: a bright core inside a fading wedge
        const trail = (x: number, facing: 1 | -1, ageMs: number,
          color: string) => {
          if (ageMs < 0 || ageMs > 290) return;
          const a = 1 - ageMs / 290;
          ctx.save();
          ctx.globalAlpha = a * 0.4;
          ctx.strokeStyle = color;
          ctx.lineWidth = perf ? 20 : 38;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(x + facing * 34, GROUND_Y - 126, 98,
            facing > 0 ? -1.2 : Math.PI - 0.6,
            facing > 0 ? 0.6 : Math.PI + 1.2, facing < 0);
          ctx.stroke();
          ctx.globalAlpha = a * 0.95;
          ctx.lineWidth = perf ? 9 : 12;
          ctx.beginPath();
          ctx.arc(x + facing * 34, GROUND_Y - 126, 102,
            facing > 0 ? -1.15 : Math.PI - 0.55,
            facing > 0 ? 0.55 : Math.PI + 1.15, facing < 0);
          ctx.stroke();
          if (!perf) {
            ctx.globalAlpha = a * 0.9;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(x + facing * 34, GROUND_Y - 126, 102,
              facing > 0 ? -1.05 : Math.PI - 0.65,
              facing > 0 ? 0.45 : Math.PI + 1.05, facing < 0);
            ctx.stroke();
          }
          ctx.restore();
        };
        trail(s.meX, 1, now - s.atkAnimAt, perf ? "#ef6c00" : "#ffd54f");
        trail(s.cpuX, -1, now - s.cpuAtkAnimAt, "#e53935");
        // projectiles: a crescent of sword wind
        for (const p of s.projs) {
          ctx.save();
          ctx.translate(p.x, GROUND_Y - 112);
          ctx.scale(p.vx > 0 ? 1 : -1, 1);
          ctx.fillStyle = p.from === "me" ? "#ffd54f" : "#80deea";
          ctx.beginPath();
          ctx.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          if (!perf) {
            ctx.globalAlpha = 0.55;
            ctx.beginPath();
            ctx.ellipse(-16, 0, 16, 5.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
          ctx.restore();
        }
        for (const p of s.parts) {
          ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        for (const r of s.rings)
          stageHitRing(ctx, r.x, r.y, (now - r.at) / 430, r.color, perf);
        // name plates over heads: gold pill for the fox,
        // red pill for the foe, with a thick hp bar
        const plate = (x: number, name: string, frac: number,
          color: string, pill: string, yOff = 0) => {
          ctx.font = `900 ${perf ? 26 : 23}px sans-serif`;
          ctx.textAlign = "center";
          const wdt = Math.max(96, ctx.measureText(name).width + 30);
          ctx.fillStyle = pill;
          ctx.beginPath();
          ctx.roundRect(x - wdt / 2, GROUND_Y - 268 - yOff, wdt, 34, 17);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillText(name, x, GROUND_Y - 243 - yOff);
          ctx.fillStyle = perf ? "#cfd8dc" : "rgba(0,0,0,0.5)";
          ctx.fillRect(x - 62, GROUND_Y - 228 - yOff, 124, 12);
          ctx.fillStyle = color;
          ctx.fillRect(x - 62, GROUND_Y - 228 - yOff, 124 * Math.max(0, frac), 12);
        };
        // close range: stagger the foe plate upward so the
        // two name plates and hp bars never overlap
        const plateLift = Math.abs(s.cpuX - s.meX) < 150 ? 52 : 0;
        plate(s.meX, "自分（狐）", s.meHp / s.meMax, "#66bb6a", "#ef6c00");
        plate(s.cpuX, `${opp.tier}人目 ${opp.name}`, s.cpuHp / s.cpuMax, "#e53935", "#c62828", plateLift);
        if (s.cpuMode === "telegraph" && s.phase === "fight") {
          // timing ring: fills as the strike approaches,
          // turning red in the last stretch
          const prog = Math.min(1, cpuPoseAge / Math.max(0.01, s.cpuModeDur));
          ctx.save();
          ctx.fillStyle = prog > 0.72 ? "#c62828" : "#37474f";
          ctx.beginPath();
          ctx.roundRect(s.cpuX - 62, 8, 124, 52, 16);
          ctx.fill();
          ctx.strokeStyle = prog > 0.72 ? "#ff8a80" : "#ffd54f";
          ctx.lineWidth = 8;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(s.cpuX - 34, 34, 15, -Math.PI / 2,
            -Math.PI / 2 + prog * Math.PI * 2);
          ctx.stroke();
          ctx.font = `900 ${perf ? 30 : 27}px sans-serif`;
          ctx.textAlign = "center";
          ctx.fillStyle = "#ffffff";
          ctx.fillText("構え！", s.cpuX + 18, 44);
          ctx.restore();
        }
        if (s.phase === "between") {
          ctx.font = `900 ${perf ? 34 : 30}px sans-serif`;
          ctx.textAlign = "center";
          ctx.fillStyle = perf ? "#102027" : "#ffd54f";
          if (!perf) {
          }
          ctx.fillText(`${s.wins}連勝`, W / 2, 64);
        }
        for (const p of s.popups) {
          ctx.globalAlpha = Math.max(0, 1 - p.life / 0.95);
          ctx.font = `900 ${Math.round(p.size * 1.18)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.lineWidth = 6;
          ctx.strokeStyle = perf ? "#ffffff" : "rgba(16,24,40,0.85)";
          ctx.strokeText(p.text, p.x, p.y);
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, p.x, p.y);
        }
        ctx.globalAlpha = 1;
        ctx.restore();
        stageFinish(ctx, W, H, perf, light, opp.accent, nowReal);
      }
      if (nowReal - lastHud > 160) {
        lastHud = nowReal;
        setHud({
          time: Math.max(0, Math.ceil(SLASH_TIME - boutElapsed)),
          meHp: Math.max(0, Math.round(s.meHp)), meMax: s.meMax,
          cpuHp: Math.max(0, Math.round(s.cpuHp)), cpuMax: s.cpuMax,
          meStam: Math.round(s.meStam), stamMax: s.stamMax,
          cpuStam: Math.round(s.cpuStam),
          counters: s.totalCounters + s.counters,
          shards: shardsEstimate(), wins: s.wins,
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (s.phase === "between") {
        if (e.key === "Enter" || e.key === " ") { act("next"); e.preventDefault(); }
        else if (e.key === "Escape") { act("cashout"); e.preventDefault(); }
        return;
      }
      if (e.key === "ArrowLeft") { s.moveDir = -1; e.preventDefault(); }
      else if (e.key === "ArrowRight") { s.moveDir = 1; e.preventDefault(); }
      else if (e.key === "ArrowDown") { act("guardOn"); e.preventDefault(); }
      else if (e.key === "ArrowUp") { act("dodge"); e.preventDefault(); }
      else if (e.key === " " || e.key === "Enter") { act("attack"); e.preventDefault(); }
    };
    const upKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && s.moveDir < 0) s.moveDir = 0;
      else if (e.key === "ArrowRight" && s.moveDir > 0) s.moveDir = 0;
      else if (e.key === "ArrowDown") act("guardOff");
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", upKey);
    return () => {
      cancelAnimationFrame(raf);
      if (bgmTimer !== undefined) window.clearInterval(bgmTimer);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", upKey);
      if (audio) void audio.close().catch(() => undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const s = sRef.current;
  const bar = (frac: number, color: string) => (
    <span className={`inline-block h-3.5 w-24 overflow-hidden rounded-full align-middle sm:w-36 ${perf ? "bg-[#cfd8dc]" : "bg-black/40"}`}>
      <span className="block h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, frac * 100))}%`, background: color }} />
    </span>
  );
  const holdBtn = (
    label: string, aria: string,
    onDown: () => void, onUp?: () => void,
  ) => (
    <button
      type="button"
      aria-label={aria}
      className={`${btnCls(perf)} touch-none select-none px-4 py-2.5`}
      onPointerDown={(e) => { e.preventDefault(); onDown(); }}
      onPointerUp={() => onUp?.()}
      onPointerLeave={() => onUp?.()}
      onPointerCancel={() => onUp?.()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
  const modeLabel = mode === "streak" ? "勝ち抜き挑戦"
    : mode === "shin" ? "真剣勝負" : "一騎打ち";
  return (
    <div className="mt-2">
      <Hud perf={perf}>
        <span>{modeLabel} ・ {oppNow.stage} ・ {oppNow.title} {oppNow.name}</span>
        <span>残り{hud.time}秒</span>
        {mode === "streak" && <span>{hud.wins}連勝中</span>}
        <span>反撃{hud.counters}回</span>
        <span>持ち帰り予定 剣の星屑{hud.shards}個</span>
        <span>参加費 {fmtShort(fee)}枚</span>
        {!perf && !muted && (
          <button
            type="button"
            aria-label={musicOff ? "剣戟アリーナの音楽を出す" : "剣戟アリーナの音楽を消す"}
            aria-pressed={!musicOff}
            className="rounded-full bg-[#37474f] px-3 py-1 text-[0.875rem] font-black text-white active:scale-[0.97]"
            onClick={() => {
              const v = !musicOff;
              setMusicOff(v);
              musicOffRef.current = v;
            }}
          >
            音楽 {musicOff ? "消" : "出"}
          </button>
        )}
      </Hud>
      <div
        className={`mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl px-4 py-1.5 font-black tabular-nums ${perf ? "bg-[#eceff1] text-[1.0625rem] text-[#102027]" : "bg-white/12 text-[0.9688rem] text-white"}`}
        role="status"
        aria-label={`自分の体力${hud.meHp}、相手の体力${hud.cpuHp}`}
      >
        <span>狐 体力{hud.meHp}/{hud.meMax} {bar(hud.meHp / hud.meMax, "#66bb6a")}</span>
        <span>気力{hud.meStam} {bar(hud.meStam / hud.stamMax, "#ffd54f")}</span>
        <span>{oppNow.name} 体力{hud.cpuHp}/{hud.cpuMax} {bar(hud.cpuHp / hud.cpuMax, "#e53935")}</span>
        <span>気力{hud.cpuStam} {bar(hud.cpuStam / 100, "#80deea")}</span>
      </div>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label={`剣戟アリーナの画面。${oppNow.stage}で${oppNow.title} ${oppNow.name}と対峙する。左右キーで間合い、スペースで斬る、下キー長押しでガード、上キーで回避`}
      />
      {between ? (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            aria-label="次の剣士へ進む。体力が3割戻る"
            className={`${btnCls(perf)} bg-[#c62828] px-5 py-3 text-white`}
            onClick={() => s.act("next")}
          >
            次の剣士へ進む
          </button>
          <button
            type="button"
            aria-label="いま切り上げて精算する"
            className={`${btnCls(perf)} px-5 py-3`}
            onClick={() => s.act("cashout")}
          >
            いま切り上げる
          </button>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {holdBtn("◀ 移動", "左へ移動する（長押し）",
            () => { s.moveDir = -1; }, () => { if (s.moveDir < 0) s.moveDir = 0; })}
          {holdBtn("移動 ▶", "右へ移動する（長押し）",
            () => { s.moveDir = 1; }, () => { if (s.moveDir > 0) s.moveDir = 0; })}
          {holdBtn("斬る", "斬る（スペースキー）", () => s.act("attack"))}
          {holdBtn("ガード", "ガードする（長押し、下キー）",
            () => s.act("guardOn"), () => s.act("guardOff"))}
          {holdBtn("回避", "回避する（上キー）", () => s.act("dodge"))}
        </div>
      )}
      <Msg perf={perf}>{msg}</Msg>
      <Msg perf={perf}>
        構えの輪が満ちる直前にガードすると完璧な受け、直前の回避も大きな隙になる。隙以外への斬撃は威力が落ち、斬り続けると受け止められて返される。反撃が一番重い
      </Msg>
    </div>
  );
}

export function SlashGame(props: PveGameProps) {
  const [tier, setTier] = useState(() =>
    Math.min(8, Math.max(1, (props.slashBestTier ?? 0) + 1)));
  const [mode, setMode] = useState<SlashMode>("single");
  // 真剣勝負 only against a swordsman already beaten;
  // picking an unbeaten one falls back to a plain bout.
  const effectiveMode: SlashMode =
    mode === "shin" && tier > (props.slashBestTier ?? 0)
      ? "single" : mode;
  return (
    <PveGate
      game={props}
      title="星屑剣戟アリーナ"
      header={(
        <SlashPermanentPanel
          {...props} tier={tier} setTier={setTier}
          mode={mode} setMode={setMode}
        />
      )}
    >
      {(loadout) => (
        <SlashInner {...props} loadout={loadout} tier={tier}
          mode={effectiveMode} />
      )}
    </PveGate>
  );
}
