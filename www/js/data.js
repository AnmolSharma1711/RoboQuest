/* CircuitQuest course content.
 *
 * Exercise types (t):
 *   mcq    { q, opts[], a(index), why }
 *   order  { q, items[] (in correct order), why }
 *   match  { q, pairs[[left,right],...], why }
 *   fill   { q, code (use ___ for blanks), chips[], answers[], why }
 *   dial   { q, model('ohm'|'pwm'|'servo'), min, max, step, start, target, tol, why }
 *   wire   { q, vb[w,h], parts[], nodes[], need[[a,b],...], alt?, why }
 *   maze   { q, grid[] ('S' start, 'G' goal, '#' wall, '.' floor), max, why }
 */

const UNITS = [
  {
    id: 'u1', title: 'Electricity 101', emoji: '⚡', color: '#f5a524',
    desc: 'Voltage, current and your first circuit',
    lessons: [
      {
        id: 'u1l1', title: 'Volts, Amps, Ohms', icon: '🔋',
        ex: [
          { t: 'mcq', q: 'Which unit measures electric current?', opts: ['Volt', 'Ampere', 'Ohm', 'Watt'], a: 1,
            why: 'Current is the flow of charge, measured in amperes (A).' },
          { t: 'match', q: 'Match each quantity to what it means', pairs: [
            ['Voltage', 'Electrical "pressure" (V)'],
            ['Current', 'Flow of charge (A)'],
            ['Resistance', 'Opposition to flow (Ω)'],
            ['Power', 'Energy per second (W)']],
            why: 'Think of water in a pipe: voltage is pressure, current is flow, resistance is a narrow pipe.' },
          { t: 'mcq', q: 'A 5 V supply pushes current through a 250 Ω resistor. How much current flows?',
            opts: ['5 mA', '20 mA', '50 mA', '1.25 A'], a: 1,
            why: 'Ohm\'s law: I = V ÷ R = 5 ÷ 250 = 0.02 A = 20 mA.' },
          { t: 'fill', q: 'Complete Ohm\'s law for current', code: 'I = ___ / ___', chips: ['V', 'R', 'I', 'P'], answers: ['V', 'R'],
            why: 'Current equals voltage divided by resistance.' },
          { t: 'mcq', q: 'A short circuit has very LOW resistance. What is the danger?',
            opts: ['Almost no current flows', 'A huge current flows and things overheat', 'The voltage becomes negative', 'Nothing happens'], a: 1,
            why: 'Low R means huge I (I = V ÷ R). That is why fuses and current limiters exist.' }
        ]
      },
      {
        id: 'u1l2', title: 'Build a Circuit', icon: '💡',
        ex: [
          { t: 'wire', q: 'Wire it up: battery → resistor → LED → back to the battery. Tap two dots to connect them.',
            vb: [320, 230],
            parts: [
              { x: 20, y: 80, w: 60, h: 100, label: '🔋', sub: '9 V' },
              { x: 110, y: 20, w: 100, h: 40, label: '220 Ω', sub: '' },
              { x: 240, y: 80, w: 60, h: 100, label: '💡', sub: 'LED' }],
            nodes: [
              { id: 'bat+', x: 50, y: 80, l: '+' }, { id: 'bat-', x: 50, y: 180, l: '−' },
              { id: 'r1', x: 110, y: 40, l: '' }, { id: 'r2', x: 210, y: 40, l: '' },
              { id: 'led+', x: 270, y: 80, l: '+' }, { id: 'led-', x: 270, y: 180, l: '−' }],
            need: [['bat+', 'r1'], ['r2', 'led+'], ['led-', 'bat-']],
            why: 'Current flows from battery (+) through the resistor into the LED anode (+), out of its cathode (−) and back to battery (−).' },
          { t: 'mcq', q: 'Why does an LED need a resistor in series?',
            opts: ['To make it brighter', 'To limit current so it does not burn out', 'To store energy', 'To make it blink'], a: 1,
            why: 'An LED has almost no resistance of its own. The resistor caps the current.' },
          { t: 'dial', q: 'Turn the knob: choose a resistor so about 20 mA flows from the 5 V supply.',
            model: 'ohm', min: 50, max: 600, step: 10, start: 100, target: 250, tol: 20,
            why: '5 V ÷ 250 Ω = 20 mA, which is a happy LED current.' },
          { t: 'order', q: 'Put the path of the current in order', items: ['Battery +', 'Resistor', 'LED', 'Battery −'],
            why: 'Current needs a complete loop, leaving the + terminal and returning to −.' },
          { t: 'mcq', q: 'Two bulbs are wired in series. One burns out. What happens to the other?',
            opts: ['It stays on', 'It goes off, the loop is broken', 'It gets brighter', 'It blinks'], a: 1,
            why: 'In series there is only one path, so a break anywhere stops the current everywhere.' }
        ]
      }
    ]
  },
  {
    id: 'u2', title: 'Meet the Microcontroller', emoji: '🧠', color: '#6c5ce7',
    desc: 'Boards, pins, code and signals',
    lessons: [
      {
        id: 'u2l1', title: 'Brains of the Board', icon: '🧠',
        ex: [
          { t: 'mcq', q: 'Which board has built-in Wi-Fi and Bluetooth?',
            opts: ['Arduino Uno', 'ESP32', 'ATtiny85', '555 timer chip'], a: 1,
            why: 'The ESP32 is a favourite for IoT because radios are built in and it costs a few dollars.' },
          { t: 'match', q: 'Match the microcontroller term', pairs: [
            ['GPIO', 'General-purpose input/output pin'],
            ['ADC', 'Turns an analog voltage into a number'],
            ['PWM', 'Fakes analog output by pulsing on and off'],
            ['UART', 'Serial communication (TX/RX)']],
            why: 'These four show up in almost every embedded project.' },
          { t: 'fill', q: 'Make the LED turn on', code: 'void setup() {\n  pinMode(LED_PIN, ___);\n}\nvoid loop() {\n  digitalWrite(LED_PIN, ___);\n}',
            chips: ['OUTPUT', 'INPUT', 'HIGH', 'LOW'], answers: ['OUTPUT', 'HIGH'],
            why: 'The pin must be an OUTPUT, and HIGH puts 3.3 V or 5 V on it, lighting the LED.' },
          { t: 'order', q: 'Arrange the steps of the classic Blink sketch', items: [
            'Set the pin as OUTPUT', 'Write HIGH (LED on)', 'Wait 500 ms', 'Write LOW (LED off)', 'Wait 500 ms'],
            why: 'setup() runs once; the on, wait, off, wait cycle repeats inside loop().' },
          { t: 'mcq', q: 'What does loop() do in an Arduino sketch?',
            opts: ['Runs once at startup', 'Runs again and again forever', 'Runs only on a button press', 'Uploads the code'], a: 1,
            why: 'Microcontrollers do not "finish": loop() restarts as soon as it ends.' }
        ]
      },
      {
        id: 'u2l2', title: 'Pins & Signals', icon: '🎛️',
        ex: [
          { t: 'mcq', q: 'A digital input pin can read…', opts: ['Any voltage as a smooth number', 'Only HIGH or LOW', 'Temperature directly', 'Wi-Fi signal'], a: 1,
            why: 'Digital means two states. For smooth values you need an analog pin and an ADC.' },
          { t: 'dial', q: 'Set the PWM value so the LED glows at about 50% brightness (8-bit, 0 to 255).',
            model: 'pwm', min: 0, max: 255, step: 5, start: 20, target: 128, tol: 10,
            why: '128 out of 255 is roughly a 50% duty cycle.' },
          { t: 'mcq', q: 'analogWrite(pin, 255) on an 8-bit PWM pin gives…',
            opts: ['0% duty', '50% duty', '100% duty (always on)', 'Nothing'], a: 2,
            why: '255 is the maximum 8-bit value, so the pin stays HIGH all the time.' },
          { t: 'wire', q: 'Connect the push button between pin D2 and GND.',
            vb: [320, 230],
            parts: [
              { x: 20, y: 60, w: 90, h: 70, label: '🔘', sub: 'Button' },
              { x: 210, y: 20, w: 90, h: 190, label: '🧠', sub: 'Board' }],
            nodes: [
              { id: 'b1', x: 110, y: 80, l: '' }, { id: 'b2', x: 110, y: 110, l: '' },
              { id: 'd2', x: 210, y: 60, l: 'D2' }, { id: 'gnd', x: 210, y: 160, l: 'G' }],
            need: [['b1', 'd2'], ['b2', 'gnd']], alt: [['b1', 'gnd'], ['b2', 'd2']],
            why: 'A button simply bridges two points. Wire one side to the input pin and the other to ground (with INPUT_PULLUP enabled).' },
          { t: 'match', q: 'Match the input-handling idea', pairs: [
            ['Pull-up resistor', 'Keeps an input HIGH when the button is open'],
            ['Debounce', 'Ignores noisy contact bounce'],
            ['Interrupt', 'Reacts instantly to an event'],
            ['analogRead', 'Returns 0 to 1023 on an Uno']],
            why: 'Real buttons are messy, so these tricks make them reliable.' },
          { t: 'fill', q: 'Turn the light on when the sensor reads more than half of 1023', code: 'int v = analogRead(A0);\nif (v ___ 512) {\n  lightOn();\n}',
            chips: ['>', '<', '=', '!'], answers: ['>'],
            why: 'Greater-than checks whether the reading is above the threshold.' }
        ]
      }
    ]
  },
  {
    id: 'u3', title: 'Sensors & Actuators', emoji: '📡', color: '#00a8e8',
    desc: 'Let your machine sense and move',
    lessons: [
      {
        id: 'u3l1', title: 'Sensing the World', icon: '👀',
        ex: [
          { t: 'match', q: 'Match the sensor to what it measures', pairs: [
            ['DHT22', 'Temperature and humidity'],
            ['HC-SR04', 'Distance using ultrasound'],
            ['PIR', 'Motion (body heat)'],
            ['LDR', 'Light level'],
            ['IMU', 'Tilt and acceleration']],
            why: 'Picking the right sensor is half of any IoT design.' },
          { t: 'mcq', q: 'An ultrasonic distance sensor works by timing…',
            opts: ['Light reflections', 'The echo of a sound pulse', 'A magnetic field', 'Heat'], a: 1,
            why: 'It sends a ping and measures how long the echo takes to return.' },
          { t: 'mcq', q: 'The echo returns after 2.9 ms (sound travels about 343 m/s). About how far is the object?',
            opts: ['~1 m', '~50 cm', '~5 cm', '~5 m'], a: 1,
            why: 'Distance = speed × time ÷ 2 = 343 × 0.0029 ÷ 2 ≈ 0.5 m. Divide by 2 because the sound goes there and back.' },
          { t: 'order', q: 'Order the sensor data pipeline', items: [
            'Physical world changes', 'Sensor makes an electrical signal', 'ADC turns it into a number', 'Your code filters and uses it'],
            why: 'Every sensor, from thermometers to cameras, follows roughly this chain.' },
          { t: 'mcq', q: 'Sensor readings jump around randomly. What is the best first fix?',
            opts: ['Average several readings (a filter)', 'Buy a bigger board', 'Remove the resistor', 'Ignore it'], a: 0,
            why: 'Averaging or a moving-average filter smooths out noise.' }
        ]
      },
      {
        id: 'u3l2', title: 'Making Things Move', icon: '⚙️',
        ex: [
          { t: 'match', q: 'Match the actuator', pairs: [
            ['DC motor', 'Spins continuously'],
            ['Servo', 'Moves to a set angle'],
            ['Stepper', 'Moves in precise steps'],
            ['Relay', 'Switches big loads with a small signal'],
            ['Buzzer', 'Makes sound']],
            why: 'Actuators turn code into physical action.' },
          { t: 'dial', q: 'Aim the servo arm straight up (90°).',
            model: 'servo', min: 0, max: 180, step: 5, start: 0, target: 90, tol: 5,
            why: 'A hobby servo covers 0° to 180°, so 90° is the middle.' },
          { t: 'mcq', q: 'Why should you not power a motor straight from a microcontroller pin?',
            opts: ['Pins cannot supply enough current', 'Motors need Wi-Fi', 'Pins are analog only', 'It is illegal'], a: 0,
            why: 'Pins give about 20 mA. Motors need much more, so use a transistor or driver.' },
          { t: 'mcq', q: 'Which circuit lets a DC motor spin in both directions?',
            opts: ['H-bridge', 'Pull-up resistor', 'Voltage divider', 'LED'], a: 0,
            why: 'An H-bridge reverses the voltage across the motor.' },
          { t: 'maze', q: 'Drive the rover to the charging station 🔋. Build a program, then press Run.',
            grid: ['S.#.', '#.#.', '....', '###G'], max: 10,
            why: 'Forward, turn right, forward twice, turn left, forward twice, turn right, forward. Breaking a task into steps is how robots are programmed.' }
        ]
      }
    ]
  },
  {
    id: 'u4', title: 'Connected Things', emoji: '🌐', color: '#e84393',
    desc: 'Networks, MQTT and the cloud',
    lessons: [
      {
        id: 'u4l1', title: 'Talking over the Network', icon: '📶',
        ex: [
          { t: 'match', q: 'Match the protocol or radio', pairs: [
            ['MQTT', 'Lightweight publish/subscribe messaging'],
            ['HTTP', 'Request/response web protocol'],
            ['BLE', 'Low-power short-range radio'],
            ['LoRaWAN', 'Long range, low power, tiny data'],
            ['Wi-Fi', 'High-bandwidth local network']],
            why: 'Choosing a link means trading range, power and bandwidth.' },
          { t: 'mcq', q: 'In MQTT, what delivers messages between publishers and subscribers?',
            opts: ['A broker', 'A router', 'A resistor', 'A compiler'], a: 0,
            why: 'Devices never talk directly. The broker routes each message by topic.' },
          { t: 'order', q: 'Order the journey of a temperature reading to your phone', items: [
            'Sensor measures the temperature', 'Board publishes to the MQTT broker', 'Cloud stores and processes it', 'App subscribes and draws a chart'],
            why: 'This sensor to broker to cloud to app flow is the heart of most IoT systems.' },
          { t: 'fill', q: 'Publish the reading to a sensible topic', code: 'client.publish("home/livingroom/___", "22.5");',
            chips: ['temp', 'HIGH', 'delay', 'OUTPUT'], answers: ['temp'],
            why: 'Topics are like folders: home/livingroom/temp is clear and easy to subscribe to.' },
          { t: 'mcq', q: 'A battery sensor sends tiny data once an hour from 5 km away. Best radio?',
            opts: ['Wi-Fi', 'LoRaWAN', 'Bluetooth Classic', 'HDMI'], a: 1,
            why: 'LoRaWAN trades speed for kilometres of range and years of battery life.' }
        ]
      },
      {
        id: 'u4l2', title: 'Architecture & Security', icon: '🛡️',
        ex: [
          { t: 'order', q: 'Stack the IoT layers from bottom to top', items: [
            'Devices and sensors', 'Connectivity', 'Cloud platform', 'Apps and analytics'],
            why: 'Data climbs the stack and commands travel back down.' },
          { t: 'mcq', q: 'What is edge computing?',
            opts: ['Processing data near the device', 'Only cloud processing', 'Using sharp tools', 'A battery type'], a: 0,
            why: 'Processing at the edge cuts delay and bandwidth, and keeps raw data local.' },
          { t: 'mcq', q: 'What is the best first step to secure a new IoT device?',
            opts: ['Change the default password', 'Keep admin/admin', 'Disable updates', 'Expose it to the internet'], a: 0,
            why: 'Default credentials are how most IoT botnets spread.' },
          { t: 'match', q: 'Match the security idea', pairs: [
            ['TLS encryption', 'Protects data in transit'],
            ['OTA update', 'Patches devices remotely'],
            ['Firmware signing', 'Proves the code is trusted'],
            ['Default password', 'The most common beginner risk']],
            why: 'Security has to be designed in from the first prototype.' },
          { t: 'mcq', q: 'Thousands of hacked smart bulbs flood a server with traffic. This is a…',
            opts: ['Botnet DDoS attack', 'Short circuit', 'PWM signal', 'Debounce'], a: 0,
            why: 'The Mirai botnet did exactly this with cameras and routers.' }
        ]
      }
    ]
  },
  {
    id: 'u5', title: 'Robot Brains', emoji: '🤖', color: '#2dbd6e',
    desc: 'Sense, plan, act and program robots',
    lessons: [
      {
        id: 'u5l1', title: 'Robot Anatomy', icon: '🦾',
        ex: [
          { t: 'match', q: 'Match the robot part to its job', pairs: [
            ['Sensors', 'Perceive the world'],
            ['Controller', 'Decides what to do'],
            ['Actuators', 'Move the robot'],
            ['Power system', 'Batteries and regulators'],
            ['Chassis', 'Holds everything together']],
            why: 'Every robot, from a vacuum to a Mars rover, has these five ingredients.' },
          { t: 'order', q: 'Order the robot control loop', items: ['Sense', 'Plan', 'Act', 'Repeat'],
            why: 'Sense, plan, act, repeat, many times per second.' },
          { t: 'mcq', q: 'What are "degrees of freedom" in a robot arm?',
            opts: ['Number of independent joint motions', 'Its temperature range', 'Battery life', 'Its weight'], a: 0,
            why: 'A 6-DOF arm can place a tool at any position and orientation.' },
          { t: 'mcq', q: 'A line follower has two IR sensors. The left one sees the black line, the right sees white. What should it do?',
            opts: ['Turn left', 'Turn right', 'Stop', 'Reverse'], a: 0,
            why: 'The line is drifting to the left, so steer left to centre it.' },
          { t: 'mcq', q: 'In PID control, what does the "P" term do?',
            opts: ['Corrects in proportion to the current error', 'Predicts the future', 'Prints logs', 'Powers the motor'], a: 0,
            why: 'The bigger the error, the stronger the push back toward the target.' }
        ]
      },
      {
        id: 'u5l2', title: 'Program a Robot', icon: '🕹️',
        ex: [
          { t: 'mcq', q: 'What is an algorithm?',
            opts: ['Step-by-step instructions to solve a problem', 'A type of motor', 'A battery', 'A sensor'], a: 0,
            why: 'A robot only does what its algorithm tells it, so precision matters.' },
          { t: 'maze', q: 'Guide the robot to the battery 🔋. Use at most 9 commands.',
            grid: ['S..', '##.', 'G..'], max: 9,
            why: 'Two steps forward, turn right, two forward, turn right, two forward gets you there in 8 commands.' },
          { t: 'mcq', q: 'A robot keeps hitting walls because its program cannot react. What should you add?',
            opts: ['A sensor-based if/else check', 'A bigger battery', 'More wheels', 'A louder buzzer'], a: 0,
            why: 'Conditionals let a robot respond to what it senses instead of blindly following a script.' },
          { t: 'maze', q: 'A trickier route. Plan before you place commands.',
            grid: ['S.#..', '#.#.#', '#...G'], max: 10,
            why: 'Forward, turn right, down two, turn left, then three forward to the goal.' },
          { t: 'fill', q: 'Stop the robot when an obstacle is close', code: 'if (distance_cm < ___) {\n  stop();\n}',
            chips: ['10', '500', 'OUTPUT', 'HIGH'], answers: ['10'],
            why: 'A small distance threshold like 10 cm triggers the stop before impact.' }
        ]
      }
    ]
  }
];

