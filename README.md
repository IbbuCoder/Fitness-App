# Level Up 💪

A personal fitness website you add to your phone's home screen: bodyweight strength workouts with levels, a no-counting food tracker, glow-up habits and progress. Works offline. All data stays on the phone.

See [PLAN.md](PLAN.md) for the full plan.

## Put it online (GitHub Pages)
1. On GitHub: **Settings → Pages**
2. Source: **Deploy from a branch**, pick the branch with the app and the **/ (root)** folder, then Save
3. After a minute it's live at `https://<your-username>.github.io/Fitness-App/`

## Install on iPhone
Open the link in **Safari** → **Share** → **Add to Home Screen**. Open it from the home screen, then use ⚙️ Settings to turn on notifications and add calendar reminders.

## Updating the app
When you change any file, bump `VERSION` in `sw.js` (e.g. `levelup-v2`) so phones pick up the new version.

## Files
- `index.html`: page shell + tab bar
- `styles.css`: look and feel
- `data.js`: exercises, food ideas, tips (edit this to change content)
- `app.js`: app logic
- `sw.js`: offline support
- `manifest.webmanifest` + `icons/`: home-screen app info
