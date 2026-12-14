import type {
  CampaignEndingDef,
  MeridianLoreDef,
  PostGameContractDef,
} from './types';

export const MERIDIAN_LORE_ENTRIES: MeridianLoreDef[] = [
  {
    id: 'lore_01_meridian_charter',
    code: 'MRD-001',
    title: 'Original Meridian Research Charter',
    category: 'archive_file',
    sagaSource: 'saga_2',
    author: 'Renji Takamine & Cael Voss',
    body: 'Co-founded seven years ago to identify tactical burnout and design voluntary coaching aids for amateur duelists. Early ethics clauses prohibited involuntary biometric syncing or decision override.',
  },
  {
    id: 'lore_02_sublevel_calibration',
    code: 'MRD-014',
    title: 'Sub-Level Telemetry Anomaly Note',
    category: 'field_report',
    sagaSource: 'saga_2',
    author: 'Bastion Misawa',
    body: 'Academy Duel Terminals silently diverted 12% of battle phase frame logs to an encrypted external relay beneath Slifer North Wing, tagging high-variance rookies as "Outlier Assets."',
  },
  {
    id: 'lore_03_elias_voss_case',
    code: 'MRD-029',
    title: 'The Elias Voss Qualifier Dossier',
    category: 'witness_note',
    sagaSource: 'saga_4',
    author: 'Librarian Aria',
    body: 'Cael Voss’s younger brother Elias lost a suspiciously manipulated regional final six years ago. Rather than prosecute the circuit fraudsters, Cael concluded human judgment itself was too fragile to leave unregulated.',
  },
  {
    id: 'lore_04_outlier_zero',
    code: 'MRD-042',
    title: 'Subject File: Outlier Zero',
    category: 'research_log',
    sagaSource: 'saga_4',
    author: 'Cael Voss',
    body: 'Only one academy applicant registers below 18% long-horizon move predictability even across repeated trials: {player}. Their synergy with spontaneous companions breaks every linear branch model.',
  },
  {
    id: 'lore_05_harbor_manifest',
    code: 'MRD-057',
    title: 'Regional Harbor Shipping Manifest',
    category: 'field_report',
    sagaSource: 'saga_5',
    author: 'Darius Stone',
    body: 'Crates labeled "KaibaCorp Auxiliary Optics" routed from Regional Harbor actually held predictive Duel Disk firmware modules bound for Mainland Junior Circuits.',
  },
  {
    id: 'lore_06_championship_rigging',
    code: 'MRD-063',
    title: 'Inter-Dorm Signal Injection Report',
    category: 'witness_note',
    sagaSource: 'saga_3',
    author: 'Alexis Rhodes',
    body: 'Stage microphones and solid-vision floor coils inside Duel Arena Hall pulsed micro-latency prompts guiding seeded competitors toward identical trap-avoidance patterns.',
  },
  {
    id: 'lore_07_horizon_telemetry',
    code: 'MRD-078',
    title: 'Horizon Station Atmospheric Logs',
    category: 'research_log',
    sagaSource: 'saga_7',
    author: 'Dr. Kaito Takahashi (Archive)',
    body: 'Mountaintop array tests proved predictive syncing fails when two duelists make cooperative decisions driven by mutual trust rather than individual EV maximization.',
  },
  {
    id: 'lore_08_null_visor_spec',
    code: 'MRD-084',
    title: 'Null Visor Firmware Revision 4.2',
    category: 'archive_file',
    sagaSource: 'saga_6',
    author: 'Meridian Hardware Team',
    body: 'During the Campus Blackout, experimental Duel Goggles induced tranquil tactical tunnel vision—suppressing hesitation while erasing personal deck attachment.',
  },
  {
    id: 'lore_09_tidecrest_witness',
    code: 'MRD-091',
    title: 'Tidecrest Elder’s Warning',
    category: 'witness_note',
    sagaSource: 'saga_7',
    author: 'Elder Masato',
    body: 'Before Meridian laid cables past the coastal reefs, lighthouse apprentices dueled by lantern glow with borrowed cards. No machine ever caught the stillness before a bold topdeck.',
  },
  {
    id: 'lore_10_phantom_clone_audit',
    code: 'MRD-099',
    title: 'Mirror Model Divergence Audit',
    category: 'research_log',
    sagaSource: 'saga_8',
    author: 'Renji Takamine',
    body: 'Reconstructed Hologram Duelists imitate exact draws and combos from past tournaments, yet crumble whenever forced into emotional sacrifices or unconventional chain links.',
  },
  {
    id: 'lore_11_crown_of_null_core',
    code: 'MRD-105',
    title: 'Crown of Null Core Architecture',
    category: 'archive_file',
    sagaSource: 'saga_9',
    author: 'Soraia Lin (Decrypted)',
    body: 'Meridian Citadel’s central spire merges continental Duel Terminal telemetry into a unified command core capable of projecting standardized strategies across every connected arena.',
  },
  {
    id: 'lore_12_king_of_games_letter',
    code: 'MRD-112',
    title: 'Postmarked Note from Domino City',
    category: 'witness_note',
    sagaSource: 'saga_9',
    author: 'Yugi Muto',
    body: 'A card never forgets who cared enough to play it in impossible odds. Keep trusting the friends standing beside you when the citadel lights flare.',
  },
  {
    id: 'lore_13_student_recovery',
    code: 'MRD-120',
    title: 'Infirmary Clearance Ledger',
    category: 'field_report',
    sagaSource: 'saga_10',
    author: 'Coach Fontaine',
    body: 'Every affected Academy student cleared predictive conditioning cleanly following Crown of Null’s shutdown, keeping full memories of their real friends intact.',
  },
  {
    id: 'lore_14_unbound_legacy',
    code: 'MRD-128',
    title: 'The Unbound Chronicle Entry',
    category: 'archive_file',
    sagaSource: 'saga_10',
    author: 'Chancellor Sheppard',
    body: 'Placed in the Academy Hall of Champions beside Yugi Muto and Zane Truesdale: the story of the freshman who boarded a coastal express and proved freedom cannot be scripted.',
  },
];