/* Order of units per learning track. */
const TRACK_ORDER = {
  both: ['u1', 'u2', 'u3', 'u4', 'u5'],
  iot: ['u1', 'u2', 'u3', 'u4', 'u5'],
  robotics: ['u1', 'u2', 'u3', 'u5', 'u4']
};

/* Real-world build projects (task-based missions). */
const PROJECTS = [
  {
    id: 'p1', title: 'Blink Your First LED', emoji: '💡', xp: 50, level: 'Beginner', unlock: 'u2l1',
    blurb: 'Prove that you can control the physical world from code.',
    parts: ['Arduino or ESP32 board', 'USB cable', 'LED', '220 Ω resistor', 'Breadboard + jumper wires'],
    steps: [
      'Plug the LED into the breadboard (long leg = +)',
      'Connect the resistor to the LED long leg',
      'Wire the resistor to a GPIO pin and the short leg to GND',
      'Upload the Blink sketch',
      'Change the delay to 100 ms. What changes?'
    ]
  },
  {
    id: 'p2', title: 'Smart Plant Monitor', emoji: '🌱', xp: 80, level: 'Intermediate', unlock: 'u4l1',
    blurb: 'Make a plant tell you when it is thirsty, over the internet.',
    parts: ['ESP32 board', 'Capacitive soil-moisture sensor', 'Jumper wires', 'Wi-Fi access', 'Free MQTT broker account'],
    steps: [
      'Wire the sensor to 3.3 V, GND and an ADC pin',
      'Print raw readings in the Serial Monitor',
      'Calibrate: note the dry-air and wet-water values',
      'Convert to a 0-100% moisture value',
      'Publish the value over MQTT every minute',
      'Subscribe from your phone and set a "needs water" alert'
    ]
  },
  {
    id: 'p3', title: 'Line-Follower Bot', emoji: '🚗', xp: 100, level: 'Intermediate', unlock: 'u5l1',
    blurb: 'Build a little car that follows a black line on its own.',
    parts: ['2-wheel chassis kit', 'Microcontroller board', 'Motor driver (L298N or similar)', '2 IR line sensors', 'Battery pack', 'Black tape + white poster board'],
    steps: [
      'Assemble the chassis and mount the motors',
      'Wire the motor driver to the board',
      'Test each motor forward and backward',
      'Mount the IR sensors at the front, either side of centre',
      'Code: if left sees the line, turn left; if right, turn right',
      'Tune speed and add proportional steering'
    ]
  }
];

if (typeof module !== 'undefined') module.exports = { UNITS, TRACK_ORDER, PROJECTS };
