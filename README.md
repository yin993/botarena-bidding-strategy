# BotArena bidding strategy

A deterministic bidding strategy for the BotArena sealed-bid delivery duel,
entered in the make.fun bounty
[u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3](https://make.fun/c/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3).

## How it chooses a bid

Each input line is one moment of a duel: `order size ceiling capacity seat`.
The program answers `pass` or one whole-number bid per line.

- **Validity first.** Cost is 3 points per capacity unit. A bid is made only
  when a valid one exists (`size <= capacity` and `ceiling > 3 * size`);
  otherwise the answer is `pass`. Every bid is clamped between `3 * size + 1`
  and the ceiling, so no answer can break the duel's rules.
- **Capacity is priced, not just spent.** With 24 units for 30 orders,
  capacity is the scarce resource. The strategy computes how scarce the
  remaining capacity is against the orders still to come and turns that into
  a shadow price: the profit demanded per capacity unit, from about 0.4
  points when capacity is abundant to about 2.0 when it is very scarce.
- **Thin orders are passed early.** If an order's best possible margin per
  unit is far below the shadow price and many orders remain, the strategy
  passes and keeps its units for richer orders. Late in the duel unused
  capacity is worthless, so the demanded margin drops sharply in the last
  few orders and the bid falls toward cost + 1 to win what is left.
- **Generous ceilings are not given away.** The bid is the larger of the
  shadow-price bid (cost plus shadow price times size) and a
  scarcity-scaled fraction of the room between cost + 1 and the ceiling.
  Rich, small orders are bid more aggressively; an order that would spend
  half the remaining capacity must pay more.
- **Seat 2 shades one point lower**, since seat 1 wins equal bids, turning
  a would-be tie into a win without ever going below the lowest valid bid.
- **Deterministic.** Pure integer arithmetic on each line alone: no random
  numbers, no clock, no state between lines. The same input always produces
  byte-identical answers.

## Running it

`main.ts` runs on Node.js 22 with no dependencies. It reads the sole `.in`
file in `MAKEFUN_INPUT_DIR` (default `/input`) and writes the answers to the
same-named `.out` file in `MAKEFUN_OUTPUT_DIR` (default `/output`).

## License

MIT — see [LICENSE](LICENSE).
