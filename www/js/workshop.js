// Between guided examples and the rescue, instrument readings come from the learner's own input.
function workshop(id, h, scene, proceed, previous) {
  const tools = h('div',{class:'sandbox'});
  const status = h('div',{class:'experiment-result',role:'status'});
  function display(data, label, meaning) {
    scene.paint(data,label);
    status.replaceChildren(h('b',null,label),h('p',null,meaning));
  }
  function dial(name, min, max, start, change) {
    const title = h('span');
    const input = h('input',{type:'range',min,max,value:start});
    function move() {
      title.textContent = name + '  ' + input.value;
      change(Number(input.value));
    }
    input.addEventListener('input',move);
    tools.append(h('label',null,title,input));
    move();
  }
  function keys(actions) {
    tools.append(h('div',{class:'actions'},Object.entries(actions).map(([label,onclick]) =>
      h('button',{class:'operate',onclick},label))));
  }
  const experiments = {
    relay() {
      dial('Seconds after the call',0,24,0,t => {
        const depth = Math.round(41-23*Math.cos(t*Math.PI/4));
        display([0,depth],depth + ' cm  /  ' + t + ' s', 'The wave repeats every eight seconds. Compare 0, 8 and 16. Sampling only at those times would make moving water look still. Try every two seconds instead.');
      });
      return ['Replay the tide','Leela hears a wave hit the hull every eight seconds. Slide through my recording. How can our sensor miss an entire wave?'];
    },
    broker() {
      let east = true, wave = true;
      function route() {
        const subscribers = [wave,east,!east && !wave];
        const desks = ['waves','east','west wind'].filter((_,i) => subscribers[i]);
        const mask = subscribers.reduce((m,yes,i) => yes ? m | (1<<i) : m,0);
        display([mask],'pier/' + (east ? 'east' : 'west') + '/' + (wave ? 'wave' : 'wind'),
          'Listening desks: ' + desks.join(' and ') + '. The broker checks each subscription independently.');
      }
      keys({'Swap pier':()=>{ east = !east; route(); },'Swap sensor':()=>{ wave = !wave; route(); }});
      route();
      return ['Run the exchange','I’ve put the wave desk at the top, east in the middle and west wind below. Change the source and watch the broker route the same message to one or more desks.'];
    },
    buffer() {
      let queue = 0, lost = 0;
      function update(send) {
        if (send) queue = Math.max(0,queue-2);
        else if (queue < 3) queue++;
        else lost++;
        display([queue,Number(send)],queue + ' stored  /  ' + lost + ' lost',lost ?
          'An arrival found every slot occupied. A later send makes room but cannot recover that sample.' :
          'Send releases the two oldest slots. Try four arrivals without sending to see what happens when memory fills.');
      }
      keys({'Receive':()=>update(false),'Send':()=>update(true),'Reset':()=>{ queue=0; lost=0; update(true); }});
      update(false);
      return ['Stress-test the radio','I’ve backed up the log. Fill the glove’s three slots, deliberately overflow them, then clear space. These practice readings are expendable.'];
    },
    rover() {
      let x=1,y=2,d=0;
      function move(turn) {
        d=(d+turn+4)%4;
        const nx=x+(turn ? 0 : [1,0,-1,0][d]), ny=y+(turn ? 0 : [0,1,0,-1][d]);
        const blocked=nx<0 || ny<0 || nx>4 || ny>4;
        if (!blocked) { x=nx; y=ny; }
        display([x,y,d],'(' + x + ', ' + y + ')  /  ' + ['East','South','West','North'][d],
          blocked ? 'Pip stops at the edge. Turn first.' : 'This practice deck is empty. Trace a square. Four right turns bring Pip back to its original heading.');
      }
      keys({'↶ Left':()=>move(-1),'Drive':()=>move(0),'↷ Right':()=>move(1)});
      move(0);
      return ['Drive Pip by hand','Before we commit a whole program, try one command at a time. A column increases to the right and a row increases downwards.'];
    },
    crane() {
      let a=0,b=0;
      function update() {
        const radians = Math.PI/180;
        const x = 22*(Math.sin(a*radians)+Math.sin((a+b)*radians));
        const y = 22*(Math.cos(a*radians)+Math.cos((a+b)*radians));
        display([a,b],'x ' + x.toFixed(1) + '  /  height ' + y.toFixed(1),
          'Each link is 22 units long. The outer link points at ' + (a+b) + '°. Angle changes affect both horizontal reach and height.');
      }
      dial('Shoulder (°)',-45,45,0,v=>{ a=v; update(); });
      dial('Elbow (°)',0,90,0,v=>{ b=v; update(); });
      return ['Borrow my exosuit','Move both joints freely. I use the tip coordinates to predict the reach before lifting anything. This calculation is forward kinematics.'];
    },
    control() {
      let position=0, gain=.5;
      function measure() {
        const correction=(100-position)*gain;
        display([position],position.toFixed(1) + ' cm  /  gain ' + gain.toFixed(1),
          'Next move: ' + correction.toFixed(1) + ' cm. Negative values reverse Pip. Compare a gain of 0.5 with 1.6 over several steps.');
      }
      dial('Gain in tenths',1,19,5,v=>{gain=v/10;measure();});
      keys({'Step motor':()=>{position+=(100-position)*gain;measure();},'Reset position':()=>{position=0;measure();}});
      return ['Take one feedback step','I’ll turn off automatic control. Set the gain, then order each move. Can you make Pip oscillate around the green line?'];
    },
    network() {
      let w=0, rounds=0;
      const sigmoid = score => 1/(1+Math.exp(-score));
      // One logistic neuron trained by gradient descent on two labelled examples.
      function evaluate() {
        const boat=sigmoid(2*w-3), debris=sigmoid(w-3);
        display([1,1,Number(boat>=.5)],'Boat ' + Math.round(100*boat) + '%  /  Debris ' + Math.round(100*debris) + '%',
          'Update ' + rounds + ' · weight ' + w.toFixed(2) + '. Both examples share a weight. Training raises the ferry score but also raises the debris score. Compare them at the 50% cutoff.');
      }
      keys({'Train once':()=>{
        const gradient = (2*(sigmoid(2*w-3)-1)+sigmoid(w-3))/2;
        w -= .8*gradient; rounds++; evaluate();
      },'Reset weight':()=>{w=0; rounds=0; evaluate();}});
      evaluate();
      return ['Train a real neuron','Let’s train one output neuron on two examples. Ferry has score 2 and label 1. Debris has score 1 and label 0. Each update adjusts one weight to reduce prediction error. The indicator shows the ferry decision.'];
    },
    tokens() {
      dial('Temperature in tenths',1,30,10,v => {
        const north = 100/(1+Math.exp(1.5/(v/10)));
        display([north],'North ' + north.toFixed(1) + '%  /  East ' + (100-north).toFixed(1) + '%',
          'Temperature ' + (v/10).toFixed(1) + '. Lower values concentrate probability on the favourite. Higher values spread it out. Neither changes the facts in the radio log.');
      });
      return ['Change the decoder','East has a higher score than North. Temperature changes how the scores become sampling probabilities. Watch the blue North and violet East bars as you turn the dial.'];
    },
    denoise() {
      let seed=17, strength=50;
      function refine() {
        let state=seed;
        function random() { state = (state*16807)%2147483647; return state/2147483647; }
        const bits=Array.from({length:49},(_,i)=>{
          const x=i%7, y=Math.floor(i/7), noise=random()>.5;
          return Number(random()*100 < strength ? y===3 || x===6-Math.abs(3-y) : noise);
        });
        display(bits,'Seed ' + seed + '  /  ' + strength + '% guided',
          'With a fixed seed, moving the dial back repeats the pattern. At 100% our template replaces every pixel. Actual diffusion uses a learned denoiser.');
      }
      dial('Guide strength (%)',0,100,50,v=>{strength=v; refine();});
      keys({'New seed':()=>{seed++;refine();},'Use seed 17':()=>{seed=17;refine();}});
      return ['Explore the latent noise','Compare two images with the same instructions and different random starting patterns. Keep changing the seed until you see why I ask Meera to verify my work.'];
    }
  };
  const [title,intro] = experiments[id]();
  return [h('small',null,'Open practice · unlimited attempts'), h('h2',null,title), h('p',null,intro),
    tools,status,h('button',{class:'comic-button',onclick:proceed},'Start the rescue →'),
    h('button',{class:'story-back',onclick:previous},'‹ Return to the lesson')];
}
