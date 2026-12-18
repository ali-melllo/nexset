# Volleyball Crew

A private volleyball community app (installable PWA) built with Next.js 15 (App Router), React 19, strict TypeScript, Tailwind CSS v4, Framer Motion, shadcn/ui (Select), Lucide, next-themes, Poppins and **Supabase** (Auth, Postgres, Realtime). Brand colors come from a Mikasa ball: blue and yellow, on white or black backgrounds.

## 1. Set up Supabase

1. Create a free project at https://supabase.com.
2. **SQL Editor > New query**: paste all of `supabase/schema.sql` and run it. It is safe to re-run. It also creates the sign-up and login functions.
3. **Project Settings > API**: copy the Project URL and the anon public key.
4. Copy `.env.example` to `.env.local` and fill it in:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
5. `npm install` then `npm run dev` (http://localhost:3000).
6. To share, deploy (for example on Vercel), add the same two environment variables, and send the link. Everyone creates their own account on the Sign up tab.

If something is misconfigured, a banner explains it.

## 2. Accounts

- Just a **unique username and a password**. No email, no Supabase Auth, no email limits. Usernames are 3 to 20 characters (letters, numbers, underscore, stored lowercase); passwords at least 6.
- Two Postgres functions, `signup_user` and `login_user`, do the work. Passwords are hashed with bcrypt in a private `accounts` table that the browser can never read. Signing up also creates your player automatically.
- Taken usernames and wrong passwords show a clear message on the login form.
- The logged-in user is kept in this browser (`localStorage`), and every route redirects to `/login` when logged out. The header shows your username with a shadcn Select (My crew, Log out).
- Honest security note: this is a lightweight gate for a private friend group. The game tables are open to the public anon key, so someone who has your Supabase URL and key could edit game data through the API. Keep your link private. Real per-user security would need Supabase Auth or a custom JWT.
- There is no password reset. Delete the row in the `accounts` table (and its player) so the person can sign up again.
- Upgrading from the email version: re-run `supabase/schema.sql`, then optionally run the cleanup line at the bottom to remove old players without accounts. Everyone signs up again with a username.

## 3. Features

- **Look and feel:** dark theme by default (switchable), skeleton loading placeholders on every data screen, Mikasa blue and yellow accent colors, light and dark themes, Poppins everywhere, smooth appear-in-view on every section, animated lists (crew and schedule), a playful route progress bar (a bouncing volleyball rolls along it), and a sidebar on desktop.
- **Mobile bottom navigation:** lives in the root layout outside the page shell, with a sliding highlight and animated icons on each navigation.
- **Home:** hero photo, live countdown to the next game that has not started, confirmed count, game type badge, Join next game, top three.
- **Schedule:** seven days, your availability (Available / Maybe / Can't), who has not answered, best-day highlight. **Confirm game** asks for the game type: **3v3, 4v4 or 6v6**. Once confirmed the type is fixed. Only the person who confirmed it can cancel it.
- **Court:** opens for the confirmed game and uses its type. The type buttons are shown but disabled, so nobody can choose or change it. Without a confirmed game the page explains how to create one. Modes: Pick your position, Team formation (picker), random teams, clear, bench, no duplicate players.
- **Live scoreboard:** 3D flip-card digits, 25 points (15 in a deciding set) win by 2, best of 3 or 5, set history, stored globally in one database row and shared live between devices (points are applied atomically inside Postgres), and "Save result" which adds a game and a win or loss to each player on the court.
- **Crew** and **Leaderboard** (wins, games, win rate, MVPs, streak) with empty states.
- **PWA:** web app manifest, 192 and 512 px icons, theme color, Apple touch icon, and a service worker (`public/sw.js`) that caches the app shell and static assets and falls back to the last loaded page when offline. Supabase data always needs a connection.
  - The service worker only registers in production: `npm run build && npm start`.
  - Installing needs HTTPS (any deployment) or localhost. On iPhone: Share > Add to Home Screen. On Android/desktop Chrome: Install app.

## 4. Data model (`supabase/schema.sql`)

| Table | Purpose |
|---|---|
| `players` | One row per user (id = auth user id) with stats |
| `availability` | Day + player + status |
| `games` | Confirmed days with their fixed `format` (3v3, 4v4, 6v6) and creator |
| `court_slots` | Day + slot (`A1`, `B3`, ...) + player, one slot per player per game |
| `live_match` | Live scoreboard state (row `main`) |

There are no custom API routes: the browser uses Supabase's REST API and Realtime, so all devices stay in sync.

## 5. Not built yet
Game list and detail pages, player profile editing, stats charts, MVP voting, achievements, activity feed, photo gallery, challenge generator, drinks wheel, skill-balanced teams, password reset.

## 6. Layout
```
supabase/schema.sql            tables, policies, realtime
src/lib/{supabase,auth,store}  client, auth context, data context and actions
src/lib/formats.ts             3v3 / 4v4 / 6v6 court definitions
src/components/                Shell, BottomNav, NavProgress, UserMenu, Court, AnimatedList, ui/select
src/app/                       /, /login, /schedule, /court, /players, /leaderboard, /scoreboard, manifest.ts
public/{sw.js,icons}           PWA files
```

## Troubleshooting
- `column court_slots.day does not exist`: you have the old court table. Re-run `supabase/schema.sql` once; it migrates the table (saved court positions are cleared).
- Score not syncing or `Could not save the point`: re-run `supabase/schema.sql` so the `live_score` function and policies exist, then reload.


---

# Update 1: Explore, Events, Teams, Profile, Tournament tree

## Run the new database file
After `supabase/schema.sql`, open the SQL Editor and run **`supabase/schema_v2.sql`** once (safe to re-run). It adds profile columns, `events`, `event_registrations`, `teams`, `tournaments`, `tournament_matches`, the join/cancel/payment functions, and demo data (the **Tehran Volleyball Crew Open on 13 June 2027**, 8 teams, a finished Spring Cup and the empty 2027 bracket). Pages show a clear message if it has not been run.

## What is new
- **Home:** the top-three card is replaced by a 3D card stack. Drag the front card sideways to send it to the back, tap it to open. Cards come from `src/config/explore.ts`.
- **Explore (`/explore`, replaces the old Crew tab):** a 3D coverflow carousel plus a list of every section. The old Crew page is still at `/players`, reachable from Explore. The bottom bar now has **Profile** instead of Live; the live score card lives in Explore.
- **Events (`/events`, `/events/[id]`):** event cards and a full detail dashboard (overview, schedule, rules, prizes, venue with a Google Maps navigation button, players, capacity). **Join** creates a registration with a reference code. **Payment is manual** with the organizers (not in the app): the payment card shows the fee and code, "I have paid" marks it as waiting, and the organizers will confirm it from the admin panel (coming). Players cannot mark themselves as paid: registrations can only be changed through the database functions.
- **Teams (`/teams`, `/teams/[id]`):** ranked team cards and a detail page with a win-rate ring, sets bar, recent form, match results and roster.
- **Tournament tree (`/tournament-tree`):** read-only brackets with results and a champion banner. The route is spelled `tournament-tree`.
- **Profile (`/profile`):** your card, rank, win rate, streak, availability, your events, edit sheet (nickname, bio, city, role, number, avatar color, photo upload resized in the browser and stored in the database), install button and log out.
- **Install button:** the install modal now shows a direct **Install App** button wherever the browser supports it (Android, Chrome, Edge, desktop). iOS cannot install from a button, so it keeps the Add to Home Screen steps. The same button is on Explore and Profile. A 192 px icon was added so Chrome accepts the app as installable.

## Still coming (cards show a "Soon" badge)
Spots map, Gallery, Learn (workouts and progress), Team manager registration with payment step, the assistant chat (OpenRouter), push notifications, and the admin panel. Flip `soon` in `src/config/explore.ts` when each page ships.


---

# Update 2: Spots, Gallery, Learn, Team manager, Assistant, Notifications

## 1. Install and run the new database file
```bash
npm install            # adds leaflet and web-push
```
In the Supabase SQL Editor run **`supabase/schema_v3.sql`** (after `schema.sql` and `schema_v2.sql`; safe to re-run). It adds spots (8 example Tehran courts, edit or replace them), gallery photos, learning progress, manager applications, managers and push subscriptions.

## 2. Environment variables (`.env`, also add them on your host)
See `.env.example`.
- `OPENROUTER_API_KEY` (+ optional `OPENROUTER_MODEL`) for the assistant. The key stays on the server (`/api/chat`).
- Push: run `npx web-push generate-vapid-keys`, then set `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, and `SUPABASE_SERVICE_ROLE_KEY` (server only). Optional `PUSH_SECRET` for your own announcements.

## 3. What each page does
- **Spots (`/spots`)**: Leaflet map with dark and light tiles that follow the theme, cute pins, and popups with a picture, rating, courts, surface, price, hours, features and a **Navigate with Google Maps** button. "Near me" uses your location and sorts the list by distance. Spots without a photo get a generated illustration; set `image_url` in the `spots` table to use a real photo.
- **Gallery (`/gallery`)**: a 3D polaroid album you swipe, a grid of all photos, a viewer, and **Add photo** (resized in your browser, stored in the database). You can delete your own photos.
- **Learn (`/learn`)**: body workouts and volleyball drills, each with steps you tick off. Progress is saved per player and shown on your Profile (rings, percentages, sessions completed).
- **Team manager (`/auth-team`)**: stepper (Manager, Team, Players, Payment). Submitting creates an application with a reference code. **Payment is manual** with the organizers; the player taps "I have paid". Phone numbers and applications cannot be read from the browser.
  - To approve (you, in the SQL Editor): `select approve_manager('<application id>');` This creates the team page with the roster, makes the player a manager and marks the payment as paid. Find ids with `select id, team_name, payment_status from manager_applications where status = 'pending';`
  - Managers are listed in the read-only `managers` table, so the app can later show manager-only features. Nobody can make themselves a manager from the browser.
- **Assistant**: the person icon on Home (and the Explore card) opens a chat that answers questions about the app through OpenRouter. It is limited to 30 messages per hour per visitor.
- **Notifications**: Profile > Notifications turns push on for that device. The crew gets a message when someone confirms a game. Send your own announcements:
  `curl -X POST https://YOUR-SITE/api/push/notify -H "content-type: application/json" -H "x-push-secret: $PUSH_SECRET" -d '{"kind":"custom","title":"Game tonight","body":"20:30 at Vanak","url":"/schedule"}'`
  Push needs the production build (the service worker only runs there: `npm run build && npm start`) and HTTPS. On iPhone it works after the app is added to the Home Screen (iOS 16.4 or newer).
- **Removed**: the Live score card was removed from Explore because the `/scoreboard` page is no longer in this project.

## 4. Not included
The admin panel (as requested). Until then use the SQL Editor for approvals, events, teams and spots.


---

# Update 3: security, payments, storage, search

## Run order
1. `npm install` (adds the AWS S3 SDK and `qrcode`).
2. SQL Editor: run `supabase/schema_v4_security.sql` (after schema, v2 and v3). It is repeatable and keeps your data. It **replaces every old row-level-security policy** and revokes direct access, so run it together with deploying this version.
3. Fill the new variables in `.env` (see `.env.example`): `SUPABASE_SERVICE_ROLE_KEY`, the `S3_*` group, optional `RESTRICTED_COUNTRIES`.
4. Supabase > Authentication > Providers/Settings: turn **off "Allow new users to sign up"** so accounts can only be created through `/api/auth/signup` (the server).
5. Make yourself admin once (after signing up or logging in): `insert into user_roles (user_id, role) select user_id, 'admin' from players where username = 'YOUR_USERNAME';` Use role `organizer` for event staff.
6. S3 bucket: allow public read of `avatar/*` and `gallery/*`, and a CORS rule that allows `PUT` from your site with the `Content-Type` header. Optionally also add a bucket policy limiting object size to 100 KB.

## What changed
- **Identity**: Supabase Auth sessions. Usernames map to an internal address, accounts are created by the server (no email, no confirmation mails). Old accounts are migrated automatically on their first login (the old password is checked on the server) and keep all their data. The database knows who you are from your token (`me()`), never from anything the browser sends.
- **RLS and roles**: every table has strict policies. Roles: `admin`, `organizer` (table `user_roles`), `manager` (table `managers`), `player`. Players can only write their own availability, progress and court spot; games can be changed only by their creator or staff; the game type is locked after confirming; events, teams, spots and brackets are staff-only; payments, applications, phone numbers and push keys are reachable only through functions.
- **Payments**: three flows (manager registration, event entry, spot booking), each with a reference code and the statuses unpaid, awaiting, paid. Players can only move their own item to "awaiting". Staff confirm or reject from **Admin** (user menu), the database refuses self-confirmation, and every decision is written to the audit log. Manager payments need an admin.
- **Bookings**: Spots > Book (date, start, hours), conflicts blocked in the database, free spots confirm instantly, "My bookings" at the bottom of Spots.
- **Uploads**: photos are resized in the browser to 100 KB or less, uploaded straight to S3 with a presigned URL whose type and size are signed, then verified on the server (owner folder, size, type and real file signature). Only verified URLs reach the database.
- **Rate limits and audit**: database-backed limits on sign-up, claim, uploads, chat, notifications, joining, booking and payments. Staff changes to events, teams, spots and brackets, payments, uploads and sign-ups are logged (`audit_logs`, readable by admins on the Admin page).
- **Region check**: before anything is shown the app checks the country (`RESTRICTED_COUNTRIES`) and whether the servers are reachable, and shows VPN instructions if not.
- **Sign-up**: four short steps (account, about you, your game, privacy). Public profile at `/u/username` with QR code and privacy switches (stats, teams, bio, city).
- **Search**: debounced server-side search, filters and "load more" on Events, Teams, Managers, Spots and Crew profiles. Rankings moved into Explore with search, role and city filters, a compare mode and per-player stats.
- **Events**: Awards and Sponsors sections; the Bracket button shows only that event's tournament.
- **Learn**: 16 sessions with skill categories and difficulty filters; progress is per player.
- **Manager registration**: step 3 can search existing profiles.

## Not included
The global Games redesign (create games from a Spot, game pages, per-game scoreboard and court) and a full event management console are not part of this update. Schedule and Court still work as before, now under the new security rules.

## v5 changes (games at spots)

Run `supabase/schema_v5_games.sql` in the Supabase SQL Editor (after the v1 to v4 files). Then:

- **Bottom nav:** Home, Spots (map, 2nd), Games (list, middle), Explore, Profile. `/schedule` and `/court` redirect to `/games`.
- **Spots and games are linked.** A game always happens at a spot. Spots can be indoor or outdoor and have free or paid entry (`price_toman`). `/games` lists games with search and filters (place, entry, type, time, my games, past). `/spots` shows the map; popups and cards have Details, Create game and Navigate. `/spots/[id]` and `/games/[id]` show everything including a map.
- **Join, leave, create:** anyone can join or leave. One create form (`CreateGameSheet`) opens from the map, the games list and a spot page. If the host leaves, the next player becomes host.
- **Per game:** the 3D court and the live scoreboard live in each game page (`/games/[id]`). The host (or staff) arranges teams and keeps the score; everyone else sees it live.
- **Team setup, step 3:** search existing profiles or add by name. Profile players keep their link, and can leave from the team page.
- **Region restriction:** `src/middleware.ts` reads Vercel's `x-vercel-ip-country` and `x-vercel-ip-country-region` headers. Set `RESTRICTED_REGIONS` (`IR` for a country, `IR-07` for one region). Open `/api/region` on your deployed site to see what Vercel detects. The headers do not exist on localhost; use `GEO_OVERRIDE=IR-07` to test locally.
- **Photo upload:** now goes through the server (`/api/upload`). Create a public bucket in Supabase > Storage and set `STORAGE_BUCKET`. No S3 keys needed.
