<div align="center">

<img src="assets/branding/logo.png" alt="Level Up logo: Gemmy the gem mascot hovering over a quest scroll" width="220">

# Level Up

**Study like it's an RPG.** A retro, gamified to-do board for students: turn assignments into quests, earn XP, level up your hero, and beat a boss at the end of the map.

![Platform](https://img.shields.io/badge/platform-Windows-4f8cff?style=flat-square)
![Electron](https://img.shields.io/badge/Electron-33-47848f?style=flat-square)
![Version](https://img.shields.io/badge/version-2.0.0-d4a64a?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-4fb3b0?style=flat-square)

</div>

---

## What is Level Up?

Most to-do apps are a list you feel guilty about. **Level Up** makes the list a game: every task is a quest, every finished quest pays XP, and your progress shows up as a pixel-art hero walking a quest map toward a boss. It's built for students who need a reason to open their planner, and who respond better to streaks and loot than to red overdue badges.

Everything is drawn in pixel art and runs offline as a desktop app. Your data stays on your machine.

## Features

- **Quest board.** Tasks become quests with XP rewards, so a finished assignment feels like a win.
- **XP, levels and streaks.** Earn XP, level up, and keep a daily streak going.
- **Focus timer.** A built-in Pomodoro cycle (focus, short break, long break). A finished session pays XP and logs its minutes against the task you picked.
- **Heroes.** Choose from 8 classes: Warrior, Mage, Rogue, Ranger, Paladin, Monk, Berserker and Necromancer. Each has its own stats and colour variants.
- **Quest map and bosses.** Your progress is a journey, and every theme ends with its own boss.
- **Mini-bosses.** 16 original pixel creatures to meet along the way.
- **4 themes.** Neon Arcade, Midnight, Evergreen and Journal, each with its own world art and palette.
- **Gemmy, your assistant.** A little gem mascot lives in the corner of the screen. It reacts to what you're doing, and it's the face of the app.

## Meet Gemmy

<div align="center">
<img src="assets/branding/logo-mark.png" alt="Level Up app icon" width="160">
</div>

Gemmy is the brand mascot: a faceted pixel gem who floats in the corner, sleeps when you're idle, hops when you finish something, and thinks when it's working. The app icon is Gemmy's real in-app sprite on a quest scroll, so the logo and the app always match.

## Download

Grab the latest build from the [Releases](../../releases) page:

| File | Use it for |
|---|---|
| `Level Up Setup 2.0.0.exe` | Normal install with a Start menu and desktop shortcut |
| `LevelUp.exe` | Portable, no install. Run it from anywhere. |

> [!NOTE]
> The builds are not code-signed yet, so Windows SmartScreen may show a warning. Click **More info → Run anyway**.

## Run from source

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
npm install
npm start
```

## Build the installers

```bash
npm run dist                                                   # NSIS installer -> dist/
npx electron-builder --win portable "-c.portable.artifactName=LevelUp.exe"   # portable exe -> dist/
```

The app icon is `build/icon.ico`. To regenerate the logo and icon from Gemmy's sprite:

```bash
pip install pillow
python tools/make-logo.py
```

This writes `logo-1024.png` (full logo with the wordmark), `logo-mark-1024.png` (text-free) and `icon-preview.ico` into `build/logo-preview/`.

## Project layout

| Path | What's in it |
|---|---|
| `index.html`, `themes.css` | The app UI, themes and Gemmy |
| `main.js`, `preload.js` | Electron main process |
| `focus.js` | Pomodoro focus timer |
| `world.js`, `world.css`, `bosses.js`, `minis.js` | Quest map, bosses and mini-bosses |
| `characters/` | One small file per hero. See [characters/README.md](characters/README.md) to add your own. |
| `assets/` | Theme art and branding |
| `tools/` | Validators and the logo generator |
| `tests/` | Python UI tests |

## Adding a hero

Every hero is a single file that draws on a shared pixel body, so proportions always match. Copy `characters/warrior.js`, edit it, register the script in `index.html`, then check it:

```bash
node tools/validate-characters.js
```

Full guide: [characters/README.md](characters/README.md).

## License

Released under the [MIT License](LICENSE). © 2026 Omar Gadelkareem.

<div align="center">
<sub>Made with pixels and too much coffee. Keep levelling up.</sub>
</div>
