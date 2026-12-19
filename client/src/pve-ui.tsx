// 遊び広場 PVE shelf: weapon modes against monsters —
// 星屑防衛戦 (defend the castle), 星屑ボス討伐 (boss
// fight), 星屑弾幕サバイバル (bullet-hell survival),
// 星屑狙撃ミッション (sniping) and 星屑剣戟アリーナ
// (melee timing). The fox fights with weapons it
// actually owns from the duel arsenal (damage and fire
// rate are the weapon's own, levels included), and the
// plaza gear bought with coins raises power further.
// Same plaza rules: entry fee in, prize by score out,
// rival match + rating on top.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { WEAPONS, fmtShort } from "./game";
import type { CardGameProps } from "./cards-ui";

export interface PveGameProps extends CardGameProps {
  ownedWeapons: string[];
  weaponLv: Record<string, number>;
}

interface WeaponPick {
  id: string;
  name: string;
  dmg: number;
  cd: number;
  pellets: number;
  color: string;
}

function weaponPicks(props: PveGameProps): WeaponPick[] {
  const owned = WEAPONS.filter((w) => props.ownedWeapons.includes(w.id));
  const list = owned.length > 0 ? owned : WEAPONS.slice(0, 1);
  return list.map((w) => ({
    id: w.id,
    name: w.name,
    dmg: w.dmg * (1 + (props.weaponLv[w.id] ?? 0) * 0.06),
    cd: w.cd,
    pellets: w.pellets,
    color: w.color,
  }));
}

function Hud(props: { perf: boolean; children: ReactNode }) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl px-4 py-2 font-black tabular-nums ${
        props.perf
          ? "bg-[#eceff1] text-[20px] text-[#102027]"
          : "bg-white/12 text-[18px] text-white"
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
      className={`mt-2 text-center font-black ${
        props.perf ? "text-[20px] text-[#102027]" : "text-[18px] text-white"
      }`}
      role="status"
    >
      {props.children}
    </p>
  );
}

const btnCls = (perf: boolean) =>
  `rounded-2xl px-5 py-3 font-black active:scale-[0.98] ${
    perf ? "bg-[#102027] text-[21px] text-white" : "bg-white/15 text-[19px] text-white"
  }`;

function WeaponPicker(props: {
  perf: boolean;
  picks: WeaponPick[];
  current: number;
  onPick: (i: number) => void;
}) {
  if (props.picks.length <= 1)
    return (
      <Msg perf={props.perf}>
        武器：{(props.picks[0] as WeaponPick).name}
        （威力{Math.round((props.picks[0] as WeaponPick).dmg)}）
      </Msg>
    );
  return (
    <div className="mt-2 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="武器を選ぶ">
      <span className={`font-black ${props.perf ? "text-[19px]" : "text-[17px]"}`}>武器</span>
      {props.picks.slice(0, 8).map((w, i) => (
        <button
          key={w.id}
          type="button"
          aria-label={`${w.name}を使う（威力${Math.round(w.dmg)}）`}
          aria-pressed={props.current === i}
          className={`rounded-full px-4 py-2 font-black ${
            props.current === i
              ? "bg-[#c62828] text-white"
              : props.perf ? "bg-[#eceff1] text-[#102027]" : "bg-white/12 text-white"
          } ${props.perf ? "text-[18px]" : "text-[16px]"}`}
          onClick={() => props.onPick(i)}
        >
          {w.name}
        </button>
      ))}
    </div>
  );
}

const W = 720;
const H = 420;

// ---------- 星屑防衛戦 ----------

interface Monster { x: number; y: number; hp: number; maxHp: number; speed: number; big: boolean }
interface Shot { x: number; y: number; vx: number; vy: number; dmg: number }

