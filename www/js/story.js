const SQUAD = [
  {
    id: 'pulse', name: 'Pulse', role: 'IoT', color: '#50f2da', title: 'The silent coast',
    intro: 'I built the harbour sensors with my sister. Her ferry is still out there, and every buoy just went silent.',
    stages: [
      ['relay', 'The broken link', 'Signal routing', 'Lightning twisted the relay switches. Give the buoy a continuous path to my receiver.',
        'Each relay needs a connection on both ends. The ferry is transmitting again.'],
      ['broker', 'Crossed wires', 'MQTT topics', 'The broker is online, but the control room is drowning in messages. Send each update only to matching subscribers.',
        'A broker compares topics with subscriptions. The + wildcard covers one level. We found the ferry.'],
      ['buffer', 'Dead air', 'Offline buffering', 'The radio drops every few seconds. Hold the readings during outages and flush the queue when the link returns.',
        'A buffer keeps samples in order until transmission is possible. I sent the last good coordinates to the team.']
    ]
  },
  {
    id: 'rivet', name: 'Rivet', role: 'Robotics', color: '#ffbd49', title: 'The last crossing',
    intro: 'My maintenance rover is trapped on the old skybridge. It knows this bridge better than I do. Let’s get it moving.',
    stages: [
      ['rover', 'Rubble run', 'Robot navigation', 'The rover can’t see past the dust. Program a route through the wreckage to the crane.',
        'A turn changes heading without moving the rover. The crane controls are within reach.'],
      ['crane', 'Heavy lifting', 'Joint angles', 'A beam is blocking the bridge. Line up the two joints so the magnet can reach the lifting eye.',
        'The elbow rotates relative to the shoulder. Both angles determine where the magnet lands. The beam is clear.'],
      ['control', 'Hold the line', 'Feedback control', 'My rover keeps racing past the stop line. Adjust how strongly it corrects its position.',
        'With proportional control the correction shrinks as the error shrinks. The rover has anchored a rescue cable.']
    ]
  },
  {
    id: 'prism', name: 'Prism', role: 'AI / ML', color: '#d7a4ff', title: 'The ghost signal',
    intro: 'My city model shows two harbours. One is a reflection in the storm. We need evidence before we send the rescue crew.',
    stages: [
      ['network', 'Through the noise', 'Deep learning', 'The scanner must flag boats with both heat and motion. Trace the signals through two hidden layers and tune the final decision.',
        'Each layer transforms the last one. A network usually learns its weights from examples. Here you calibrated its output by hand.'],
      ['tokens', 'A missing name', 'LLMs · Next-token prediction', 'A language model predicts one piece of text at a time. Fit the freshest reports in its context window to predict the missing pier.',
        'Context changes the probability of the next token. Even a confident prediction needs checking against the original report.'],
      ['denoise', 'Storm print', 'Generative AI', 'Recover the harbour marker from a noisy scan. Guide a miniature image generator with the verified signal shape.',
        'Generation can fill gaps with plausible details. The marker is a reconstruction. I checked it against the live signal before calling the team.']
    ]
  }
];

function storyCover(h) {
  return h('div', { class: 'story-cover' },
    h('img', { src: 'assets/story/team.png', alt: 'Rivet, Pulse and Prism protecting the harbour' }),
    h('h1', null, 'Robo', h('em', null, 'Quest')));
}

function createCampaign(h, state, award) {
  const view = () => document.querySelector('#view');
  let hero = null, stage = null;
  const complete = id => !!state().story[id];
  const count = member => member.stages.filter(([id]) => complete(id)).length;
  const rescued = () => SQUAD.every(m => count(m) === m.stages.length);
  const portrait = member => h('div', { class: 'scene scene-' + member.id, 'aria-hidden': 'true' });
  const tone = member => ({ '--tone': member.color });
  const backButton = (title, onclick) => h('button', { class: 'story-back', onclick }, '‹  ' + title);
  const button = (label, onclick) => h('button', { class: 'comic-button', onclick }, label);
  function mount(...content) {
    view().replaceChildren(h('div', { class: 'campaign', style: hero ? tone(hero) : {} }, content));
    view().scrollTop = 0;
  }
  function home() { hero = null; stage = null; }
  function show() {
    home();
    const done = rescued();
    mount(storyCover(h),
      h('div', { class: 'chapter-meta' }, h('b', null, done ? 'CITY RESTORED' : 'THE BLACKOUT'),
        h('span', null, SQUAD.reduce((n,m) => n + count(m), 0) + '/9  ·  ' + state().xp + ' XP')),
      done ? h('p', { class: 'epilogue' }, 'Pulse transmits the marker. Prism verifies the approach. Rivet pulls the ferry to safety. As the city lights return, two sisters meet on the pier.') :
        h('p', null, 'A ferry is stranded in the storm. Restore the signal, clear the bridge and find the real landing site.'),
      h('h2', null, done ? 'Replay a chapter' : 'Choose your hero'),
      ...SQUAD.map(member => h('button', { class: 'hero-card', style: tone(member), onclick: () => {
        hero = member; chapter();
      } }, portrait(member), h('span', { class: 'hero-info' },
        h('small', null, member.role), h('strong', null, member.name),
        h('span', null, member.title), h('span', { class: 'story-progress' },
          member.stages.map(([id]) => h('i', { class: complete(id) ? 'filled' : '' })),
          count(member) + '/3')), h('b', { class: 'chevron' }, '›'))));
  }
  function chapter() {
    stage = null;
    mount(backButton('All heroes', show), portrait(hero),
      h('small', null, hero.name + ' / ' + hero.role), h('h2', null, hero.title),
      h('p', { class: 'speech' }, hero.intro),
      ...hero.stages.map(([id, title, topic], index) => {
        const locked = index > 0 && !complete(hero.stages[index - 1][0]);
        return h('button', { class: 'episode', disabled: locked, onclick: () => play(index) },
          h('b', null, complete(id) ? '✓' : '0' + (index + 1)),
          h('span', null, h('strong', null, title), h('small', null, topic)), locked ? 'Locked' : '→');
      }));
  }
  function play(index) {
    stage = index;
    const [id, title, topic, brief, lesson] = hero.stages[index];
    const panel = h('div', { class: 'lab' });
    mount(h('div', { class: 'story-tools' }, backButton(hero.name, chapter),
      h('button', { onclick: () => play(index) }, '↻ Restart')),
      portrait(hero), h('small', null, topic), h('h2', null, title), h('p', null, brief), panel);
    const feedback = h('div', { class: 'readout', role: 'status' });
    const game = h('div', { class: 'game' });
    panel.append(game, feedback);
    function win() {
      if (!game.isConnected) return;
      const first = !complete(id);
      award(id);
      const more = index + 1 < hero.stages.length;
      mount(portrait(hero), h('small', null, first ? 'MISSION CLEAR   +35 XP' : 'REPLAY COMPLETE'),
        h('h2', null, title), h('p', { class: 'speech' }, lesson),
        button(more ? 'Next mission →' : rescued() ? 'See the ending →' : 'Regroup with the team →', more ? () => play(index + 1) : show),
        backButton('Chapter', chapter));
    }
    const controls = (label, onclick) => h('button', { class: 'operate', onclick }, label);
    const report = message => { feedback.textContent = message; };
    CHALLENGES[id]({ h, game, report, win, controls, button });
  }
  function back() {
    if (!hero) return false;
    if (stage === null) show(); else chapter();
    return true;
  }
  return { show, home, back };
}
