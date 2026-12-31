// The rules of The Scramble and the sums behind the calculator. No page code
// here, so tests/game.test.js can play every possible game.
'use strict';

const METERS = ['Trust', 'Lead preserved', 'Verification quality', 'Loss-of-control risk'];
const START = [50, 60, 30, 55];

// Each option: text, then its effect on the four meters in the order above.
// For the first three, higher is better. For risk, lower is better.
// The effects are invented for the game. They are not estimates of anything real.
// `kind` says what the inject is: 'Invented for the game' or 'Assessment'.
const INVENTED = { kind: 'Invented for the game' };
const ROUNDS = [
  { title: 'Day 1: The summons', note: INVENTED,
    inject: 'Eval results suggest a model can automate much of AI R&D. Intelligence is fragmentary. Labs disagree in public.',
    options: [
      ['Convene ExComm, demand options in 24h', [6, -4, 4, 2]],
      ['Wait for confirmation before acting', [3, 6, 5, 8]],
      ['Announce a pause immediately', [-6, -12, 2, -16]]] },
  { title: 'Day 3: Define the line',
    note: { kind: 'Assessment', text: 'The 99% point is from a reader comment by Scott Alexander, 27 August 2026, on',
      link: 'Peter Wildeford’s article', url: 'https://blog.peterwildeford.com/p/the-scramble-getting-in-position',
      after: 'The rest is invented for the game.' },
    inject: 'Recursive self-improvement is a spectrum. Labs claim partial automation already. 99% automation would evade a binary ban. A lab splits one training programme into staged continuations, each below the reporting threshold.',
    options: [
      ['Define thresholds by capability + compute + autonomy', [3, -3, 8, -4]],
      ['Ban full automation only', [6, 2, -3, 5]],
      ['Let each lab define it', [-4, 7, -6, 8]],
      ['Aggregate total compute across all stages and continuations of one model; splitting to stay under a limit is itself a flag', [1, -5, 9, -5]]] },
  { title: 'Day 5: Pacing Charter', note: INVENTED,
    inject: 'Labs will sign if rivals are verified. Voluntary, with carrots and sticks. Model security and eval access are contested.',
    options: [
      ['Mutual verification + government inspection', [2, -8, 10, -6]],
      ['Voluntary pledge, self-report only', [7, 3, -5, 5]],
      ['Compel by executive order, no consultation', [-7, -3, 8, -14]],
      ['Resilience first: fund defence, audits and incident response across critical sectors', [5, 1, 4, -3]]] },
  { title: 'Day 7: China', note: INVENTED,
    inject: 'Beijing denies a hidden data centre. Satellite thermal signals are ambiguous. Distillation may close the gap.',
    options: [
      ['Offer interim deal: inspections, chip accounting, exit clause', [5, -9, 9, -6]],
      ['Slow unilaterally, hope Beijing follows', [7, -14, 1, -9]],
      ['Threaten disruption, no deal channel', [-10, 6, -2, 6]]] },
  { title: 'Day 9: Verification you have',
    note: { kind: 'Assessment', text: 'Many verification technologies still have to be built or stress-tested, according to',
      link: 'Baker and others, July 2025', url: 'https://arxiv.org/abs/2507.15916',
      after: 'The timing is invented for the game.' },
    inject: 'Cryptographic proof will take months. Spies, satellites, inspectors and export data exist now.',
    options: [
      ['Deploy scrappy verification, build fancy later', [-4, -3, 9, -6]],
      ['Wait for high-assurance hardware mechanisms', [3, 4, -6, 7]],
      ['Trust lab attestations alone', [8, 3, 2, 3]]] },
  { title: 'Day 11: Time bought',
    note: { kind: 'Assessment', text: 'Compute overhang can make a later intelligence explosion faster if a deal breaks down, according to', link: 'Tom Davidson, “Plan A’s problem with dry tinder”', url: 'https://newsletter.forethought.org/p/plan-as-problem-with-dry-tinder', after: 'The timing and meter effects are invented for the game.' },
    inject: 'Interim deal holds, barely. Safety teams want compute redirected. Compute stockpiles grow: overhang risk. Assessment: dry tinder means paused software plus growing compute can speed a later explosion if the deal fails.',
    options: [
      ['Redirect compute to safety + cap stockpiles', [3, -9, 6, -9]],
      ['Stop all usage, safety included', [-5, -13, 7, -14]],
      ['Resume racing, deal was theatre', [-9, 12, -6, 10]]] },
  { title: 'Day 13: Durable or exit', note: INVENTED,
    inject: 'Congress, allies and press demand terms. Who signs off resumption, and what prevents capture?',
    options: [
      ['Publish criteria, sunset, independent review', [9, -4, 6, 3]],
      ['Secret deal, trust the room', [-8, 7, 3, -4]],
      ['Extend indefinitely, no exit', [-4, -9, 5, -17]]] },
];

