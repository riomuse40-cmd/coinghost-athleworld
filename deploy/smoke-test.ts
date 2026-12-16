// End-to-end check of the public server: two fake players save
// separate towers, see each other in the tower, chat, read the
// rankings, trade through the exchange, and confirm the
// developer cheat is refused in public.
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

// the developer cheat must not work in public
const cheat = await action("devCheat", {
  code: "1021", kind: "check", slot: 1, ownerSecret: A.secret,
});
check("dev cheat refused in public", cheat.ok === false);

console.log(failures === 0 ? "\nall checks passed" : `\n${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
