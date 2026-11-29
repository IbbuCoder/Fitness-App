# 💪 Fitness App — Plan

**What it is:** A clean, simple website added to the phone home screen. It helps you get stronger, eat right and build habits. Works offline, and everything is saved on the phone with no account.

**Who it's for:** Personal app, just for me (no plans to expand). Total beginner, no equipment. Units in lbs.

**Rule #1:** Showing up 3x a week matters more than anything else in this app.

---

## 📱 The 4 screens

### 1. Today
- Today's task: a workout, or a stretch / "I moved today" on rest days
- Daily checklist: breakfast, meals, protein, water, sleep
- Glow Up checklist (see below)
- Daily streak 🔥 (rest days count too)

### 2. Workout (Mon / Wed / Fri, about 20–25 min)
5 bodyweight moves, each with levels:

| Move   | Level 1 (start)      | Next levels                     |
|--------|----------------------|---------------------------------|
| Push   | Wall / knee push-ups | Full push-ups → feet raised     |
| Legs   | Bodyweight squats    | Lunges → split squats           |
| Pull   | Table / towel rows   | Pull-ups (with a bar)           |
| Core   | Plank 20 sec         | Longer planks → harder versions |
| Glutes | Glute bridges        | Single-leg bridges              |

- Goal: 3 sets of 8–12 reps. Hit 12 on all sets → unlock the next level
- Tap to log reps, rest timer, form tip for each move
- Shows last time's numbers to beat

### 3. Food (no calorie counting)
- **Plate builder:** tap 🍗 protein, 🍚 carbs, 🥦 fruit/veg, 🥜 fats per meal → ✅ "full plate"
- **Food goals:** breakfast, 3 meals + 2 snacks, protein every meal, snack after workouts
- **Water tracker:** aim for about 8 glasses
- **Meal & snack ideas:** Indian, halal, non-veg + veg. Tagged "no cooking", "5 min", "ask parents"

**Protein foods (one every meal):**
- Chicken, mutton, fish, eggs (bhurji, boiled, omelette), keema
- Dahi/curd, paneer, milk, lassi, chaas
- Dal, rajma, chole/chana, moong sprouts, soya chunks

**Breakfast:** egg bhurji + roti, paratha + curd, poha + peanuts, upma, idli/dosa + sambar, besan chilla
**Snacks:** boiled eggs, roasted chana, peanut chikki, makhana, banana + milk, sprouts chaat, dry fruits
**After workout:** glass of milk or banana shake
**Full plate example:** roti/rice + chicken/dal/paneer + sabzi + curd ✅

### 🌙 Ramadan mode (toggle on/off)
- Workouts move to after iftar (lighter sessions, or a short one before iftar)
- Food tab switches to **suhoor** and **iftar** meal ideas (e.g. suhoor: eggs, oats, paratha + curd, dates; iftar: dates + water first, then a full plate)
- Water tracker counts glasses between iftar and suhoor
- Streak doesn't break on rest days during Ramadan

### 🧴 Glow Up (daily checklist on Today screen)
- 🧼 Face washed (AM / PM)
- 🧴 Moisturiser + sunscreen
- 🦷 Brushed + flossed
- 🧍 Posture check
- 🚿 Showered
- Healthy skin, not "fairer" skin: no fairness creams
- No bone smashing, crash diets or supplements

### 4. Progress
- Personal records (max push-ups, longest plank, …)
- Levels unlocked and badges
- Workout streak and food streak
- Monthly height and weight check-in (monthly, not daily)

---

## 🔔 Notifications
- Rest timer alert (sound + notification) when the app is open
- Daily reminders: "Add to Calendar" button makes a calendar file with workout + evening-check reminders, so the iPhone Calendar sends the notifications. Or use a Shortcuts automation.
- **Dynamic Island / Live Activities:** not possible. They only work in native iPhone apps, not websites.

## 🛟 Safety
- 3-min warm-up before every workout
- "Sharp pain?" button: try the easier level or skip the move today

## 🛠 Tech
- Installable website (PWA) that works offline, plain HTML/CSS/JS with no build step
- Data stored on the device (localStorage) with a backup/restore button and a monthly backup reminder
- Free hosting (GitHub Pages or Vercel)
- Clean, minimal, phone-first design

## 🚀 Later (not v1)
- Dumbbell and gym exercises
- Sleep tracking details
- Stretch routine library
- Custom workouts

## ✅ Decided
- Name: **Level Up**
- Theme: dark with green accent
- Training days: Mon / Wed / Fri (changeable in settings)
- 16 badges (workouts, streaks, levels, food, water, glow up, check-in, backup)
