# Liberate

**A mobile app that turns real-life habits into a game: less screen time, more real life.**

Liberate gives you daily quests across fitness, nutrition, sleep, learning, mood and relationships. Completing them earns XP, streaks and chests. An AI coach can read your timetable or gym programme and plan your week around it.

Built for iOS and Android with Expo (React Native), TypeScript and Supabase. Available in French and English.

> **Status:** in active development, version 0.1. See [what is not finished yet](#project-status).

## Features

- **Daily quests** with XP, levels, streaks and reward chests
- **Personal plan** computed at sign-up: calories, macros, bedtime and weekly sessions
- **Guided workouts:** 7 training splits, adapted to your level and equipment
- **AI coach:** chat, plus import of a workout programme or timetable from a photo or PDF
- **Smart scheduling:** sessions are placed in the free slots of your calendar
- **Real map** of restaurants, sports grounds, gyms, pools and parks, based on OpenStreetMap
- **Friends:** search by username, 24-hour stories, private chat, reporting and blocking
- **Health data:** optional Apple Health and Health Connect integration
- **Focus mode:** turns on Do Not Disturb during a session on Android, with guided setup on iPhone

## Tech stack

| Layer | Technology |
| --- | --- |
| App | Expo SDK 58, React Native 0.88, React 19, TypeScript, Expo Router, Zustand |
| Native code | Local Expo module in Kotlin and Swift (`modules/liberate-focus`) |
| Backend | Supabase: Postgres, Row Level Security, Auth, Edge Functions |
| AI | Claude API, called only from the server |
| Maps | MapLibre, OpenFreeMap tiles, OpenStreetMap data through Overpass |
| Tests and delivery | Vitest, ESLint, EAS Build |

## Technical decisions

- **The AI key never reaches the phone.** Every AI call goes through a Supabase Edge Function, with daily limits per user to control costs.
- **AI output is treated as untrusted.** Imported documents become JSON that is checked by `parseImport`, then confirmed by the user before use.
- **Privacy by default.** Row Level Security limits which rows each user can read. Health profile data is stored on the server only after explicit consent, and data read from Apple Health or Health Connect stays on the device.
- **Local mode.** Without a backend configured, the app still runs and keeps its data on the device.
- **Health safeguards in code.** Weight loss is capped at 1% of body weight per week, calorie targets have a floor, and a target weight below a BMI of 18.5 is refused.
- **Protection for minors.** The minimum age is 15, and users aged 15 to 17 get stricter social settings.

## Getting started

```bash
git clone https://github.com/AnasBen94/Liberate-app.git
cd Liberate-app
npm install
npx expo start          # scan the QR code with Expo Go
npx expo start --web    # browser version
```

No `.env` file is needed to try the app in local mode. Calendar, health and focus features use native modules, so they need a development build (`npx expo run:ios` or `npx expo run:android`).

<details>
<summary><strong>Connect a Supabase backend</strong></summary>

1. Create a Supabase project.
2. Run the files in `supabase/migrations/` in order. The stories migration also uses `pg_cron`.
3. In the Magic Link email template, display `{{ .Token }}`: the app asks for this 6-digit code.
4. Deploy the functions and set the AI key:

   ```bash
   npx supabase functions deploy
   npx supabase secrets set ANTHROPIC_API_KEY=your_key
   ```

5. Copy `.env.example` to `.env`, then fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Never put the `service_role` key in the app.

</details>

## Tests

```bash
npm run typecheck
npm run lint
npm test
```

The unit tests cover the plan calculation, health safeguards, quests, scheduling, workouts, translations and social rules.

## Project structure

```
src/app/          screens (Expo Router)
src/features/     onboarding, today, training, journal, social and more
src/lib/          business logic, integrations and API clients
src/i18n/         translations
modules/          native Do Not Disturb module (Kotlin and Swift)
supabase/         SQL migrations and Edge Functions
```

## Project status

- **In-app purchases** are simulated. The interface is ready for RevenueCat, and the paywall is hidden in store builds.
- **Events** in the Outings tab are sample data.
- **AI coach** needs a connected backend. Without one, it gives local sample answers.
- **Store release** is in preparation. The steps are in [PUBLIER.md](PUBLIER.md) (in French).

## Author

Anas Ben Abdallah, founder of [Bridge](https://bridge-agency.eu)