export const CAMPAIGN_ENDINGS: CampaignEndingDef[] = [
  {
    id: 'liberation_unbound',
    title: 'Ending I: Liberation Unbound',
    subtitle: 'Full Erasure of Predictive Control — Freedom Above All',
    themeColor: '#e03131',
    qualificationHint:
      'Choose Complete Dismantling at the Crown Console (or champion instinct & unscripted freedom across your journey).',
    isUnlockedByState: (save) => {
      const chosen = save.story?.decisionFlags?.chosen_ending ?? save.story?.endingId;
      if (chosen === 'liberation_unbound') return true;
      return !chosen;
    },
    climaxSummary:
      'You purge every line of Crown of Null’s predictive algorithm down to bare copper. As solid-vision glass shatters into warm dawn light, duelists everywhere reclaim total uncertainty—mistakes, miracles, and all.',
    epilogueBeats: [
      {
        speaker: 'Yugi Muto',
        text: 'From that coastal train to the summit spire, you proved no system can write a duelist’s next draw better than their own courage.',
      },
      {
        speaker: 'Jaden Yuki',
        text: 'Whoa—look at all the screens clearing across Harbor Plaza! No more auto-plays, no more invisible strings. Just real duels from here on out!',
      },
      {
        speaker: 'Cael Voss',
        text: 'Perhaps uncertainty hurts because it is real... Go build a world that doesn’t need my cage, {player}.',
      },
    ],
    characterFates: [
      {
        character: 'Cael Voss',
        role: 'Former Meridian Director',
        outcome:
          'Surrenders peacefully to Mainland Investigators, donating his private archives to dismantle underground prediction rings.',
      },
      {
        character: 'Jaden Yuki',
        role: 'Best Friend · Slifer Red',
        outcome:
          'Celebrates an unscripted rooftop rematch with you and leads Slifer Red into its brightest semester yet.',
      },
      {
        character: 'Chazz Princeton',
        role: 'Chief Rival · Obelisk Blue',
        outcome:
          'Throws away every pre-calculated scouting sheet and vows to surpass you through sheer Pride and Armed Dragon fury.',
      },
      {
        character: 'Alexis Rhodes & Bastion',
        role: 'Investigators',
        outcome:
          'Publish the open Duel Integrity Charter ensuring no Academy student is ever subjected to hidden telemetry again.',
      },
      {
        character: 'Renji Takamine & Soraia',
        role: 'Reformed Allies',
        outcome:
          'Close Meridian’s remaining nodes and launch an independent coastal club teaching young duelists creative deckcraft.',
      },
      {
        character: 'Affected Students',
        role: 'Duel Academy Campus',
        outcome:
          'Awake clear-minded at dawn, tearing up identical Meridian printouts to rebuild decks with their favorite childhood cards.',
      },
    ],
    worldStateImpact:
      'Predictive duel software is outlawed across Duel Academy and Regional Circuits; Post-Game "Academy Legacy" opens celebratory free-form challenges.',
    rewardTitle: 'Duelist Unbound',
    rewardCards: { '72989439': 1, '45906428': 1 }, // BLS - Envoy + Miracle Fusion
    rewardDp: 3000,
    creditsTagline: 'A deck belongs to the heart that dares to draw the unknown.',
  },
  {
    id: 'synthesis_reconciled',
    title: 'Ending II: Synthesis Reconciled',
    subtitle: 'Original Compassion Restored — Tools Under Transparent Ethics',
    themeColor: '#2563eb',
    qualificationHint:
      'Choose Open Diagnostics & Reconciliation at the Crown Console (ideal alongside high bonds with Renji, Bastion & Soraia).',
    isUnlockedByState: (save) => {
      const chosen = save.story?.decisionFlags?.chosen_ending ?? save.story?.endingId;
      return chosen === 'synthesis_reconciled';
    },
    climaxSummary:
      'Instead of burning seven years of hard engineering to ash, you excise every coercive override and restore Meridian’s original Year-Zero purpose: transparent, strictly voluntary training tools guided by human empathy.',
    epilogueBeats: [
      {
        speaker: 'Renji Takamine',
        text: 'You actually saved the good half of what I first dreamed of building—with every lock torn off and every student in total command.',
      },
      {
        speaker: 'Bastion Misawa',
        text: 'Open formulas in service of growth rather than domination! Even Cael had to lower his head when the clean telemetry lit up green.',
      },
      {
        speaker: 'Yugi Muto',
        text: 'Tools don’t decide who a duelist becomes—compassion does. You honored both truth and mercy today, {player}.',
      },
    ],
    characterFates: [
      {
        character: 'Cael Voss',
        role: 'Former Meridian Director',
        outcome:
          'Accepts house accountability under Renji and Chancellor Sheppard’s supervision, translating closed control code into voluntary disability & beginner coaching.',
      },
      {
        character: 'Renji Takamine',
        role: 'Lead Engineer',
        outcome:
          'Reopens Horizon Lab as an open Academy research wing where students inspect every line of duel telemetry openly.',
      },
      {
        character: 'Bastion Misawa & Soraia',
        role: 'Curriculum Architects',
        outcome:
          'Co-author the transparent Academy Strategy Primer celebrating six-element creativity alongside sound fundamentals.',
      },
      {
        character: 'Jaden Yuki & Syrus',
        role: 'Campus Anchors',
        outcome:
          'Keep testing the voluntary simulator by deliberately making impossible plays just to watch the diagnostics smile.',
      },
      {
        character: 'Alexis Rhodes & Darius',
        role: 'Regional Liaisons',
        outcome:
          'Verify all mainland hubs scrub hidden conditioning modules before reopening Regional Qualifier seasons.',
      },
      {
        character: 'Affected Students',
        role: 'Duel Academy Campus',
        outcome:
          'Recover cleanly and help debug faulty campus Duel Disks during the celebratory harbor festival.',
      },
    ],
    worldStateImpact:
      'Duel Academy integrates transparent optional diagnostics into classes while outlawing any closed-box outcome manipulation.',
    rewardTitle: 'Architect of Tomorrow',
    rewardCards: { '57774843': 1, '44095762': 1 }, // Judgment Dragon + Mirror Force
    rewardDp: 3000,
    creditsTagline: 'Knowledge serves best when it hands the pen back to the player.',
  },
  {
    id: 'bastion_covenant',
    title: 'Ending III: Covenant of the Unbound',
    subtitle: 'Guardianship Pact — Duel Academy & Regional Champions Stand Watch',
    themeColor: '#d97706',
    qualificationHint:
      'Choose Joint Guardian Seal at the Crown Console (uniting Zane, Alexis, Darius, and Duel Academy Faculty).',
    isUnlockedByState: (save) => {
      const chosen = save.story?.decisionFlags?.chosen_ending ?? save.story?.endingId;
      return chosen === 'bastion_covenant';
    },
    climaxSummary:
      'You seal Crown of Null behind multi-signature Champion Keys entrusted jointly to Duel Academy Faculty, the Regional Circuit Guild, and the island’s strongest rivals—forging an enduring covenant that no future syndicate can exploit.',
    epilogueBeats: [
      {
        speaker: 'Kaiser Zane',
        text: 'One key stays in Obelisk Blue, one sails with Darius, and one rests with the duelist who beat us all. Respect is earned at the table—never in a server.',
      },
      {
        speaker: 'Alexis Rhodes',
        text: 'With KaibaCorp inspectors and our Regional friends standing together, nobody is sneaking a second Meridian onto this sea.',
      },
      {
        speaker: 'Chancellor Sheppard',
        text: 'Welcome to the Hall of Guardians, {player}. Your first arrival on that coastal express feels like both yesterday and an age ago.',
      },
    ],
    characterFates: [
      {
        character: 'Cael Voss',
        role: 'Sealed Custodian',
        outcome:
          'Remanded to Mainland Tribunal while acknowledging that your Coalition outperformed his solitary genius on every front.',
      },
      {
        character: 'Zane Truesdale & Chazz',
        role: 'Champion Watch',
        outcome:
          'Hold rival Guardian Keys and turn their fierce competition into an annual Academy-Regional Goodwill Exhibition.',
      },
      {
        character: 'Darius Stone & Soraia',
        role: 'Regional Ambassadors',
        outcome:
          'Establish permanent ferry diplomacy connecting Tidecrest Settlement, Regional Harbor, and Duel Academy Island.',
      },
      {
        character: 'Alexis Rhodes & Crowler',
        role: 'Academy Stewards',
        outcome:
          'Expand Duel Academy scholarships for wild-card applicants arriving from coastal villages.',
      },
      {
        character: 'Jaden Yuki & Yugi Muto',
        role: 'Torchbearers',
        outcome:
          'Meet beside Southern Lighthouse at sunset before Yugi departs—already looking forward to your next exhibition duel.',
      },
      {
        character: 'Affected Students',
        role: 'Duel Academy Campus',
        outcome:
          'Form student integrity clubs guaranteeing every freshman starts their first semester free from outside coercion.',
      },
    ],
    worldStateImpact:
      'An international Duelist Covenant links Duel Academy Island with the Mainland Circuits under shared championship oversight.',
    rewardTitle: 'Guardian of the Unbound',
    rewardCards: { '01546123': 1, '37630732': 1 }, // Cyber End Dragon + Power Bond
    rewardDp: 3000,
    creditsTagline: 'True strength stands shoulder to shoulder—never above the game.',
  },
];

