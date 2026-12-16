// Stand-in for the "@hatch/space-sdk/fields" build macro on the
// public server build. In Muse the macro reads each action's
// request schema and inlines the form-input limits; here the same
// limits are written out for the fields the client actually
// spreads into inputs. Keep these in step with the schemas in
// server/src/actions.ts:
//   devCheat.code        z.string().min(1).max(64)
//   onlineSync.me.name   z.string().max(12)
//   sendChat.text        z.string().min(1).max(80)
//   wallet*.amount,
//   tradePost.price      coinAmount = int, 1 .. 1e15
// The server still enforces every limit; these only shape the
// inputs, exactly as in the Muse build.
export function actionFields() {
  const coin = {
    type: "number",
    required: true,
    min: 1,
    max: 1_000_000_000_000_000,
    step: 1,
  };
  return {
    devCheat: { code: { required: true, maxLength: 64 } },
    onlineSync: { me: { name: { required: true, maxLength: 12 } } },
    sendChat: { text: { required: true, maxLength: 80 } },
    walletDeposit: { amount: coin },
    walletWithdraw: { amount: coin },
    walletSend: { amount: coin },
    tradePost: { price: coin },
  };
}
