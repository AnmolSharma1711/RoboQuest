/* Each instrument produces the reading used to decide whether the repair worked. */
const FIELD = (() => {
  const knob = (name, unit, min, max, step, start) => ({ name, unit, min, max, step, start });
  const lamp = knob('Close the switch', '', 0, 1, 1, 0);
  const ohms = knob('Series resistor', 'Ω', 100, 600, 25, 100);
  return {
    u1l1: {
      name: 'Wake the beacon', scene: 'The valley is dark. Close the switch, then tune the 5 V beacon to draw 8–12 mA. Its LED drops 2 V.',
      knobs: [lamp, ohms], read: (on, r) => on * 3000 / r, unit: 'mA', target: [8, 12], max: 30,
      hint: 'With the switch closed, increasing resistance reduces current.', win: 'The beacon glows steadily. The valley has a signal.'
    },
    u1l2: {
      name: 'Repair the landing lights', scene: 'The runway LED is backwards. Flip it and keep current between 5 and 10 mA on the 5 V rail.',
      knobs: [knob('Reverse the LED', '', 0, 1, 1, 0), ohms], read: (forward, r) => forward * 3000 / r, unit: 'mA', target: [5, 10], max: 30,
      hint: 'This LED drops 2 V in the forward direction. The resistor takes the remaining 3 V.', win: 'The landing strip is visible again.'
    },
    u2l1: {
      name: 'Reboot the relay', scene: 'A board blinks its status light once per loop. Set the two delays for exactly two flashes per second.',
      knobs: ['On time', 'Off time'].map(n => knob(n, 'ms', 100, 900, 50, 500)),
      read: (on, off) => 1000 / (on + off), unit: 'Hz', target: [2, 2], max: 5,
      hint: 'One complete flash includes both delays. Two flashes must fit in 1,000 ms.', win: 'The relay recognizes the recovery pattern.'
    },
    u2l2: {
      name: 'Dim the cabin', scene: 'The night crew needs 40–50% average LED power. Adjust the high time and the period of the pulse.',
      knobs: [knob('High time', 'ms', 1, 5, 1, 1), knob('Period', 'ms', 5, 10, 1, 10)],
      read: (high, period) => 100 * high / period, unit: '%', target: [40, 50], max: 100,
      hint: 'Duty cycle is high time divided by the whole period.', win: 'The cabin lights settle into night mode.'
    },
    u3l1: {
      name: 'Calibrate the greenhouse', scene: 'A reference thermometer reads 22 °C. Your sensor reads 26 °C. Adjust its calibration offset.',
      knobs: [knob('Sensor offset', '°C', -8, 8, 1, 0)], read: offset => 26 + offset, unit: '°C', target: [22, 22], max: 40,
      hint: 'Subtract a constant offset when a sensor consistently reads too high.', win: 'The greenhouse controller now sees the reference temperature.'
    },
    u3l2: {
      name: 'Open the sample hatch', scene: 'The hatch needs 90°. On this simulated servo, a 1–2 ms pulse maps to 0–180°.',
      knobs: [knob('Pulse width', 'µs', 1000, 2000, 50, 1000)], read: us => (us - 1000) * 0.18, unit: '°', target: [90, 90], max: 180,
      hint: 'Try the midpoint of the pulse range.', win: 'The sample tray slides through the hatch.'
    },
    u4l1: {
      name: 'Clear the uplink', scene: 'Three sensors share a link. Deliver 15–20 messages per minute in total by tuning their shared reporting interval.',
      knobs: [knob('Report every', 's', 2, 20, 1, 3)], read: s => 180 / s, unit: 'msg/min', target: [15, 20], max: 90,
      hint: 'Each sensor sends 60 divided by the interval messages per minute.', win: 'Telemetry reaches the base inside the link budget.'
    },
    u4l2: {
      name: 'Ride out a blackout', scene: 'A gateway takes one sample every 5 seconds. Reserve enough memory for a 60-second outage, within a 14-slot budget.',
      knobs: [knob('Buffer slots', '', 2, 20, 1, 4)], read: slots => slots * 5, unit: 's', target: [60, 70], max: 100,
      hint: 'Each extra slot buys five seconds before the oldest sample is lost.', win: 'The gateway can keep sampling while its connection is down.'
    },
    u5l1: {
      name: 'Balance the rover', scene: 'A rover veers across the loading bay. Its left wheel runs at 60 rpm. Match the right wheel to drive straight.',
      knobs: [knob('Right wheel', 'rpm', 20, 100, 5, 25)], read: rpm => Math.abs(60 - rpm), unit: 'rpm mismatch', target: [0, 0], max: 40,
      hint: 'Equal wheel speeds carry this rover straight on level ground.', win: 'Both tracks pull together across the bay.'
    },
    u5l2: {
      name: 'Dock the courier', scene: 'The rover must stop 120 cm ahead. Program its speed and travel time before the dock closes.',
      knobs: [knob('Speed', 'cm/s', 10, 60, 5, 15), knob('Travel time', 's', 1, 8, 1, 2)],
      read: (speed, time) => speed * time, unit: 'cm', target: [120, 120], max: 480,
      hint: 'Distance travelled equals speed multiplied by time.', win: 'The courier lines up with the charging contacts.'
    }
  };
})();

function fieldStation(h, mission, proceed, lessonId) {
  const values = mission.knobs.map(k => k.start);
  const world = Number(lessonId[1]);
  const landscape = h('div', { class: 'landscape zone-' + world, 'aria-hidden': 'true' },
    h('i', { class: 'horizon' }), h('i', { class: 'station-base' }), h('i', { class: 'transmitter' }), h('i', { class: 'beacon-light' }));
  const meter = h('output'), fill = h('i'), note = h('p', { 'aria-live': 'polite' });
  const next = h('button', { class: 'btn btn-primary', onclick: proceed }, 'Continue mission');
  function measure() {
    const value = mission.read(...values);
    const ready = value >= mission.target[0] && value <= mission.target[1];
    landscape.classList.toggle('online', ready);
    landscape.style.setProperty('--strength', String(Math.min(1, value / mission.max)));
    landscape.style.setProperty('--travel', Math.min(80, 80 * value / mission.max) + '%');
    meter.textContent = Number(value.toFixed(1)) + ' ' + mission.unit;
    fill.style.width = Math.min(100, 100 * value / mission.max) + '%';
    next.disabled = !ready;
    note.textContent = ready ? mission.win : mission.hint;
  }
  const controls = mission.knobs.map((k, i) => {
    const label = h('b');
    const input = h('input', { type: 'range', min: k.min, max: k.max, step: k.step, value: k.start });
    function update() {
      values[i] = Number(input.value);
      label.textContent = k.name + ' · ' + values[i] + ' ' + k.unit;
      measure();
    }
    input.addEventListener('input', update); update();
    return h('label', { class: 'instrument' }, label, input);
  });
  return h('section', { class: 'field-station' }, h('small', null, 'FIELD MISSION'), h('h1', null, mission.name),
    h('p', null, mission.scene), landscape, h('div', { class: 'scope' }, meter, h('div', { class: 'signal' }, fill)),
    controls, note, next);
}
