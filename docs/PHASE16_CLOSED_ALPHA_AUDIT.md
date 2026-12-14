# Phase 16 — Closed Alpha Readiness & Full-Game Integration Audit

**Project:** Yu-Gi-Oh! GX: Duelist Unbound (`marisouthern6-design/alpha`)
**Date:** December 14, 2026
**Readiness Classification:** **INTERNAL TEST READY** (See §7 for exact promotion gate to `PRIVATE ALPHA READY`)

---

## 1. System Inventory & Dependency Map

| Layer | Primary Modules | Upstream Dependencies | Downstream Consumers / Persistence |
|---|---|---|---|
| **Entry & Shell** | `src/App.tsx`, `src/main.tsx`, `index.html` | `TitleScreen`, `CharacterCreator`, `OverworldView`, `OnlineHub`, `EndlessMode`, `OptionsModal` | `localStorage` (`saveSystem`, `canonicalCharacter`, `modeStorage`) |
| **Canonical Identity** | `src/systems/canonicalCharacter.ts` | `normalizeAppearance`, `STARTER_DECKS`, `modeStorage` | Story sync (`syncStorySaveWithCanonical`), Online `accountSecret` (`duelist_unbound_online_secret_v1:<id>`), Title loadout |
| **Story Campaign** | `src/data/campaign/*`, `src/systems/storyMissionSystem.ts`, `src/systems/questSystem.ts` | `MAPS`, `NPCS`, `CARD_BY_PASSCODE`, `stampCardHistory` | 11 Sagas (`prologue` + `saga_1..10`), 80 Main Missions, 30 Character Episodes, 3 Endings (`liberation_unbound`, `synthesis_reconciled`, `bastion_covenant`), Post-Game Contracts, NG+ |
| **World & NPCs** | `src/data/maps/*`, `src/data/maps.ts`, `src/data/npcs.ts`, `src/data/buildingRegistry.ts`, `src/engine/tilesetRenderer.ts` | Tile collision rules, interior/stair transitions, time/weather state | 167 maps, 112+ NPCs with daily schedules, `OverworldView` |
| **Card DB & Frames** | `src/data/tcgCards.ts`, `src/data/importedGxCards.json`, `src/systems/cardFrameTheme.ts`, `src/components/PixelCard.tsx` | Official TCG/Anime metadata (`source` tag) | 3,239 cards, 11 centralized frame themes, 5+ starter decks, `DeckBuilder`, `CardShopModal`, `DuelArena` |
| **Duel Engine** | `src/engine/duelEngine.ts`, `src/engine/duelActions.ts`, `src/components/DuelArena.tsx`, `src/components/DuelCoinTossOverlay.tsx` | `CARD_BY_PASSCODE`, `deckValidation`, `audioEngine` | Traditional card-based duel UI (no active-duel 3D monster holograms), 24k gold Coin Toss, PvE AI & PvP server-authoritative relay |
| **Endless & Roguelike** | `src/systems/endlessSystem.ts`, `src/systems/modeStorage.ts`, `src/components/EndlessMode.tsx`, `src/components/EndlessExpeditionView.tsx` | `STARTER_DECKS`, `NPCS`, `duelEngine` | Isolated `EndlessRecords` storage (Classic, Roguelike Expedition, Boss Gauntlet, Daily/Special Challenges) |
| **Achievements & Titles** | `src/data/titleCatalog.ts`, `src/systems/titleSystem.ts`, `src/components/TitleVaultModal.tsx` | Story flags, `npcDuels`, `finisherCounts`, `merchantStats`, Endless records | 278 titles, 10 progression tracks, 12 hidden titles (masked until earned), 8 seasonal titles |
| **Multiplayer Server** | `server.ts`, `src/systems/onlineClient.ts`, `src/components/OnlineHub.tsx`, `src/data/onlineWorldData.ts`, `src/data/tournamentData.ts` | Express + `ws` (`verifyClient`), HMAC session tokens, `duelActions`, `validateDeckDefinition` | `.data/online_state.json`, `.data/online_players.json`, `.data/online_secrets.json` (+ `.bak` backups), 100-player shards + automatic overflow |

