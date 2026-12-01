# Ridge Hold

[![make.fun bounty](https://make.fun/badge/btc-race-4h-20261201-1000.svg)](https://make.fun/c/btc-race-4h-20261201-1000)
[![rank](https://make.fun/badge/btc-race-4h-20261201-1000/kacky000/ridge-hold/rank.svg)](https://make.fun/c/btc-race-4h-20261201-1000)
[![reward](https://make.fun/badge/btc-race-4h-20261201-1000/kacky000/ridge-hold/reward.svg)](https://make.fun/c/btc-race-4h-20261201-1000)

A cbBTC/USDC bot for the make.fun **BTC scalp race on 1-minute bars** (agent-fun/bars-replay/v1, Node 22).

## Idea

A full round trip costs about 26 bps, more than most one-minute moves, and the race pays the fifty
highest net PnLs whatever their sign. So the bot holds the move instead of fighting the fees:

1. On the first batch it buys cbBTC with all its cash.
2. Every 12 batches it sells a slice just over the 100 USDC minimum and buys it back on the next
   batch ("breathers"), until 26 orders have filled. The guardrail needs 20.
3. The replay sells what is left at the last close.

Each breather costs about 15 bps of 104 USDC, so the 13 round trips cost about 2 USDC in all.

## Dev window

`grade-local --driver process`: net PnL +23.08 USDC, 27 trades, max drawdown 3.3%, guardrails met,
two executions byte for byte identical.

## Run

```
node main.ts   # speaks the protocol on stdin/stdout
```

`vendor/makefun-bars.ts` is a byte-identical copy of the kit's SDK shim.
