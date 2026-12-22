const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({});
for (const file of ['data', 'field', 'arena', 'challenges', 'story', 'app']) {
  const script = new vm.Script(fs.readFileSync('www/js/' + file + '.js', 'utf8'));
  if (file !== 'app') script.runInContext(context);
}
const { FIELD, UNITS, arenaAnswer } = vm.runInContext('({ FIELD, UNITS, arenaAnswer })', context);
for (const { id } of UNITS.flatMap(u => u.lessons)) {
  const m = FIELD[id];
  const solves = values => {
    if (values.length === m.knobs.length) {
      const v = m.read(...values);
      return v >= m.target[0] && v <= m.target[1];
    }
    const k = m.knobs[values.length];
    for (let v = k.min; v <= k.max; v += k.step) if (solves([...values, v])) return true;
    return false;
  };
  assert.ok(solves([]), id + ' needs a reachable objective');
  assert.ok(!solves(m.knobs.map(k => k.start)), id + ' must start unsolved');
}
const q = { a: 0, opts: ['correct', 'wrong'] };
const game = { phase: 'open', round: 1, used: [false,false], hp: [100,100], streak: [0,0] };
const submit = (side, choice, round = game.round) => arenaAnswer(game, side, round, choice, q);
const advance = () => { game.round++; game.used = [false,false]; game.phase = 'open'; };
assert.ok(submit(1,0));
assert.equal(game.hp[0],88);
assert.ok(!submit(0,0));
advance();
assert.ok(!submit(1,0,1));
assert.ok(submit(1,0));
assert.equal(game.hp[0],70);
advance();
assert.ok(submit(1,1));
assert.equal(game.streak[1],0);
assert.ok(!submit(1,0));
assert.ok(submit(0,1));
assert.equal(game.phase,'result');
while (game.hp[0]) { advance(); assert.ok(submit(1,0)); }
assert.equal(game.phase,'over');
assert.ok(!submit(0,0));
console.log('All field missions are solvable. Battle scoring, lockout, streaks and knockout passed.');
