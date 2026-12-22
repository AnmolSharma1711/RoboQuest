// Each beat is a small experiment. The hero explains the outcome of the player's action.
const EPISODES = {
  relay: {
    place: 'Beacon 04 · 06:10', partner: 'Leela',
    radio: 'Didi, can you hear me? The ferry has lost its instruments. I can still see our old buoy.',
    beats: [
      ['From water to data', 'Leela and I built that buoy in school. A sensor turns something physical into data. Ours measures water height in centimetres. Take two samples with my wrist scanner.',
        ['Sample the trough', [0,18], 'Water height  ·  18 cm', 'The buoy sits low between waves. One reading tells us the height at one instant.'],
        ['Sample the crest', [0,64], 'Water height  ·  64 cm', 'Now it reads 64 cm. The water rose 46 cm between samples. A sequence tells us more than one number.']],
      ['A packet needs a path', 'The buoy packages its identity, time and reading into a message. TX is its transmitter. RX is my receiver. Watch how far our message gets.',
        ['Send from the buoy', [1], '04  /  06:10  /  64 cm', 'My repeater hears it, but the pier gets silence. The reading is fine. The fault is farther along the route.'],
        ['Bridge the last hop', [2], 'Pier received  ·  64 cm', 'A relay passes the message on. The temporary bridge works because each output meets the next input. Now repair the permanent path.']]
    ],
    outcome: 'A voice breaks through. “You kept the buoy!” Leela laughs. Her signal is mixed with every weather station on the coast. I need a way to hear just her channel.',
    skill: 'Trace the break'
  },
  broker: {
    place: 'Harbour exchange · 06:18', partner: 'Leela',
    radio: 'The cabin radio is reading out wind reports from the west pier. We need waves at the east pier!',
    beats: [
      ['Who hears a message?', 'Think of MQTT as a post office for devices. My buoy publishes a message under a topic. A broker forwards it to whoever subscribed. Try both channels.',
        ['Publish east waves', [3], 'pier/east/wave', 'The wave desk and the east pier both need this reading. The broker makes a copy for each matching subscription.'],
        ['Publish west wind', [4], 'pier/west/wind', 'Only the west wind desk listens to this topic. The buoy can publish without knowing which desks exist.']],
      ['One wildcard, one level', 'Slashes separate the levels of a topic. At the wave desk I use pier/+/wave. The + stands for exactly one level. Try changing what the buoy sends.',
        ['Send west waves', [1], 'pier/west/wave', 'West fits into the + slot just as east does. The wave desk still hears it.'],
        ['Send east wind', [2], 'pier/east/wind', 'The east desk uses pier/east/+, so it gets the message. The wave desk misses it because the last word changed.']]
    ],
    outcome: 'Leela sends a private family signal through the wave channel. Two short peaks and a long one. I know it’s her. Then lightning takes the link down again.',
    skill: 'Scan subscriptions'
  },
  buffer: {
    place: 'The seawall · 06:27', partner: 'Leela',
    radio: 'We’re losing the link every few seconds. Can you save the readings until the storm passes?',
    beats: [
      ['Time keeps moving', 'The radio can fail while the sensor keeps working. A buffer is temporary memory. My glove holds three samples. The oldest leaves first, just like a queue at the ferry.',
        ['Record two samples', [2,0], 'A  B  —    /    Offline', 'A arrived first. B waits behind it. The empty slot can hold one more reading.'],
        ['Wait one more turn', [3,0], 'A  B  C    /    Full', 'A fourth reading would overflow this buffer. A bigger queue buys time, but it cannot fix a permanently slow link.']],
      ['Recover without duplicates', 'When the link returns I send the two oldest readings together. A receipt tells me they arrived. Try losing that receipt.',
        ['Lose the receipt', [3,1], 'Sent A + B  /  No receipt', 'I keep both samples for retry. The pier may already have them. Sequence numbers let it recognize a duplicate.'],
        ['Receive the receipt', [1,1], 'A + B confirmed  /  C waits', 'Now I can free two slots. In the rescue, each successful send includes a receipt and each turn brings one new sample.']]
    ],
    outcome: 'All eight readings reach shore in order. “Your turn to bring me home,” Leela says. The buoy we made as kids is guiding a real rescue.',
    skill: 'Forecast storage'
  },
  rover: {
    place: 'Old skybridge · 06:11', partner: 'Pip',
    radio: 'Camera offline. Wheels responsive. Last operator command still in memory. Should I repeat it?',
    beats: [
      ['Meet Pip', 'I gave my maintenance rover a name after it followed me home. Pip has sensors to observe, a controller to decide and motors to act. Its camera is down. Try the wheel motors.',
        ['Drive both wheels', [1,0,0], 'Position (1, 0)  /  East', 'Both wheels moved equally. One drive command moves one square in the direction Pip faces.'],
        ['Pivot right', [0,0,1], 'Position (0, 0)  /  South', 'Opposite wheel motion lets Pip turn in place. From the starting square, a right turn changes direction but leaves position alone.']],
      ['Order changes the destination', 'A program is an ordered list of instructions. Start facing east from the same square each time. Try swapping these two commands.',
        ['Drive → right', [1,0,1], '(1, 0)  /  South', 'Pip drives east, then faces south. The second command changes only its heading.'],
        ['Right → drive', [0,1,1], '(0, 1)  /  South', 'Same final heading, different square. I once sent Pip into a toolbox that way. Trace the turns before you run the whole route.']]
    ],
    outcome: 'Pip reaches the crane and flashes its work lamp. The bridge has shifted. My old lifting routine would drag the beam straight through the deck.',
    skill: 'Trace my program'
  },
  crane: {
    place: 'Cable tower · 06:19', partner: 'Pip',
    radio: 'Found a lifting eye. Shoulder motor ready. Elbow motor ready. I have two ways to move!',
    beats: [
      ['One joint at a time', 'I built my suit like Pip’s crane. The shoulder swings the entire arm. The elbow bends only the second link. Look at the white magnet at the tip.',
        ['Turn shoulder 30°', [30,0], 'Shoulder 30°  /  Elbow 0°', 'Both links swing together. The arm stays straight and the magnet travels along a large arc.'],
        ['Bend elbow 60°', [0,60], 'Shoulder 0°  /  Elbow 60°', 'Only the outer link turns. The magnet drops closer to the base. Watch the smaller arc.']],
      ['Work backwards from a target', 'The second link’s direction is shoulder plus elbow. A shoulder at −30° and elbow at 60° point that link 30° right of vertical. Try it.',
        ['Fold the arm', [-30,60], 'Outer link  +30°', 'The links lean in opposite directions. Their sideways movements cancel and the tip sits over the base.'],
        ['Reach across', [-30,105], 'Outer link  +75°', 'We can predict the tip from the angles. Finding angles for a desired tip position is called inverse kinematics. Aim for the ring.']]
    ],
    outcome: 'I take the weight on my suit while Pip slips the beam free. The last cable is still swinging. One hard stop could tear it away.',
    skill: 'Check the reach'
  },
  control: {
    place: 'The anchor rail · 06:26', partner: 'Pip',
    radio: 'I ran the same motor command twice. I stopped in different places. The deck is wet.',
    beats: [
      ['Measure before correcting', 'Repeating a fixed move ignores slip. Let’s use feedback. Our target is 100 cm. Error is target minus measured position. Gain is how much of that error we correct each step.',
        ['Start at 0 · gain 0.5', [50], '0 + 0.5 × 100 = 50 cm', 'The first move covers half the gap. We measure again instead of ordering another 50 cm.'],
        ['Take the next step', [75], '50 + 0.5 × 50 = 75 cm', 'Now the error is 50 cm. Half of that is 25 cm. The corrections get smaller near the target.']],
      ['How hard should Pip brake?', 'Try two gains from rest. This simulation assumes each move completes instantly. A physical rover also has inertia, delays and motor limits.',
        ['Gain 0.2 · six steps', [73.8], '73.8 cm  /  Short', 'A gentle correction is stable here, but we run out of steps.'],
        ['Gain 1.6 · one step', [160], '160 cm  /  Overshoot', 'The first move crosses the line. Now the error is negative. Pip would have to reverse. We need to arrive in six steps without crossing.']]
    ],
    outcome: 'The clamp closes without a jolt. Pip sends one last message. “Camera online. I can see the ferry.” This time I let my partner hold the line.',
    skill: 'Read the error'
  },
  network: {
    place: 'Lookout lab · 06:12', partner: 'Meera',
    radio: 'Prism, the display shows two ferries. Yesterday your model marked a warm rooftop as a boat.',
    beats: [
      ['Teach a detector', 'That was my mistake. I trained on sunny days. A feature is an input we measure. A label is the answer a person checked. Our example has heat and motion sensors. A 1 means present.',
        ['Inspect the roof', [1,0,0], 'Heat 1  /  Motion 0', 'Warm but stationary. Meera labels this example “no boat”. A single feature can mislead us.'],
        ['Inspect the ferry', [1,1,1], 'Heat 1  /  Motion 1', 'Warm and moving. This example is labelled “boat”. We need other conditions too, including cold boats and moving debris.']],
      ['Inside a neural network', 'Neurons combine inputs using weights. Hidden layers pass new features forward. Here the first layer computes heat + motion and heat − motion. Negative results become zero. The next layer subtracts those outputs.',
        ['Trace the roof', [1,0,0], '1, 0 → 1, 1 → 0', 'The two paths cancel. A score of zero falls below a threshold of one.'],
        ['Trace moving debris', [0,1,1], '0, 1 → 1, 0 → 1', 'The negative difference was clipped to zero. At threshold one the detector fires incorrectly. Training normally changes weights to reduce errors. Here we can tune the decision threshold.']],
      ['Test on unseen examples', 'A model can memorize training examples. I kept a separate storm recording for a test. Compare the scores. Can a threshold distinguish everything?',
        ['Test the ferry', [1,1,1], '1, 1 → 2, 0 → 2', 'A threshold of two catches this ferry. Two hidden transformations make this a tiny example of deep learning.'],
        ['Test a warm moving crate', [1,1,1], 'Same inputs  /  Same score', 'The crate also scores two. No threshold separates identical inputs. I need new evidence before I trust a detection. Let’s first calibrate the four sensor combinations.']]
    ],
    outcome: 'My detector finds a warm moving object. Last week I would have called it a ferry. Today I ask Meera for the pilot’s actual words.',
    skill: 'Trace a false alert'
  },
  tokens: {
    place: 'Log archive · 06:21', partner: 'Meera',
    radio: 'The transcript ends with “The ferry will land at …” The model filled in North. The pilot just changed course.',
    beats: [
      ['What a language model predicts', 'A token is a chunk of text. A large language model, or LLM, predicts probabilities for the next token from earlier ones. Our two-word simulator treats each pier as one token.',
        ['Use the old schedule', [92], 'North 92%  /  East 8%', 'North looks convincing because the schedule favours it. A likely continuation can be outdated.'],
        ['Use the pilot’s update', [12], 'North 12%  /  East 88%', 'New context changes the probabilities. Context is what the model can read right now. Its learned weights stay fixed.']],
      ['Make room for evidence', 'The context window has a limit. In our model we count seven simplified units. The pilot needs four. The beacon needs three. Real token counts depend on the tokenizer.',
        ['Add the schedule too', [50], '10 / 7  ·  Too long', 'Three sources do not fit. Retrieving only useful evidence leaves space for the facts that matter.'],
        ['Keep both recent reports', [3], 'North 3%  /  East 97%', 'The reports agree. Our toy model uses preset scores. A real LLM learns patterns, and its confidence still cannot verify a landing site.']]
    ],
    outcome: 'Meera reads back “East”. I mark it as a prediction until she confirms it with the pilot. The storm has erased the actual sign.',
    skill: 'Audit my sources'
  },
  denoise: {
    place: 'Projection deck · 06:29', partner: 'Meera',
    radio: 'East is confirmed. Can you reconstruct the arrow for the crew? They can barely see through the rain.',
    beats: [
      ['Generate from noise', 'Classification picks a label. Generative AI creates an output, like an image. A diffusion model learns to estimate noise. During generation it refines a noisy image over many steps.',
        ['Start from noise', [0], 'Seed 17  /  Noise', 'A seed lets us repeat the random starting pattern. Those dots do not contain a secret arrow.'],
        ['Guide toward East', [1], 'East  /  Partial pass', 'A direction guides the result. In this small demonstration we replace pixels from a template to illustrate the steps.']],
      ['Check what you created', 'A striking image can still be wrong. Keep the same starting pattern and change the guide. Compare the results with the pilot’s report.',
        ['Guide toward North', [2], 'North  /  Conflicts with log', 'It looks like a real marker. That does not make North the correct pier.'],
        ['Guide toward East', [3], 'East  /  Matches log', 'Use the verified direction for all three passes. Then I need your eyes to catch extra lights before we project the arrow.']]
    ],
    skill: 'Compare the marker',
    outcome: 'I label the image “reconstruction” and send it with the pilot’s report. Meera projects the verified arrow over the harbour. One ghost signal fades.'
  }
};
