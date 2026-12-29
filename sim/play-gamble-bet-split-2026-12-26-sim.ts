// ギャンブルホールのベット計算の分割（2026-12-26）:
// fmtNetLog・wholeBetLog・logAdd・BET_UNITS・coeffLog10・
// parseBetInput・BetParse を gamble-hall-ui.tsx から
// gamble-bet.ts へ中身そのまま移した。移行前に現行定義を
// 画面ファイルから切り出して実測した代表入力35件＋
// wholeBetLog/logAdd/fmtNetLog/coeffLog10 の代表値＋
// BET_UNITS 全要素を、移行後の出荷関数と直接assertして
// 全件一致を測る。画面側の再exportが同じ実体であることも
// 確かめる。配当・還元率・オート・全ベット・精算・セーブは
// この分割では一切変えていない。
//
//   bun sim/play-gamble-bet-split-2026-12-26-sim.ts
//
// Exit code is non-zero if any check fails. Not imported
// by the client; this file never ships in the bundle.

const grad = { addColorStop() {} };
const ctxStub: any = new Proxy({}, {
  get(_t, p) {
    if (p === "measureText") return (s: string) => ({ width: String(s).length * 10 });
    if (p === "createLinearGradient" || p === "createRadialGradient" || p === "createPattern")
      return () => grad;
    if (p === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
    if (p === "canvas") return canvasStub;
    return (..._a: any[]) => undefined;
  },
  set() { return true; },
});
const canvasStub: any = {
  width: 390, height: 844, style: {}, parentElement: null,
  getContext: () => ctxStub,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
  addEventListener() {}, removeEventListener() {}, setAttribute() {},
};
(globalThis as any).window = {
  innerWidth: 390, innerHeight: 844, addEventListener() {}, removeEventListener() {},
  devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }),
};
(globalThis as any).document = {
  createElement: () => ({ ...canvasStub, style: {} }),
  fonts: undefined, hidden: false, addEventListener() {},
};
Object.defineProperty(globalThis, "navigator", {
  value: { hardwareConcurrency: 8, userAgent: "sim" }, configurable: true,
});
(globalThis as any).localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
(globalThis as any).requestAnimationFrame = () => 0;
(globalThis as any).cancelAnimationFrame = () => {};

const B: any = await import("../client/src/gamble-bet.ts");
const H: any = await import("../client/src/gamble-hall-ui.tsx");

