// 月夜の配達便 win-rate measurement over the shipped
// rules (client/src/delivery.ts). Four input policies:
// idle (every leg rests), poor (ignores mud and stamina),
// human-like (reads mud, rests when tired), and skilled
// (greedy expected final score). The band: only skilled
// and human-like play have a real chance, and even skilled
// play must not return over 100% — a coin-spending contest
// that pays for itself would make the tower pointless.
import {
  DELIVERY_LEGS, deliveryMultiplier, deliveryOutcome,
  deliveryScore, rivalDeliveryRoute, runDeliveryLeg,
  type Courier, type DeliveryRoute,
} from "../client/src/delivery";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` ${detail}` : ""}`);
  if (!ok) failures++;
}
// seeded rng (mulberry32) so the measurement is stable
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Policy = (me: Courier, leg: number, muddy: boolean, r: () => number) => DeliveryRoute;
const idle: Policy = () => "rest";
const poor: Policy = () => "short"; // always the shortcut, mud or not
const human: Policy = (me, _leg, muddy) =>
  me.stamina < 2 ? "detour" : muddy ? "main" : me.cargo < 60 ? "main" : "short";
// skilled: pick the route with the best expected score
// after this leg, valuing cargo/stamina through the score
// itself and adding the remaining legs at main-road pace
const skilled: Policy = (me, leg, muddy, r) => {
  let best: DeliveryRoute = "main";
  let bestVal = -Infinity;
  for (const route of ["short", "main", "detour"] as DeliveryRoute[]) {
    let total = 0;
    const samples = 60;
    for (let i = 0; i < samples; i++) {
      const next = runDeliveryLeg(me, route, muddy, r);
      total += deliveryScore({ ...next, time: next.time + (DELIVERY_LEGS - leg - 1) * 10 });
    }
    const val = total / samples;
    if (val > bestVal) { bestVal = val; best = route; }
  }
  return best;
};

function measure(policy: Policy, seed: number, trials = 20000) {
  const r = rng(seed);
  let win = 0, draw = 0, rtp = 0;
  for (let t = 0; t < trials; t++) {
    let me: Courier = { time: 0, cargo: 100, stamina: 6 };
    let rival: Courier = { time: 0, cargo: 100, stamina: 6 };
    for (let leg = 0; leg < DELIVERY_LEGS; leg++) {
      const muddy = r() < 0.5;
      const route = policy(me, leg, muddy, r);
      const rRoute = rivalDeliveryRoute(rival, me, leg, muddy, r);
      me = runDeliveryLeg(me, route, muddy, r);
      rival = runDeliveryLeg(rival, rRoute, muddy, r);
    }
    const outcome = deliveryOutcome(me, rival);
    if (outcome === "win") win++;
    else if (outcome === "draw") draw++;
    rtp += deliveryMultiplier(outcome);
  }
  return {
    win: win / trials, draw: draw / trials,
    lose: 1 - win / trials - draw / trials, rtp: rtp / trials,
  };
}

for (const seed of [20261223, 777]) {
  const i = measure(idle, seed);
  const p = measure(poor, seed + 1);
  const h = measure(human, seed + 2);
  const s = measure(skilled, seed + 3, 8000);
  const fmt = (m: ReturnType<typeof measure>) =>
    `win=${(m.win * 100).toFixed(1)}% draw=${(m.draw * 100).toFixed(1)}% lose=${(m.lose * 100).toFixed(1)}% rtp=${m.rtp.toFixed(3)}`;
  console.log(`seed=${seed} idle ${fmt(i)}`);
  console.log(`seed=${seed} poor ${fmt(p)}`);
  console.log(`seed=${seed} human ${fmt(h)}`);
  console.log(`seed=${seed} skilled ${fmt(s)}`);
  check(`seed${seed} 放置は勝てず還元も低い`, i.win <= 0.02 && i.rtp <= 0.55, fmt(i));
  check(`seed${seed} 下手は勝ち目が薄い`, p.win <= 0.15 && p.rtp < 0.75, fmt(p));
  check(`seed${seed} 人並みは勝ち目があり還元は100%未満`,
    h.win >= 0.35 && h.rtp >= 0.85 && h.rtp < 1.0, fmt(h));
  check(`seed${seed} 上手は勝ち目があり稼ぎ場にならない`,
    s.win >= 0.40 && s.rtp >= 0.90 && s.rtp < 1.0, fmt(s));
}

// settlement shape: multipliers ordered, loss returns half
check("精算倍率の順序と負け半分戻し",
  deliveryMultiplier("win") > 1 &&
  deliveryMultiplier("draw") < 1 &&
  deliveryMultiplier("lose") === 0.5);

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
