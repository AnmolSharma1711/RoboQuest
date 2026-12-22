# RoboQuest ⚡🤖

RoboQuest is an offline comic adventure about IoT, robotics and AI. In **The Blackout**, three heroes race to reach a stranded ferry.

- **Pulse** repairs a signal path, routes MQTT messages and buffers samples through outages.
- **Rivet** programs a rover, positions a two-joint crane and tunes a feedback controller.
- **Prism** traces a neural network, builds context for a toy next-token predictor and reconstructs a signal using a simplified denoising game. These simulations run locally using hand-built examples.

Start with any hero in Story. Follow the radio calls through 19 guided scenes and nine open workshops. Each mission lets you tap the hero for live assistance or open Field notes to revisit the concepts. Complete all nine missions to unlock **One last crossing**, where you switch heroes to rescue the ferry. Each first mission clear earns 35 XP. The Map tab contains the original training course.

The story uses Phaser 3 with TypeScript for the character and instrument scenes. The learning panels and controls use the existing HTML and JavaScript interface. Capacitor packages the game and the Bluetooth plugin for Android. The local build bundles Phaser and the artwork for offline use.

## What's inside

| Feature | How it works |
|---|---|
| **Personalised path** | Onboarding picks your track (IoT / Robotics / Both), experience level and daily XP goal. Robotics learners reach *Robot Brains* before *Connected Things*; "tinkerers" skip Electricity 101; "experienced" users unlock everything. |
| **World map** | Levels sit on a winding road across five themed worlds (Circuit Valley, Chip Canyon, Sensor Sands, Cloud Kingdom, Robot Factory). Numbered level nodes, 3-star ratings, a robot marker on your current level and a treasure chest (+25 💎) at the end of each world. |
| **7 exercise types** | Multiple choice, ordering, matching, fill-the-code, tune-the-dial (live LED and servo), **wire-the-circuit**, and a **robot maze** where you build a program and watch the robot run it. |
| **Game loop** | XP, hearts (regenerate over time), gems, streaks, stars, achievements, confetti, sounds and haptics. |
| **Adaptive practice** | Wrong answers are re-queued in the lesson and saved as *weak spots* you can practise later. |
| **Task-based missions** | Daily quests plus three real-world build projects (blink an LED, smart plant monitor, line-follower bot) with parts lists and step checklists. |
| **Invention lab** | A journal to design your own IoT or robot idea. |

Progress is stored on-device (localStorage), so the app works fully offline.

Each lesson begins with an interactive field mission. Adjust the instruments, watch the simulated reading, and meet the mission objective to continue.

## Local robot battles on Android

Install the same APK on two phones and pair them in Android Bluetooth settings. Open **Battle** on both, select a robot on each, then choose **Host battle** on one phone and **Join battle** on the other. Grant Nearby devices access when prompted and select the hosting phone. Keep both apps open.

Each robot starts with 100 HP. The host resolves the first correct answer it receives. Each player gets one attempt per question and each round lasts up to 30 seconds. Hits start at 12 damage, gain 6 per consecutive correct answer and cap at 40. A wrong answer resets that player's streak. Leaving ends the connection.

## Build the APK and AAB with GitHub Actions

1. Create a GitHub repo and push this folder to `main`.
2. Open the **Actions** tab. *Build Android APK and AAB* runs on pushes to main or master, pull requests and manual runs.
3. When it finishes, download the **RoboQuest-debug-apk** artifact, unzip it, and install `app-debug.apk` on an Android phone (allow "install unknown apps").

4. Download **RoboQuest-release-aab** for the unsigned release bundle. Sign it with the project's upload key before submitting it to Google Play.

The workflow uses Node 24 and Java 21, validates lesson content, plays through the story in headless Chrome, generates the native Android project with `npx cap add android`, syncs `www/` into it and runs Gradle. The experimental iOS simulator build is manually triggered.

## Run it locally

```bash
npm install
npm run check   # validates every lesson, including that each maze is solvable
npm run dev     # serves www/ at http://localhost:8080 (open in a phone-sized window)
```

Run `npm run build` after editing `game/scene.ts` to rebuild the local Phaser bundle. The story scripts in `www/js/` include `episodes.js` for dialogue and experiments, `workshop.js` for practice, and `challenges.js` for missions. Run `node scripts/check-story.js` with Chrome installed to play through the campaign.

## Add or edit lessons

Open `www/js/data.js`. Each lesson is a list of exercises; the schema is documented at the top of the file. Run `npm run check` before pushing. CI runs it too and fails the build on mistakes (bad answer index, unsolvable maze, etc.).

## Next steps

- **Play Store release:** configure signing with the project's upload key.
- **Ideas:** a free-build maze editor, more units (PID, ROS, LoRa), cloud sync, leaderboards.