export const POSTGAME_CONTRACTS: PostGameContractDef[] = [
  /* ── 1. GRAND CIRCUIT CHAMPIONSHIPS ── */
  {
    id: 'pg_circuit_coastal',
    category: 'grand_circuit',
    title: 'Grand Circuit: Coastal Open Finals',
    subtitle: 'Post-Game Tournament · Darius Rematch',
    locationMapId: 'regional_circuit_arena',
    locationLabel: 'Regional Circuit Arena',
    opponentId: 'darius',
    startingLp: 8000,
    difficulty: 'rival',
    description:
      'Celebrate the reopened Mainland Circuit against full-power Darius Stone using upgraded Volcanic burn combos.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 1400,
    rewardRep: 50,
    rewardCards: { '32543380': 1 },
  },
  {
    id: 'pg_circuit_crystal',
    category: 'grand_circuit',
    title: 'Grand Circuit: Gem Invitational',
    subtitle: 'Post-Game Tournament · Soraia Rematch',
    locationMapId: 'regional_circuit_arena',
    locationLabel: 'Regional Circuit Arena',
    opponentId: 'soraia',
    startingLp: 8000,
    difficulty: 'rival',
    description:
      'Face Soraia Lin’s unburdened Crystal Beast formation before a packed regional crowd.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 1400,
    rewardRep: 50,
    rewardCards: { '07093411': 1 },
  },
  {
    id: 'pg_circuit_world_crown',
    category: 'grand_circuit',
    title: 'World Exhibition: Unbound Cup',
    subtitle: 'Grand Stadium Finale · Yugi Muto',
    locationMapId: 'championship_stadium',
    locationLabel: 'Championship Stadium',
    opponentId: 'yugi_passenger',
    startingLp: 8000,
    difficulty: 'boss',
    description:
      'The dream match teased since the Duelist Express: face the King of Games himself under Championship spotlights!',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 3200,
    rewardRep: 120,
    rewardCards: { '46986414': 1, '38033121': 1 },
    rewardTitle: 'Peer of the King of Games',
  },

  /* ── 2. RIVAL REMATCHES ── */
  {
    id: 'pg_rival_chazz_v',
    category: 'rival_rematch',
    title: 'Armed Dragon Peak: Chazz V',
    subtitle: 'True Rival Showdown · Obelisk District',
    locationMapId: 'obelisk_district',
    locationLabel: 'Obelisk Blue District',
    opponentId: 'chazz',
    startingLp: 8000,
    difficulty: 'boss',
    description:
      'Chazz brings Armed Dragon LV10 and full Ojama-Dragon pressure in an all-out rivalry rematch.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 1600,
    rewardRep: 60,
    rewardCards: { '73879377': 1 },
  },
  {
    id: 'pg_rival_jaden_neos',
    category: 'rival_rematch',
    title: 'Neos Dawn: Jaden Rematch',
    subtitle: 'Best Friend Full-Power Match',
    locationMapId: 'slifer_district',
    locationLabel: 'Slifer Red District',
    opponentId: 'jaden',
    startingLp: 8000,
    difficulty: 'boss',
    description:
      'No stakes, no crises—just you and Jaden pushing Elemental HERO & Neos to their absolute ceiling.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 1600,
    rewardRep: 60,
    rewardCards: { '89943723': 1 },
  },
  {
    id: 'pg_rival_zane_kaiser',
    category: 'rival_rematch',
    title: 'Kaiser Protocol: Zane Rematch',
    subtitle: 'Cyber End Showdown · Duel Arena',
    locationMapId: 'duel_arena_interior',
    locationLabel: 'Grand Duel Arena',
    opponentId: 'zane',
    startingLp: 8000,
    difficulty: 'boss',
    description:
      'Zane Truesdale invites you back for an 8000 LP Cyber Dragon masterclass with zero holding back.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 1800,
    rewardRep: 70,
    rewardCards: { '70095154': 1 },
  },
  {
    id: 'pg_rival_kaito_apex',
    category: 'rival_rematch',
    title: 'Apex Pride: Kaito Vance Rematch',
    subtitle: 'Volcano & Harbor Rival Bout',
    locationMapId: 'academy_plaza',
    locationLabel: 'Central Campus Plaza',
    opponentId: 'kaito',
    startingLp: 8000,
    difficulty: 'boss',
    description:
      'Kaito Vance settles every ounce of lingering pride in a clean, lightning-fast post-game duel.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 1500,
    rewardRep: 55,
    rewardCards: { '46384672': 1 },
  },

  /* ── 3. LEGENDARY CARD HUNTS ── */
  {
    id: 'pg_hunt_obsidian_magician',
    category: 'legendary_hunt',
    title: 'Hunt: Relic of the Silent Sanctum',
    subtitle: 'Obsidian Temple · Rare Card Trial',
    locationMapId: 'obsidian_temple_sanctum',
    locationLabel: 'Obsidian Temple Sanctum',
    opponentId: 'nightshroud',
    startingLp: 8000,
    difficulty: 'boss',
    description:
      'Defeat the echoing Shadow Guardian guarding the sanctum reliquary to earn Mirror Force.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 1700,
    rewardRep: 65,
    rewardCards: { '44095762': 1 },
  },
  {
    id: 'pg_hunt_misty_isle',
    category: 'legendary_hunt',
    title: 'Hunt: Sovereign of Misty Isle',
    subtitle: 'Secret Spirit Isle · Rare Card Trial',
    locationMapId: 'misty_spirit_isle',
    locationLabel: 'Misty Spirit Isle',
    opponentId: 'camula',
    startingLp: 8000,
    difficulty: 'boss',
    description:
      'Overcome the mist guardian beneath the ancient shrine to claim Monster Reborn.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 1700,
    rewardRep: 65,
    rewardCards: { '83764718': 1 },
  },
  {
    id: 'pg_hunt_millennium_vault',
    category: 'legendary_hunt',
    title: 'Hunt: Millennium Vault Guardian',
    subtitle: 'Millennium Sun Ruins · Rare Card Trial',
    locationMapId: 'millennium_ruins',
    locationLabel: 'Millennium Sun Ruins',
    opponentId: 'kagemaru',
    startingLp: 8000,
    difficulty: 'boss',
    description:
      'Prove your mastery inside the sunken Sun Ruins to earn Honest.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 1850,
    rewardRep: 70,
    rewardCards: { '37742478': 1 },
  },

  /* ── 4. HIDDEN BOSS CHALLENGES & SANCTUARY TRIALS ── */
  {
    id: 'pg_boss_renji_lightsworn',
    category: 'boss_challenge',
    title: 'Hidden Boss: Renji — Zero Constraint',
    subtitle: 'Horizon Research Station',
    locationMapId: 'mountain_research_station',
    locationLabel: 'Horizon Mountain Station',
    opponentId: 'renji',
    startingLp: 8000,
    difficulty: 'boss',
    description:
      'Renji ditches every Meridian restriction and unleashes full-velocity Lightsworn Judgment Dragon!',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 2100,
    rewardRep: 85,
    rewardCards: { '57774843': 1 },
  },
  {
    id: 'pg_boss_cael_unbound',
    category: 'boss_challenge',
    title: 'Apex Boss: Cael Voss Unbound',
    subtitle: 'Crown of Null Core · 12,000 LP Endurance',
    locationMapId: 'meridian_hq_core',
    locationLabel: 'Crown of Null Core',
    opponentId: 'cael_voss_unbound',
    startingLp: 12000,
    difficulty: 'boss',
    description:
      'Face Cael Voss’s ultimate simulated form—a 12,000 LP Cyber-Destiny Vanguard duel with zero script safety nets.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 3500,
    rewardRep: 150,
    rewardCards: { '83965310': 1, '64599569': 1 },
    rewardTitle: 'Conqueror of Null',
  },
  {
    id: 'pg_sanctuary_vanguard',
    category: 'sanctuary_trial',
    title: 'Sanctuary Trial: Hall of Echoes I',
    subtitle: 'Legacy Sanctuary · Guardian Steward',
    locationMapId: 'postgame_sanctuary',
    locationLabel: 'Legacy Sanctuary',
    opponentId: 'sanctuary_steward',
    startingLp: 8000,
    difficulty: 'boss',
    description:
      'Challenge the Steward of Legacy Sanctuary in a high-discipline duel balancing tempo, traps, and fusion timing.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 2000,
    rewardRep: 80,
    rewardCards: { '89631139': 1 },
  },
  {
    id: 'pg_sanctuary_paragon',
    category: 'sanctuary_trial',
    title: 'Sanctuary Trial: Unbound Mirror',
    subtitle: 'Legacy Sanctuary · Ultimate Apex Trial',
    locationMapId: 'postgame_sanctuary',
    locationLabel: 'Legacy Sanctuary',
    opponentId: 'cael_voss_final',
    startingLp: 10000,
    difficulty: 'boss',
    description:
      'Test your championship deck against a 10,000 LP memory phantom combining Meridian’s sharpest archetypes.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 2600,
    rewardRep: 100,
    rewardCards: { '72989439': 1 },
  },

  /* ── 5. EPILOGUE & RELATIONSHIP PAYOFFS ── */
  {
    id: 'pg_epilogue_alexis',
    category: 'epilogue_bond',
    title: 'Epilogue Bond: Cyber Angel Encore',
    subtitle: 'Obelisk District · Alexis Rhodes',
    locationMapId: 'obelisk_district',
    locationLabel: 'Obelisk Blue District',
    opponentId: 'alexis',
    startingLp: 8000,
    difficulty: 'boss',
    description:
      'Fulfill Alexis’s promise of a pressure-free rooftop exhibition after Meridian falls.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 1500,
    rewardRep: 65,
    rewardCards: { '39618799': 1 },
  },
  {
    id: 'pg_epilogue_bastion',
    category: 'epilogue_bond',
    title: 'Epilogue Bond: Seventh Formula',
    subtitle: 'Ra District · Bastion Misawa',
    locationMapId: 'ra_district',
    locationLabel: 'Ra Yellow District',
    opponentId: 'bastion',
    startingLp: 8000,
    difficulty: 'boss',
    description:
      'Test Bastion’s newly invented Seventh Formula deck crafted solely from lessons learned alongside you.',
    unlockNote: 'Unlocked in Post-Game: Academy Legacy',
    rewardDp: 1500,
    rewardRep: 65,
    rewardCards: { '85066822': 1 },
  },
];
