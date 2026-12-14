# Chip Table

Poker chip tracker for home games. You deal real cards; everyone bets from their phone.

- `public/` is the mobile web client (vanilla JS)
- `api/room.js` is the single API endpoint (state + actions)
- `lib/game.js` is the betting engine: blinds, turn order, min-raise, all-ins, side pots
- `public/scene.js` draws the 3D table, chips and room, and runs the animations
- `lib/store.js` stores rooms in Upstash Redis (`KV_REST_API_URL`/`KV_REST_API_TOKEN`). Without those variables it uses the Vercel Runtime Cache, or memory when run locally.

Local: `npm run dev` → http://localhost:3000
