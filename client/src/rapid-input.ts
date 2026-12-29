// 連打・同時入力・押しっぱなしの共通判定（検査75巡目）。
// 純粋関数だけを置き、sim がそのまま測れるようにする。
//
// Enterキーを押しっぱなしにすると、フォーカス中のボタンへ
// 自動リピートのclickが流れ続ける。回す・オート切替・
// 賭け金増減・購入・精算のどれも、押しっぱなしの偶然で
// 状態が決まったり賭け続けたりしてはいけない。最初の
// 1回だけを通し、リピート分はclickの既定動作ごと止める。
// 入力欄の文字入力や、操作キー（矢印・Space）の長押しは
// 対象にしない。
export function heldEnterOnButton(
  repeat: boolean,
  key: string,
  targetTag: string | null | undefined,
): boolean {
  return repeat && key === "Enter" && targetTag === "BUTTON";
}

export function guardHeldEnter(e: {
  repeat: boolean;
  key: string;
  target: EventTarget | null;
  preventDefault: () => void;
}): void {
  const tag = (e.target as { tagName?: string } | null)?.tagName;
  if (heldEnterOnButton(e.repeat, e.key, tag)) e.preventDefault();
}

// オート切替は表示用stateではなく、実際に回転を駆動する
// refの現在値から反転させる。同じ描画の中で2回押されても
// （2本指・連打）1回目でON・2回目でOFFと正しく往復し、
// 古いstateを読んでONのまま残ることがない。
export function nextAutoState(current: boolean): boolean {
  return !current;
}
