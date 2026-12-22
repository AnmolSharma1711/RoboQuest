/* RoboQuest - app engine. Plain JS, no build step required. */
(() => {
  'use strict';

  /* ================= helpers ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    if (props) for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style' && typeof v === 'object') {
        for (const [sk, sv] of Object.entries(v)) sk.includes('-') ? e.style.setProperty(sk, sv) : (e.style[sk] = sv);
      } else if (k.startsWith('on')) e.addEventListener(k.slice(2).toLowerCase(), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return e;
  }
  function svg(tag, props, ...kids) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2).toLowerCase(), v);
      else e.setAttribute(k, v);
    }
    for (const kid of kids.flat()) {
      if (kid == null) continue;
      e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return e;
  }

  /* ================= state ================= */
  const KEY = 'circuitquest_v1';
  const MAX_HEARTS = 5, REGEN_MS = 25 * 60 * 1000, REFILL_COST = 50;
  const todayKey = () => new Date().toLocaleDateString('en-CA');
  const yesterdayKey = () => new Date(Date.now() - 864e5).toLocaleDateString('en-CA');
  const freshDaily = () => ({ date: todayKey(), xp: 0, lessons: 0, correct: 0, claimed: {} });
  const defaults = () => ({
    profile: null, xp: 0, gems: 20, hearts: MAX_HEARTS, heartsAt: 0, streak: 0, lastDay: null,
    done: {}, mistakes: {}, daily: freshDaily(), ach: {}, proj: {}, journal: [], sound: true, chests: {}, story: {}, studied: {}
  });
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return { ...defaults(), ...JSON.parse(raw) };
    } catch (e) { /* storage unavailable */ }
    return defaults();
  }
  let S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

  function rollDay() { if (S.daily.date !== todayKey()) S.daily = freshDaily(); }
  function liveStreak() {
    if (!S.lastDay) return 0;
    return (S.lastDay === todayKey() || S.lastDay === yesterdayKey()) ? S.streak : 0;
  }
  function touchStreak() {
    const t = todayKey();
    if (S.lastDay === t) return;
    S.streak = S.lastDay === yesterdayKey() ? S.streak + 1 : 1;
    S.lastDay = t;
  }
  function refreshHearts() {
    if (S.hearts >= MAX_HEARTS) { S.hearts = MAX_HEARTS; S.heartsAt = 0; return; }
    const now = Date.now();
    while (S.hearts < MAX_HEARTS && S.heartsAt && now >= S.heartsAt) {
      S.hearts++;
      S.heartsAt += REGEN_MS;
    }
    if (S.hearts >= MAX_HEARTS) S.heartsAt = 0;
    else if (!S.heartsAt) S.heartsAt = now + REGEN_MS;
  }
  function loseHeart() {
    if (S.hearts >= MAX_HEARTS || !S.heartsAt) S.heartsAt = Date.now() + REGEN_MS;
    S.hearts = Math.max(0, S.hearts - 1);
  }
  function addXp(n) { rollDay(); S.xp += n; S.daily.xp += n; }
  function levelInfo() {
    const names = ['Sparkling Newbie', 'Wire Wrangler', 'Circuit Tinkerer', 'Signal Sleuth', 'Board Whisperer',
      'Sensor Sage', 'Robot Whisperer', 'IoT Architect', 'Grandmaster Maker'];
    const lv = Math.floor(S.xp / 150);
    return { n: lv + 1, name: names[Math.min(lv, names.length - 1)], into: S.xp % 150 };
  }

  /* ================= course helpers ================= */
  const unitMap = Object.fromEntries(UNITS.map(u => [u.id, u]));
  const orderedUnits = () => TRACK_ORDER[S.profile ? S.profile.track : 'both'].map(id => unitMap[id]);
  const flatLessons = () => orderedUnits().flatMap(u => u.lessons.map(l => ({ ...l, unit: u })));
  const allLessons = () => UNITS.flatMap(u => u.lessons);
  function isUnlocked(id) {
    if (S.profile && S.profile.level === 'pro') return true;
    const fl = flatLessons();
    const i = fl.findIndex(l => l.id === id);
    return i === 0 || !!S.done[fl[i - 1].id];
  }
  const currentLesson = () => flatLessons().find(l => !S.done[l.id]);
  const unitDone = id => unitMap[id].lessons.every(l => S.done[l.id]);

  /* ================= sound + haptics ================= */
  let actx;
  function tone(f, t0, d, type = 'sine', v = 0.12) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + d);
  }
  function sfx(kind) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const n = actx.currentTime;
      if (kind === 'ok') { tone(660, n, 0.12); tone(880, n + 0.1, 0.2); }
      else if (kind === 'bad') { tone(180, n, 0.28, 'sawtooth', 0.09); }
      else if (kind === 'tick') { tone(520, n, 0.07, 'triangle'); }
      else if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, n + i * 0.11, 0.25)); }
    } catch (e) { /* audio blocked */ }
  }
  const plugins = {};
  function plugin(name) {
    try {
      const C = window.Capacitor;
      if (!C || !C.isNativePlatform || !C.isNativePlatform()) return null;
      return C.Plugins?.[name] || plugins[name] || (plugins[name] = C.registerPlugin(name));
    } catch (e) { return null; }
  }
  function buzz(kind) {
    try {
      const H = plugin('Haptics');
      if (H) { H.impact({ style: kind === 'heavy' ? 'HEAVY' : 'LIGHT' }); return; }
      if (navigator.vibrate) navigator.vibrate(kind === 'heavy' ? 60 : 12);
    } catch (e) { /* ignore */ }
  }

  /* ================= modal ================= */
  function modal(build) {
    const bd = h('div', { class: 'backdrop', onclick: e => { if (e.target === bd) close(); } });
    const sheet = h('div', { class: 'sheet' });
    const close = () => bd.remove();
    build(sheet, close);
    bd.append(sheet);
    $('#overlay').append(bd);
    return close;
  }
  const modalOpen = () => !!$('#overlay').firstChild;

  /* ================= achievements ================= */
  const ACH = [
    { id: 'first', icon: '⚡', name: 'First Spark', desc: 'Finish your first lesson', test: () => Object.keys(S.done).length >= 1 },
    { id: 'perfect', icon: '💎', name: 'Perfect Circuit', desc: 'Finish a lesson with no mistakes', test: c => !!(c && c.perfect) },
    { id: 'streak3', icon: '🔥', name: 'On Fire', desc: 'Reach a 3-day streak', test: () => S.streak >= 3 },
    { id: 'unit1', icon: '🔌', name: 'Circuit Starter', desc: 'Complete Electricity 101', test: () => unitDone('u1') },
    { id: 'iot', icon: '📡', name: 'Connected', desc: 'Complete Connected Things', test: () => unitDone('u4') },
    { id: 'robo', icon: '🤖', name: 'Roboticist', desc: 'Complete Robot Brains', test: () => unitDone('u5') },
    { id: 'maker', icon: '🛠️', name: 'Maker', desc: 'Finish a real-world project', test: () => Object.values(S.proj).some(p => p.done) },
    { id: 'xp500', icon: '🚀', name: 'Rocket', desc: 'Earn 500 XP', test: () => S.xp >= 500 },
    { id: 'inventor', icon: '💡', name: 'Inventor', desc: 'Save an idea in your journal', test: () => S.journal.length >= 1 }
  ];
  function checkAch(ctx) {
    const fresh = [];
    for (const a of ACH) if (!S.ach[a.id] && a.test(ctx)) { S.ach[a.id] = Date.now(); fresh.push(a); }
    return fresh;
  }

  /* ================= router ================= */
  let tab = 'story';
  const arena = createArena(h, plugin, shuffle, sfx);
  const campaign = createCampaign(h, () => S, id => {
    if (S.story[id]) return;
    S.story[id] = true;
    addXp(35);
    touchStreak();
    checkAch();
    save();
    sfx('win');
    buzz('light');
    confetti();
  }, save);
  function render() {
    rollDay(); refreshHearts();
    if (!S.profile) { $('#tabs').hidden = true; return renderOnboarding(); }
    renderTabs();
    ({ story: campaign.show, learn: renderLearn, missions: renderMissions, arena: arena.show, profile: renderProfile })[tab]();
  }
  function renderTabs() {
    const t = $('#tabs');
    t.hidden = false;
    t.replaceChildren(...[['story', '✦', 'Story'], ['learn', '◈', 'Map'], ['missions', '⌁', 'Missions'], ['arena', '⚡', 'Battle'], ['profile', '◎', 'Profile']].map(([id, e, l]) =>
      h('button', { class: tab === id ? 'on' : '', onclick: () => {
        if (tab === 'arena' && id !== tab) arena.leave();
        if (tab === 'story') campaign.home();
        tab = id; render(); $('#view').scrollTop = 0;
      } }, h('span', null, e), l)));
  }
  function topbar() {
    return h('header', { class: 'topbar' },
      h('div', { class: 'stat' }, '🔥 ', h('b', null, liveStreak())),
      h('div', { class: 'stat' }, '⚡ ', h('b', null, S.xp)),
      h('button', { class: 'stat', onclick: () => heartsModal(false) }, '❤️ ', h('b', null, S.hearts)),
      h('div', { class: 'stat' }, '💎 ', h('b', null, S.gems)));
  }

  /* ================= onboarding (personalisation) ================= */
  function renderOnboarding() {
    const ob = { name: '', avatar: '🤖', track: 'both', level: 'new', goal: 50 };
    const view = $('#view');
    let step = 0;
    const dots = () => h('div', { class: 'dots' }, [0, 1, 2, 3].map(i => h('i', { class: i === step ? 'on' : '' })));
    const next = (label, fn) => h('button', { class: 'btn btn-primary big', onclick: fn }, label);
    const group = (items, key, wrap) => {
      const btns = items.map(it => {
        const b = h('button', { class: 'choice' + (ob[key] === it.v ? ' on' : ''), onclick: () => {
          ob[key] = it.v; btns.forEach(x => x.classList.toggle('on', x === b)); buzz('light');
        } }, h('span', { class: 'em' }, it.e), h('span', null, h('b', null, it.t), h('small', null, it.d)));
        return b;
      });
      return h('div', null, btns);
    };
    const steps = [
      () => {
        const input = h('input', { type: 'text', placeholder: 'Your maker name', maxlength: 16, 'aria-label': 'Your name' });
        input.addEventListener('input', () => { ob.name = input.value.trim(); });
        const avs = ['🤖', '🦾', '🛰️', '🔧', '🧪', '🐙', '🦊', '🚀'];
        const seg = h('div', { class: 'seg avatars' }, avs.map(a => {
          const b = h('button', { class: ob.avatar === a ? 'on' : '', onclick: () => {
            ob.avatar = a; [...seg.children].forEach(x => x.classList.toggle('on', x === b));
          } }, a);
          return b;
        }));
        return h('div', { class: 'ob opening' }, storyCover(h),
          h('p', null, 'A storm has cut the city in two. Join the rescue team and bring the harbour back online.'),
          input, seg, next('Enter the story', finish),
          h('button', { class: 'customize', onclick: () => { step = 1; draw(); } }, 'Customize my training path'));
      },
      () => h('div', { class: 'ob' }, h('h1', null, 'What do you want to build?'),
        group([
          { v: 'iot', e: '📡', t: 'Internet of Things', d: 'Sensors, networks, cloud' },
          { v: 'robotics', e: '🤖', t: 'Robotics', d: 'Motors, control, robot logic' },
          { v: 'both', e: '🧩', t: 'A bit of both', d: 'The full journey' }], 'track'),
        dots(), next('Continue', () => { step = 2; draw(); })),
      () => h('div', { class: 'ob' }, h('h1', null, 'How much do you know?'),
        group([
          { v: 'new', e: '🌱', t: 'Brand new', d: 'I have never touched electronics' },
          { v: 'some', e: '🔧', t: 'I tinker a bit', d: 'I know the basics: skip Electricity 101' },
          { v: 'pro', e: '🚀', t: 'Experienced', d: 'Unlock everything, let me jump around' }], 'level'),
        dots(), next('Continue', () => { step = 3; draw(); })),
      () => h('div', { class: 'ob' }, h('h1', null, 'Pick a daily goal'),
        group([
          { v: 20, e: '☕', t: 'Casual', d: '20 XP a day, about 5 min' },
          { v: 50, e: '📚', t: 'Regular', d: '50 XP a day, about 10 min' },
          { v: 100, e: '🏋️', t: 'Serious', d: '100 XP a day, about 20 min' }], 'goal'),
        dots(), next('Start learning', finish))
    ];
    function finish() {
      S = defaults();
      S.profile = { name: ob.name || 'Maker', avatar: ob.avatar, track: ob.track, level: ob.level, goal: ob.goal };
      if (ob.level === 'some') unitMap.u1.lessons.forEach(l => { S.done[l.id] = { stars: 1 }; });
      save(); tab = 'story'; render(); view.scrollTop = 0;
    }
    function draw() { view.replaceChildren(steps[step]()); view.scrollTop = 0; }
    draw();
  }

  /* ================= learn tab ================= */
  function greeting() {
    const n = S.profile.name, cur = currentLesson(), left = S.profile.goal - S.daily.xp;
    if (!cur) return `You finished the whole course, ${n}! Replay lessons or build the projects in Missions.`;
    if (left <= 0) return `Daily goal crushed, ${n}! 🎉 Keep going for bonus XP.`;
    if (!Object.keys(S.done).length) return `Hi ${n}! Tap the glowing circle to start your first lesson.`;
    return `Next up: ${cur.title}. ${left} XP to your daily goal.`;
  }
  function renderLearn() {
    const v = $('#view');
    v.replaceChildren(topbar());
    const pct = Math.min(100, Math.round(S.daily.xp / S.profile.goal * 100));
    const mission = FIELD[currentLesson()?.id];
    if (mission) v.append(h('button', { class: 'mission-launch', onclick: () => startLesson(currentLesson()) },
      h('small', null, 'NEXT FIELD MISSION'), h('strong', null, mission.name), h('span', null, 'Launch mission →')));
    v.append(h('div', { class: 'mascot-card' }, h('div', { class: 'mascot' }, '🤖'),
      h('div', { class: 'bubble' }, greeting(),
        h('div', { class: 'goal' }, h('i', { style: { width: pct + '%' } })),
        h('div', { class: 'goal-txt' }, `Daily goal ${Math.min(S.daily.xp, S.profile.goal)}/${S.profile.goal} XP`))));
    const mc = Object.keys(S.mistakes).length;
    if (mc) v.append(h('button', { class: 'btn btn-secondary weak', onclick: startPractice }, `🎯 Practice weak spots (${mc})`));
    const cur = currentLesson();
    let levelNo = 1;
    orderedUnits().forEach((u, wi) => {
      v.append(renderWorld(u, wi, levelNo, cur));
      levelNo += u.lessons.length;
    });
  }

  /* ---- world map (winding road, numbered levels, stars, chest) ---- */
  const WORLDS = {
    u1: { name: 'Circuit Valley', bg: 'linear-gradient(#c6f3cf,#86d996)', decor: ['🌳', '🔌', '🌼', '🪨'] },
    u2: { name: 'Chip Canyon', bg: 'linear-gradient(#ffe0b8,#f4aa62)', decor: ['🌵', '💾', '🪨', '🧩'] },
    u3: { name: 'Sensor Sands', bg: 'linear-gradient(#c4ecff,#f7e8b8)', decor: ['🌴', '📡', '🐚', '☀️'] },
    u4: { name: 'Cloud Kingdom', bg: 'linear-gradient(#b4d2ff,#eaf2ff)', decor: ['☁️', '🛰️', '✨', '📶'] },
    u5: { name: 'Robot Factory', bg: 'linear-gradient(#d3d9e8,#94a0bc)', decor: ['⚙️', '🏭', '🔩', '🦾'] }
  };
  const MAP_X = [30, 68, 36, 72, 28, 66];
  const ROW = 118, PAD = 62;
  function renderWorld(u, wi, startNo, cur) {
    const th = WORLDS[u.id];
    const items = [...u.lessons.map(l => ({ kind: 'lesson', l })), { kind: 'chest' }];
    const H = PAD * 2 + (items.length - 1) * ROW;
    const pts = items.map((_, i) => ({ x: MAP_X[(i + wi * 2) % MAP_X.length], y: PAD + i * ROW }));
    const curve = (a, b) => `C ${a.x} ${a.y + ROW / 2}, ${b.x} ${b.y - ROW / 2}, ${b.x} ${b.y}`;
    const road = list => list.length < 2 ? '' : `M ${list[0].x} ${list[0].y} ` + list.slice(1).map((p, i) => curve(list[i], p)).join(' ');
    let prefix = 0;
    while (prefix < u.lessons.length && S.done[u.lessons[prefix].id]) prefix++;
    const dn = u.lessons.filter(l => S.done[l.id]).length;
    const stars = u.lessons.reduce((n, l) => n + (S.done[l.id] ? S.done[l.id].stars : 0), 0);

    const roadSvg = svg('svg', { class: 'road-svg', viewBox: `0 0 100 ${H}`, preserveAspectRatio: 'none' },
      svg('path', { class: 'road', d: road(pts) }),
      svg('path', { class: 'road-in', d: road(pts) }),
      svg('path', { class: 'road-dash', d: road(pts) }),
      prefix > 0 ? svg('path', { class: 'road-done', d: road(pts.slice(0, Math.min(prefix + 1, pts.length))) }) : null);
    const map = h('div', { class: 'map', style: { height: H + 'px' } }, roadSvg);

    pts.forEach((p, i) => {   // scenery on the side opposite each stop
      map.append(h('span', { class: 'decor', style: { left: (p.x < 50 ? 86 : 10) + '%', top: (p.y + 26) + 'px' } }, th.decor[i % th.decor.length]));
      if (i < pts.length - 1) map.append(h('span', { class: 'decor sm', style: { left: (p.x < 50 ? 52 : 40) + '%', top: (p.y + ROW / 2 - 10) + 'px' } }, th.decor[(i + 2) % th.decor.length]));
    });

    items.forEach((it, i) => {
      const p = pts[i], pos = { left: p.x + '%', top: p.y + 'px', '--c': u.color };
      if (it.kind === 'chest') {
        const ready = unitDone(u.id), got = !!(S.chests && S.chests[u.id]);
        map.append(h('button', { class: `lvl chest${ready ? ' ready' : ''}${got ? ' got' : ''}`, style: pos, 'aria-label': 'Treasure chest',
          onclick: () => openChest(u, ready, got) }, got ? '📭' : ready ? '🎁' : '🔒'));
        return;
      }
      const l = it.l, no = startNo + i, d = S.done[l.id], unlocked = isUnlocked(l.id), isCur = !!(cur && cur.id === l.id);
      const kids = [h('span', { class: 'no' }, d ? no : unlocked ? no : '🔒')];
      if (isCur) kids.push(h('span', { class: 'marker' }, S.profile.avatar));
      if (d) kids.push(h('span', { class: 'star-arc' }, [1, 2, 3].map(s => h('i', { class: s <= d.stars ? 'on' : '' }, '★'))));
      if (unlocked) kids.push(h('span', { class: 'lvl-name' }, l.title));
      map.append(h('button', { class: `lvl${d ? ' done' : ''}${unlocked ? '' : ' locked'}${isCur ? ' current' : ''}`, style: pos,
        'aria-label': `Level ${no}: ${l.title}`, onclick: () => lessonSheet({ ...l, unit: u, no }) }, kids));
    });

    return h('section', { class: 'world', style: { background: th.bg } },
      h('div', { class: 'world-banner', style: { background: u.color } },
        h('div', null, h('div', { class: 'world-no' }, `WORLD ${wi + 1}`), h('div', { class: 'unit-title' }, th.name), h('div', { class: 'unit-desc' }, u.title + ' · ' + u.desc)),
        h('div', { class: 'world-side' }, h('div', { class: 'unit-emoji' }, u.emoji), h('div', { class: 'unit-prog' }, `${dn}/${u.lessons.length} · ⭐ ${stars}/${u.lessons.length * 3}`))),
      map);
  }
  function openChest(u, ready, got) {
    modal((sheet, close) => {
      if (got) sheet.append(h('div', { class: 'big-em' }, '📭'), h('h2', null, 'Already opened'), h('p', null, 'You collected this world\'s treasure.'));
      else if (!ready) sheet.append(h('div', { class: 'big-em' }, '🔒'), h('h2', null, 'Treasure locked'), h('p', null, 'Clear every level in this world to open the chest.'));
      else {
        S.chests = S.chests || {};
        S.chests[u.id] = true; S.gems += 25; addXp(20); save(); sfx('win'); buzz('heavy'); confetti();
        sheet.append(h('div', { class: 'big-em' }, '🎁'), h('h2', null, 'Treasure!'), h('p', null, '+25 💎 and +20 XP for clearing ' + WORLDS[u.id].name + '.'));
        const done = close;
        sheet.append(h('button', { class: 'btn btn-primary', onclick: () => { done(); render(); } }, 'Collect'));
        return;
      }
      sheet.append(h('button', { class: 'btn btn-ghost', onclick: close }, 'Close'));
    });
  }
  function lessonSheet(l) {
    const unlocked = isUnlocked(l.id), d = S.done[l.id];
    modal((sheet, close) => {
      sheet.append(h('div', { class: 'big-em' }, l.icon), h('h2', null, l.title),
        h('p', null, `Level ${l.no} · ${WORLDS[l.unit.id].name} · ${l.ex.length} exercises` + (d ? ` · ${'⭐'.repeat(d.stars)}` : '')));
      if (!unlocked) sheet.append(h('p', null, 'Finish the previous lesson to unlock this one.'), h('button', { class: 'btn btn-ghost', onclick: close }, 'Close'));
      else sheet.append(h('button', { class: 'btn btn-primary big', onclick: () => { close(); startLesson(l); } },
        d ? 'Replay (half XP)' : 'Start lesson'), h('button', { class: 'btn btn-ghost', onclick: close }, 'Not now'));
    });
  }
  function heartsModal(inLesson) {
    refreshHearts();
    const mins = S.heartsAt ? Math.max(1, Math.ceil((S.heartsAt - Date.now()) / 60000)) : 0;
    modal((sheet, close) => {
      sheet.append(h('div', { class: 'big-em' }, S.hearts > 0 ? '❤️' : '💔'),
        h('h2', null, S.hearts > 0 ? `${S.hearts} of ${MAX_HEARTS} hearts` : 'Out of hearts'),
        h('p', null, 'You lose a heart for each wrong answer. ' + (mins ? `The next heart arrives in about ${mins} min.` : 'You are full!')));
      if (S.hearts < MAX_HEARTS) {
        const can = S.gems >= REFILL_COST;
        sheet.append(h('button', { class: 'btn btn-secondary', disabled: !can, onclick: () => {
          S.hearts = MAX_HEARTS; S.heartsAt = 0; S.gems -= REFILL_COST; save(); close();
          if (inLesson) showExercise(); else render();
        } }, `Refill for ${REFILL_COST} 💎` + (can ? '' : ` (you have ${S.gems})`)));
      }
      sheet.append(h('button', { class: 'btn btn-ghost', onclick: () => { close(); if (inLesson) closePlayer(); } }, inLesson ? 'Leave lesson' : 'Close'));
    });
  }

  /* ================= missions tab ================= */
  const QUESTS = [
    { id: 'q1', name: 'Earn 30 XP', get: () => S.daily.xp, goal: 30, gems: 10 },
    { id: 'q2', name: 'Finish 1 lesson', get: () => S.daily.lessons, goal: 1, gems: 10 },
    { id: 'q3', name: 'Get 8 answers right', get: () => S.daily.correct, goal: 8, gems: 15 }
  ];
  function renderMissions() {
    const v = $('#view');
    v.replaceChildren(topbar(), h('h1', { class: 'h-title' }, 'Daily quests'));
    QUESTS.forEach(q => {
      const val = Math.min(q.get(), q.goal), done = val >= q.goal, claimed = S.daily.claimed[q.id];
      v.append(h('div', { class: 'card quest' },
        h('div', { class: 'row' }, h('b', null, q.name), h('span', { class: 'pill' }, `${val}/${q.goal}`)),
        h('div', { class: 'prog' }, h('i', { style: { width: (val / q.goal * 100) + '%' } })),
        claimed ? h('span', { class: 'sub' }, '✅ Claimed') :
          done ? h('button', { class: 'btn btn-primary', onclick: () => { S.daily.claimed[q.id] = true; S.gems += q.gems; sfx('ok'); save(); render(); } }, `Claim +${q.gems} 💎`) : null));
    });

    v.append(h('h1', { class: 'h-title' }, 'Build it for real'),
      h('p', { class: 'sub' }, 'Hands-on projects with real parts. Tick each step as you go.'));
    PROJECTS.forEach(p => v.append(projectCard(p)));

    v.append(h('h1', { class: 'h-title' }, 'Invention lab'),
      h('p', { class: 'sub' }, 'Design your own IoT or robot idea. What would it sense, decide and do?'));
    const title = h('input', { type: 'text', placeholder: 'Name your invention', maxlength: 40 });
    const text = h('textarea', { placeholder: 'Sensors: ...\nBrain: ...\nActions: ...' });
    const lab = h('div', { class: 'card' }, title, text, h('button', { class: 'btn btn-secondary', onclick: () => {
      if (!title.value.trim() && !text.value.trim()) return;
      S.journal.unshift({ t: title.value.trim() || 'Untitled idea', d: text.value.trim(), at: Date.now() });
      S.journal = S.journal.slice(0, 20);
      if (S.journal.length <= 5) addXp(10);
      const f = checkAch(); save(); sfx('ok');
      if (f.length) toastAch(f);
      render();
    } }, 'Save idea (+10 XP)'));
    S.journal.forEach((j, i) => lab.append(h('div', { class: 'journal-item' }, h('b', null, '💡 ' + j.t), h('span', { class: 'sub' }, j.d),
      h('button', { class: 'sub', onclick: () => { S.journal.splice(i, 1); save(); render(); } }, 'Delete'))));
    v.append(lab);
  }
  function projectCard(p) {
    const lesson = allLessons().find(l => l.id === p.unlock);
    const unlocked = S.profile.level === 'pro' || !!S.done[p.unlock];
    if (!unlocked) return h('div', { class: 'card project locked' }, h('div', { class: 'row' },
      h('div', null, h('b', null, `🔒 ${p.title}`), h('div', { class: 'sub' }, `Unlocks after "${lesson.title}"`)), h('span', { class: 'pill' }, `${p.xp} XP`)));
    const st = S.proj[p.id] = S.proj[p.id] || { steps: p.steps.map(() => false), done: false };
    const finishBtn = h('button', { class: 'btn btn-primary', onclick: () => {
      st.done = true; addXp(p.xp); S.gems += 20; const f = checkAch(); save(); sfx('win'); buzz('heavy');
      if (f.length) toastAch(f);
      render();
    } }, `Complete project +${p.xp} XP`);
    const sync = () => { finishBtn.disabled = !st.steps.every(Boolean); };
    const body = h('div', { style: { marginTop: '12px' } },
      h('p', { class: 'sub' }, p.blurb), h('b', null, 'You will need'),
      h('ul', null, p.parts.map(x => h('li', null, x))), h('b', null, 'Steps'),
      p.steps.map((s, i) => {
        const cb = h('input', { type: 'checkbox', checked: st.steps[i] || null, disabled: st.done || null });
        cb.addEventListener('change', () => { st.steps[i] = cb.checked; save(); sync(); buzz('light'); });
        return h('label', { class: 'check' }, cb, h('span', null, s));
      }),
      st.done ? h('p', null, '✅ Completed. Nice build!') : h('div', { style: { marginTop: '10px' } }, finishBtn));
    sync();
    return h('details', { class: 'card project' },
      h('summary', null, h('span', { class: 'em' }, p.emoji),
        h('div', { style: { flex: 1 } }, h('b', null, p.title), h('div', { class: 'sub' }, `${p.level} · ${p.xp} XP`)),
        st.done ? h('span', null, '✅') : h('span', { class: 'pill' }, `${st.steps.filter(Boolean).length}/${p.steps.length}`)),
      body);
  }
  function toastAch(list) {
    modal((sheet, close) => {
      sheet.append(h('div', { class: 'big-em' }, list[0].icon), h('h2', null, 'Achievement unlocked!'),
        h('p', null, list.map(a => `${a.icon} ${a.name}`).join('  ·  ')), h('button', { class: 'btn btn-primary', onclick: close }, 'Awesome'));
    });
  }

  /* ================= profile tab ================= */
  function renderProfile() {
    const v = $('#view'), lv = levelInfo(), pr = S.profile;
    v.replaceChildren(topbar(),
      h('div', { class: 'profile-head' }, h('div', { class: 'avatar' }, pr.avatar), h('h1', { class: 'h-title' }, pr.name),
        h('div', { class: 'sub' }, `Level ${lv.n} · ${lv.name}`),
        h('div', { class: 'prog', style: { margin: '10px 20px 0' } }, h('i', { style: { width: (lv.into / 150 * 100) + '%' } }))),
      h('div', { class: 'grid2' },
          tile('✦', Object.keys(S.story).length + '/9', 'Story missions'), tile('⚡', Object.keys(S.story).length * 35, 'Story XP'),
        tile('⚡', S.xp, 'Total XP'), tile('🔥', liveStreak(), 'Day streak'),
        tile('📘', Object.keys(S.done).length, 'Lessons done'), tile('🏆', Object.keys(S.ach).length, 'Achievements')),
      h('h2', { class: 'h-title' }, 'Achievements'),
      h('div', { class: 'ach-grid card' }, ACH.map(a => h('div', { class: 'ach' + (S.ach[a.id] ? '' : ' locked'), title: a.desc }, h('span', null, a.icon), a.name))),
      h('h2', { class: 'h-title' }, 'Settings'),
      h('div', { class: 'card' },
        h('b', null, 'Learning track'),
        segment([['iot', '📡 IoT'], ['robotics', '🤖 Robotics'], ['both', '🧩 Both']], pr.track, x => { pr.track = x; save(); render(); }),
        h('b', null, 'Daily goal'),
        segment([[20, '☕ 20 XP'], [50, '📚 50 XP'], [100, '🏋️ 100 XP']], pr.goal, x => { pr.goal = x; save(); render(); }),
        h('b', null, 'Sound effects'),
        segment([[true, 'On'], [false, 'Off']], S.sound, x => { S.sound = x; save(); render(); })),
      h('button', { class: 'btn btn-ghost', onclick: () => modal((sheet, close) => {
        sheet.append(h('h2', null, 'Reset everything?'), h('p', null, 'This erases your progress, XP and projects on this device.'),
          h('button', { class: 'btn btn-danger', onclick: () => { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } S = defaults(); close(); render(); } }, 'Erase and restart'),
          h('button', { class: 'btn btn-ghost', onclick: close }, 'Cancel'));
      }) }, 'Reset progress'),
      h('div', { class: 'studio-credit' }, h('img', { src: 'assets/brand/daksh-dynamics.png', alt: '' }),
        'Powered By Daksh Dynamics'));
  }
  const tile = (e, n, l) => h('div', { class: 'stat-tile' }, e, h('b', null, n), h('span', { class: 'sub' }, l));
  function segment(opts, cur, on) {
    const seg = h('div', { class: 'seg' });
    opts.forEach(([val, label]) => seg.append(h('button', { class: val === cur ? 'on' : '', onclick: () => on(val) }, label)));
    return seg;
  }

  /* ================= lesson player ================= */
  let P = null;
  const PRAISE = ['Nice!', 'Spot on!', 'Brilliant!', 'You got it!', 'Circuit complete!', 'Sparkling!'];
  const OOPS = ['Not quite', 'Almost!', 'Short circuit!', 'Good try'];
  const TYPE_LABEL = { mcq: 'Pick the answer', order: 'Put in order', match: 'Match the pairs', fill: 'Complete the code', dial: 'Tune it', wire: 'Wire it up', maze: 'Program the robot' };

  function startLesson(lesson, practice = false) {
    refreshHearts();
    if (!practice && S.hearts <= 0) return heartsModal(false);
    const items = lesson.ex.map((ex, i) => ({ ex, id: lesson.ids ? lesson.ids[i] : `${lesson.id}#${i}`, retry: false }));
    P = { lesson, queue: items, total: items.length, correct: 0, firstTry: 0, retryOk: 0, wrong: 0, practice, cur: null };
    const pl = $('#player');
    pl.hidden = false;
    pl.replaceChildren(
      h('div', { class: 'p-head' },
        h('button', { class: 'icon-btn', 'aria-label': 'Quit lesson', onclick: quitLesson }, '✕'),
        h('div', { class: 'bar' }, h('i', { id: 'pbar' })),
        h('div', { class: 'p-hearts', id: 'phearts' }, practice ? '∞' : `❤️ ${S.hearts}`)),
      h('div', { class: 'p-body', id: 'pbody' }), h('div', { class: 'p-foot', id: 'pfoot' }));
    if (!practice && FIELD[lesson.id]) {
      $('#pbody').append(fieldStation(h, FIELD[lesson.id], showExercise, lesson.id));
    } else showExercise();
  }
  function startPractice() {
    const lookup = {};
    allLessons().forEach(l => l.ex.forEach((ex, i) => { lookup[`${l.id}#${i}`] = ex; }));
    const ids = shuffle(Object.keys(S.mistakes).filter(k => lookup[k])).slice(0, 6);
    if (!ids.length) { S.mistakes = {}; save(); return render(); }
    startLesson({ id: 'practice', title: 'Weak spots', ex: ids.map(k => lookup[k]), ids }, true);
  }
  function quitLesson() {
    modal((sheet, close) => {
      sheet.append(h('div', { class: 'big-em' }, '🥺'), h('h2', null, 'Leave this lesson?'), h('p', null, 'You will lose your progress in this lesson.'),
        h('button', { class: 'btn btn-primary', onclick: close }, 'Keep learning'),
        h('button', { class: 'btn btn-ghost', onclick: () => { close(); closePlayer(); } }, 'Quit'));
    });
  }
  function closePlayer() {
    const pl = $('#player');
    pl.hidden = true; pl.replaceChildren(); P = null;
    render();
  }
  function setBar() { const b = $('#pbar'); if (b) b.style.width = Math.round(P.correct / P.total * 100) + '%'; }

  function showExercise() {
    if (!P.queue.length) return finishLesson();
    const item = P.queue.shift();
    P.cur = item;
    const ex = item.ex, body = $('#pbody'), foot = $('#pfoot');
    setBar();
    if (!P.practice) $('#phearts').textContent = `❤️ ${S.hearts}`;
    const area = h('div', { class: 'ex' });
    body.replaceChildren(h('div', { class: 'q-tag' }, TYPE_LABEL[ex.t] + (item.retry ? ' · retry' : '')), h('h2', { class: 'q' }, ex.q), area);
    body.scrollTop = 0;
    const btn = h('button', { class: 'btn btn-primary big', disabled: true }, 'CHECK');
    foot.replaceChildren(btn);
    let checking = false;
    const r = RENDER[ex.t](ex, area, ready => { btn.disabled = checking || !ready; });
    if (r.label) btn.textContent = r.label;
    btn.addEventListener('click', async () => {
      if (checking) return;
      checking = true;
      btn.disabled = true;
      const ok = await r.check();
      if (P && P.cur === item) feedback(ok, r);
    });
  }

  function feedback(ok, r) {
    rollDay();
    refreshHearts();
    const item = P.cur, ex = item.ex;
    if (ok) {
      sfx('ok'); buzz('light');
      P.correct++;
      item.retry ? P.retryOk++ : P.firstTry++;
      S.daily.correct++;
      if (P.practice) delete S.mistakes[item.id];
    } else {
      sfx('bad'); buzz('heavy');
      P.wrong++;
      if (!P.practice) loseHeart();
      S.mistakes[item.id] = (S.mistakes[item.id] || 0) + 1;
      P.queue.push({ ...item, retry: true });
    }
    save(); setBar();
    if (!P.practice) $('#phearts').textContent = `❤️ ${S.hearts}`;
    const extra = !ok && r.explain ? r.explain() : '';
    $('#pfoot').replaceChildren(h('div', { class: 'fb ' + (ok ? 'good' : 'bad') },
      h('div', { class: 'fb-title' }, ok ? pick(PRAISE) : pick(OOPS)),
      h('div', { class: 'fb-text' }, extra ? h('em', null, extra + ' ') : null, ex.why),
      h('button', { class: 'btn big ' + (ok ? 'btn-primary' : 'btn-danger'), onclick: () => {
        refreshHearts();
        if (!P.practice && S.hearts <= 0) return heartsModal(true);
        showExercise();
      } }, 'CONTINUE')));
  }

  function finishLesson() {
    const perfect = P.wrong === 0, stars = perfect ? 3 : P.wrong <= 2 ? 2 : 1;
    let xp = P.firstTry * 10 + P.retryOk * 4 + (perfect ? 20 : 0);
    const replay = !P.practice && !!S.done[P.lesson.id];
    if (P.practice || replay) xp = Math.round(xp / 2);
    const gems = perfect ? 10 : 5;
    addXp(xp); S.gems += gems; S.daily.lessons++;
    if (!P.practice) {
      const prev = S.done[P.lesson.id];
      S.done[P.lesson.id] = { stars: Math.max(prev ? prev.stars : 0, stars) };
    }
    touchStreak();
    const fresh = checkAch({ perfect: perfect && !P.practice });
    save();
    const acc = Math.round(P.total / (P.total + P.wrong) * 100);
    sfx('win'); buzz('heavy');
    const msgs = perfect ? ['Flawless wiring!', 'Perfect run!'] : stars === 2 ? ['Great job!', 'Almost perfect!'] : ['Lesson complete!', 'Every mistake is a lesson.'];
    $('#player').replaceChildren(h('div', { class: 'p-body' }, h('div', { class: 'result' },
      h('div', { class: 'big-em' }, perfect ? '🏆' : '🎉'), h('h1', null, pick(msgs)),
      P.practice ? null : h('div', { class: 'stars' }, '⭐'.repeat(stars) + '☆'.repeat(3 - stars)),
      h('div', { class: 'chips-row' }, tile('⚡', `+${xp}`, 'XP'), tile('🎯', acc + '%', 'Accuracy'), tile('💎', `+${gems}`, 'Gems')),
      fresh.length ? h('div', { class: 'newach' }, 'Unlocked: ' + fresh.map(a => `${a.icon} ${a.name}`).join(', ')) : null,
      h('button', { class: 'btn btn-primary big', onclick: closePlayer }, 'CONTINUE'))));
    if (stars >= 2) confetti();
  }
  function confetti() {
    try {
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const c = h('canvas', { id: 'confetti' });
      document.body.append(c);
      const ctx = c.getContext('2d');
      if (!ctx) { c.remove(); return; }
      const W = c.width = innerWidth, H = c.height = innerHeight;
      const cols = ['#10c0a0', '#ffb020', '#6c5ce7', '#ff5252', '#00a8e8'];
      const ps = Array.from({ length: 120 }, () => ({ x: Math.random() * W, y: -20 - Math.random() * H * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: pick(cols) }));
      let t = 0;
      (function frame() {
        ctx.clearRect(0, 0, W, H);
        ps.forEach(p => { p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); ctx.restore(); });
        if (++t < 150) requestAnimationFrame(frame); else c.remove();
      })();
    } catch (e) { /* decorative only */ }
  }

  /* ================= exercise renderers ================= */
  const RENDER = {};

  RENDER.mcq = (ex, box, onChange) => {
    const order = shuffle(ex.opts.map((_, i) => i));
    let sel = null, locked = false;
    const btns = order.map((oi, k) => {
      const b = h('button', { class: 'opt', onclick: () => {
        if (locked) return;
        sel = oi; btns.forEach(x => x.classList.toggle('sel', x === b)); onChange(true); buzz('light');
      } }, h('span', { class: 'key' }, k + 1), ex.opts[oi]);
      b._oi = oi;
      return b;
    });
    box.append(h('div', { class: 'opts' }, btns));
    return {
      check() {
        locked = true;
        btns.forEach(b => { if (b._oi === ex.a) b.classList.add('right'); else if (b._oi === sel) b.classList.add('wrong'); });
        return sel === ex.a;
      },
      explain: () => `Answer: ${ex.opts[ex.a]}.`
    };
  };

  RENDER.order = (ex, box, onChange) => {
    let ans = [], bank = shuffle(ex.items.map((_, i) => i));
    for (let tries = 0; ex.items.length > 1 && bank.every((v, k) => v === k) && tries < 5; tries++) bank = shuffle(bank);
    let locked = false;
    const ansEl = h('div', { class: 'slots' }), bankEl = h('div', { class: 'bank' });
    const chip = (i, where) => h('button', { class: 'chip', onclick: () => {
      if (locked) return;
      if (where === 'bank') { bank = bank.filter(x => x !== i); ans.push(i); } else { ans = ans.filter(x => x !== i); bank.push(i); }
      buzz('light'); draw();
    } }, ex.items[i]);
    function draw() {
      ansEl.replaceChildren(...ans.map(i => chip(i, 'ans')));
      bankEl.replaceChildren(...bank.map(i => chip(i, 'bank')));
      onChange(bank.length === 0);
    }
    box.append(ansEl, bankEl);
    draw();
    return {
      // Compare by text so identical chips (e.g. two "Wait 500 ms") are interchangeable.
      check() { locked = true; return ans.every((v, k) => ex.items[v] === ex.items[k]); },
      explain: () => 'Correct order: ' + ex.items.join(' → ') + '.'
    };
  };

  RENDER.match = (ex, box, onChange) => {
    const L = ex.pairs.map((_, i) => i), R = shuffle(L);
    let selL = null, selR = null, tries = 0;
    const matched = new Set(), lb = {}, rb = {};
    const mark = () => {
      L.forEach(i => { lb[i].classList.toggle('sel', selL === i && !matched.has(i)); rb[i].classList.toggle('sel', selR === i && !matched.has(i)); });
    };
    function pickTile(side, i) {
      if (matched.has(i)) return;
      if (side === 'L') selL = i; else selR = i;
      buzz('light'); mark();
      if (selL != null && selR != null) {
        if (selL === selR) { matched.add(selL); lb[selL].classList.add('ok'); rb[selR].classList.add('ok'); sfx('tick'); }
        else {
          tries++; sfx('bad');
          const a = lb[selL], b = rb[selR];
          a.classList.add('shake'); b.classList.add('shake');
          setTimeout(() => { a.classList.remove('shake'); b.classList.remove('shake'); }, 420);
        }
        selL = selR = null; mark();
        onChange(matched.size === L.length);
      }
    }
    L.forEach(i => { lb[i] = h('button', { class: 'tile', onclick: () => pickTile('L', i) }, ex.pairs[i][0]); });
    R.forEach(i => { rb[i] = h('button', { class: 'tile', onclick: () => pickTile('R', i) }, ex.pairs[i][1]); });
    box.append(h('div', { class: 'cols' }, h('div', { class: 'col' }, L.map(i => lb[i])), h('div', { class: 'col' }, R.map(i => rb[i]))),
      h('div', { class: 'hint' }, 'Tap one on each side to pair them'));
    return { check: () => tries <= 2, explain: () => 'Too many wrong pairs this time.' };
  };

  RENDER.fill = (ex, box, onChange) => {
    const parts = ex.code.split('___'), n = parts.length - 1;
    const vals = Array(n).fill(null), used = new Set(), slots = [];
    let locked = false;
    const code = h('pre', { class: 'code' });
    parts.forEach((p, k) => {
      code.append(document.createTextNode(p));
      if (k < n) {
        const s = h('button', { class: 'blank', onclick: () => {
          if (locked || vals[k] == null) return;
          used.delete(vals[k]); vals[k] = null; draw();
        } }, ' ');
        slots.push(s); code.append(s);
      }
    });
    const chipEls = shuffle(ex.chips.map((_, i) => i)).map(i => [i, h('button', { class: 'chip', onclick: () => {
      if (locked || used.has(i)) return;
      const k = vals.indexOf(null);
      if (k < 0) return;
      vals[k] = i; used.add(i); buzz('light'); draw();
    } }, ex.chips[i])]);
    function draw() {
      slots.forEach((s, k) => { s.textContent = vals[k] != null ? ex.chips[vals[k]] : ' '; });
      chipEls.forEach(([i, el]) => el.classList.toggle('used', used.has(i)));
      onChange(vals.every(v => v != null));
    }
    box.append(code, h('div', { class: 'bank' }, chipEls.map(c => c[1])));
    draw();
    return {
      check() { locked = true; return vals.every((v, k) => ex.chips[v] === ex.answers[k]); },
      explain: () => 'Answer: ' + ex.answers.join(', ') + '.'
    };
  };

  const MODELS = {
    ohm: v => { const I = 5000 / v; return { viz: 'led', glow: Math.min(1, I / 25), text: `I = 5 V ÷ ${v} Ω = ${I.toFixed(1)} mA`, warn: I > 30 ? '⚠ Too much current: the LED would burn out!' : I < 8 ? 'Too dim…' : '' }; },
    pwm: v => ({ viz: 'led', glow: v / 255, text: `analogWrite(pin, ${v})  →  ${Math.round(v / 255 * 100)}% duty` }),
    servo: v => ({ viz: 'servo', angle: v, text: `servo.write(${v});` })
  };
  RENDER.dial = (ex, box, onChange) => {
    const M = MODELS[ex.model];
    let v = ex.start;
    const vizEl = h('div', { class: 'viz' }), readout = h('div', { class: 'readout' }), warn = h('div', { class: 'warn' });
    const slider = h('input', { type: 'range', min: ex.min, max: ex.max, step: ex.step, value: v, 'aria-label': 'Adjust value' });
    let bulb = null, arm = null;
    if (M(v).viz === 'led') { bulb = h('div', { class: 'bulb' }, '💡'); vizEl.append(bulb); }
    else { arm = h('div', { class: 'arm' }); vizEl.append(h('div', { class: 'arm-wrap' }, h('div', { class: 'servo-body' }), arm)); }
    function upd() {
      const m = M(v);
      readout.textContent = m.text; warn.textContent = m.warn || '';
      if (bulb) { bulb.style.opacity = String(0.2 + 0.8 * m.glow); bulb.style.filter = `drop-shadow(0 0 ${Math.round(m.glow * 28)}px ${m.warn ? '#ff5252' : '#ffd34d'})`; }
      if (arm) arm.style.transform = `rotate(${m.angle - 90}deg)`;
    }
    slider.addEventListener('input', () => { v = Number(slider.value); upd(); });
    box.append(vizEl, readout, warn, slider);
    upd(); onChange(true);
    return { check() { slider.disabled = true; return Math.abs(v - ex.target) <= ex.tol; }, explain: () => `Aim for about ${ex.target}.` };
  };

  RENDER.wire = (ex, box, onChange) => {
    const [W, H] = ex.vb;
    const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'wire-svg' });
    ex.parts.forEach(p => {
      root.append(svg('rect', { class: 'part', x: p.x, y: p.y, width: p.w, height: p.h, rx: 12 }),
        svg('text', { class: 'plabel', x: p.x + p.w / 2, y: p.y + p.h / 2 - (p.sub ? 4 : 0), 'dominant-baseline': 'central' }, p.label));
      if (p.sub) root.append(svg('text', { class: 'psub', x: p.x + p.w / 2, y: p.y + p.h / 2 + 22 }, p.sub));
    });
    const wireLayer = svg('g'), nodeLayer = svg('g'), nodeEls = {}, nodeMap = Object.fromEntries(ex.nodes.map(n => [n.id, n]));
    root.append(wireLayer, nodeLayer);
    let wires = [], sel = null, locked = false;
    ex.nodes.forEach(n => {
      const g = svg('g', { class: 'wnode', onclick: () => tap(n.id) }, svg('circle', { cx: n.x, cy: n.y, r: 13 }),
        n.l ? svg('text', { x: n.x, y: n.y + 4, 'text-anchor': 'middle' }, n.l) : null);
      nodeEls[n.id] = g; nodeLayer.append(g);
    });
    function tap(id) {
      if (locked) return;
      buzz('light');
      if (sel === null) sel = id;
      else if (sel === id) sel = null;
      else {
        const key = [sel, id].sort();
        const i = wires.findIndex(w => w.join('|') === key.join('|'));
        if (i >= 0) wires.splice(i, 1); else wires.push(key);
        sel = null;
      }
      draw();
    }
    function draw() {
      wireLayer.replaceChildren(...wires.map(([a, b]) => svg('line', { class: 'w', x1: nodeMap[a].x, y1: nodeMap[a].y, x2: nodeMap[b].x, y2: nodeMap[b].y })));
      Object.entries(nodeEls).forEach(([id, g]) => g.classList.toggle('sel', id === sel));
      onChange(wires.length >= ex.need.length);
    }
    const norm = ws => ws.map(w => w.slice().sort().join('|')).sort().join(',');
    box.append(root, h('div', { class: 'hint' }, 'Tap two dots to connect them · connect them again to remove the wire'));
    draw();
    return {
      check() { locked = true; const got = norm(wires); return got === norm(ex.need) || (!!ex.alt && got === norm(ex.alt)); },
      explain: () => 'Check polarity and that every part is in the loop.'
    };
  };

  RENDER.maze = (ex, box, onChange) => {
    const rows = ex.grid.length, cols = ex.grid[0].length, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
    let start = null, goal = null;
    const walls = new Set();
    ex.grid.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === 'S') start = { x, y };
      if (c === 'G') goal = { x, y };
      if (c === '#') walls.add(x + ',' + y);
    }));
    const board = h('div', { class: 'maze', style: { gridTemplateColumns: `repeat(${cols}, 1fr)` } });
    ex.grid.forEach(row => [...row].forEach(c => board.append(h('div', { class: 'cell ' + (c === '#' ? 'wall' : 'floor') }, c === 'G' ? '🔋' : c === '#' ? '🧱' : ''))));
    const face = h('span', { class: 'face' }, '🤖');
    const bot = h('div', { class: 'bot', style: { width: (100 / cols) + '%', height: (100 / rows) + '%' } }, face);
    board.append(bot);
    const place = (x, y, a) => {
      bot.style.left = (x * 100 / cols) + '%'; bot.style.top = (y * 100 / rows) + '%';
      bot.style.transform = `rotate(${a}deg)`; face.style.transform = `rotate(${-a}deg)`;
    };
    place(start.x, start.y, 0);

    const prog = [], SYM = { F: '⬆ Fwd', L: '↺ Left', R: '↻ Right' };
    let running = false, note = '';
    const strip = h('div', { class: 'prog-strip' }), count = h('div', { class: 'count' });
    function drawProg(active = -1) {
      strip.replaceChildren(...(prog.length ? prog.map((c, i) => h('span', { class: 'pc' + (i === active ? ' run' : '') }, SYM[c])) : [h('span', { class: 'empty' }, 'Tap the buttons below to add commands')]));
      count.textContent = `${prog.length} / ${ex.max}`;
      onChange(prog.length > 0);
    }
    const add = c => { if (running || prog.length >= ex.max) return; prog.push(c); buzz('light'); drawProg(); };
    const palette = h('div', { class: 'palette' },
      h('button', { onclick: () => add('F') }, '⬆ Fwd'), h('button', { onclick: () => add('L') }, '↺ Left'), h('button', { onclick: () => add('R') }, '↻ Right'),
      h('button', { class: 'util', 'aria-label': 'Undo', onclick: () => { if (!running) { prog.pop(); drawProg(); } } }, '⌫'),
      h('button', { class: 'util', 'aria-label': 'Clear', onclick: () => { if (!running) { prog.length = 0; drawProg(); } } }, '🗑'));
    box.append(board, strip, count, palette);
    drawProg();

    async function run() {
      running = true;
      let x = start.x, y = start.y, d = 0, ang = 0;
      place(x, y, 0);
      await sleep(300);
      for (let i = 0; i < prog.length; i++) {
        drawProg(i);
        const c = prog[i];
        if (c === 'L') { d = (d + 3) % 4; ang -= 90; }
        else if (c === 'R') { d = (d + 1) % 4; ang += 90; }
        else {
          const nx = x + DX[d], ny = y + DY[d];
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || walls.has(nx + ',' + ny)) {
            bot.classList.add('crash'); sfx('bad');
            note = `Bump! The robot hit a wall on command ${i + 1}.`;
            running = false; return false;
          }
          x = nx; y = ny;
        }
        place(x, y, ang);
        sfx('tick');
        await sleep(420);
        if (x === goal.x && y === goal.y) { drawProg(-1); running = false; return true; }
      }
      drawProg(-1);
      note = 'The program ended before the robot reached the battery.';
      running = false;
      return false;
    }
    return { label: 'RUN ▶', check: run, explain: () => note };
  };

  /* ================= Android back button + boot ================= */
  function setupBackButton() {
    const App = plugin('App');
    if (!App) return;
    App.addListener('backButton', () => {
      const ov = $('#overlay');
      if (ov.lastChild) { ov.lastChild.remove(); return; }
      if (P) { quitLesson(); return; }
      if (tab === 'story' && S.profile && campaign.back()) return;
      if (tab !== 'story') { if (tab === 'arena') arena.leave(); tab = 'story'; render(); return; }
      App.exitApp();
    });
  }

  render();
  setupBackButton();
  const intro = $('#brand-intro');
  const dismissIntro = () => intro.remove();
  intro.addEventListener('click', dismissIntro);
  setTimeout(dismissIntro, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 650 : 1900);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !P && !modalOpen() && S.profile && tab !== 'story' && tab !== 'arena') render();
  });
})();
