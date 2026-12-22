// Run the real app in an isolated Chrome profile with a virtual clock for the rover.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const chrome = process.env.CHROME_BIN || (process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'google-chrome');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'roboquest-story-'));
const file = path.join(root, 'index.html');
const www = path.resolve(__dirname, '../www');
async function playThrough() {
  const find = selector => document.querySelector(selector);
  const many = selector => [...document.querySelectorAll(selector)];
  const check = (ok, msg) => { if (!ok) throw new Error(msg); };
  const tap = (selector, i = 0) => {
    const el = many(selector)[i];
    check(el && !el.disabled, 'Unavailable ' + selector + ' ' + i + ' at ' + find('#view').innerText);
    el.click();
  };
  const adjust = (i, value) => {
    const input = many('.game input')[i];
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const action = i => tap('.operate',i);
  const run = () => tap('.comic-button');
  const study = () => {
    run();
    let count = 0;
    while (find('.experiment')) {
      tap('.experiment');
      tap('.experiment',1);
      check(find('.experiment-result p'), 'Missing explanation');
      run();
      check(++count <= 3, 'Stuck in lesson');
    }
    check(count >= 2, 'Missing guided experiments');
    check(find('.sandbox'), 'Missing free practice');
    const dial = find('.sandbox input');
    if (dial) { dial.value = dial.max; dial.dispatchEvent(new Event('input')); }
    if (find('.sandbox button')) tap('.sandbox button');
    run();
    tap('.theatre button');
    check(find('.review') && find('.game'), 'Missing study notes or controls');
  };
  const stage = i => { tap('.hero-card',i); tap('.episode'); study(); };
  const nextMission = () => { run(); study(); };
  const storage = () => JSON.parse(localStorage.getItem('circuitquest_v1'));
  if (location.hash === '#reload') {
    check(find('.epilogue') && storage().xp === 315, 'Missing progress after reload');
    check(Object.values(storage().studied).reduce((total,n) => total+n,0) === 19, 'Missing learning checkpoints');
    tap('#tabs button',1);
    check(find('.mission-launch'), 'Map unavailable');
    tap('#tabs button',3);
    check(many('.pilot').length === 3, 'Battle lobby unavailable');
    return;
  }
  tap('#brand-intro');
  tap('.opening .btn-primary');
  check(many('.hero-card').length === 3, 'Missing heroes');
  stage(0);
  await new Promise(resolve => setTimeout(resolve,700));
  check(find('.theatre canvas[data-ready]'), 'Phaser scene failed to load');
  for (const i of [1,2,3,3,3,4,5,5,6,6]) tap('.junction',i);
  run(); nextMission();
  for (const destinations of [[0,1],[2],[0],[1]]) { destinations.forEach(action); run(); }
  nextMission();
  [0,0,1,0,1,1,0,1].forEach(action);
  run();
  stage(1);
  [1,1,2,1,1,2,1,1,0,1,1,0,1,1,1,1].forEach(action);
  run();
  await new Promise(resolve => setTimeout(resolve,4200));
  nextMission();
  adjust(0,-15); adjust(1,90); run(); nextMission();
  adjust(0,8); run(); run();
  stage(2);
  adjust(0,2); run(); nextMission();
  action(1); action(2); run(); nextMission();
  action(1); run(); run(); run();
  const stray = [8,12,36,40].filter(i => many('.pixels button')[i].classList.contains('lit'));
  check(stray.length === 2, 'Expected two generated artifacts');
  for (const i of stray) tap('.pixels button', i);
  run(); run();
  await new Promise(resolve => setTimeout(resolve,700));
  check(find('.theatre canvas[data-ready]'), 'Missing team rescue scene');
  action(3); action(2); action(4); action(1);
  action(4);
  check(find('[role="status"]').textContent.includes('brake'), 'Missing winch safety stop');
  action(3); action(4); action(4); run();
  check(find('.epilogue') && storage().xp === 315, 'Missing campaign ending');
  stage(2); adjust(0,2); run();
  check(storage().xp === 315,'Duplicate XP');
  location.hash = 'reload';
  location.reload();
  await new Promise(() => {});
}
const html = fs.readFileSync(path.join(www,'index.html'),'utf8')
  .replace('<head>', '<head><base href="' + pathToFileURL(www + path.sep).href + '">')
  .replace('</body>', '<script>(' + playThrough.toString() + ')().then(() => document.title="STORY_PASS").catch(e => document.title=e.message)</script></body>');
fs.writeFileSync(file, html);
const result = spawnSync(chrome, ['--headless','--disable-gpu','--no-first-run','--allow-file-access-from-files',
  '--user-data-dir=' + root, '--window-size=390,844','--virtual-time-budget=13000','--dump-dom',pathToFileURL(file).href],
  { encoding:'utf8',timeout:45000,windowsHide:true });
const title = result.stdout?.match(/<title>([\s\S]*?)<\/title>/)?.[1];
if (title !== 'STORY_PASS') throw new Error(title || result.error || result.stderr);
console.log('Chrome passed 19 lessons, 9 workshops, 9 missions, the team rescue, replay XP, reload, map and arena.');