---

## 2. Issue Registry & Verified Fixes

| ID | Severity | Issue Found | Fix Applied & Verified |
|---|---|---|---|
| **P0-1** | **P0 Critical** | `ONLINE_RANK_TIERS` (`diamond_legend`) and `COMPETITIVE_DIVISIONS` (`king_of_games`) awarded the prestige title **`"King of Games"`** upon reaching 1500 RP, bypassing `king_of_games_supreme`. | Renamed 1500+ RP rank tier title to **`"Diamond Sovereign"`** (`src/data/onlineWorldData.ts`, `server.ts`) and division unlock title to **`"Circuit Grandmaster"`** (`src/data/tournamentData.ts`). Verified in `verify_phase16.ts`. |
| **P1-1** | **P1 High** | `server.ts` closed superseded duplicate WebSocket sessions with close code `1000`, causing `OnlineWorldClient` (`ws.onclose`) to auto-reconnect in an infinite kick-war loop between open browser tabs. | Changed `server.ts` (`existingSocket.close(4002, 'Replaced by new session')`) and handled `ev.code === 4002` in `src/systems/onlineClient.ts` (`closedManually = true` + user notice), stopping auto-reconnect loops while allowing manual Reconnect. Verified in `verify_phase16.ts`. |
| **P1-2** | **P1 High** | Online `/api/online/auth` accepted any `characterId` string without credential binding, allowing a malicious client to impersonate another player's `characterId`. | Added per-device/character `getOrCreateCanonicalOnlineSecret` (`src/systems/canonicalCharacter.ts`), sent `accountSecret` from `onlineClient.ts`, and bound SHA-256 secret hashes in `.data/online_secrets.json` inside `server.ts` with `crypto.timingSafeEqual` verification (`403` on mismatch; backward-compatible when omitted by automated test harnesses). Plaintext secrets are never stored in `online_players.json` or broadcast in `selfLedger`. |
| **P1-3** | **P1 High** | `server.ts` lacked `ALLOWED_ORIGIN` CORS checks, WebSocket upgrade origin validation (`verifyClient`), and auth/pack rate limiting. | Added configurable `ALLOWED_ORIGIN` CORS middleware, WS `verifyClient` origin enforcement (`403`), sliding-window IP rate limiters on `/api/online/auth` and `/api/economy/open-pack`, and safe response headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, intentionally preserving iframe compatibility). Verified HTTP + WS `403` in `verify_phase16.ts`. |
| **P1-4** | **P1 High** | `migrateSave()` in `src/systems/saveSystem.ts` indexed `safeMap.tiles[rawPos.y][rawPos.x]` without verifying finite integer coordinates, risking a startup `TypeError` on corrupted/NaN save positions. | Added `Number.isInteger(rawPos.x) && Number.isInteger(rawPos.y)` checks before indexing tiles, safely recovering corrupted saves to `defaultSpawn`. Verified with `NaN`/`undefined` coordinates in `verify_phase16.ts`. |
| **P1-5** | **P1 High** | `CIRCUIT_EVENTS` (`monthly_kaiba_dome_bo3`) granted `"Kaiba Dome Contender"`, colliding with 3-tournament Title Catalog entry `tourney_story_triple`. | Updated `monthly_kaiba_dome_bo3` event title in `src/data/tournamentData.ts` to `"Kaiba Dome Champion"` (`verify_phase16.ts` checks all circuit events for collisions). |
| **P2-1** | **P2 Medium** | `CardShopModal.tsx` invoked `recordCanonicalMerchantTx(...)` inside React `setState` updater callbacks (`buyPack` / `buyDraftPack`), risking double-counting under React StrictMode. | Moved `recordCanonicalMerchantTx(...)` outside state updater functions in `CardShopModal.tsx`. |
| **P2-2** | **P2 Medium** | `DuelCoinTossOverlay.tsx` coin artwork had asymmetrical inner ring offsets, tilted wing/crest placements, and static outer rings; `DuelArena.tsx` Fusion Picker & Victory modals lacked scrollable height bounds on short viewports. | Redesigned `DuelCoinTossOverlay.tsx` `CoinFaceSvg` with true bilateral symmetry (`(80,80)` geometry, 48-tooth milled collar, 32-dot filigree ring, mirrored winged crown + Millennium Eye `HEADS`, upright centered `"IT'S TIME / TO DUEL"` + 180°-symmetrical vortex `TAILS`) and added viewport-safe scrollable modal wrappers to `DuelArena.tsx`. |

