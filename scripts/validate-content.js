/* Sanity-checks lesson content so a typo can never ship in the APK.
 * Run with: npm run check */
const path = require('path');
const { UNITS, TRACK_ORDER, PROJECTS } = require(path.join(__dirname, '..', 'www', 'js', 'data.js'));

const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);

function shortestMaze(grid) {
  const rows = grid.length, cols = grid[0].length;
  let start, goal;
  grid.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === 'S') start = { x, y };
    if (c === 'G') goal = { x, y };
  }));
  if (!start || !goal) return null;
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  const seen = new Set([`${start.x},${start.y},0`]);
  let frontier = [{ ...start, d: 0 }];
  for (let steps = 0; frontier.length; steps++) {
    const next = [];
    for (const s of frontier) {
      if (s.x === goal.x && s.y === goal.y) return steps;
      const moves = [
        { x: s.x + DX[s.d], y: s.y + DY[s.d], d: s.d, fwd: true },
        { x: s.x, y: s.y, d: (s.d + 1) % 4 },
        { x: s.x, y: s.y, d: (s.d + 3) % 4 }
      ];
      for (const m of moves) {
        if (m.fwd && (m.x < 0 || m.y < 0 || m.x >= cols || m.y >= rows || grid[m.y][m.x] === '#')) continue;
        const k = `${m.x},${m.y},${m.d}`;
        if (!seen.has(k)) { seen.add(k); next.push(m); }
      }
    }
    frontier = next;
  }
  return null;
}

const ids = new Set();
let exCount = 0;

for (const u of UNITS) {
  if (!u.id || !u.title || !u.lessons?.length) err(u.id || '?', 'unit needs id, title, lessons');
  for (const l of u.lessons) {
    if (ids.has(l.id)) err(l.id, 'duplicate lesson id');
    ids.add(l.id);
    l.ex.forEach((ex, i) => {
      exCount++;
      const w = `${l.id}#${i} (${ex.t})`;
      if (!ex.q) err(w, 'missing q');
      if (!ex.why) err(w, 'missing why');
      switch (ex.t) {
        case 'mcq':
          if (!Array.isArray(ex.opts) || ex.opts.length < 2) err(w, 'needs 2+ opts');
          else if (!(ex.a >= 0 && ex.a < ex.opts.length)) err(w, 'answer index out of range');
          break;
        case 'order':
          if (!ex.items || ex.items.length < 2) err(w, 'needs 2+ items');
          break;
        case 'match':
          if (!ex.pairs || ex.pairs.length < 2) err(w, 'needs 2+ pairs');
          else {
            const lefts = new Set(ex.pairs.map(p => p[0])), rights = new Set(ex.pairs.map(p => p[1]));
            if (lefts.size !== ex.pairs.length || rights.size !== ex.pairs.length) err(w, 'duplicate pair text');
          }
          break;
        case 'fill': {
          const blanks = ex.code.split('___').length - 1;
          if (blanks < 1) err(w, 'no blanks');
          if (ex.answers.length !== blanks) err(w, `blanks (${blanks}) != answers (${ex.answers.length})`);
          ex.answers.forEach(a => { if (!ex.chips.includes(a)) err(w, `answer "${a}" not in chips`); });
          if (new Set(ex.chips).size !== ex.chips.length) err(w, 'duplicate chips');
          if (new Set(ex.answers).size !== ex.answers.length) err(w, 'duplicate answers (chips are single-use)');
          break;
        }
        case 'dial':
          if (!['ohm', 'pwm', 'servo'].includes(ex.model)) err(w, 'unknown model');
          if (!(ex.target >= ex.min && ex.target <= ex.max)) err(w, 'target outside range');
          if (Math.abs(ex.start - ex.target) <= ex.tol) err(w, 'start is already within tolerance');
          break;
        case 'wire': {
          const nodeIds = new Set(ex.nodes.map(n => n.id));
          [...ex.need, ...(ex.alt || [])].forEach(([a, b]) => {
            if (!nodeIds.has(a) || !nodeIds.has(b)) err(w, `unknown node in wire ${a}-${b}`);
          });
          break;
        }
        case 'maze': {
          const n = shortestMaze(ex.grid);
          if (n == null) err(w, 'maze has no solution');
          else if (n > ex.max) err(w, `shortest solution is ${n} commands but max is ${ex.max}`);
          break;
        }
        default:
          err(w, 'unknown exercise type');
      }
    });
  }
}

for (const [track, order] of Object.entries(TRACK_ORDER)) {
  const missing = UNITS.map(u => u.id).filter(id => !order.includes(id));
  if (missing.length || new Set(order).size !== order.length) err(`track ${track}`, 'must list every unit once');
}
for (const p of PROJECTS) {
  if (!ids.has(p.unlock)) err(p.id, `unlock lesson "${p.unlock}" not found`);
  if (!p.steps?.length) err(p.id, 'needs steps');
}

if (errors.length) {
  console.error('Content problems:\n - ' + errors.join('\n - '));
  process.exit(1);
}
console.log(`OK: ${UNITS.length} units, ${ids.size} lessons, ${exCount} exercises, ${PROJECTS.length} projects`);