// 移行前実測（2026-12-26、移行前の gamble-hall-ui.tsx の
// 定義を切り出して出荷 fmtLog10 で評価した戻り値そのまま）
const BEFORE: any = {
 "parse": [
  {
   "raw": "",
   "purse": "10",
   "result": {
    "ok": false,
    "error": "賭け金を入れてね"
   }
  },
  {
   "raw": " ",
   "purse": "10",
   "result": {
    "ok": false,
    "error": "賭け金を入れてね"
   }
  },
  {
   "raw": "abc",
   "purse": "10",
   "result": {
    "ok": false,
    "error": "数字と単位で入れてね（例 12345・3.5億・25%）"
   }
  },
  {
   "raw": "0",
   "purse": "10",
   "result": {
    "ok": false,
    "error": "数字と単位で入れてね（例 12345・3.5億・25%）"
   }
  },
  {
   "raw": "0.5",
   "purse": "10",
   "result": {
    "ok": false,
    "error": "賭け金は1枚以上にしてね"
   }
  },
  {
   "raw": "1",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 0
   }
  },
  {
   "raw": "12345",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 4.091491094267951
   }
  },
  {
   "raw": "1,234",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 3.091315159697223
   }
  },
  {
   "raw": "１２３",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 2.089905111439398
   }
  },
  {
   "raw": "3.5億",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 8.544068044350276
   }
  },
  {
   "raw": "12無量大数",
   "purse": "70",
   "result": {
    "ok": true,
    "log": 69.07918124604763
   }
  },
  {
   "raw": "2無量大数^3",
   "purse": "300",
   "result": {
    "ok": true,
    "log": 204.30102999566398
   }
  },
  {
   "raw": "1無量大数無量大数",
   "purse": "300",
   "result": {
    "ok": true,
    "log": 136
   }
  },
  {
   "raw": "25%",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 9.397940008672037
   }
  },
  {
   "raw": "100%",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 10
   }
  },
  {
   "raw": "101%",
   "purse": "10",
   "result": {
    "ok": false,
    "error": "割合は100%までだよ"
   }
  },
  {
   "raw": "0%",
   "purse": "10",
   "result": {
    "ok": false,
    "error": "割合は数字と%で入れてね（例 25%）"
   }
  },
  {
   "raw": "abc%",
   "purse": "10",
   "result": {
    "ok": false,
    "error": "割合は数字と%で入れてね（例 25%）"
   }
  },
  {
   "raw": "999999999999999999999",
   "purse": "10",
   "result": {
    "ok": false,
    "error": "所持金を超えている（所持 100億枚）"
   }
  },
  {
   "raw": "5万枚",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 4.698970004336019
   }
  },
  {
   "raw": "0.001万",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 1
   }
  },
  {
   "raw": "7千",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 3.845098040014257
   }
  },
  {
   "raw": "2.5百",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 2.3979400086720375
   }
  },
  {
   "raw": "1京",
   "purse": "20",
   "result": {
    "ok": true,
    "log": 16
   }
  },
  {
   "raw": "3.5億",
   "purse": "8",
   "result": {
    "ok": false,
    "error": "所持金を超えている（所持 1億枚）"
   }
  },
  {
   "raw": "10",
   "purse": "NaN",
   "result": {
    "ok": false,
    "error": "コインが足りない"
   }
  },
  {
   "raw": "10",
   "purse": "Infinity",
   "result": {
    "ok": false,
    "error": "コインが足りない"
   }
  },
  {
   "raw": "1",
   "purse": "-1",
   "result": {
    "ok": false,
    "error": "所持金を超えている（所持 0.1枚）"
   }
  },
  {
   "raw": "0.00000000000000000000000001無量大数",
   "purse": "10",
   "result": {
    "ok": false,
    "error": "所持金を超えている（所持 100億枚）"
   }
  },
  {
   "raw": "2無量大数^0",
   "purse": "300",
   "result": {
    "ok": false,
    "error": "数字と単位で入れてね（例 3.5億）"
   }
  },
  {
   "raw": "2無量大数^10001",
   "purse": "100000",
   "result": {
    "ok": false,
    "error": "数字と単位で入れてね（例 3.5億）"
   }
  },
  {
   "raw": "  42  ",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 1.6232492903979006
   }
  },
  {
   "raw": "１．５億",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 8.176091259055681
   }
  },
  {
   "raw": "50％",
   "purse": "6",
   "result": {
    "ok": true,
    "log": 5.698970004336019
   }
  },
  {
   "raw": "1_000_000",
   "purse": "10",
   "result": {
    "ok": true,
    "log": 6
   }
  }
 ],
 "wholeBetLog": [
  {
   "x": -1,
   "y": 0
  },
  {
   "x": 0,
   "y": 0
  },
  {
   "x": 0.5,
   "y": 0.47712125471966244
  },
  {
   "x": 2.999,
   "y": 2.998695158311656
  },
  {
   "x": 3,
   "y": 3
  },
  {
   "x": 14.9,
   "y": 14.900000000000434
  },
  {
   "x": 15,
   "y": 15
  },
  {
   "x": 20,
   "y": 20
  },
  {
   "x": 68.5,
   "y": 68.5
  }
 ],
 "logAdd": [
  {
   "a": 0,
   "b": 5,
   "y": 5.000004342923105
  },
  {
   "a": 5,
   "b": 0,
   "y": 5.000004342923105
  },
  {
   "a": -1,
   "b": -1,
   "y": -0.6989700043360187
  },
  {
   "a": 2,
   "b": 2,
   "y": 2.3010299956639813
  },
  {
   "a": 10,
   "b": 9,
   "y": 10.041392685158225
  },
  {
   "a": 68,
   "b": 68,
   "y": 68.30102999566398
  },
  {
   "a": 0.3,
   "b": 0.3,
   "y": 0.6010299956639812
  },
  {
   "a": 0,
   "b": 0,
   "y": 0.3010299956639812
  }
 ],
 "fmtNetLog": [
  {
   "x": -2,
   "y": "0.01"
  },
  {
   "x": -0.456,
   "y": "0.35"
  },
  {
   "x": -0.30103,
   "y": "0.5"
  },
  {
   "x": -0.005,
   "y": "0.99"
  },
  {
   "x": 0,
   "y": "1"
  },
  {
   "x": 0.5,
   "y": "3.2"
  },
  {
   "x": 2,
   "y": "100"
  },
  {
   "x": 8.5441,
   "y": "3.5億"
  },
  {
   "x": 68,
   "y": "1無量大数"
  },
  {
   "x": 136.3,
   "y": "2無量大数^2.00"
  }
 ],
 "coeffLog10": [
  {
   "s": "0",
   "y": null
  },
  {
   "s": "1",
   "y": 0
  },
  {
   "s": "3.5",
   "y": 0.5440680443502757
  },
  {
   "s": "0.001",
   "y": -3
  },
  {
   "s": "123456789012345678901234567890",
   "y": 29.091514977212697
  },
  {
   "s": "abc",
   "y": null
  },
  {
   "s": "1.2.3",
   "y": null
  },
  {
   "s": "",
   "y": null
  }
 ],
 "betUnits": [
  [
   "無量大数",
   68
  ],
  [
   "不可思議",
   64
  ],
  [
   "那由他",
   60
  ],
  [
   "阿僧祇",
   56
  ],
  [
   "恒河沙",
   52
  ],
  [
   "極",
   48
  ],
  [
   "載",
   44
  ],
  [
   "正",
   40
  ],
  [
   "澗",
   36
  ],
  [
   "溝",
   32
  ],
  [
   "穣",
   28
  ],
  [
   "𥝱",
   24
  ],
  [
   "秭",
   24
  ],
  [
   "垓",
   20
  ],
  [
   "京",
   16
  ],
  [
   "兆",
   12
  ],
  [
   "億",
   8
  ],
  [
   "万",
   4
  ],
  [
   "千",
   3
  ],
  [
   "百",
   2
  ]
 ]
};

