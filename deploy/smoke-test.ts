// End-to-end check of the public server: two fake players save
// separate towers, see each other in the tower, chat, read the
// rankings, trade through the exchange, and confirm the
// developer cheat unlocks and grants in public too.
//
//   bun deploy/smoke-test.ts http://localhost:8080
//
// It writes test players (テスト狐A/B) and a chat line into the
// database, so run it against a fresh or local database, not
// the live one your friends play on.
const base = (process.argv[2] ?? "http://localhost:8080").replace(/\/$/, "");
const stamp = Date.now().toString(36);
const A = {
  id: `smoke-a-${stamp}`,
  secret: `smoke-secret-a-${stamp}-0123456789`,
  name: "テスト狐A",
};
const B = {
  id: `smoke-b-${stamp}`,
  secret: `smoke-secret-b-${stamp}-0123456789`,
  name: "テスト狐B",
};

let failures = 0;
function check(label: string, ok: boolean, detail = "") {
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

async function action<T = any>(name: string, args: unknown): Promise<T> {
  const res = await fetch(`${base}/actions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: name, args }),
  });
  const body = (await res.json()) as { data?: T; error?: { message: string } };
  if (!res.ok || body.error)
    throw new Error(`${name}: ${res.status} ${body.error?.message ?? ""}`);
  return body.data as T;
}

const presence = (p: typeof A, x: number) => ({
  me: {
    id: p.id, name: p.name, skin: "akagitsune", pet: "none",
    x, y: 656, facing: 1, pose: "idle", place: "集いの広間",
    emote: "", emoteSeq: 0, emblems: 0, seals: 0, rebirths: 0,
    altarLv: 0, crown: false, discovered: 1,
  },
  secret: p.secret,
  chatSince: 0,
});

const health = await fetch(`${base}/healthz`);
check("healthz", health.ok);
const index = await (await fetch(`${base}/`)).text();
check("game page served", index.includes("コインゴースト"));

// separate save slots per player
await action("saveSave", {
  slot: 1, ownerSecret: A.secret,
  data: JSON.stringify({ coins: 111, savedAt: Date.now() }),
});
await action("saveSave", {
  slot: 1, ownerSecret: B.secret,
  data: JSON.stringify({ coins: 222, savedAt: Date.now() }),
});
const loadA = await action("loadSave", { slot: 1, ownerSecret: A.secret });
const loadB = await action("loadSave", { slot: 1, ownerSecret: B.secret });
check(
  "saves are per-player",
  JSON.parse(loadA.data).coins === 111 && JSON.parse(loadB.data).coins === 222,
);
const listA = await action("listSaves", { ownerSecret: A.secret });
check("slot list", listA.slots[0].exists && listA.slots[0].coins === 111);

// accounts + presence + chat
for (const p of [A, B]) {
  const acct = await action("accountSync", {
    id: p.id, secret: p.secret, name: p.name, nameAt: Date.now(),
    online: true, glideAuto: true, settingsAt: Date.now(),
  });
  check(`account ${p.name}`, acct.ok && acct.rating === 1500);
}
await action("onlineSync", presence(A, 360));
const seenByB = await action("onlineSync", presence(B, 420));
check(
  "presence: B sees A",
  seenByB.players.some((p: any) => p.id === A.id),
  `${seenByB.onlineCount} online`,
);
const chat = await action("sendChat", {
  playerId: A.id, secret: A.secret, name: A.name, text: "スモークテスト",
});
check("chat send", chat.ok);
const history = await action("getChatHistory", { since: 0 });
check(
  "chat history",
  history.chat.some((c: any) => c.text === "スモークテスト"),
);

// rankings answer with the PVP/economy columns
const rankings = await action("getRankings", { playerId: A.id });
check(
  "rankings",
  Array.isArray(rankings.courses) && Array.isArray(rankings.overall),
);

// trade: B deposits, A posts an item, B buys it
await action("walletDeposit", {
  playerId: B.id, secret: B.secret, name: B.name, amount: 500,
});
const posted = await action("tradePost", {
  playerId: A.id, secret: A.secret, name: A.name,
  kind: "hat", itemId: "smoke-hat", price: 300,
});
const offer = posted.offers.find((o: any) => o.itemId === "smoke-hat");
check("trade post", posted.ok && !!offer);
const bought = await action("tradeBuy", {
  playerId: B.id, secret: B.secret, name: B.name, offerId: offer.id,
});
check("trade buy", bought.ok && bought.wallet === 200, `wallet ${bought.wallet}`);
const sellerState = await action("tradeSync", {
  playerId: A.id, secret: A.secret, name: A.name,
});
check("seller paid", sellerState.wallet === 300, `wallet ${sellerState.wallet}`);

// rated match end to end: pairing assigns symmetric spawn
// slots, three KOs settle Elo both ways, and the settled
// rating persists through accountSync
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const arenaBeat = (p: typeof A, mode: string, extra: any = {}) =>
  action("onlineSync", {
    me: {
      ...presence(p, 480).me, inArena: true, arenaMode: mode,
      weapon: "shuuen", weaponLv: 0, maxHp: 100,
      arenaSession: 777001,
    },
    secret: p.secret, chatSince: 0, ...extra,
  });
let beatA = await arenaBeat(A, "rated");
let beatB = await arenaBeat(B, "rated");
beatA = await arenaBeat(A, "rated");
check(
  "rated pairing + symmetric spawns",
  beatA.pvp.matchState === "matched" &&
    beatB.pvp.matchState === "matched" &&
    beatA.pvp.spawnSlot !== beatB.pvp.spawnSlot &&
    beatA.pvp.spawnPair === beatB.pvp.spawnPair,
  `slots ${beatA.pvp.spawnSlot}/${beatB.pvp.spawnSlot} pair ${beatA.pvp.spawnPair}`,
);
// wait out pairing invulnerability, heartbeating both
for (let i = 0; i < 40 && Date.now() < beatB.pvp.invulnUntil; i++) {
  await sleep(200);
  beatA = await arenaBeat(A, "rated");
  beatB = await arenaBeat(B, "rated");
}
let shotSinceB = beatB.pvp.shotLatest ?? 0;
let kos = 0;
for (let round = 0; round < 40 && kos < 3; round++) {
  beatA = await arenaBeat(A, "rated", {
    shots: [{ x: 480, y: 6000, angle: 0, ageMs: 0, weapon: "shuuen", weaponLv: 0 }],
  });
  await sleep(120);
  beatB = await arenaBeat(B, "rated", { shotSince: shotSinceB });
  shotSinceB = beatB.pvp.shotLatest ?? shotSinceB;
  const shot = (beatB.pvp.shots ?? []).at(-1);
  if (shot) {
    beatB = await arenaBeat(B, "rated", {
      hits: [{ shotId: shot.id, pellet: 0 }],
    });
  }
  if (beatB.pvp.hp <= 0) {
    kos += 1;
    beatA = await arenaBeat(A, "rated");
    check(
      `KO ${kos}: respawn pair announced to killer`,
      (beatA.pvp.respawns ?? []).some((r: any) => r.id === B.id),
      JSON.stringify(beatA.pvp.respawns),
    );
    // wait for revival + spawn protection, both beating
    for (let i = 0; i < 60; i++) {
      await sleep(250);
      beatA = await arenaBeat(A, "rated");
      beatB = await arenaBeat(B, "rated");
      if (beatB.pvp.hp > 0 && Date.now() >= beatB.pvp.invulnUntil) break;
      if (beatA.pvp.matchState === "finished") break;
    }
    shotSinceB = beatB.pvp.shotLatest ?? shotSinceB;
  } else {
    await sleep(1400); // shuuen cooldown
    beatB = await arenaBeat(B, "rated");
  }
  if (beatA.pvp.matchState === "finished") break;
}
beatA = await arenaBeat(A, "rated");
beatB = await arenaBeat(B, "rated");
check(
  "rated win raises winner rating",
  beatA.pvp.matchState === "finished" &&
    beatA.pvp.matchResult === "win" && beatA.pvp.rating > 1500,
  `A rating ${beatA.pvp.rating} delta ${beatA.pvp.ratingDelta}`,
);
check(
  "rated loss lowers loser rating",
  beatB.pvp.matchResult === "loss" && beatB.pvp.rating < 1500,
  `B rating ${beatB.pvp.rating} delta ${beatB.pvp.ratingDelta}`,
);
const acctA2 = await action("accountSync", {
  id: A.id, secret: A.secret, name: A.name, nameAt: Date.now(),
  online: true, glideAuto: true, settingsAt: Date.now(),
});
check(
  "settled rating persists in account",
  acctA2.rating === beatA.pvp.rating && acctA2.ratedWins === 1,
  `account rating ${acctA2.rating} wins ${acctA2.ratedWins}`,
);
// team / FFA spawn slots are unique formation places
const teamA = await arenaBeat(A, "team2");
const teamB = await arenaBeat(B, "team2");
check(
  "team spawns face each other",
  teamA.pvp.team !== teamB.pvp.team,
  `teams ${teamA.pvp.team}/${teamB.pvp.team} slots ${teamA.pvp.spawnSlot}/${teamB.pvp.spawnSlot}`,
);
const ffaA = await arenaBeat(A, "ffa");
const ffaB = await arenaBeat(B, "ffa");
check(
  "ffa spawn slots differ",
  ffaA.pvp.spawnSlot !== ffaB.pvp.spawnSlot,
  `slots ${ffaA.pvp.spawnSlot}/${ffaB.pvp.spawnSlot}`,
);

// rated CPU fallback: a timed-out rated queue settles its
// CPU result into the rating (win up, loss down, saved),
// a resent result never pays twice, a result with no
// pending rated queue is ignored, and entering another
// format with the CPU match unsettled is an abandonment loss
const C = {
  id: `smoke-c-${stamp}`,
secret: `smoke-secret-c-${stamp}`,
  name: "テスト狐C",
};
await action("accountSync", {
  id: C.id, secret: C.secret, name: C.name, nameAt: Date.now(),
  online: true, glideAuto: true, settingsAt: Date.now(),
});
const beatC = (me: any) => action("onlineSync", {
  me: { ...presence(C, 480).me, weapon: "shuuen", weaponLv: 0,
    maxHp: 100, arenaSession: 777002, ...me },
secret: C.secret,
  chatSince: 0,
});
let c = await beatC({ inArena: true, arenaMode: "rated" });
check("rated queue waits alone", c.pvp.matchState === "waiting",
  `state ${c.pvp.matchState}`);
c = await beatC({ inArena: true, arenaMode: "rated", ratedCancel: true });
check("rated timeout drops queue for CPU",
  c.pvp.matchState === "cancelled", `state ${c.pvp.matchState}`);
// CPU fight heartbeats report inArena false; the pending
// settlement must survive them until the result lands
c = await beatC({ inArena: false, arenaMode: "duel" });
check("pending CPU settlement survives CPU heartbeats",
  c.pvp.matchState === "cancelled" && c.pvp.rating === 1500,
  `state ${c.pvp.matchState} rating ${c.pvp.rating}`);
c = await beatC({ inArena: false, arenaMode: "duel",
  ratedCpuResult: "win" });
check("rated CPU win raises rating",
  c.pvp.rating === 1516 && c.pvp.ratingDelta === 16 &&
    c.pvp.matchResult === "win" && c.pvp.ratedCpuAck === true,
  `rating ${c.pvp.rating} delta ${c.pvp.ratingDelta}`);
c = await beatC({ inArena: false, arenaMode: "duel",
  ratedCpuResult: "win" });
check("resent rated CPU result never pays twice",
  c.pvp.rating === 1516 && c.pvp.ratedCpuAck === true,
  `rating ${c.pvp.rating}`);
c = await beatC({ inArena: true, arenaMode: "rated" });
c = await beatC({ inArena: true, arenaMode: "rated", ratedCancel: true });
c = await beatC({ inArena: false, arenaMode: "duel",
  ratedCpuResult: "loss" });
check("rated CPU loss lowers rating",
  c.pvp.rating === 1500 && c.pvp.ratingDelta === -16 &&
    c.pvp.matchResult === "loss",
  `rating ${c.pvp.rating} delta ${c.pvp.ratingDelta}`);
c = await beatC({ inArena: false, arenaMode: "duel",
  ratedCpuResult: "win" });
check("CPU result without a rated queue is ignored",
  c.pvp.rating === 1500, `rating ${c.pvp.rating}`);
const acctC = await action("accountSync", {
  id: C.id, secret: C.secret, name: C.name, nameAt: Date.now(),
  online: true, glideAuto: true, settingsAt: Date.now(),
});
check("rated CPU record persists in account",
  acctC.rating === 1500 && acctC.ratedWins === 1 &&
    acctC.ratedLosses === 1,
  `rating ${acctC.rating} W${acctC.ratedWins} L${acctC.ratedLosses}`);
c = await beatC({ inArena: true, arenaMode: "rated" });
c = await beatC({ inArena: true, arenaMode: "rated", ratedCancel: true });
c = await beatC({ inArena: true, arenaMode: "duel" });
check("abandoning rated CPU match is a loss",
  c.pvp.rating === 1484, `rating ${c.pvp.rating}`);

// the developer cheat works in public too: the code
// unlocks, a wrong code is refused, and a grant lands
// in the stored save
const cheat = await action("devCheat", {
  code: process.env.CG_CHEAT_CODE ?? "", kind: "check", slot: 1, ownerSecret: A.secret,
});
check("dev cheat unlocks in public", cheat.ok === true);
const cheatWrong = await action("devCheat", {
  code: "0000000", kind: "check", slot: 1, ownerSecret: A.secret,
});
check("dev cheat wrong code refused", cheatWrong.ok === false);
const beforeCheat = JSON.parse(
  (await action("loadSave", { slot: 1, ownerSecret: A.secret })).data,
);
const grant = await action("devCheat", {
  code: process.env.CG_CHEAT_CODE ?? "", kind: "coins1m", slot: 1, ownerSecret: A.secret,
});
const sealsGrant = await action("devCheat", {
  code: process.env.CG_CHEAT_CODE ?? "", kind: "seals", slot: 1, ownerSecret: A.secret,
});
const afterCheat = JSON.parse(
  (await action("loadSave", { slot: 1, ownerSecret: A.secret })).data,
);
check("dev cheat grant lands in public save",
  grant.ok === true && sealsGrant.ok === true &&
    afterCheat.coins === (beforeCheat.coins ?? 0) + 1_000_000 &&
    afterCheat.seals?.["1"] === 7);

console.log(failures === 0 ? "\nall checks passed" : `\n${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
