# KeyRush

Learn contains 43 activities. The original 27 activities (eight lessons and one mixed review per keyboard row) retain their IDs and order. Sixteen additional activities cover capitals with opposite-hand Shift, top-row numbers, common punctuation on US QWERTY, and everyday text. New keys receive focused practice before mixed words and sentences; number and punctuation checkpoints plus a complete typing review reinforce the introduced keys. Existing progress is kept by lesson ID. Every activity uses the same untimed, two rounds at 95% accuracy mastery goal. Finger guidance highlights both the physical character key and the required Shift key for capitals and shifted punctuation. Keep Caps Lock off while practicing Shift.

Learn suggests an activity using browser-local mastery and mistake counts: start with F/J, finish a partially mastered activity, revisit practiced difficult keys, or continue the first unmastered activity in order. After completing the course it suggests full-keyboard review. Suggestions do not lock lessons or automatically start rounds, and update after completed practice.

Source files for Learn, Sprint, Arcade and Race live in `dist/`. Race adds a Worker backend in `worker/` and a shared D1 database. Generated output is in `dist/server/` and `dist/.openai/`; do not edit those directories.

Sprint offers Common words (the existing default), Sentences, Numbers & symbols, and JavaScript Code. Content changes restart the current attempt, preserve the selected 15/30/60-second duration, and wait for the first keystroke to start. Reset, retry, and switching modes retain the current content selection for the page visit. WPM uses five matching characters per word in every category. Completed results include the category in history and backups; existing word results keep their original labels. Progress filters Sprint trends, comparisons, best speed and average accuracy by content category, with trends and comparisons also separated by duration. Existing Learn, Arcade and Race behavior is unchanged.

Mobile layouts wrap duration/content controls and use larger touch targets and 16px form fields. Sprint results are positioned inside the game body so wrapped toolbars remain available. Learn and Sprint support on-screen text input; Race and Arcade explain their physical-keyboard requirement on small screens and link to suitable practice modes. Desktop layouts and game rules are retained. The keyboard skip link focuses the current mode tab without changing the route; mode links and lesson choices restore focus to visible controls. Sprint exposes the full practice text for screen-reader browsing and polite three-word cues that stay stable within each group. Race exposes a readable passage, and typing mistakes include invalid-input semantics and non-color cues. Progress history has a labeled, keyboard-focusable horizontal scrolling region. Existing reduced-motion preferences and visible focus styles remain supported. These improvements do not constitute a full assistive-technology or accessibility-conformance audit.

Sprint and Learn retain character nodes across keystrokes and update changed classes and cursors, rather than rebuilding entire prompts. Sprint tracks current matching-character totals incrementally and indexes its reading cues once per prompt. Leaving Sprint still resets an unfinished attempt; changing between other modes no longer regenerates hidden Sprint content. Learn skips unchanged finger-guide updates. Arcade schedules animation frames only while actively playing, canceling on pause, leaving the mode, hidden tabs, and game completion; resume resets the frame clock. These changes preserve scoring and game timing.