export function DefenseGame(props: PveGameProps) {
  const { perf, power, fee, onFinish } = props;
  const picks = weaponPicks(props);
  const [weaponIdx, setWeaponIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, time: 60, castle: 100, kills: 0 });
  const doneRef = useRef(false);
  const stateRef = useRef({
    monsters: [] as Monster[], shots: [] as Shot[],
    score: 0, kills: 0, castle: 100 + power * 15,
    start: 0, elapsed: 0, weaponIdx: 0,
  });
  stateRef.current.weaponIdx = weaponIdx;

  useEffect(() => {
    const s = stateRef.current;
    s.start = performance.now(); s.elapsed = 0;
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      onFinish(s.score, Math.min(1, s.score / 1800), note);
    };
    let raf = 0;
    let last = performance.now();
    let lastSpawn = 0;
    let lastShot = 0;
    let lastHud = 0;
    const step = () => { const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      s.elapsed += dt; const elapsed = s.elapsed;
      if (elapsed >= 60) {
        s.score += Math.round(Math.max(0, s.castle));
        finish(`防衛戦 60秒守り切った！ ${s.score}点（${s.kills}体撃破）`);
        return;
      }
      if (now - lastSpawn > Math.max(420, 1150 - elapsed * 11)) {
        lastSpawn = now;
        const big = Math.random() < 0.14;
        const hp = (big ? 130 : 34) * (1 + elapsed / 55);
        s.monsters.push({
          x: W + 30, y: 60 + Math.random() * (H - 120),
          hp, maxHp: hp,
          speed: (big ? 26 : 44 + Math.random() * 30) + elapsed * 0.55,
          big,
        });
      }
      const weapon = picks[s.weaponIdx] as WeaponPick;
      const target = [...s.monsters].sort((a, b) => a.x - b.x)[0];
      if (target && now - lastShot > weapon.cd * 1000) {
        lastShot = now;
        for (let i = 0; i < weapon.pellets; i++) {
          const spread = (i - (weapon.pellets - 1) / 2) * 0.07;
          const dx = target.x - 92;
          const dy = target.y - H / 2;
          const len = Math.hypot(dx, dy) || 1;
          const sp = 760;
          s.shots.push({
            x: 92, y: H / 2,
            vx: (dx / len) * sp * Math.cos(spread) - (dy / len) * sp * Math.sin(spread),
            vy: (dy / len) * sp * Math.cos(spread) + (dx / len) * sp * Math.sin(spread),
            // auto-fire is support only (45%): full-power
            // auto-aim farmed ~550 points idle. The tap
            // shot below is the real weapon.
            dmg: weapon.dmg * (1 + power * 0.12) * 0.45,
          });
        }
      }
      for (const m of s.monsters) m.x -= m.speed * dt;
      for (const shot of s.shots) {
        shot.x += shot.vx * dt;
        shot.y += shot.vy * dt;
        const hit = s.monsters.find((m) =>
          m.hp > 0 && Math.hypot(m.x - shot.x, m.y - shot.y) < (m.big ? 40 : 26));
        if (hit) {
          hit.hp -= shot.dmg;
          shot.x = -999;
          if (hit.hp <= 0) {
            s.kills += 1;
            s.score += hit.big ? 160 : 45;
          }
        }
      }
      s.shots = s.shots.filter((sh) => sh.x > -50 && sh.x < W + 50 && sh.y > -50 && sh.y < H + 50);
      const reached = s.monsters.filter((m) => m.hp > 0 && m.x < 76);
      if (reached.length > 0) {
        for (const m of reached) s.castle -= m.big ? 22 : 9;
        s.monsters = s.monsters.filter((m) => !reached.includes(m));
        if (s.castle <= 0) {
          finish(`防衛戦 城が落ちた… ${s.score}点（${s.kills}体撃破）`);
          return;
        }
      }
      s.monsters = s.monsters.filter((m) => m.hp > 0);
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.fillStyle = perf ? "#ffffff" : "#14301f";
        ctx.fillRect(0, 0, W, H);
        // castle
        ctx.fillStyle = perf ? "#90a4ae" : "#78909c";
        ctx.fillRect(14, H / 2 - 90, 58, 180);
        ctx.fillStyle = "#c62828";
        ctx.beginPath();
        ctx.moveTo(8, H / 2 - 90);
        ctx.lineTo(43, H / 2 - 138);
        ctx.lineTo(78, H / 2 - 90);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 22px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("城", 43, H / 2 + 8);
        // fox gunner
        ctx.fillStyle = "#e65100";
        ctx.beginPath();
        ctx.arc(92, H / 2, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 17px sans-serif";
        ctx.fillText("狐", 92, H / 2 + 6);
        for (const m of s.monsters) {
          ctx.fillStyle = m.big ? "#6a1b9a" : "#43a047";
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.big ? 38 : 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `900 ${m.big ? 30 : 21}px sans-serif`;
          ctx.fillText("敵", m.x, m.y + 8);
          ctx.fillStyle = "#c62828";
          ctx.fillRect(m.x - 24, m.y - (m.big ? 52 : 38), 48, 7);
          ctx.fillStyle = "#66bb6a";
          ctx.fillRect(m.x - 24, m.y - (m.big ? 52 : 38),
            48 * Math.max(0, m.hp / m.maxHp), 7);
        }
        ctx.fillStyle = perf ? "#e65100" : "#ffd54f";
        for (const sh of s.shots) {
          ctx.beginPath();
          ctx.arc(sh.x, sh.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({
          score: s.score, time: Math.max(0, 60 - Math.floor(elapsed)),
          castle: Math.max(0, Math.round(s.castle)), kills: s.kills,
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tapShoot = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((clientX - rect.left) / rect.width) * W;
    const y = ((clientY - rect.top) / rect.height) * H;
    const s = stateRef.current;
    const weapon = picks[s.weaponIdx] as WeaponPick;
    const dx = x - 92;
    const dy = y - H / 2;
    const len = Math.hypot(dx, dy) || 1;
    s.shots.push({
      x: 92, y: H / 2, vx: (dx / len) * 820, vy: (dy / len) * 820,
      dmg: weapon.dmg * (1 + power * 0.12) * 2.4,
    });
  };
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>防衛戦 残り{hud.time}秒</span>
        <span>得点 {hud.score}</span>
        <span>城の体力 {hud.castle}</span>
        <span>撃破 {hud.kills}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="防衛戦の画面。タップした方向へも撃てる"
        onPointerDown={(e) => tapShoot(e.clientX, e.clientY)}
      />
      <WeaponPicker perf={perf} picks={picks} current={weaponIdx} onPick={setWeaponIdx} />
      <Msg perf={perf}>自動射撃は援護だけ（威力45%）。タップの狙い撃ちが本命（威力2.4倍）——手を動かすほど守れる</Msg>
    </div>
  );
}

// ---------- 星屑ボス討伐 ----------

export function BossGame(props: PveGameProps) {
  const { perf, power, fee, onFinish } = props;
  const picks = weaponPicks(props);
  const [weaponIdx, setWeaponIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ bossHp: 100, myHp: 100 + power * 10, time: 90 });
  const doneRef = useRef(false);
  const stateRef = useRef({
    x: W / 2, bossX: W / 2, bossHp: 2600, bossMax: 2600,
    myHp: 100 + power * 10, shots: [] as Shot[],
    bullets: [] as { x: number; y: number; vx: number; vy: number }[],
    keys: new Set<string>(), start: 0, elapsed: 0, weaponIdx: 0, score: 0,
  });
  stateRef.current.weaponIdx = weaponIdx;

  useEffect(() => {
    const s = stateRef.current;
    s.start = performance.now(); s.elapsed = 0;
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      onFinish(s.score, Math.min(1, s.score / 1500), note);
    };
    let raf = 0;
    let last = performance.now();
    let lastShot = 0;
    let lastBullet = 0;
    let lastHud = 0;
    const step = () => { const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      s.elapsed += dt; const elapsed = s.elapsed;
      if (elapsed >= 90) {
        finish(`ボス討伐 時間切れ ${s.score}点`);
        return;
      }
      if (s.keys.has("left")) s.x -= 430 * dt;
      if (s.keys.has("right")) s.x += 430 * dt;
      s.x = Math.max(34, Math.min(W - 34, s.x));
      const enraged = s.bossHp < s.bossMax * 0.35;
      s.bossX = W / 2 + Math.sin(elapsed * (enraged ? 1.15 : 0.7)) * 215;
      const weapon = picks[s.weaponIdx] as WeaponPick;
      if (now - lastShot > weapon.cd * 1000) {
        lastShot = now;
        for (let i = 0; i < weapon.pellets; i++)
          s.shots.push({
            x: s.x + (i - (weapon.pellets - 1) / 2) * 16,
            y: H - 62, vx: (i - (weapon.pellets - 1) / 2) * 60,
            vy: -720, dmg: weapon.dmg * (1 + power * 0.12),
          });
      }
      if (now - lastBullet > (enraged ? 520 : 780)) {
        lastBullet = now;
        const spreadCount = enraged ? 7 : 5;
        for (let i = 0; i < spreadCount; i++) {
          const angle = Math.PI / 2 + (i - (spreadCount - 1) / 2) * 0.24;
          s.bullets.push({
            x: s.bossX, y: 118,
            vx: Math.cos(angle) * 215, vy: Math.sin(angle) * 215,
          });
        }
        // aimed shot at the fox
        const dx = s.x - s.bossX;
        const dy = H - 48 - 118;
        const len = Math.hypot(dx, dy) || 1;
        s.bullets.push({
          x: s.bossX, y: 118, vx: (dx / len) * 265, vy: (dy / len) * 265,
        });
      }
      for (const shot of s.shots) {
        shot.x += shot.vx * dt;
        shot.y += shot.vy * dt;
        if (Math.hypot(shot.x - s.bossX, shot.y - 96) < 74) {
          s.bossHp -= shot.dmg;
          s.score += Math.round(shot.dmg * 0.32);
          shot.y = -999;
          if (s.bossHp <= 0) {
            s.score += 700 + Math.round((90 - elapsed) * 6);
            finish(`ボス討伐 成功！ ${s.score}点`);
            return;
          }
        }
      }
      s.shots = s.shots.filter((sh) => sh.y > -40);
      for (const b of s.bullets) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (Math.hypot(b.x - s.x, b.y - (H - 48)) < 24) {
          b.y = H + 999;
          s.myHp -= 9;
          if (s.myHp <= 0) {
            finish(`ボス討伐 倒れた… ${s.score}点`);
            return;
          }
        }
      }
      s.bullets = s.bullets.filter((b) => b.y < H + 30 && b.x > -30 && b.x < W + 30);
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.fillStyle = perf ? "#ffffff" : "#2a1030";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = enraged ? "#c62828" : "#6a1b9a";
        ctx.beginPath();
        ctx.arc(s.bossX, 96, 72, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 40px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("ボス", s.bossX, 110);
        ctx.fillStyle = "#37474f";
        ctx.fillRect(90, 12, W - 180, 16);
        ctx.fillStyle = "#e53935";
        ctx.fillRect(90, 12, (W - 180) * Math.max(0, s.bossHp / s.bossMax), 16);
        ctx.fillStyle = "#e65100";
        ctx.beginPath();
        ctx.arc(s.x, H - 48, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 19px sans-serif";
        ctx.fillText("狐", s.x, H - 41);
        ctx.fillStyle = perf ? "#e65100" : "#ffd54f";
        for (const sh of s.shots) {
          ctx.beginPath();
          ctx.arc(sh.x, sh.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#ef5350";
        for (const b of s.bullets) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({
          bossHp: Math.max(0, Math.round((s.bossHp / s.bossMax) * 100)),
          myHp: Math.max(0, Math.round(s.myHp)),
          time: Math.max(0, 90 - Math.floor(elapsed)),
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") s.keys.add("left");
      if (e.key === "ArrowRight") s.keys.add("right");
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") s.keys.delete("left");
      if (e.key === "ArrowRight") s.keys.delete("right");
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveTo = (clientX: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    stateRef.current.x = ((clientX - rect.left) / rect.width) * W;
  };
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>ボス討伐 残り{hud.time}秒</span>
        <span>ボス体力 {hud.bossHp}%</span>
        <span>自分の体力 {hud.myHp}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="ボス討伐の画面。指やマウスで狐を左右に動かして弾をよける"
        onPointerDown={(e) => moveTo(e.clientX)}
        onPointerMove={(e) => { if (e.buttons > 0) moveTo(e.clientX); }}
      />
      <WeaponPicker perf={perf} picks={picks} current={weaponIdx} onPick={setWeaponIdx} />
      <Msg perf={perf}>武器は自動で撃つ。赤い弾をよけ続けよう</Msg>
    </div>
  );
}

// ---------- 星屑弾幕サバイバル ----------

export function DanmakuGame(props: PveGameProps) {
  const { perf, power, fee, onFinish } = props;
  const picks = weaponPicks(props);
  const [weaponIdx, setWeaponIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, time: 60, lives: 3 + Math.floor(power / 3), kills: 0 });
  const doneRef = useRef(false);
  const stateRef = useRef({
    x: W / 2, y: H - 70, enemies: [] as Monster[],
    shots: [] as Shot[],
    bullets: [] as { x: number; y: number; vx: number; vy: number }[],
    score: 0, kills: 0, lives: 3 + Math.floor(power / 3),
    invulnUntil: 0, start: 0, elapsed: 0, weaponIdx: 0,
  });
  stateRef.current.weaponIdx = weaponIdx;

  useEffect(() => {
    const s = stateRef.current;
    s.start = performance.now(); s.elapsed = 0;
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      onFinish(s.score, Math.min(1, s.score / 1500), note);
    };
    let raf = 0;
    let last = performance.now();
    let lastSpawn = 0;
    let lastShot = 0;
    let lastHud = 0;
    const step = () => { const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      s.elapsed += dt; const elapsed = s.elapsed;
      if (elapsed >= 60) {
        s.score += 300;
        finish(`弾幕サバイバル 60秒生き残った！ ${s.score}点（${s.kills}機撃墜）`);
        return;
      }
      if (now - lastSpawn > Math.max(480, 1050 - elapsed * 9)) {
        lastSpawn = now;
        const hp = 26 * (1 + elapsed / 50);
        s.enemies.push({
          x: 50 + Math.random() * (W - 100), y: -30,
          hp, maxHp: hp, speed: 62 + Math.random() * 46, big: false,
        });
      }
      const weapon = picks[s.weaponIdx] as WeaponPick;
      if (now - lastShot > weapon.cd * 1000) {
        lastShot = now;
        for (let i = 0; i < weapon.pellets; i++)
          s.shots.push({
            x: s.x + (i - (weapon.pellets - 1) / 2) * 15,
            y: s.y - 24, vx: (i - (weapon.pellets - 1) / 2) * 55,
            vy: -740, dmg: weapon.dmg * (1 + power * 0.12),
          });
      }
      for (const e of s.enemies) {
        e.y += e.speed * dt;
        e.x += Math.sin(elapsed * 2 + e.maxHp) * 34 * dt;
        if (Math.random() < dt * (0.35 + elapsed / 90)) {
          const dx = s.x - e.x;
          const dy = s.y - e.y;
          const len = Math.hypot(dx, dy) || 1;
          s.bullets.push({
            x: e.x, y: e.y + 18,
            vx: (dx / len) * 205, vy: (dy / len) * 205,
          });
        }
      }
      for (const shot of s.shots) {
        shot.x += shot.vx * dt;
        shot.y += shot.vy * dt;
        const hit = s.enemies.find((e) =>
          e.hp > 0 && Math.hypot(e.x - shot.x, e.y - shot.y) < 27);
        if (hit) {
          hit.hp -= shot.dmg;
          shot.y = -999;
          if (hit.hp <= 0) {
            s.kills += 1;
            s.score += 55;
          }
        }
      }
      s.shots = s.shots.filter((sh) => sh.y > -40);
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
          ctx.fillStyle = "#43a047";
          ctx.beginPath();
          ctx.arc(e.x, e.y, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "900 20px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("敵", e.x, e.y + 7);
        }
        ctx.fillStyle = perf ? "#e65100" : "#ffd54f";
        for (const sh of s.shots) {
          ctx.beginPath();
          ctx.arc(sh.x, sh.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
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
  };
  return (
    <div className="mt-3">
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
        aria-label="弾幕サバイバルの画面。指やマウスで自機を動かして弾をよける"
        onPointerDown={(e) => moveTo(e.clientX, e.clientY)}
        onPointerMove={(e) => { if (e.buttons > 0) moveTo(e.clientX, e.clientY); }}
      />
      <WeaponPicker perf={perf} picks={picks} current={weaponIdx} onPick={setWeaponIdx} />
      <Msg perf={perf}>武器は自動で撃つ。赤い弾をよけて生き残ろう</Msg>
    </div>
  );
}

// ---------- 星屑狙撃ミッション ----------

interface SnipeTarget { x: number; y: number; vx: number; r: number; gold: boolean; born: number }

export function SniperGame(props: PveGameProps) {
  const { perf, power, fee, onFinish } = props;
  const picks = weaponPicks(props);
  const [weaponIdx, setWeaponIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, ammo: 10 + power * 2, time: 45, hits: 0 });
  const doneRef = useRef(false);
  const stateRef = useRef({
    targets: [] as SnipeTarget[], score: 0, hits: 0,
    ammo: 10 + power * 2, start: 0, elapsed: 0, pops: [] as { x: number; y: number; text: string; until: number }[],
  });

  useEffect(() => {
    const s = stateRef.current;
    s.start = performance.now(); s.elapsed = 0;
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
      if (now - lastSpawn > 780 && s.targets.length < 4) {
        lastSpawn = now;
        const gold = Math.random() < 0.16;
        s.targets.push({
          x: 70 + Math.random() * (W - 140),
          y: 70 + Math.random() * (H - 150),
          vx: (Math.random() * 2 - 1) * (70 + elapsed * 2.4),
          r: gold ? 30 : 42, gold, born: now,
        });
      }
      for (const t of s.targets) {
        t.x += t.vx * dt;
        if (t.x < 50 || t.x > W - 50) t.vx = -t.vx;
      }
      s.targets = s.targets.filter((t) => now - t.born < 3400);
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

  const shoot = (clientX: number, clientY: number) => {
    const s = stateRef.current;
    if (doneRef.current || s.ammo <= 0) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((clientX - rect.left) / rect.width) * W;
    const y = ((clientY - rect.top) / rect.height) * H;
    s.ammo -= 1;
    const weapon = picks[weaponIdx] as WeaponPick;
    const hit = [...s.targets]
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (hit && Math.hypot(hit.x - x, hit.y - y) <= hit.r) {
      const dist = Math.hypot(hit.x - x, hit.y - y) / hit.r;
      const base = dist < 0.34 ? 150 : dist < 0.66 ? 90 : 50;
      const gained = Math.round(
        base * (hit.gold ? 2 : 1) * (1 + power * 0.08) *
        (1 + weapon.dmg / 90));
      s.score += gained;
      s.hits += 1;
      s.pops.push({
        x: hit.x, y: hit.y - hit.r - 8,
        text: dist < 0.34 ? `真ん中！ +${gained}` : `+${gained}`,
        until: performance.now() + 900,
      });
      s.targets = s.targets.filter((t) => t !== hit);
    } else {
      s.pops.push({ x, y, text: "はずれ", until: performance.now() + 600 });
    }
    setHud((h) => ({ ...h, score: s.score, ammo: s.ammo, hits: s.hits }));
  };
  const reload = () => {
    const s = stateRef.current;
    s.ammo = 10 + power * 2;
    s.score = Math.max(0, s.score - 40);
    setHud((h) => ({ ...h, ammo: s.ammo, score: s.score }));
  };
  return (
    <div className="mt-3">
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
        aria-label="狙撃ミッションの画面。的をタップして撃つ"
        onPointerDown={(e) => shoot(e.clientX, e.clientY)}
      />
      <WeaponPicker perf={perf} picks={picks} current={weaponIdx} onPick={setWeaponIdx} />
      <div className="mt-2 flex justify-center">
        <button type="button" aria-label="リロードする（得点-40）" className={btnCls(perf)} onClick={reload}>
          リロード（-40点）
        </button>
      </div>
      <Msg perf={perf}>真ん中150点、金の的は2倍。武器の威力も得点に乗る</Msg>
    </div>
  );
}

// ---------- 星屑剣戟アリーナ ----------

interface Foe { side: -1 | 1; dist: number; hp: number; speed: number; big: boolean }

export function SlashGame(props: PveGameProps) {
  const { perf, power, fee, onFinish } = props;
  const picks = weaponPicks(props);
  const duration = 45 + power * 4;
  const [weaponIdx, setWeaponIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, time: duration, combo: 0, hp: 100 });
  const [flash, setFlash] = useState("");
  const doneRef = useRef(false);
  const stateRef = useRef({
    foes: [] as Foe[], score: 0, combo: 0, bestCombo: 0,
    hp: 100, start: 0, elapsed: 0, slashSide: 0, slashUntil: 0, weaponIdx: 0,
  });
  stateRef.current.weaponIdx = weaponIdx;

  useEffect(() => {
    const s = stateRef.current;
    s.start = performance.now(); s.elapsed = 0;
    const finish = (note: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      onFinish(s.score, Math.min(1, s.score / 1500), note);
    };
    let raf = 0;
    let last = performance.now();
    let lastSpawn = 0;
    let lastHud = 0;
    const step = () => { const now = performance.now();
      const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      s.elapsed += dt; const elapsed = s.elapsed;
      if (elapsed >= duration) {
        finish(`剣戟アリーナ ${s.score}点（最高${s.bestCombo}連続）`);
        return;
      }
      if (now - lastSpawn > Math.max(520, 1080 - elapsed * 9)) {
        lastSpawn = now;
        const big = Math.random() < 0.15;
        s.foes.push({
          side: Math.random() < 0.5 ? -1 : 1,
          dist: 330, hp: big ? 3 : 1,
          speed: (big ? 74 : 108 + Math.random() * 44) + elapsed * 1.1,
          big,
        });
      }
      for (const foe of s.foes) foe.dist -= foe.speed * dt;
      const reached = s.foes.filter((f) => f.dist <= 34);
      if (reached.length > 0) {
        for (const f of reached) {
          s.hp -= f.big ? 20 : 10;
          s.combo = 0;
        }
        s.foes = s.foes.filter((f) => !reached.includes(f));
        setFlash("攻撃を受けた！");
        if (s.hp <= 0) {
          finish(`剣戟アリーナ 倒れた… ${s.score}点`);
          return;
        }
      }
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.fillStyle = perf ? "#ffffff" : "#263238";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = perf ? "#cfd8dc" : "#37474f";
        ctx.fillRect(0, H - 92, W, 92);
        // sword reach zones
        ctx.fillStyle = "rgba(249,168,37,0.25)";
        ctx.fillRect(W / 2 - 150, H - 190, 96, 130);
        ctx.fillRect(W / 2 + 54, H - 190, 96, 130);
        // fox swordsman
        ctx.fillStyle = "#e65100";
        ctx.beginPath();
        ctx.arc(W / 2, H - 128, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 27px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("狐", W / 2, H - 118);
        if (now < s.slashUntil) {
          ctx.strokeStyle = "#ffd54f";
          ctx.lineWidth = 9;
          ctx.beginPath();
          const dir = s.slashSide;
          ctx.moveTo(W / 2 + dir * 24, H - 176);
          ctx.lineTo(W / 2 + dir * 148, H - 96);
          ctx.stroke();
        }
        for (const foe of s.foes) {
          const x = W / 2 + foe.side * foe.dist;
          const inRange = foe.dist >= 54 && foe.dist <= 150;
          ctx.fillStyle = foe.big ? "#6a1b9a" : inRange ? "#e53935" : "#43a047";
          ctx.beginPath();
          ctx.arc(x, H - 128, foe.big ? 40 : 27, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `900 ${foe.big ? 30 : 22}px sans-serif`;
          ctx.fillText("敵", x, H - 118);
          if (foe.hp > 1) {
            ctx.font = "900 18px sans-serif";
            ctx.fillText(`あと${foe.hp}回`, x, H - 182);
          }
        }
      }
      if (now - lastHud > 200) {
        lastHud = now;
        setHud({
          score: s.score,
          time: Math.max(0, duration - Math.floor(elapsed)),
          combo: s.combo, hp: Math.max(0, s.hp),
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") slashRef.current(-1);
      if (e.key === "ArrowRight") slashRef.current(1);
    };
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const slash = (side: -1 | 1) => {
    const s = stateRef.current;
    if (doneRef.current) return;
    s.slashSide = side;
    s.slashUntil = performance.now() + 190;
    const weapon = picks[s.weaponIdx] as WeaponPick;
    const inRange = s.foes
      .filter((f) => f.side === side && f.dist >= 40 && f.dist <= 165)
      .sort((a, b) => a.dist - b.dist)[0];
    if (!inRange) {
      s.combo = 0;
      setFlash("空振り… 黄色い範囲に入ってから斬ろう");
      return;
    }
    const dmg = 1 + Math.floor(weapon.dmg / 26) + Math.floor(power / 4);
    inRange.hp -= dmg;
    if (inRange.hp <= 0) {
      s.foes = s.foes.filter((f) => f !== inRange);
      s.combo += 1;
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      const gained = (inRange.big ? 170 : 70) + s.combo * 6 +
        Math.round(weapon.dmg * (1 + power * 0.12) * 0.5);
      s.score += gained;
      setFlash(`${s.combo}連続！ +${gained}点`);
    } else {
      setFlash(`当たった！ あと${inRange.hp}回`);
    }
    setHud((h) => ({ ...h, score: s.score, combo: s.combo }));
  };
  const slashRef = useRef(slash);
  slashRef.current = slash;
  return (
    <div className="mt-3">
      <Hud perf={perf}>
        <span>剣戟アリーナ 残り{hud.time}秒</span>
        <span>得点 {hud.score}</span>
        <span>{hud.combo}連続</span>
        <span>体力 {hud.hp}</span>
        <span>参加費 {fmtShort(fee)}枚</span>
      </Hud>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full touch-none rounded-2xl"
        role="img"
        aria-label="剣戟アリーナの画面。黄色い範囲に入った敵を斬る"
        onPointerDown={(e) => {
          const rect = canvasRef.current?.getBoundingClientRect();
          if (!rect) return;
          slash(e.clientX - rect.left < rect.width / 2 ? -1 : 1);
        }}
      />
      <div className="mt-2 flex justify-center gap-3">
        <button type="button" aria-label="左を斬る" className={btnCls(perf)} onClick={() => slash(-1)}>
          ◀ 左を斬る
        </button>
        <button type="button" aria-label="右を斬る" className={btnCls(perf)} onClick={() => slash(1)}>
          右を斬る ▶
        </button>
      </div>
      <WeaponPicker perf={perf} picks={picks} current={weaponIdx} onPick={setWeaponIdx} />
      <Msg perf={perf}>{flash || "敵が黄色い範囲に入ったら、黄色い範囲の方向を斬ろう"}</Msg>
    </div>
  );
}
