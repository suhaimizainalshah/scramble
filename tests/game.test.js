// Run with: node --test
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const g = require('../game.js');

const counts=g.ROUNDS.map(r=>r.options.length); const games=Array.from({length:counts.reduce((a,b)=>a*b,1)},(_,n)=>counts.map(c=>{const x=n%c;n=Math.floor(n/c);return x;}));

test('all exhaustive games finish with every meter from 0 to 100', () => {
  assert.equal(games.length, counts.reduce((a,b)=>a*b,1));
  for (const picks of games) {
    const { meters, steps } = g.play(picks);
    assert.equal(steps.length, 7);
    assert.ok(meters.every((m) => m >= 0 && m <= 100));
  }
});

test('no option is as good or better than another on every meter', () => {
  const good = ([t, l, v, r]) => [t, l, v, -r];
  for (const { title, options } of g.ROUNDS)
    for (const a of options)
      for (const b of options)
        if (a !== b)
          assert.ok(good(a[1]).some((x, k) => x < good(b[1])[k]), `${title}: ${a[0]} beats ${b[0]}`);
});

test('one written position is not best in more than half the rounds', () => {
  const places = [0, 0, 0, 0];
  for (const { options } of g.ROUNDS) places[g.best(options)]++;
  assert.ok(Math.max(...places) <= 3, places.join());
});

test('the same seed gives the same order, and no position is the answer', () => {
  const seen = new Set();
  for (let seed = 0; seed < 1000; seed++) {
    const order = g.orders(seed);
    assert.deepEqual(order, g.orders(String(seed)));
    const places = [0, 0, 0, 0];
    order.forEach((o, r) => {
      assert.deepEqual([...o].sort((a,b)=>a-b), g.ROUNDS[r].options.map((_,i)=>i));
      places[o.indexOf(g.best(g.ROUNDS[r].options))]++;
    });
    assert.ok(Math.max(...places) <= 3);
    seen.add(JSON.stringify(order));
  }
  assert.ok(seen.size > 900);
});

test('no game is best on every meter, so there is always a trade-off', () => {
  const ends = games.map((p) => g.play(p).meters);
  const top = [0, 1, 2].map((k) => Math.max(...ends.map((e) => e[k])));
  const low = Math.min(...ends.map((e) => e[3]));
  assert.ok(!ends.some((e) => e[0] === top[0] && e[1] === top[1] && e[2] === top[2] && e[3] === low));
});

test('training compute matches a worked example from Epoch AI', () => {
  // 2,500 V100-days x 125 teraFLOP/s x 30% = 8.1e21 FLOP
  const [low, high] = g.trainingCompute({ chips: [2500, 2500], teraflops: [125, 125], share: [30, 30], days: [1, 1] });
  assert.equal(low, high);
  assert.ok(Math.abs(low - 8.1e21) < 1e19);
});

test('the chip ceiling matches a sum done by hand', () => {
  // 28 MW / 1.4 = 20,000 kW, / 1.25 = 16,000. 36 MW / 1.2 = 30,000 kW, / 1 = 30,000.
  assert.deepEqual(g.chipCeiling({ megawatts: [28, 36], pue: [1.2, 1.4], kilowatts: [1, 1.25] }), [16000, 30000]);
});

test('spread puts the input with the widest range first, and adds up to one', () => {
  const s = g.spread({ a: [1, 2], b: [1, 8], c: [5, 5] });
  assert.deepEqual(s.map(([n]) => n), ['b', 'a', 'c']);
  assert.ok(Math.abs(s[0][1] - 0.75) < 1e-9 && s[2][1] === 0);
  assert.deepEqual(g.spread({ a: [1, 1] }), [['a', 0]]);
});

test('page, README and guide give the same roles and players', () => {
  const read = (f) => readFileSync(join(__dirname, '..', f), 'utf8');
  for (const f of ['index.html', 'README.md', 'FACILITATOR.md'])
    assert.match(read(f), /10 roles for 8 to 15 players/, f);
  const roles = read('index.html').match(/const roles=(\[\[.*?\]\]);/s)[1];
  assert.equal(JSON.parse(roles).length, 10);
});

test('hidden world is deterministic by seed',()=>{assert.equal(g.hiddenWorld(1000),g.hiddenWorld('1000'));assert.ok(['real','false-alarm'].includes(g.hiddenWorld(1001)));});
