// Each challenge owns its board. Navigating away detaches it and cancels delayed wins.
const CHALLENGES = {
  relay({ h, game, report, win, button, paint, assist }) {
    // Directions clockwise from north. A tile conducts only through matching ports.
    const ports = [[1],[1,3],[2,3],[1,2],[1,3],[0,3],[0,1],[1,3],[3]];
    const angles = [0,1,3,1,1,2,2,0,0];
    const board = h('div', { class: 'relay-grid' });
    const cells = ports.map((ends,i) => h('button', {
      class: 'junction', 'aria-label': 'Rotate relay ' + (i + 1), disabled: ends.length === 1,
      onclick: () => { angles[i]++; draw(); }
    }, ends.map(d => h('i', { style: { transform: 'rotate(' + 90*d + 'deg)' } })),
    i === 0 ? 'TX' : i === 8 ? 'RX' : h('b')));
    function draw() {
      const connections = ports.map((ends,i) => ends.map(d => (d + angles[i]) % 4));
      const powered = new Set([0]);
      for (const i of powered) {
        for (const d of connections[i]) {
          if ((d === 1 && i % 3 === 2) || (d === 3 && i % 3 === 0)) continue;
          const n = i + [-3,1,3,-1][d];
          if (connections[n]?.includes((d+2)%4)) powered.add(n);
        }
      }
      cells.forEach((cell,i) => {
        cell.classList.toggle('live', powered.has(i));
        cell.style.transform = 'rotate(' + angles[i]*90 + 'deg)';
      });
      report(powered.has(8) ? 'Receiver online. Send the signal.' : 'Tap a tile to rotate it. Follow the lit path from TX to RX.');
      send.disabled = !powered.has(8);
      paint([powered.has(8) ? 2 : powered.size > 1 ? 1 : 0], powered.size + ' relays connected');
      assist(() => {
        const last = [...powered].pop();
        const next = [1,2,5,4,3,6,7,8].find(i => !powered.has(i));
        return next == null ? 'I can hear Leela! Transmit now.' :
          'My signal stops at row ' + (Math.floor(last/3)+1) + ', column ' + (last%3+1) + '. Check both ports toward row ' + (Math.floor(next/3)+1) + ', column ' + (next%3+1) + '.';
      });
    }
    const send = button('Transmit', win);
    board.append(...cells); game.append(board, send); draw();
  },

  broker({ h, game, report, win, controls, button, paint, assist }) {
    const subscriptions = ['pier/+/wave', 'pier/east/+', 'pier/west/wind'];
    const packets = ['pier/east/wave','pier/west/wind','pier/west/wave','pier/east/wind'];
    let index = 0;
    const receivers = subscriptions.map(topic => controls(topic, e => {
      const b = e.currentTarget;
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
      signal();
    }));
    function signal() {
      const mask = receivers.reduce((m,b,i) => b.getAttribute('aria-pressed') === 'true' ? m | (1<<i) : m,0);
      paint([mask],packets[index]);
    }
    assist(() => {
      const [,pier,reading] = packets[index].split('/');
      return 'I hear ' + reading + ' from the ' + pier + ' pier. Check the wave desk, then the east desk, then west wind. A + can take either word in its slot.';
    });
    function draw() {
      receivers.forEach(b => b.setAttribute('aria-pressed','false'));
      signal();
      game.replaceChildren(h('small', null, 'PACKET ' + (index+1) + ' / 4'),
        h('div', { class: 'telemetry' }, packets[index]), ...receivers, button('Deliver packet', deliver));
      report('Activate every matching subscription. Each + accepts exactly one part of a topic.');
    }
    function deliver() {
      const fields = packets[index].split('/');
      const ok = subscriptions.every((topic,i) => {
        const matches = topic.split('/').every((part,j) => part === '+' || part === fields[j]);
        return matches === (receivers[i].getAttribute('aria-pressed') === 'true');
      });
      if (!ok) return report('Compare each slash-separated part. One packet can have several destinations.');
      if (++index === packets.length) win(); else draw();
    }
    draw();
  },

  buffer({ h, game, win, report, controls, paint, assist }) {
    const online = [false,false,true,false,true,true,false,true];
    let tick = 0, sent = 0;
    const queue = [];
    assist(() => online[tick] ? 'I have a link. Send up to two samples now to leave space for the next turn.' :
      'The link is down. My glove has ' + (3-queue.length) + ' empty slots. Keep the oldest reading until we reconnect.');
    function step(upload) {
      if (upload && !online[tick]) return report('Link down. A failed send leaves the sample waiting. Store it locally.');
      if (upload) sent += queue.splice(0,2).length;
      tick++;
      if (tick === online.length && !queue.length) return win();
      if (tick === online.length || queue.length >= 3) {
        game.replaceChildren(h('strong', null, 'Queue stalled'), controls('Replay outage', () => {
          tick = sent = queue.length = 0; draw();
        }));
        return report('A transmission releases up to two slots. Send whenever the radio is online.');
      }
      draw();
    }
    function draw() {
      queue.push(tick + 1);
      paint([queue.length,Number(online[tick])], sent + ' sent  /  ' + queue.length + ' waiting');
      game.replaceChildren(h('small', null, sent + ' / 8 DELIVERED'),
        h('div', { class: 'radio-strip' }, online.map((up,i) => h('i', { class: i === tick ? 'now' : '' }, up ? '↑' : '×'))),
        h('strong', null, online[tick] ? 'Radio online ↑' : 'Radio offline ×'),
        h('div', { class: 'slot-row' }, [0,1,2].map(i => h('b', null, queue[i] || '–'))),
        controls('Store and wait', () => step(false)), controls('Send oldest two', () => step(true)));
      report('One new sample arrives each turn. Keep all eight using just three slots.');
    }
    draw();
  },

  rover({ h, game, win, report, controls, button, paint, assist }) {
    const map = ['S..##','##..#','...##','.##..','....G'];
    let x = 0, y = 0, d = 0, running = false;
    const program = [], board = h('div', { class: 'rover-grid' }), strip = h('div', { class: 'commands' });
    assist(() => {
      let col = 0, row = 0, heading = 0;
      for (const [i,cmd] of program.entries()) {
        if (cmd === '↑') {
          col += [1,0,-1,0][heading]; row += [0,1,0,-1][heading];
          if (!map[row]?.[col] || map[row][col] === '#') return 'My test run hit rubble or the edge at step ' + (i+1) + '. Turn before that drive command.';
        } else heading = (heading + (cmd === '↷' ? 1 : 3)) % 4;
        if (map[row][col] === 'G') return 'My test run reaches the crane. Run it on Pip.';
      }
      paint([col,row,heading],'Preview  /  ' + ['East','South','West','North'][heading]);
      return 'Pip would finish at (' + col + ', ' + row + '). I’ve marked its heading on my console.';
    });
    function draw(active = -1) {
      paint([x,y,d], 'Pip  /  ' + ['East','South','West','North'][d]);
      board.replaceChildren(...map.join('').split('').map((cell,i) =>
        h('span', { class: i === y*5+x ? 'bot' : cell === '#' ? 'rubble' : '' },
          i === y*5+x ? '►▼◄▲'[d] : cell === 'G' ? '⚑' : cell === '#' ? '▥' : '·')));
      strip.replaceChildren(...program.map((c,i) => h('b', { class: active === i ? 'now' : '' }, c)));
      if (!program.length) strip.textContent = 'Program empty';
    }
    async function execute() {
      if (running || !program.length) return;
      running = true;
      x = y = d = 0; draw();
      for (let i = 0; i < program.length; i++) {
        await new Promise(resolve => setTimeout(resolve,220));
        if (!game.isConnected) return;
        const cmd = program[i];
        if (cmd === '↑') {
          const nx = x + [1,0,-1,0][d], ny = y + [0,1,0,-1][d];
          if (!map[ny]?.[nx] || map[ny][nx] === '#') {
            report('Blocked at command ' + (i+1) + '. Undo and turn before the rubble.'); draw(i); running = false; return;
          }
          x = nx; y = ny;
        } else d = (d + (cmd === '↷' ? 1 : 3)) % 4;
        draw(i);
        if (map[y][x] === 'G') return win();
      }
      running = false; report('Short of the flag. Add commands and rerun from the start.');
    }
    game.append(board,strip,h('div', { class: 'actions' }, ['↶ Left','↑ Drive','↷ Right'].map(label => controls(label, () => {
      if (running) return;
      if (program.length >= 24) return report('Memory full. Undo a command or restart.');
      program.push(label[0]); draw();
    }))), controls('Undo', () => { if (!running) { program.pop(); draw(); } }),button('Run program', execute));
    draw(); report('Drive moves one square in the facing direction. Reach the flag in 24 commands.');
  },

  crane({ h, game, win, report, button, paint, assist }) {
    const plot = h('div', { class: 'crane-plot' });
    const arm = h('div', { class: 'arm' }), forearm = h('div', { class: 'arm' });
    const joints = [0,0];
    function end(a,b) {
      const rad = Math.PI / 180;
      return [50 + 22*Math.sin(a*rad) + 22*Math.sin((a+b)*rad),
        85 - 22*Math.cos(a*rad) - 22*Math.cos((a+b)*rad)];
    }
    const [gx,gy] = end(-15,90);
    assist(() => {
      const [x,y] = end(...joints);
      return 'The ring is ' + Math.abs(x-gx).toFixed(1) + ' units ' + (x > gx ? 'left' : 'right') + ' and ' +
        Math.abs(y-gy).toFixed(1) + ' units ' + (y > gy ? 'up' : 'down') + ' from my magnet. Bend the elbow to shorten the reach.';
    });
    arm.append(forearm);
    plot.append(h('span', { class: 'target', style: { left: gx+'%', top: gy+'%' } }, '⊕'), arm);
    const latch = button('Engage magnet', win);
    const knobs = ['Shoulder','Elbow'].map((title,i) => {
      const label = h('b');
      const input = h('input', { type: 'range', min: i ? 0 : -75, max: i ? 120 : 75, step: 15, value: 0 });
      function change() {
        joints[i] = Number(input.value); label.textContent = title + '  ' + input.value + '°';
        arm.style.transform = 'rotate(' + joints[0] + 'deg)';
        forearm.style.transform = 'rotate(' + joints[1] + 'deg)';
        const [x,y] = end(...joints);
        const gap = Math.hypot(gx-x,gy-y);
        paint(joints.slice(), 'Outer angle  ' + (joints[0]+joints[1]) + '°');
        latch.disabled = gap > 2;
        report(latch.disabled ? 'Move the white tip to ⊕. Gap ' + gap.toFixed(1) + ' units.' : 'Magnet aligned. Lift the beam!');
      }
      input.addEventListener('input',change); change();
      return h('label', { class: 'instrument' }, label,input);
    });
    game.append(plot,...knobs,latch);
  },

  control({ h, game, win, report, button, paint, assist }) {
    const plot = h('div', { class: 'response' });
    const gain = h('input', { type: 'range', min: 1, max: 19, step: 1, value: 16 });
    const label = h('b'), brake = button('Anchor rover', win);
    function simulate() {
      let position = 0, overshoot = false;
      const k = Number(gain.value)/10;
      label.textContent = 'Gain  ×' + k.toFixed(1);
      plot.replaceChildren();
      for (let i = 0; i < 6; i++) {
        position += k * (100-position);
        if (position > 100) overshoot = true;
        plot.append(h('i', { style: { height: position/2 + '%' } }, Math.round(position)));
      }
      brake.disabled = overshoot || position < 99;
      paint([100*k],'Step 1  /  ' + Math.round(100*k) + ' cm');
      assist(() => 'After step one, my error is ' + Math.round(100-100*k) + ' cm. ' + (overshoot ? 'Negative means we crossed the line. Reduce gain.' : 'The sixth step ends at ' + position.toFixed(2) + ' cm.'));
      report(overshoot ? 'Overshoot! Lower the gain. Each step adds gain × remaining distance.' :
        position < 99 ? 'Too slow. Increase the gain to reach 99 cm.' : 'Stable approach. Secure the cable.');
    }
    gain.addEventListener('input', simulate); simulate();
    game.append(h('b', null, 'Reach 99–100 cm in six steps. Never cross 100.'), plot,
      h('label', { class: 'instrument' }, label,gain),brake);
  },

  network({ h, game, win, report, button, paint, assist }) {
    const data = [[0,0],[1,0],[0,1],[1,1]];
    const trace = h('div', { class: 'traces' });
    const threshold = h('input', { type: 'range', min: 0, max: 3, step: 1, value: 1 });
    const label = h('b'), launch = button('Run on the live feed',win);
    function infer() {
      const limit = Number(threshold.value);
      label.textContent = 'Trigger at score ≥ ' + limit;
      let correct = 0;
      trace.replaceChildren(h('div', null, ['Heat / motion','Layer 1','Layer 2','Alert'].map(s => h('small',null,s))));
      data.forEach(([a,b]) => {
        const h1 = [Math.max(0,a+b),Math.max(0,a-b)];
        const score = Math.max(0,h1[0]-h1[1]);
        const alert = score >= limit;
        const match = alert === !!(a && b);
        if (match) correct++;
        trace.append(h('div', { class: match ? 'match' : 'miss' },
          [a+' / '+b,h1.join(', '),score,alert ? 'YES' : 'NO'].map(n => h('b',null,n))));
      });
      launch.disabled = correct !== data.length;
      paint([0,1,Number(limit<=1)],'Debris  /  ' + (limit<=1 ? 'False alert' : 'Quiet'));
      assist(() => limit <= 1 ? 'Moving debris scores one. My detector needs a threshold above one to ignore it.' :
        limit > 2 ? 'The ferry only scores two. A threshold of three loses it.' : 'Both inputs light up for the ferry. Check that only the last row triggers.');
      report(correct + ' of 4 correct. ' + (correct === 4 ? 'Only heat plus motion triggers the alarm.' : 'Red rows are errors. Keep only the last alert on.'));
    }
    threshold.addEventListener('input',infer); infer();
    game.append(trace,h('p', null, 'Layer 1 adds and subtracts the inputs. Layer 2 subtracts those two results. Each layer clips negative values to zero.'),
      h('label', { class: 'instrument' },label,threshold),launch);
  },

  tokens({ h, game, win, report, controls, button, paint, assist }) {
    const evidence = [
      ['07:40 · Old schedule — North',3,4], ['08:16 · Pilot — divert to East',4,-5],
      ['08:17 · East beacon sees ferry',3,-3], ['07:58 · North advert',2,2]
    ];
    const picked = new Set();
    const display = h('div', { class: 'telemetry' });
    const decode = button('Decode next token', () => {
      const [cost, north] = stats();
      if (cost > 7) return report('Context too long. Remove a report.');
      if (north > 0) return report('The model guessed North. Check the timestamps and remove stale evidence.');
      if (!picked.has(1) || !picked.has(2)) return report('East looks likely. Confirm it with both recent sources.');
      win();
    });
    function stats() {
      let cost = 0, score = 1;
      for (const i of picked) { cost += evidence[i][1]; score += evidence[i][2]; }
      return [cost,score];
    }
    function update() {
      const [cost,score] = stats();
      const north = Math.round(100/(1+Math.exp(-score/2)));
      display.textContent = 'North ' + north + '%   /   East ' + (100-north) + '%';
      paint([north],display.textContent);
      assist(() => cost > 7 ? 'I’m over budget by ' + (cost-7) + ' units. Remove the oldest report.' :
        'I have ' + (7-cost) + ' units left. Match the pilot’s diversion with the beacon at the same pier.');
      report(cost + '/7 context units. This toy predictor uses fixed evidence weights. Include two current reports.');
    }
    game.append(h('b', null, '“The ferry will land at …”'),display,...evidence.map(([text,cost],i) =>
      controls(text + '  ·  ' + cost, e => {
        if (picked.has(i)) picked.delete(i); else picked.add(i);
        e.currentTarget.setAttribute('aria-pressed',String(picked.has(i))); update();
      })),decode);
    update();
  },

  denoise({ h, game, win, report, controls, button, paint, assist }) {
    // A small guided pixel model. Each pass replaces a different subset of noisy pixels.
    const east = ['0001000','0000100','0000010','1111111','0000010','0000100','0001000'].join('');
    const north = ['0001000','0011100','0101010','1001001','0001000','0001000','0001000'].join('');
    const pixels = Array.from({length:49}, () => Math.random() > .5 ? '1' : '0');
    const canvas = h('div', { class: 'pixels' });
    let pass = 0, guide = null;
    function compare() {
      const errors = pixels.filter((bit,i) => bit !== east[i]).length;
      paint(pixels.map(Number), errors + ' pixels differ');
      return errors ? 'I compared our reconstruction with the east guide. The first difference is in row ' +
        (Math.floor(pixels.findIndex((bit,i) => bit !== east[i])/7)+1) + '.' : 'The projection matches my east guide.';
    }
    assist(compare);
    function draw() {
      paint(pixels.map(Number),'Refinement  ' + pass + ' / 3');
      canvas.replaceChildren(...pixels.map(bit => h('i', { class: bit === '1' ? 'lit' : '' })));
      report('Pass ' + pass + '/3. The live report says East. Choose a guide and refine the image three times.');
    }
    const guides = [controls('North ↑', () => choose(north)), controls('East →', () => choose(east))];
    function choose(value) {
      guide = value;
      guides.forEach((b,i) => b.setAttribute('aria-pressed',String(i === (value === north ? 0 : 1))));
    }
    game.append(canvas,h('div', { class: 'actions' }, guides), button('Refine image', () => {
      if (!guide) return report('Select a direction to condition this pass.');
      for (let i = pass; i < 49; i+=3) pixels[i] = guide[i];
      pass++; draw();
      if (pass === 3) {
        pass = 0;
        if (pixels.join('') === east) {
          // A plausible reconstruction can contain false details. Audit it against the reference.
          const extras = [8, 12, 36, 40].sort(() => Math.random() - .5).slice(0,2);
          for (const i of extras) pixels[i] = '1';
          compare();
          const edits = pixels.map((bit,i) => {
            const cell = h('button', { class: bit === '1' ? 'lit' : '', 'aria-pressed': String(bit === '1'),
              'aria-label': 'Pixel ' + (Math.floor(i/7)+1) + ', ' + (i%7+1), onclick: () => {
                pixels[i] = pixels[i] === '1' ? '0' : '1';
                cell.classList.toggle('lit',pixels[i] === '1');
                cell.setAttribute('aria-pressed',String(pixels[i] === '1'));
                compare();
              } });
            return cell;
          });
          canvas.replaceChildren(...edits);
          game.replaceChildren(h('b',null,'Inspect the generated marker'),canvas,button('Verify and send →', () => {
            if (pixels.join('') === east) return win();
            report('Compare against the east arrow. Keep the middle line and both diagonal edges. Remove isolated dots.');
          }));
          report('The generator added two false lights. Tap the stray pixels to restore a clean east arrow.');
        } else report('This image disagrees with the beacon. Try three passes guided east.');
      }
    }),h('small',null,'Simplified denoising demo using preset guides. Real diffusion models learn how to remove noise.'));
    draw();
  }
};
