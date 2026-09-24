# KeyRush

Source files for Learn, Sprint, Arcade and Race live in `dist/`. Race adds a Worker backend in `worker/` and a shared D1 database. Generated output is in `dist/server/` and `dist/.openai/`; do not edit those directories.

The Progress tab (`#progress`) saves up to 500 completed sessions in this browser, with the latest 20 shown in history. Sprint charts compare the latest 20 results of the selected duration. Existing lesson mastery and Arcade bests are read from their original storage keys; past sessions cannot be reconstructed. Progress is not synced across devices. When storage is unavailable, new results stay in memory for the current visit. Race results use the server's statistics and a room/player key to avoid duplicate entries from polling; abandoned races are excluded. Arcade practice runs appear in history but do not count toward personal bests.

## Local development

1. `npm ci`
2. `npm run build`
3. `npm run dev`
4. Open `http://127.0.0.1:4173/#race` in two independent browser tabs to race two guests.

The preview uses Node 24's SQLite API and applies generated migrations to `.local/race.sqlite`. Rebuild and restart the preview after source edits. `npm test` covers the learning engine, arcade engine, and multiplayer server.

## Multiplayer rules

- One public queue; 2–4 guests per room. Existing rooms are preferred by the guest's last verified race speed. New guests are unranked.
- Eight seconds from the second join until start; joins close 3.5 seconds before the start. The passage is released after the server start time.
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
