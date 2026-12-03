const ROBOTS = [
  { name: 'Volt', move: 'Arc flash', color: '#49e1ca' },
  { name: 'Orbit', move: 'Gravity pulse', color: '#cb9bff' },
  { name: 'Ember', move: 'Solar flare', color: '#ff995c' }
];

function arenaAnswer(game, side, round, choice, question) {
  if (game.phase !== 'open' || round !== game.round || game.used[side] ||
      !Number.isInteger(choice) || choice < 0 || choice >= question.opts.length) return false;
  game.used[side] = true;
  if (choice === question.a) {
    const other = 1 - side;
    game.streak[side]++;
    const damage = Math.min(40, 12 + (game.streak[side] - 1) * 6);
    game.hp[other] = Math.max(0, game.hp[other] - damage);
    game.hit = { side, damage };
    game.phase = game.hp[other] ? 'result' : 'over';
  } else {
    game.streak[side] = 0;
    if (game.used.every(Boolean)) game.phase = 'result';
  }
  return true;
}

function createArena(h, plugin, shuffle, sfx) {
  const bank = UNITS.flatMap(u => u.lessons.flatMap(l => l.ex.filter(q => q.t === 'mcq')));
  let radio, listener, session = '', side = 0, robot = 0, game, timer, deck = [];
  let lobby = 'idle', message = '', peers = [], active = false, pendingRound = -1;
  const button = (label, action, disabled = false) => h('button', { class: 'btn btn-ghost', onclick: action, disabled }, label);
  const icon = id => h('span', { class: 'droid model-' + id, style: { '--shell': ROBOTS[id].color }, 'aria-hidden': 'true' },
    h('i', { class: 'antenna' }), h('i', { class: 'visor' }), h('i', { class: 'chassis' }));
  function reset() {
    session = ''; clearTimeout(timer);
    if (listener) listener.remove();
    listener = null;
    if (radio) radio.stop().catch(() => {});
    game = null; peers = []; lobby = 'idle'; pendingRound = -1;
  }
  function fail(reason) { reset(); message = reason; draw(); }
  function send(packet) {
    const id = session;
    radio.send({ value: JSON.stringify(packet) }).catch(() => { if (session === id) fail('Connection lost. Pair the phones and try again.'); });
  }
  function publish() { send({ type: 'state', game }); draw(); }
  function next() {
    if (!deck.length) deck = shuffle(bank.map((_, i) => i));
    game.q = deck.pop(); game.round++; game.used = [false, false]; game.hit = null; game.phase = 'open';
    publish();
    timer = setTimeout(() => { if (game?.phase === 'open') { game.phase = 'result'; finishRound(); } }, 30000);
  }
  function finishRound() {
    clearTimeout(timer); publish();
    if (game.phase === 'result') timer = setTimeout(next, 3500);
    if (game.hit) sfx('win');
  }
  function answer(who, round, choice) {
    if (!game || !arenaAnswer(game, who, round, choice, bank[game.q])) return;
    if (game.phase === 'open') publish(); else finishRound();
  }
  function receive(e) {
    if (e.session !== session) return;
    if (e.kind === 'closed') {
      if (game?.phase === 'over') return;
      return fail(e.value);
    }
    if (e.kind === 'connected') {
      lobby = 'connected'; message = 'Synchronizing robots…'; draw();
      if (side === 1) send({ type: 'ready', robot, version: 1 });
      return;
    }
    let p;
    try { p = JSON.parse(e.value); } catch { return; }
    if (!p) return;
    if (!side && p.type === 'ready' && !game && p.version === 1 && Number.isInteger(p.robot) && ROBOTS[p.robot]) {
      deck = []; game = { robots: [robot, p.robot], hp: [100, 100], streak: [0, 0], round: 0 };
      next();
    } else if (!side && p.type === 'answer') answer(1, p.round, p.choice);
    else if (side && p.type === 'state' && p.game && bank[p.game.q] &&
      ['robots','hp','streak','used'].every(k => Array.isArray(p.game[k]) && p.game[k].length === 2) &&
      p.game.robots.every(id => Number.isInteger(id) && ROBOTS[id])) {
      game = p.game; if (game.hit) sfx('win'); draw();
    }
  }
  async function prepare(host) {
    reset(); side = host ? 0 : 1;
    const id = session = String(Date.now()) + Math.random();
    lobby = 'busy'; message = 'Checking Bluetooth…'; draw();
    try {
      const result = await radio.devices();
      if (session !== id) return;
      const handle = await radio.addListener('radio', receive);
      if (session !== id) { handle.remove(); return; }
      listener = handle;
      if (host) await connect();
      else {
        peers = result.devices; lobby = 'peers';
        message = peers.length ? 'Choose the phone hosting the arena.' : 'No paired phones. Pair in Android settings, then try Join again.';
        draw();
      }
    } catch (e) { if (session === id) fail(e.message || 'Bluetooth unavailable.'); }
  }
  async function connect(address) {
    const id = session;
    lobby = 'busy'; message = address ? 'Connecting to host…' : 'Arena open. Tap Join on the second phone.'; draw();
    try { await radio.start(address ? { session, address } : { session }); }
    catch (e) { if (id === session) fail(e.message); }
  }
  function fighter(who) {
    const id = game.robots[who];
    return h('div', { class: 'fighter' + (game.hit?.side === who ? ' strike' : ''),
      style: { '--power': String(1 + (game.hit?.damage || 0) / 100) } },
      icon(id), h('b', null, ROBOTS[id].name + (who === side ? ' · You' : '')),
      h('progress', { max: 100, value: game.hp[who], 'aria-label': ROBOTS[id].name + ' health' }),
      h('small', null, game.hp[who] + ' HP · ' + game.streak[who] + ' streak'));
  }
  function draw() {
    if (!active) return;
    const v = document.querySelector('#view');
    v.replaceChildren(h('div', { class: 'arena-title' }, h('small', null, 'LOCAL MULTIPLAYER'), h('h1', null, 'Robot arena')));
    if (!game) {
      v.append(h('p', null, 'Land the first correct answer to strike. Consecutive correct answers charge your next attack.'),
        h('div', { class: 'hangar' }, ROBOTS.map((r,i) => h('button', { class: 'pilot' + (i === robot ? ' selected' : ''),
          'aria-pressed': String(i === robot), disabled: lobby !== 'idle', onclick: () => { robot = i; draw(); } }, icon(i), h('b', null, r.name), h('small', null, r.move)))),
        h('p', { role: 'status' }, message || (radio ? 'Pair both phones in Android Bluetooth settings. One player hosts and the other joins.' : 'Install the Android APK on two Bluetooth-enabled phones to play.')));
      if (lobby === 'idle' && radio) v.append(button('Host battle', () => prepare(true)), button('Join battle', () => prepare(false)),
        button('Bluetooth settings', () => radio.settings().catch(e => fail(e.message))));
      if (lobby === 'peers') peers.forEach(d => v.append(button(d.name || d.address, () => connect(d.address))));
      if (lobby !== 'idle') v.append(button('Cancel', () => { reset(); message = ''; draw(); }));
      return;
    }
    const q = bank[game.q];
    v.append(h('div', { class: 'duel' }, fighter(0), fighter(1)), h('small', null, 'ROUND ' + game.round));
    if (game.phase === 'open') {
      v.append(h('h2', null, q.q), h('div', { class: 'opts' }, q.opts.map((opt,i) => button(opt, () => {
        if (side === 0) answer(0, game.round, i);
        else { pendingRound = game.round; send({ type: 'answer', round: game.round, choice: i }); draw(); }
      }, game.used[side] || pendingRound === game.round))));
      if (game.used[side]) v.append(h('p', null, 'Missed. Your opponent can still answer.'));
    } else {
      const hit = game.hit;
      v.append(h('h2', null, game.phase === 'over' ? (game.hp[side] ? 'Victory!' : 'Robot offline') :
        hit ? ROBOTS[game.robots[hit.side]].move : 'Round complete'),
        h('p', null, hit ? ROBOTS[game.robots[hit.side]].name + ' hits for ' + hit.damage + ' HP.' : 'No hit this round.'),
        h('b', null, q.opts[q.a]), h('p', null, q.why));
    }
    v.append(button(game.phase === 'over' ? 'Back to hangar' : 'Leave battle', () => { reset(); message = ''; draw(); }));
  }
  return {
    show() { active = true; radio = window.Capacitor?.getPlatform?.() === 'android' ? plugin('ArenaRadio') : null; draw(); },
    leave() { active = false; reset(); message = ''; }
  };
}
