# Release test checklist (v3 beta)

## Setup
1. `npm install`, then `npm run build`.
2. In the Supabase SQL Editor, after your existing scripts (up to v5), run schema_v6_to_latest.sql.
3. Set data:
   - `update spots set owner_id = '<player id>' where id = '<spot id>';`
   - `update spots set country = '<country>' where id = '<spot id>';`
   - `update spots set images = array['https://...'] where id = '<spot id>';`
4. Keep `public/sw.js` and `public/offline.html` when you add your own public files.

Use two accounts (host and guest), one of them a court owner, plus one staff account.

## Money and data (test first)
- [ ] Host creates a 2v2 game: country, spot, date and time. A past time is rejected.
- [ ] Only the host sees "Invite a player". Guest gets the notification and push.
- [ ] Guest joins from the notification, and can also join manually.
- [ ] Court owner opens /owner: arrived, money received, confirm. Other users cannot.
- [ ] Staff creates an event at /admin/events with several courts and one entry fee.
- [ ] Staff changes a court score; the guest sees it update without reloading.

## Features
- [ ] Gallery stories: add, view, delete; a large photo is resized or rejected.
- [ ] Chat: "find a free 4v4 tomorrow", "Find me a game", microphone.
- [ ] Map: clusters split on zoom; "Map" on a card opens the popup; "Join" opens the spot.
- [ ] Lists load more when scrolled to the bottom.

## Screens
- [ ] Small phone: login and each sign-up step, dropdowns and calendar inside panels.
- [ ] Desktop: sidebar, card tilt, home carousel.
- [ ] Persian or Arabic: right-to-left layout and wording.
- [ ] Offline page (turn the network off and open a new page) and restricted page ("Try again" reloads).

## Report a problem
Page, account used, steps, expected result, actual result, and any error from the browser console or server log.