// The same seed always gives the same numbers (FNV-1a hash, then mulberry32).
function random(seed) {
  let a = 2166136261;
  for (const c of String(seed)) a = Math.imul(a ^ c.codePointAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A rough total, used only to check the options are fair. Players never see it.
const total = ([trust, lead, verification, risk]) => trust + lead + verification - risk;
const best = (options) =>
  options.reduce((top, o, i) => (total(o[1]) > total(options[top][1]) ? i : top), 0);

// The option order for each round. Orders that put the best total in the same
// place in more than half the rounds are drawn again.
function orders(seed) {
  const next = random(seed);
  for (;;) {
    const all = ROUNDS.map(({ options }) => {
      const order = options.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      return order;
    });
    const places = [0, 0, 0];
    all.forEach((order, r) => places[order.indexOf(best(ROUNDS[r].options))]++);
    if (Math.max(...places) <= ROUNDS.length / 2) return all;
  }
}

// Replay a game from its picks, so undo and refresh need nothing else saved.
function hiddenWorld(seed) { return random(`world:${seed}`)() < 0.5 ? 'real' : 'false-alarm'; }
function play(picks) {
  let meters = [...START];
  const steps = picks.map((pick, r) => {
    const [choice, effect] = ROUNDS[r].options[pick];
    const before = meters;
    meters = meters.map((m, k) => Math.max(0, Math.min(100, m + effect[k])));
    return { round: ROUNDS[r].title, choice, effect, before, after: meters };
  });
  return { meters, steps };
}

// ---- Calculator. Every input is [low, high]. ----

// Training compute in FLOP = chips x peak FLOP per second x share of peak x seconds.
// `teraflops` is per chip, `share` is a percentage.
function trainingCompute({ chips, teraflops, share, days }) {
  const at = (i) => chips[i] * teraflops[i] * 1e12 * (share[i] / 100) * days[i] * 86400;
  return [at(0), at(1)];
}

// The most chips a site's power could run. `pue` is power usage effectiveness,
// the whole site's power divided by the power that reaches the computers.
// `kilowatts` is the power for one chip with its share of the server and network.
function chipCeiling({ megawatts, pue, kilowatts }) {
  return [
    Math.floor((megawatts[0] * 1000) / (pue[1] * kilowatts[1])),
    Math.floor((megawatts[1] * 1000) / (pue[0] * kilowatts[0])),
  ];
}

// How much of the gap between low and high each input causes, as shares of 1.
// The inputs are multiplied, so their high to low ratios are compared as logs.
function spread(inputs) {
  const logs = Object.entries(inputs).map(([name, [low, high]]) => [name, Math.log(high / low)]);
  const sum = logs.reduce((s, [, v]) => s + v, 0);
  return logs.map(([name, v]) => [name, sum ? v / sum : 0]).sort((a, b) => b[1] - a[1]);
}

if (typeof module !== 'undefined') {
  module.exports = { METERS, START, ROUNDS, orders, hiddenWorld, play, total, best, trainingCompute, chipCeiling, spread };
}
