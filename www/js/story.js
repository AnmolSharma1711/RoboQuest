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

function createCampaign(h, state, award, save) {
  const view = () => document.querySelector('#view');
  let hero = null, stage = null;
  let director;
  const complete = id => !!state().story[id];
  const count = member => member.stages.filter(([id]) => complete(id)).length;
  const readyForFinale = () => SQUAD.every(m => count(m) === m.stages.length);
  const portrait = member => h('div', { class: 'scene scene-' + member.id, 'aria-hidden': 'true' });
  const tone = member => ({ '--tone': member.color });
  const backButton = (title, onclick) => h('button', { class: 'story-back', onclick }, '‹  ' + title);
  const button = (label, onclick) => h('button', { class: 'comic-button', onclick }, label);
  function mount(...content) {
    view().replaceChildren(h('div', { class: 'campaign', style: hero ? tone(hero) : {} }, content));
    view().scrollTop = 0;
  }
  function closeScene() {
    director?.destroy();
    director = null;
  }
  function home() { closeScene(); hero = null; stage = null; }
  function show() {
    home();
    const done = !!state().storyEnding;
    mount(storyCover(h),
      h('div', { class: 'chapter-meta' }, h('b', null, done ? 'CITY RESTORED' : 'THE BLACKOUT'),
        h('span', null, SQUAD.reduce((n,m) => n + count(m), 0) + '/9  ·  ' + state().xp + ' XP')),
      done ? h('p', { class: 'epilogue' }, 'Pulse transmits the marker. Prism verifies the approach. Rivet pulls the ferry to safety. As the city lights return, two sisters meet on the pier.') :
        h('p', null, 'A ferry is stranded in the storm. Restore the signal, clear the bridge and find the real landing site.'),
      readyForFinale() ? button(done ? 'Replay the rescue' : 'Bring the ferry home →', finale) : null,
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
    closeScene();
    stage = null;
    mount(backButton('All heroes', show), portrait(hero),
      h('small', null, hero.name + ' / ' + hero.role), h('h2', null, hero.title),
      h('p', { class: 'speech' }, hero.intro),
      ...hero.stages.map(([id, title, topic], index) => {
        const locked = index > 0 && !complete(hero.stages[index - 1][0]);
        return h('button', { class: 'episode', disabled: locked, onclick: () => play(index) },
          h('b', null, complete(id) ? '✓' : '0' + (index + 1)),
          h('span', null, h('strong', null, title), h('small', null, topic),
            h('small', { class:'level-note' }, ['Foundations','Applied','Advanced'][index] + ' · ' + EPISODES[id].beats.length + ' guided scenes')),
          locked ? 'Locked' : '→');
      }));
  }
  function play(index) {
    closeScene();
    stage = index;
    const [id, title, topic, brief, lesson] = hero.stages[index];
    const episode = EPISODES[id];
    const screen = h('div', { class: 'theatre', 'aria-label': hero.name + ' at ' + episode.place });
    const page = h('div', { class:'episode-page' });
    const location = h('small',null,episode.place);
    mount(h('div', { class: 'story-tools' }, backButton(hero.name, chapter),
      location),screen,page);
    const scene = director = Rescue.mount(screen, hero.id, id);
    const name = hero.name;
    const speech = (speaker, words) => h('div', { class:'transcript' },
      h('b',null,speaker),h('p',null,words));
    const studied = () => state().studied[id] || 0;
    const revisit = complete(id) || studied() >= episode.beats.length;
    const intro = () => {
      scene.paint([],episode.place,0);
      page.replaceChildren(h('small',null,topic),h('h2',null,title),
        speech(episode.partner + '  /  Incoming',episode.radio),speech(name,brief),
        button(revisit ? 'Revisit the story' : studied() ? 'Continue learning →' : 'Join ' + name + ' →',
          () => teach(revisit ? 0 : studied())),
        revisit ? button('Play the mission',field) : '');
    };
    function teach(n) {
      const [concept,words,...examples] = episode.beats[n];
      const output = h('div', { class:'experiment-result', role:'status' });
      const last = n === episode.beats.length-1;
      const next = button(last ? 'Take the controls →' : 'Continue the story →', () => {
        state().studied[id] = Math.max(studied(),n+1);
        save();
        if (last) {
          page.replaceChildren(...workshop(id,h,scene,field,()=>teach(n)));
          view().scrollTop = 0;
        } else teach(n+1);
      });
      next.disabled = !revisit && studied() <= n;
      scene.paint([],concept,0);
      const choices = examples.map(([label,values,reading,explanation]) => h('button', {
        class:'experiment', onclick: () => {
          choices.forEach((el,i) => el.setAttribute('aria-pressed',String(examples[i][0] === label)));
          let data = values;
          if (id === 'denoise') {
            data = Array.from({length:49},(_,i) => {
              const x = i%7, y = Math.floor(i/7);
              const noise = Number(((i*17+7)%23) < 11);
              if (values[0] === 0 || (values[0] === 1 && i%2)) return noise;
              return Number(values[0] === 2 ? x===3 || y===Math.abs(x-3) : y===3 || x===6-Math.abs(y-3));
            });
          }
          scene.paint(data,reading);
          output.replaceChildren(h('b',null,reading),h('p',null,explanation));
          next.disabled = false;
        }
      },label));
      page.replaceChildren(h('small',null,topic + '   /   ' + (n+1) + ' of ' + episode.beats.length),
        h('h2',null,concept),speech(name,words),h('div',{class:'experiments'},choices),
        output,next,backButton(n ? 'Previous scene' : 'Radio call',()=>n ? teach(n-1) : intro()));
      view().scrollTop = 0;
    }
    function field() {
      const panel = h('div', { class: 'lab' });
      const review = h('details',{class:'review'},h('summary',null,'Field notes'),
        episode.beats.map(([heading,words,...examples]) =>
          h('section',null,h('b',null,heading),h('p',null,words),examples.map(e => h('p',null,e[3])))));
      page.replaceChildren(h('div',{class:'story-tools'},h('h2',null,title),
        h('button',{onclick:field},'↻ Restart')),review,panel);
      view().scrollTop = 0;
      runField(panel);
    }
    function runField(panel) {
      const feedback = h('div', { class: 'readout', role: 'status' });
      const game = h('div', { class: 'game' });
      const skill = h('button', { class: 'hero-power' }, name + '  /  ' + episode.skill);
      screen.querySelector('button')?.remove();
      screen.append(h('button', { 'aria-label': name + ' · ' + episode.skill, onclick: () => skill.click() }));
      panel.append(skill,feedback,game);
      let current = [];
      const paint = (values,label) => {
        current = values;
        scene.paint(values,label);
      };
      const assist = explain => {
        skill.onclick = () => {
          feedback.textContent = name + ' — ' + explain();
        };
      };
      function win() {
        if (!game.isConnected) return;
        const first = !complete(id);
        award(id);
        const more = index + 1 < hero.stages.length;
        screen.querySelector('button')?.remove();
        scene.paint(current,'Mission clear',2);
        page.replaceChildren(h('small', null, first ? 'MISSION CLEAR   +35 XP' : 'REPLAY COMPLETE'),
          h('h2', null, title), speech(name,episode.outcome),h('p', { class: 'lesson-takeaway' }, lesson),
          more ? button('Next mission →',() => play(index + 1)) :
            readyForFinale() ? button('Bring the ferry home →',finale) : button('Regroup with the team →',show),
          backButton('Chapter', chapter));
        view().scrollTop = 0;
      }
      const controls = (label, onclick) => h('button', { class: 'operate', onclick }, label);
      const report = message => { feedback.textContent = message; };
      CHALLENGES[id]({ h, game, report, win, controls, button, paint, assist });
    }
    intro();
  }
  function finale() {
    home();
    stage = 'finale';
    const screen = h('div',{class:'theatre'});
    const panel = h('div',{class:'episode-page'});
    mount(backButton('All heroes',show),screen,h('h2',null,'One last crossing'),panel);
    const scene = director = Rescue.mount(screen,'pulse','finale');
    let pilot = 0, distance = 100, signal = false, verified = false;
    const comms = h('p',{role:'status'});
    const squad = SQUAD.map((member,i) => h('button',{class:'operate',onclick:()=>{
      pilot = i; draw();
    }},member.name));
    function draw() {
      const member = SQUAD[pilot];
      panel.style.setProperty('--tone',member.color);
      squad.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===pilot)));
      const commands = h('div',{class:'actions'});
      const status = signal ? verified ? 'Cable attached' : 'Two echoes' : 'No radio';
      scene.paint([pilot,distance,Number(signal),Number(verified)],status + '  /  ' + distance + ' m',0);
      panel.replaceChildren(h('small',null,'06:34  /  East pier · Switch heroes'),h('div',{class:'actions'},squad),comms,commands);
      function act(label,fn) {
        commands.append(h('button',{class:'operate',onclick:()=>{
          const text = fn();
          if (distance <= 2) {
            state().storyEnding = true;
            save();
            scene.paint([1,0,1,1],'Docked  /  All aboard safe',2);
            panel.replaceChildren(h('p',{class:'speech'},'Leela steps onto the pier with the first buoy the sisters built. “I saved you a seat for the trip home.” Pip flashes twice. Meera closes the false sighting.'),
              button('Return to the harbour',show));
            return;
          }
          draw();
          scene.paint([pilot,distance,Number(signal),Number(verified)],distance + ' m to shore',1);
          comms.textContent = text;
        }},label));
      }
      if (pilot===0) {
        comms.textContent = 'Pulse — Leela is calling on ferry/east/position. Subscribe to the location feed so Prism can compare both echoes.';
        act('ferry/+/position',()=>{ signal = true; return 'Pulse — Two returns, one at 06:11 and one at 06:34. Prism, can you verify which one is live?'; });
        act('ferry/+/wave',()=> 'Pulse — That gives us wave height. We need the position topic.');
      } else if (pilot===2) {
        comms.textContent = signal ? 'Prism — The model favours North from 06:11. The pilot and the 06:34 beacon both report East. Which sources should guide the winch?' : 'Prism — I need a fresh packet. Switch to Pulse to recover the feed.';
        if (signal) {
          act('Old prediction',()=> 'Prism — That echo is 23 minutes old. Check the live reports.');
          act('Pilot + beacon',()=>{ verified = true; return 'Prism — East confirmed. Rivet has a cable on the ferry. Bring it in slowly.'; });
        }
      } else {
        comms.textContent = verified ? 'Rivet — Each pull covers gain × remaining gap. Stay under 60 m per pull. Dock within 2 m.' :
          'Rivet — Wait for Pulse to restore the feed and Prism to verify the location.';
        if (verified) for (const gain of [.5,.9]) act('Pull ×' + gain,()=>{
          const move = distance * gain;
          if (move > 60) return 'Rivet — Safety brake engaged. That pull exceeds 60 m. Lower the gain.';
          distance = Math.round((distance-move)*10)/10;
          return 'Rivet — ' + distance + ' m left. Recalculate the pull from this new distance.';
        });
      }
    }
    draw();
  }
  function back() {
    if (stage === 'finale') { show(); return true; }
    if (!hero) return false;
    if (stage === null) show(); else chapter();
    return true;
  }
  return { show, home, back };
}