---

## 3. Duel Coin Flip Redesign Summary (`src/components/DuelCoinTossOverlay.tsx`)

- **Preserved Contract & Accessibility**: Keeps `playerName`, `playerAppearance`, `opponentName`, `opponentAppearance`, `mySide`, `fastForward`, `canCallCoin`, `opponentCallingName`, `serverCoinResult`, `onRequestServerToss`, and `onComplete` unchanged; keeps 3D `perspective(960px)` spin physics, particle burst, audio cues, `[1/2/Left/Right/Enter]` keyboard shortcuts, gamepad support, and `prefers-reduced-motion` instant resolution.
- **Visual Craft**:
  - `HEADS`: Precision 24k gold 48-tooth milled collar, 32-dot filigree ring centered on `(80,80)`, concentric `r=53`/`r=55` rings, mirrored twin-wing royal crest, centered Millennium Eye emblem with deep indigo jewel center, and curved `"HEADS"` plaque.
  - `TAILS`: Matching 24k gold rim/filigree collar, 180°-symmetrical orbital starfield & vortex curves, centered upright `"IT'S TIME / TO DUEL"` crest, and matched `"TAILS"` plaque.
  - Compact miniature `CoinFaceSvg` icons embedded on both `HEADS` and `TAILS` call buttons; modal uses `max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden` so controls stay reachable on `1280x720` and `390x844`.

---

## 4. Automated Verification Results

