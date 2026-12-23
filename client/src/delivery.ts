// 月夜の配達便 pure rules, shared by the screen and
// sim/play-delivery-sim.ts so the measured win rates are
// the shipped ones. The rng is injected: the screen passes
// Math.random, the sim passes a seeded generator.
export type DeliveryRoute = "short" | "main" | "detour" | "rest";
export interface Courier { time: number; cargo: number; stamina: number }
export const DELIVERY_LEGS = 5;
// Rival misjudgement rate and settlement multipliers.
// Measured 2026-12-23 (sim/play-delivery-sim.ts): at the
// old 0.18 / 1.38x, human-like play won ~40% but a greedy
// expected-score policy returned ~103% — farmable, and
// the rival felt unbeatable. 0.30 / 1.24x keeps
// human-like play winning ~46% (return ~94%), greedy
// play winning ~52% but returning ~99%, and idle/poor
// play losing most of the fee.
export const RIVAL_MISJUDGE = 0.3;
export const DELIVERY_WIN_MUL = 1.24;
export const DELIVERY_DRAW_MUL = 0.85;
export const DELIVERY_LOSE_MUL = 0.5;

export const deliveryScore = (c: Courier) =>
  100 - c.time * 1.2 + c.cargo * 0.55 + c.stamina * 1.5;

export function runDeliveryLeg(
  c: Courier, route: DeliveryRoute, muddy: boolean,
  rng: () => number,
): Courier {
  let { time, cargo, stamina } = c;
  if (route === "short") {
    time += 6 + rng() * 2 + (stamina < 2 ? 4 : 0) + (muddy ? 1.5 : 0);
    if (rng() < (muddy ? 0.65 : 0.15)) cargo -= 18;
    stamina = Math.max(0, stamina - 2);
  } else if (route === "main") {
    time += 9 + rng() * 2;
    if (rng() < 0.2) cargo -= 4;
    stamina = Math.max(0, stamina - 1);
  } else if (route === "detour") {
    time += 13 + rng() * 2;
    cargo = Math.min(100, cargo + 10);
    stamina = Math.min(10, stamina + 2);
  } else {
    time += 15;
    cargo -= 2;
    stamina = Math.min(10, stamina + 1);
  }
  return { time, cargo: Math.max(0, cargo), stamina };
}

// Rival courier: reads the road and the score gap, protects
// a lead on the main road, gambles on a dry shortcut when
// behind, detours when tired or the cargo is battered —
// and misjudges about three legs in ten.
export function rivalDeliveryRoute(
  me: Courier, foe: Courier, leg: number, muddy: boolean,
  rng: () => number,
): DeliveryRoute {
  if (rng() < RIVAL_MISJUDGE)
    return (["short", "main", "detour"] as DeliveryRoute[])[Math.floor(rng() * 3)] as DeliveryRoute;
  const rem = DELIVERY_LEGS - leg;
  const mine = deliveryScore({ ...me, time: me.time + rem * 10 });
  const theirs = deliveryScore({ ...foe, time: foe.time + rem * 10 });
  if (me.stamina < 2) return me.cargo < 85 ? "detour" : "main";
  if (me.cargo < 50) return "detour";
  if (!muddy && me.cargo >= 70) return "short";
  if (mine < theirs - 3 && !muddy) return "short";
  return "main";
}

export type DeliveryOutcome = "win" | "draw" | "lose";
export function deliveryOutcome(me: Courier, rival: Courier): DeliveryOutcome {
  const diff = deliveryScore(me) - deliveryScore(rival);
  return diff >= 2 ? "win" : diff > -2 ? "draw" : "lose";
}
export function deliveryMultiplier(outcome: DeliveryOutcome): number {
  return outcome === "win" ? DELIVERY_WIN_MUL
    : outcome === "draw" ? DELIVERY_DRAW_MUL : DELIVERY_LOSE_MUL;
}
