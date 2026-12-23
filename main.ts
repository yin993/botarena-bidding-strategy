// BotArena bidding strategy — short note on how it chooses a bid.
//
// Each line is one moment: `order size ceiling capacity seat`. The bot's
// cost is 3 points per capacity unit, so a bid is only ever made when it
// can be valid: size <= capacity and ceiling > 3 * size; otherwise the
// answer is `pass`. Capacity is the scarce resource (24 units for 30
// orders), so the strategy prices it with a shadow price: the scarcer the
// remaining capacity is against the orders still to come, the more profit
// per capacity unit it demands, and it passes on thin-margin orders early
// rather than spend units that a later, richer order could use. When
// capacity is plentiful for the orders left (especially near order 30, when
// unused units are worth nothing) the demanded margin falls toward one
// point above cost, so the bid drops and wins more often. The bid is the
// larger of that shadow-price bid and a scarcity-scaled fraction of the
// room between cost+1 and the ceiling, so a high ceiling is never given
// away for the bare minimum; seat 2, which loses ties, shades one point
// lower. Every step is integer arithmetic on the line alone — no random
// numbers, no clock, no memory between lines — so the same input always
// produces the same answers.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const COST_PER_UNIT = 3;
const ORDERS_IN_DUEL = 30;
const AVERAGE_SIZE = 3; // sizes run 1..5

function clamp(value: number, low: number, high: number): number {
  return value < low ? low : value > high ? high : value;
}

// Answer one moment: "pass", or a valid whole-number bid as a string.
function decide(
  order: number,
  size: number,
  ceiling: number,
  capacity: number,
  seat: number,
): string {
  const cost = COST_PER_UNIT * size;
  const floor = cost + 1; // lowest valid bid: strictly above cost
  if (size > capacity || ceiling < floor) {
    return "pass"; // no valid bid exists at this moment
  }

  const remaining = clamp(ORDERS_IN_DUEL + 1 - order, 1, ORDERS_IN_DUEL);
  const margin = ceiling - cost; // most profit this order can pay, in points

  // Scarcity of capacity against the orders still to come, in permille:
  // 0 when capacity covers an average order every remaining round,
  // near 1000 when almost nothing is left for many orders.
  const scarcity = clamp(
    1000 - Math.floor((capacity * 1000) / (remaining * AVERAGE_SIZE)),
    0,
    1000,
  );

  // Shadow price of one capacity unit, in milli-points of demanded profit:
  // about 0.4 points per unit when capacity is abundant, rising to about
  // 2.0 when it is very scarce. Near the end unused capacity is worthless,
  // so the demand is cut hard in the last few orders.
  let shadow = 400 + Math.floor((scarcity * 1600) / 1000);
  if (remaining <= 3) {
    shadow = Math.floor(shadow / 3);
  } else if (remaining <= 6) {
    shadow = Math.floor((shadow * 2) / 3);
  }

  // Pass on orders whose best possible margin per unit is far below the
  // shadow price while there are still many orders to spend capacity on:
  // winning them would crowd out richer orders later. Late in the duel, or
  // with capacity to spare, take whatever profit is on offer instead.
  const marginPerUnitMilli = Math.floor((margin * 1000) / size);
  if (
    remaining > 5 &&
    scarcity > 450 &&
    marginPerUnitMilli * 20 < shadow * 11
  ) {
    return "pass";
  }

  // Candidate 1: cost plus the shadow price of the units this order spends.
  const shadowBid = cost + Math.ceil((size * shadow) / 1000);

  // Candidate 2: a scarcity-scaled fraction of the room above the floor,
  // so a generous ceiling is not surrendered at the minimum. Rich orders
  // (high margin per unit) and small orders are bid more aggressively to
  // win them; an order that would spend half the remaining capacity, or a
  // thin one, must pay more to be worth taking.
  let fraction = 150 + Math.floor((scarcity * 350) / 1000); // permille of room
  if (marginPerUnitMilli >= 3000) {
    fraction -= 120;
  } else if (marginPerUnitMilli >= 2000) {
    fraction -= 70;
  } else if (marginPerUnitMilli >= 1500) {
    fraction -= 30;
  } else if (marginPerUnitMilli < 1000) {
    fraction += 80;
  }
  fraction += (size - AVERAGE_SIZE) * 40;
  if (size * 2 >= capacity && remaining > 3) {
    fraction += 60;
  }
  if (remaining <= 3) {
    fraction -= 150;
  } else if (remaining <= 6) {
    fraction -= 60;
  }
  fraction = clamp(fraction, 0, 900);
  const roomBid = floor + Math.floor(((ceiling - floor) * fraction) / 1000);

  let bid = clamp(Math.max(shadowBid, roomBid), floor, ceiling);

  // Seat 1 wins equal bids, so seat 2 shades one point lower to turn a
  // would-be tie into a win, never below the lowest valid bid.
  if (seat === 2 && bid > floor) {
    bid -= 1;
  }
  return String(bid);
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
  if (!inputName) {
    throw new Error("no .in file in the input directory");
  }
  const text = readFileSync(join(inputDir, inputName), "utf8");
  const numbers = text
    .split(/\s+/)
    .filter((token) => token.length > 0)
    .map((token) => Number(token));
  const count = numbers[0] || 0;

  const answers: string[] = [];
  for (let i = 0; i < count; i++) {
    const base = 1 + i * 5;
    answers.push(
      decide(
        numbers[base],
        numbers[base + 1],
        numbers[base + 2],
        numbers[base + 3],
        numbers[base + 4],
      ),
    );
  }

  mkdirSync(outputDir, { recursive: true });
  const outputName = inputName.slice(0, -".in".length) + ".out";
  writeFileSync(join(outputDir, outputName), answers.join("\n") + "\n");
}

main();