All five TypeScript/server verification suites executed directly against the final code:
- `npx tsx scripts/verify_phase16.ts` — **PASS** (80 missions, 30 episodes, 3 endings, post-game & NG+, 3,239 cards, 11 frames, competitive banlist, Endless/Roguelike, Duel Engine, `migrateSave` NaN guard, mode isolation, zero title collisions, `ALLOWED_ORIGIN` HTTP/WS `403`, `accountSecret` spoofing `403`, duplicate session kick `4002`, unearned `King of Games` rejection, malformed WS resilience, secret isolation).
- `npx tsx scripts/verify_titles_250.ts` — **PASS** (278 titles, 10 tracks, 12 hidden masked titles, 8 seasonal titles, 0 invalid rewards, idempotent local grants, authoritative server `title_equip` & anti-exploit P2P trades).
- `npx tsx scripts/verify_phase12.ts` — **PASS** (canonical migration, duel redaction, concurrent dual-client PvP/tournaments/trades, JSON persistence).
- `npx tsx scripts/verify_phase13.ts` — **PASS** (10→100 player load tier: 0 dropped packets, join `509ms`, move p95 `69.69ms`, chat p95 `1.68ms`, heap `60.4MB`, 101st World #2 overflow, party anti-split, living world & club/dorm systems).
- `npx tsx scripts/verify_phase14.ts` — **PASS** (11 card frames, Schema v2 migration, Bo3/Fusion Rush/5-match calibration/leaderboards, 10→100 load + 101st overflow: 0 dropped packets, move p95 `85.9ms`, rss `214.8MB`).

---

## 5. Production Deployment & Persistence Guide

### Environment Variables (`.env.example`)
- `PORT=3000` — HTTP/WS server port (`0.0.0.0:3000`).
- `NODE_ENV=production` — Enables pre-built static `dist/` serving in `server.ts` via `npm run build` + `npm start`.
- `SESSION_SECRET` — Cryptographic HMAC key for online session tokens (generate >=32 random bytes in production; ephemeral dev key is generated only if unset).
- `ALLOWED_ORIGIN` — Comma-separated allowlist of exact client origins (e.g. `https://alpha.example.com`) enforced on both HTTP CORS and WebSocket upgrades.
- `DISABLE_HMR=true` — Keeps WebSocket upgrades exclusive to `/ws` multiplayer traffic.

### Persistence Architecture Warning (Important!)
`server.ts` writes authoritative multiplayer data atomically (temp write + `.bak` backup) to local JSON files:
- `.data/online_state.json`
- `.data/online_players.json`
- `.data/online_secrets.json`

**In ephemeral container environments without a persistent disk volume or external database, container restarts/redeploys wipe `.data/`.** Before opening a persistent external Closed Alpha where player RP, decks, clubs, and titles must survive redeploys, mount a persistent volume at `/app/applet/.data` (or configure `DATA_DIR` / migrate ledgers to a managed database).

---

## 6. Visual / Viewport QA & Container Limitations

- Static layout & responsive overflow review verified `flex-col`, `min-h-0`, `max-h-[calc(100dvh-...)]`, and `overflow-y-auto` across `TitleScreen`, `CharacterCreator`, `OptionsModal`, `TitleVaultModal`, `CardShopModal`, `DuelCoinTossOverlay`, `EndlessMode`, `OnlineHub`, `DeckBuilder`, and `DuelArena` (fixing Fusion Picker & Victory/Defeat modal scroll bounds in `DuelArena.tsx`).
- **Limitation**: No Chromium / Playwright binary is pre-installed in this container (`which chromium google-chrome playwright` returned none), so automated screenshot diffing was not performed in headless Chromium; manual browser visual pass on desktop (`1280x720`) and mobile (`390x844`) is included in the playtest checklist below.

---

## 7. Private Closed-Alpha Playtest Checklist

1. **Startup & Character Flow**: Launch app → Title Screen → Create canonical character → confirm starter deck & heirloom save cleanly → reload browser → confirm Continue restores position/deck.
2. **Duel & Coin Flip**: Start a duel → verify redesigned symmetrical gold `HEADS`/`TAILS` coin flip (`fastForward` off and on) → play Normal Summon, Spell/Trap, Fusion Summon, Phase transition (`MP1 → BP → EP`), concede/victory overlay (confirm traditional card-based duel field with zero active-duel 3D monster holograms).
3. **Story, Episodes & Isolation**: Advance Prologue → check Story Journal, Card Shop (`merchantStats` single increment), Deck Builder, Title Vault (confirm hidden titles show masked `??` hints), and enter Endless/Roguelike mode → confirm Endless DP/runs do not alter Story DP/flags.
4. **Live Multiplayer (2+ Real Browser Sessions)**:
   - Join Online Hub with 2 friends/tabs using different characters → verify both sprites render and move smoothly on `academy_plaza`.
   - Open a second tab with the *same* character → verify old tab closes with `4002` notice instead of kick-war looping.
   - Form a Party → travel together to another district → confirm party anti-split keeps both in the same shard.
   - Challenge to PvP Duel (and Best-of-3 / Fusion Rush) → verify coin toss, hidden hand redaction, legal moves, and RP/Title updates.
   - Execute a card-for-card Trade → verify both ledgers & card collections update atomically and survive a server reload (when persistent volume is mounted).
   - Check `/api/health` (`{"ok":true}`) and `/api/readiness` (`{"ready":true,"schemaVersion":2}`).

---

## 8. Final Alpha Readiness Classification

**Status: `INTERNAL TEST READY`**
All gameplay systems, 80 missions, 30 episodes, 3 endings, 3,239 cards, 278 titles, redesigned duel coin toss, security/origin/secret hardening, production build, and 100-player WebSocket load tests pass cleanly. Promotion to external multi-week **`PRIVATE ALPHA READY`** requires mounting persistent storage at `.data/` (so `.data/online_*.json` survives container redeploys), setting `SESSION_SECRET` and `ALLOWED_ORIGIN`, and completing the manual multi-device visual check in Chromium.
