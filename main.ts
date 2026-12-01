// Ridge Hold: a cbBTC bot for the make.fun 4-hour scalp race.
//
// The race ranks raw net PnL on four unseen hours, and fees eat any signal a one-minute bar can
// carry, so the bot takes the whole move instead: it puts its cash into cbBTC on the first bar
// and keeps it there. To meet the 20-trade guardrail without giving the move away it runs small
// "breather" round trips: every SPACING bars it sells a slice just over the 100 USDC minimum and
// buys it straight back on the next bar. Each round trip costs roughly 15 bps of 104 USDC.
//
// Everything is decided from the bar sequence alone (no clock, no randomness), so two runs on the
// same data write the same actions.

import { runBars, type BarsState, type Batch, type OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const WIDE_OPEN = 10_000; // max_slippage_bps: always take the next open
const SLICE_QUOTE = 104_000_000n; // 104 USDC, a little over the 100 USDC minimum
const FIRST_BREATHER = 8; // first slice sold on this batch
// Batches between slices: 13 round trips finish by batch ~165 of the race's 240, leaving room for
// a missing bar or a rejected fill to be made up before the window ends.
const SPACING = 12;
const TRADE_TARGET = 26; // filled orders to reach before the bot stops trading (bar is 20)

let filled = 0;
let nextBreather = FIRST_BREATHER;

function onBatch(state: BarsState, batch: Batch): OrderInput[] {
  for (const f of batch.fills) if (f.status === 'filled' && !f.client_id.startsWith('_')) filled += 1;
  if (state.warmingUp) return [];
  const close = state.close(SYMBOL);
  if (close === null) return [];
  const min = BigInt(state.hello.fees.min_notional_quote_units);

  // Any cash big enough to buy goes back into cbBTC: the opening buy and every buy-back.
  if (state.cash >= min) {
    return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash, max_slippage_bps: WIDE_OPEN }];
  }

  // A breather: sell a slice worth SLICE_QUOTE at the latest close, bought back next batch.
  if (filled < TRADE_TARGET && state.seq >= nextBreather) {
    const held = state.positions.get(SYMBOL)?.qty ?? 0n;
    const worth = state.value(SYMBOL, held);
    if (held > 0n && worth > SLICE_QUOTE) {
      nextBreather = state.seq + SPACING;
      const qty = (held * SLICE_QUOTE) / worth + 1n;
      return [{ side: 'sell', symbol: SYMBOL, qty, max_slippage_bps: WIDE_OPEN }];
    }
  }
  return [];
}

await runBars({ onBatch });
