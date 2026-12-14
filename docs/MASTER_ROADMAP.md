# Yu-Gi-Oh! GX: Duelist Unbound — Master Development Roadmap & Log

**Status:** Active Incremental Build (Stages 1–4 & 6 core foundations complete; Stages 5 & 7–11 in progress)  
**Core Pillars:** Pokémon Unbound GBA RPG · Shinobi Striker Equipment CAC · Yu-Gi-Oh! GX TCG · PokéRogue Endless Roguelike · Persistent Online Open-World RPG

---

## Staged Progress Tracker (11-Stage Blueprint)

| Stage | Scope | Status | Notes |
| --- | --- | --- | --- |
| **Stage 1** | Project Audit & Save Compatibility | **Completed** | Backward-compatible save merging for v1/v2 saves; zero data loss. |
| **Stage 2** | Overworld Graphics, Weather & Lighting | **Completed (Core)** | 8 new pixel landmarks/props across Harbor, Plaza, Lobby; 4-mode weather (`clear`/`breeze`/`overcast`/`rain`), rotating lighthouse beam, coastal seagulls, kiosk/vending glow halos. Additional campus interiors remain planned. |
| **Stage 3** | ROM-Hack Pixel Models & Separate Online Avatar | **Completed** | Upgraded 48×64 full-body duel sprites with Jaden/Kaiba 3/4 anime jawline, internal dark ink line-art, cel-shaded 4-tone hair across all 16 front & 10 back styles, flowing coat lining, sculpted Duel Disk blades; sharpened overworld eye/collar/jaw shading. Separate `OnlineAvatarRecord` completely isolated from Story protagonist saves. |
| **Stage 4** | Authentic TCG Database, Pixel Art, Deck Builder & Shared Duel Engine | **Completed (Core)** | 64 authentic real Yu-Gi-Oh! GX-era TCG cards with official 8-digit passcodes (zero invented cards), hand-crafted GBA pixel-art card renderer + custom *Dark Magician Girl* art, 7 GX starter decks, full Deck Manager (clone/create/rename/delete/filter/max-3 validation), and one shared turn-based Duel Engine (Normal/Tribute/Special/Fusion Summons, reactive Traps, Field Spells, piercing/burn, smart AI). Long-term 15,000+ card DB requires external API/IndexedDB in a later pass. |
| **Stage 5** | Original Story Mode Campaign | **In Progress** | Prologue harbor/plaza/lobby exploration, cast dialogues, mission tracker, and playable Story Mode duels awarding DP & Reputation are live. Multi-arc chapters, dorm selection ceremony, classrooms, and postgame remain planned. |
| **Stage 6** | Endless Mode (Survival & Duelist Roguelike) | **Completed (Core)** | Both **Endless Survival** (escalating duels, bosses every 5 stages, 4000/8000 LP toggle) and **Duelist Roguelike** (branching routes, card drafting, temporary shop relics, mystery events, isolated temp deck that never mutates permanent saves) are live using the shared Duel Engine. |
| **Stage 7** | Real Online Backend & Auth | **Planned** | Requires provisioning real backend auth & Firestore/server database. Online multiplayer is **never** faked with `localStorage`. |
| **Stage 8** | Massive Persistent Online World | **Planned** | Region streaming & expansion beyond Duel Academy Island (dorms, forest, volcano, rival academies, city districts). |
| **Stage 9** | Server-Authoritative Trading & Social | **Planned** | Atomic 2-step locked player-to-player card trading, audit logs, friends, parties, safe chat, moderation. |
| **Stage 10** | Full Integration & Cross-Mode Testing | **Planned** | Multi-client online testing, duel effect unit test suite, balance tuning. |
| **Stage 11** | Final Polish & Release Prep | **Planned** | Expanded custom pixel card illustrations, accessibility, performance, full soundtrack additions. |

---

## Development Rules Enforced
- **Authentic Cards Only:** Every card in `src/data/tcgCards.ts` uses an official TCG name and Konami passcode.
- **No Fake Multiplayer:** `OnlineHub` honestly marks live world connection as pending Stage 7 backend provisioning.
- **Strict Data Isolation:** Story saves (`saveSystem.ts`), Online Avatar (`duelist_unbound_online_avatar_v1`), Endless/Roguelike records (`duelist_unbound_endless_v1`), and Custom Decks (`duelist_unbound_decks_v1`) are stored independently. Temporary roguelike run decks/relics reset on run end.
