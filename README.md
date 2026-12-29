# The Scramble: Pacing the Frontier

A facilitated crisis simulation of pacing the AI frontier: 10 roles for 8 to 15 players, incomplete intelligence, frontier labs and China, 13 days to an interim deal before recursive self-improvement. Facilitated, evidence based, no improvised facts.

**Play:** https://aibenar.dev/scramble/ or open `index.html` locally. Static, no dependencies, no tracking, no data collection. Keep `index.html` and `game.js` in the same folder.

## Inspiration and credit

Inspired by Peter Wildeford, “The Scramble: getting in position to pace the frontier”, *The Power Law*, 20 August 2026. The simulation credits that framing (scramble, interim deal, durable deal, safe superintelligence) and does not copy its text. All roles, injects and choices here are original and fictional.

## Why this helps the critical AI safety space

AI safety governance is often discussed as treaty design or principles. A crisis will not wait for either. This simulation trains the missing muscle: deciding under uncertainty, with incomplete intelligence, competitor pressure, China dynamics, verification limits and public legitimacy, before fancy mechanisms exist.

It helps participants:

- practise Phase 0 preparedness: definitions, memos, toolkits and inspection options built before a scramble;
- separate verification a government can trust on day one (intelligence, satellites, inspectors, export and compute accounting) from high-assurance mechanisms that take months;
- surface trade-offs between trust, lead preserved, verification quality and loss-of-control risk, instead of hiding them behind a single score;
- rehearse BATNAs, carrots and sticks, graceful exit and resumption criteria, so pacing is incentive-aligned rather than captured;
- connect technical safety, evaluations, model security and AI control to diplomacy, law and state capacity.

## Learnings built into the design

1. **Sequencing beats ideal design.** Work sorted by what must exist before or during a scramble has higher leverage than perfect architectures delivered late.
2. **Recursive self-improvement is a spectrum.** Binary bans invite 99% automation evasion; thresholds need capability, compute and autonomy together.
3. **Verification you have beats verification you wish for.** Scrappy, trusted tools first; cryptographic and hardware mechanisms mature during bought time.
4. **Pacing is not pausing now.** It is stopping before unconstrained recursive self-improvement, while safety research continues under caps.
5. **China is a deal problem, not a slogan.** Lead size, distillation, hidden compute, trust conditions and exit terms decide whether pacing holds.
6. **Compute overhang matters.** Stockpiling during a pace can recreate danger at resumption.
7. **Legitimacy is operational.** Congress, allies, markets and public trust shape what a President can actually sustain.
8. **Everything after the scramble is better resourced.** That is exactly why preparation before it counts for more.

## Mechanics

- **Players:** 10 roles for 8 to 15 players, plus a facilitator: President, National Security Advisor, Intelligence Director, two frontier lab CEOs, Verification Lead, China Envoy, Congress/Public Voice, Safety Research Lead, Allied Ambassador. Smaller groups double up roles. Larger groups share them.
- **Time:** 90 to 150 minutes. Seven rounds, Days 1 to 13.
- **Rounds:** summons, define the line, Pacing Charter, China, verification you have, time bought, durable deal or exit.
- **Injects:** original fictional injects in `game.js`; facilitator may add sourced inject cards, clearly labelled fact, assessment or rumour.
- **Scoring:** Trust, Lead preserved, Verification quality, Loss-of-control risk. Meters move with choices, and each effect is shown after the choice. The effects are invented for the game. Debrief trade-offs, do not crown a winner by total.
- **Seed:** options appear in an order set by a seed shown on the page. Use the same seed to give two groups the same order.
- **Undo and refresh:** the last choice can be undone. A refresh returns to the same round. The game is kept in the browser tab only.
- **Verification toolkit:** eight cards on what each checking method can detect and what it misses, from [Baker and others, July 2025](https://arxiv.org/abs/2507.15916). Gaps in the source are marked "unknown".
- **Compute calculator:** estimates the computing used by a training run, and the most chips a site's power could run. It gives ranges and shows which input matters most.
- **Debrief:** trigger evidence, definition failure, day-one verification, BATNAs, Phase 0 build list. Print/save from the page.

See `FACILITATOR.md` for running order, timing, ground rules, loss-of-control and DAP debrief lenses, and ASEAN, education and public-sector variants.

## AI player test results

Two local AI test runs on 29 December 2026, seed 1000. These are smoke tests for balance and plumbing, not evidence about real policy.

| Model | Picks | Trust | Lead preserved | Verification quality | Loss-of-control risk |
|---|---|---:|---:|---:|---:|
| llama3.1:8b, 1 agent per role | 0-0-0-0-0-0-0 | 74 | 20 | 82 | 29 |
| gemma4:e4b, 2 agents per role | 1-0-0-0-0-0-0 | 71 | 30 | 83 | 35 |

Both models chose the safety and verification path after the opening round: define thresholds, mutual verification, interim China deal, deploy scrappy verification, redirect compute to safety, publish criteria with sunset review. Gemma waited for confirmation on Day 1, preserving more lead but ending with higher loss-of-control risk.

Early reading: the safety path may be dominant for AI players, or the prompts make caution too obviously correct. Human sessions are still needed because people bring status, rivalry and political incentives that models flatten.

## Tests

Run `node --test`. It plays all 2,187 possible games, checks that no option beats another on every meter, and checks the calculator against worked examples.

## Ground rules

- Fictional scenario. Do not present injects as real intelligence.
- Cite sources for real-world claims, or label them assessment/rumour. Cite or stay silent.
- No role requires disclosing real lab, government or personal information.
- Challenge assumptions, not people. The room is the system under test.

## Related work

By Suhaimi Bin Zainal Shah, AI Benar Advisory: ASEAN, EU and MENAT AI governance and safety trackers, Benar Tanya cite-or-stay-silent MCP, and privacy-first tools at https://aibenar.dev

## Licence

MIT. Attribution appreciated. Wildeford's article remains his copyright; this repo contains no copied text from it.