The car uses a full-resolution lossless WebP (1,463,718 bytes versus the original PNG's 2,084,242 bytes), verified with identical visible RGBA pixels. The original is retained at `assets/race-car-source.png`, outside the served build. Its garage preview loads lazily; audio remains loaded on demand. The old `/race-car.png` URL remains compatible. Build-generated SHA-256 ETags allow unchanged HTML, scripts, styles, and media to return empty 304 responses, while keeping revalidation on every reuse to avoid stale releases. Binary assets decode once per Worker isolate when needed; HEAD and matching validators skip decoding. Race API responses and polling rules are unchanged.

The Progress tab (`#progress`) saves up to 500 completed sessions in this browser, with the latest 20 shown in history. Sprint charts compare the latest 20 results of the selected duration. Existing lesson mastery and Arcade bests are read from their original storage keys; past sessions cannot be reconstructed. Progress is not synced across devices. When storage is unavailable, new results stay in memory for the current visit. Race results use the server's statistics and a room/player key to avoid duplicate entries from polling; abandoned races are excluded. Arcade practice runs appear in history but do not count toward personal bests.

The learning path on Progress shows seven collapsed section summaries with mastery counts and progress bars: Home Row, Upper Row, Lower Row, Capitals, Numbers, Punctuation, and Everyday Typing. Open a section to inspect its activities. Expanded sections stay open while using dashboard filters or switching tabs within the current page. This view reads existing lesson progress without changing it.

Progress feedback uses the latest five full Sprints of the selected duration for median WPM and mean accuracy. After ten matching Sprints it compares the latest five with the preceding five. Seven-day practice time sums durations of saved completed sessions across modes; unfinished attempts are excluded. New Learn rounds record foreground round duration, excluding time in other modes and hidden tabs. Historical untimed Learn rounds remain untimed. Difficult-key feedback uses the saved Learn mistake signals, not per-key accuracy rates. Suggested practice uses the same browser-local recommendation as Learn.

Progress can export a versioned JSON backup of sessions, lesson progress, and Arcade bests. Import validates a file (up to 2 MB) and shows a preview before confirmation. Merge keeps the newest 500 unique sessions, prefers local data for matching session IDs, and takes the higher lesson round/mastery/best values and Arcade bests. Repeated imports do not add duplicate progress. Local finger-hint preferences are retained. Files are processed in-browser; no account or upload is used, and race credentials are excluded. Storage write failures trigger rollback, with an explicit error if rollback cannot complete.

## Local development

1. `npm ci`
2. `npm run build`
3. `npm run dev`
4. Open `http://127.0.0.1:4173/#race` in two independent browser tabs to race two guests.

The preview uses Node 24's SQLite API and applies generated migrations to `.local/race.sqlite`. Rebuild and restart the preview after source edits. `npm test` covers the learning engine, arcade engine, and multiplayer server.

## Multiplayer rules

- Solo time trials start from Race or from a waiting lobby, without needing an opponent. Each trial has its own room, a three-second countdown, and the same server-verified typing, 120-second limit and reconnect grace as multiplayer. Solo rooms never enter public matchmaking or show competitive ranks or a winner podium. Completed trials and time-limit results appear in Progress with a Solo time trial label; leaving early saves no result. Trying again selects a different paragraph.
- One public queue; 2–4 guests per room. Existing rooms are preferred by the guest's last verified race speed. New guests are unranked.
- Guests can also create friend rooms and share a `#race?room=...` invitation. These rooms are excluded from public matchmaking. Anyone with the link can join while the room has a connected guest and a free slot; invitations expire one hour after creation.
- Friend rooms wait for the host to start with 2–4 connected guests. They use the same eight-second countdown, 3.5-second join cutoff, common passage and verified race rules. If the host leaves or disconnects beyond the grace period, another connected guest becomes host. A finished friend race needs a new room and link for the next race.
- Public races start eight seconds after the second join. Friend races start eight seconds after the host starts them. Joins close 3.5 seconds before the start, and the passage is released after the server start time.
- Race rooms draw from 40 paragraphs of similar length. Each guest session remembers its last assigned paragraph, including after leaving, and matchmaking avoids that paragraph for the next room. Everyone in a room still types the same text. A new guest session starts fresh; repeat avoidance may place returning guests in a separate waiting room.
- Server-authoritative typing, correction, completion, 120-second limit and 15-second reconnect grace. Press Backspace after an incorrect character.
- Clients send ordered, idempotent typing batches and receive room snapshots about every 700 ms plus network latency. This uses HTTP polling, not WebSockets. It is intended for a small initial audience; reassess database usage and a dedicated room coordinator before scaling.
- Finishes received within 250 ms share a rank. This reduces small timing differences, but network latency still affects finish timing.
- Guest tokens are scoped per browser tab and hashed on the server. Requests are rate-limited. Physical keyboards are required for racing.
- Public room snapshots expose only nicknames and race statistics. Browser storage holds guest credentials and the nickname preference; race state lives on the server.
- Finished and abandoned room data older than a day is cleaned during new session creation; inactive guest records expire after seven days. No chat, account system, permanent leaderboard, or bots.

## Database and deployment

Edit `db/schema.ts` and run `npm run db:generate` for schema changes. Review and commit Drizzle migrations. Never alter a migration already deployed; generate the next migration instead.

`.openai/hosting.json` identifies the existing Site and the logical `DB` binding. Publish the Worker build and `dist/.openai/drizzle/` together using Sites. The build embeds the frontend assets in the Worker, preserving the existing URL and all four sections.

### Cloudflare Workers

`wrangler.jsonc` configures the `keyrush` Worker and binds the Cloudflare D1 database as `DB`. The configured database is named `keyrush-db`; its ID must belong to the Cloudflare account deploying the Worker.

For the first deployment, run these commands from the project root:

```powershell
npm ci
npm run build
npx wrangler login
npx wrangler d1 migrations apply keyrush-db --remote
npx wrangler deploy
```

Alternatively, after applying the migrations, connect this GitHub repository through Cloudflare Workers Builds. Select branch `main`, use the repository root, set the build command to `npm run build`, and the deploy command to `npx wrangler deploy`. Use Worker name `keyrush` to match the configuration. Apply future database migrations before deploying code that requires them.

Cloudflare serves frontend assets from `dist`; `dist/.assetsignore` excludes the generated server and Sites metadata directories. API requests run through the Worker. Keep the exclusions when changing the build. This deployment creates a separate database from Sites and does not copy existing race data. Export browser-local progress from the old website and import it at the new address to preserve practice history.