let failures = 0;
let total = 0;
const check = (name: string, ok: boolean, detail: string) => {
  total++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`);
  if (!ok) failures++;
};
const same = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b);

for (const c of BEFORE.parse) {
  const purse = c.purse === "NaN" ? Number.NaN
    : c.purse === "Infinity" ? Number.POSITIVE_INFINITY : Number(c.purse);
  const got = B.parseBetInput(c.raw, purse);
  check(`parseBetInput(${JSON.stringify(c.raw)}, ${c.purse})`,
    same(got, c.result), `got=${JSON.stringify(got)} want=${JSON.stringify(c.result)}`);
}
for (const c of BEFORE.wholeBetLog) {
  const got = B.wholeBetLog(c.x);
  check(`wholeBetLog(${c.x})`, got === c.y, `got=${got} want=${c.y}`);
}
for (const c of BEFORE.logAdd) {
  const got = B.logAdd(c.a, c.b);
  check(`logAdd(${c.a}, ${c.b})`, got === c.y, `got=${got} want=${c.y}`);
}
for (const c of BEFORE.fmtNetLog) {
  const got = B.fmtNetLog(c.x);
  check(`fmtNetLog(${c.x})`, got === c.y, `got=${got} want=${c.y}`);
}
for (const c of BEFORE.coeffLog10) {
  const got = B.coeffLog10(c.s);
  check(`coeffLog10(${JSON.stringify(c.s)})`, got === c.y, `got=${got} want=${c.y}`);
}
check("BET_UNITS 全要素", same(B.BET_UNITS, BEFORE.betUnits),
  `${B.BET_UNITS.length} units`);
check("画面側の再exportは同じ実体",
  H.parseBetInput === B.parseBetInput && H.wholeBetLog === B.wholeBetLog
    && H.BET_UNITS === B.BET_UNITS,
  "parseBetInput/wholeBetLog/BET_UNITS identical via gamble-hall-ui");

console.log(failures === 0
  ? `ALL PASS (${total} checks)` : `${failures}/${total} FAILED`);
if (failures > 0) process.exit(1);
