const fs = require('node:fs');
const path = require('node:path');
if (process.env.CAPACITOR_PLATFORM_NAME && process.env.CAPACITOR_PLATFORM_NAME !== 'android') process.exit(0);
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'resources/android-icons');
const res = path.join(root, 'android/app/src/main/res');
for (const density of fs.readdirSync(source)) {
  const dest = path.join(res, density);
  fs.mkdirSync(dest, { recursive: true });
  for (const file of ['ic_launcher.png', 'ic_launcher_foreground.png', 'ic_launcher_round.png']) {
    const input = file === 'ic_launcher_round.png' ? 'ic_launcher.png' : file;
    fs.copyFileSync(path.join(source, density, input), path.join(dest, file));
  }
}
const adaptive = path.join(res, 'mipmap-anydpi-v26');
fs.mkdirSync(adaptive, { recursive: true });
for (const name of ['ic_launcher', 'ic_launcher_round']) {
  fs.writeFileSync(path.join(adaptive, name + '.xml'),
    '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@android:color/black"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>');
}
// Replace the generated stock splash in every orientation and density.
for (const dir of fs.readdirSync(res).filter(name => name.startsWith('drawable'))) {
  const stock = path.join(res, dir, 'splash.png');
  if (fs.existsSync(stock) || fs.existsSync(path.join(res, dir, 'splash.xml'))) {
    fs.writeFileSync(path.join(res, dir, 'splash.xml'),
      '<layer-list xmlns:android="http://schemas.android.com/apk/res/android"><item><shape><solid android:color="#091425"/></shape></item><item android:width="80dp" android:height="80dp" android:gravity="center" android:drawable="@mipmap/ic_launcher"/></layer-list>');
    if (fs.existsSync(stock)) fs.unlinkSync(stock);
  }
}

