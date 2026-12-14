/**
 * Verified Duel Academy Curriculum, Weekly Timetable, Entrance & Term Exams,
 * Faculty Roster, and Official Yu-Gi-Oh! TCG Ruling Lessons.
 */

import type { SchoolPeriod, SchoolWeekday, SubjectId } from '../types/game';

export interface PeriodMeta {
  period: SchoolPeriod;
  clock: string;
  label: string;
  isClassPeriod: boolean;
}

export const SCHOOL_PERIOD_ORDER: SchoolPeriod[] = [
  'Morning',
  'Class 1',
  'Lunch',
  'Class 2',
  'Free',
  'Evening',
];

export const SCHOOL_WEEKDAYS: SchoolWeekday[] = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
];

export const PERIOD_META: Record<SchoolPeriod, PeriodMeta> = {
  Morning: {
    period: 'Morning',
    clock: '08:15 AM',
    label: 'Morning Homeroom & Notices',
    isClassPeriod: false,
  },
  'Class 1': {
    period: 'Class 1',
    clock: '09:45 AM',
    label: 'Morning Lecture Period',
    isClassPeriod: true,
  },
  Lunch: {
    period: 'Lunch',
    clock: '12:15 PM',
    label: 'Midday Lunch & Campus Break',
    isClassPeriod: false,
  },
  'Class 2': {
    period: 'Class 2',
    clock: '01:45 PM',
    label: 'Afternoon Lecture / Practical Lab',
    isClassPeriod: true,
  },
  Free: {
    period: 'Free',
    clock: '04:15 PM',
    label: 'After-School Free Time & Clubs',
    isClassPeriod: false,
  },
  Evening: {
    period: 'Evening',
    clock: '07:00 PM',
    label: 'Evening Dorm Study & Curfew',
    isClassPeriod: false,
  },
};

export interface SubjectDef {
  id: SubjectId;
  name: string;
  shortName: string;
  instructorId: 'crowler' | 'banner' | 'fontaine' | 'sartyr' | 'sheppard';
  instructorName: string;
  roomLabel: string;
  summary: string;
  accentColor: string;
  rewardCardPasscode: string;
}

export const SUBJECTS: Record<SubjectId, SubjectDef> = {
  duel_theory: {
    id: 'duel_theory',
    name: 'Duel Theory & Rules',
    shortName: 'Duel Theory',
    instructorId: 'crowler',
    instructorName: 'Dr. Vellian Crowler',
    roomLabel: 'Classroom 301 (3F)',
    summary: 'Turn phases, Tribute thresholds, Summon types, and official Damage Calculation.',
    accentColor: '#2563eb',
    rewardCardPasscode: '83104731',
  },
  monster_studies: {
    id: 'monster_studies',
    name: 'Monster Studies',
    shortName: 'Monster Studies',
    instructorId: 'banner',
    instructorName: 'Prof. Lyman Banner',
    roomLabel: 'Classroom 302 · Alchemy Wing',
    summary: 'Attributes, Flip effects, Graveyard triggers, and Elemental HERO interactions.',
    accentColor: '#d97706',
    rewardCardPasscode: '26202165',
  },
  spell_trap: {
    id: 'spell_trap',
    name: 'Spell & Trap Studies',
    shortName: 'Spell & Trap',
    instructorId: 'fontaine',
    instructorName: 'Coach Fontaine',
    roomLabel: 'Classroom 303 · Seminar',
    summary: 'Field Spells, Trap timing, Equip links, and protection vs negation.',
    accentColor: '#059669',
    rewardCardPasscode: '05318639',
  },
  fusion_summoning: {
    id: 'fusion_summoning',
    name: 'Fusion & Advanced Summoning',
    shortName: 'Fusion Summoning',
    instructorId: 'banner',
    instructorName: 'Prof. Lyman Banner',
    roomLabel: 'Classroom 304 · Fusion Lab',
    summary: 'Polymerization, Miracle Fusion, Power Bond, Rituals, and Special Summon clauses.',
    accentColor: '#7c3aed',
    rewardCardPasscode: '45906428',
  },
  deck_construction: {
    id: 'deck_construction',
    name: 'Deck Construction Workshop',
    shortName: 'Deck Construction',
    instructorId: 'sartyr',
    instructorName: 'Prof. Sartyr',
    roomLabel: 'Room 306 · Duel Disk Lab',
    summary: 'Consistency searchers, curve ratios, Fusion pair balancing, and counter cards.',
    accentColor: '#ca8a04',
    rewardCardPasscode: '32807846',
  },
  practical_training: {
    id: 'practical_training',
    name: 'Practical Duel Training',
    shortName: 'Practical Duel',
    instructorId: 'crowler',
    instructorName: 'Dr. Vellian Crowler',
    roomLabel: '2F Duel Arena (201) / Room 301',
    summary: 'Live supervised duels, battle damage math, and tactical field control.',
    accentColor: '#dc2626',
    rewardCardPasscode: '63035430',
  },
  duel_history: {
    id: 'duel_history',
    name: 'Duel History & Strategy',
    shortName: 'Duel History',
    instructorId: 'sheppard',
    instructorName: 'Chancellor Sheppard',
    roomLabel: '1F Atrium / Classroom 301',
    summary: 'Battle City heritage, Cyber Style philosophy, and Duel Academy traditions.',
    accentColor: '#0284c7',
    rewardCardPasscode: '46986414',
  },
};

export interface TimetableSlot {
  weekday: SchoolWeekday;
  period: SchoolPeriod;
  subjectId: SubjectId | null;
  title: string;
  location: string;
  instructorName: string;
  description: string;
}

export const WEEKLY_TIMETABLE: Record<
  SchoolWeekday,
  Partial<Record<SchoolPeriod, SubjectId>>
> = {
  Mon: { 'Class 1': 'duel_theory', 'Class 2': 'practical_training' },
  Tue: { 'Class 1': 'monster_studies', 'Class 2': 'spell_trap' },
  Wed: { 'Class 1': 'fusion_summoning', 'Class 2': 'deck_construction' },
  Thu: { 'Class 1': 'duel_theory', 'Class 2': 'monster_studies' },
  Fri: { 'Class 1': 'spell_trap', 'Class 2': 'practical_training' },
  Sat: { 'Class 1': 'practical_training', 'Class 2': 'duel_history' },
  Sun: {},
};

export interface LessonQuestion {
  id: string;
  prompt: string;
  questionKind?: 'ruling' | 'card_id' | 'strategy' | 'effect_chain';
  featuredPasscodes?: string[];
  choices: string[];
  correctIndex: number;
  explanation: string;
}

export interface SubjectLesson {
  id: string;
  subjectId: SubjectId;
  title: string;
  isGuestLecture?: boolean;
  guestSpeaker?: string;
  lectureNotes: string[];
  featuredPasscodes: string[];
  questions: LessonQuestion[];
  includesPracticalDuel?: boolean;
  duelOpponentId?: string;
  duelDeckKey?: string;
}

export interface SchoolEventDef {
  id: string;
  title: string;
  shortTitle: string;
  category: 'festival' | 'cup' | 'expo' | 'seminar' | 'rally';
  bannerColor: string;
  description: string;
  bonusText: string;
  dormPointBonus: number;
  giftAffinityBonus: number;
  dpMultiplierNote: string;
  gatherMapId?: 'academy_plaza' | 'duel_arena_interior' | 'championship_stadium' | 'academy_classroom';
}

export const SCHOOL_EVENTS: Record<string, SchoolEventDef> = {
  welcome_assembly: {
    id: 'welcome_assembly',
    title: 'Opening Term Welcome Assembly',
    shortTitle: 'WELCOME ASSEMBLY',
    category: 'festival',
    bannerColor: '#2563eb',
    description: 'Central Plaza banners fly for incoming duelists! Campus shops and classmates greet fresh recruits.',
    bonusText: '+15 Bonus DP on duels & classes · Festive Plaza Banners',
    dormPointBonus: 10,
    giftAffinityBonus: 0,
    dpMultiplierNote: '+20% Class DP',
    gatherMapId: 'academy_plaza',
  },
  kaiba_tech_expo: {
    id: 'kaiba_tech_expo',
    title: 'KaibaCorp Solid Vision Expo',
    shortTitle: 'KAIBACORP EXPO',
    category: 'expo',
    bannerColor: '#0284c7',
    description: 'Solid Vision projectors line Central Plaza! Special machine & fusion exhibitions run at the Duel Arena.',
    bonusText: '+25 Tournament RP & +20 Dorm Points on Expo duels',
    dormPointBonus: 20,
    giftAffinityBonus: 2,
    dpMultiplierNote: '+25% Arena DP',
    gatherMapId: 'duel_arena_interior',
  },
  inter_dorm_cup: {
    id: 'inter_dorm_cup',
    title: 'Inter-Dorm Pride Festival',
    shortTitle: 'INTER-DORM CUP',
    category: 'cup',
    bannerColor: '#dc2626',
    description: 'Slifer Red, Ra Yellow, and Obelisk Blue clash for semester Dorm Standings! Every class & duel boosts Dorm Score.',
    bonusText: '2x Dorm Points from classes, quests & arena matches',
    dormPointBonus: 25,
    giftAffinityBonus: 2,
    dpMultiplierNote: '2x Dorm Points',
    gatherMapId: 'academy_plaza',
  },
  tag_force_festival: {
    id: 'tag_force_festival',
    title: 'Tag Force Friendship Day',
    shortTitle: 'TAG FORCE DAY',
    category: 'festival',
    bannerColor: '#16a34a',
    description: 'Students team up across dorms! Giving gifts, hanging out, and sparring with partners yields massive bond gains.',
    bonusText: '+50% Friendship & Rivalry gain from gifts & hangouts',
    dormPointBonus: 15,
    giftAffinityBonus: 6,
    dpMultiplierNote: '+50% Bond Gain',
    gatherMapId: 'academy_plaza',
  },
  midterm_study_rally: {
    id: 'midterm_study_rally',
    title: 'Midterm Study & Clinic Rally',
    shortTitle: 'STUDY RALLY',
    category: 'rally',
    bannerColor: '#d97706',
    description: 'Extra faculty tutoring & library study circles prepare students for upcoming exams.',
    bonusText: '+40 Bonus DP & +1 Bonus Credit progress on tutoring/make-ups',
    dormPointBonus: 15,
    giftAffinityBonus: 2,
    dpMultiplierNote: '+40 Study DP',
    gatherMapId: 'academy_classroom',
  },
  championship_eve: {
    id: 'championship_eve',
    title: 'Island Championship Showcase',
    shortTitle: 'CHAMPIONSHIP NIGHT',
    category: 'cup',
    bannerColor: '#7c3aed',
    description: 'Arena floodlights blaze over Duel Academy Island as top contenders spar before tournament bracket seeding.',
    bonusText: 'Bonus Reputation + Dorm Points in Arena & Stadium cups',
    dormPointBonus: 30,
    giftAffinityBonus: 3,
    dpMultiplierNote: '+35 Arena RP/DP',
    gatherMapId: 'championship_stadium',
  },
};

export function getActiveSchoolEvent(
  day: number,
  weekday: SchoolWeekday
): SchoolEventDef | null {
  if (day <= 2) return SCHOOL_EVENTS.welcome_assembly;
  if (day % 7 === 4) return SCHOOL_EVENTS.kaiba_tech_expo;
  if (day % 7 === 5) return SCHOOL_EVENTS.midterm_study_rally;
  if (weekday === 'Sat' || day % 7 === 6) return SCHOOL_EVENTS.inter_dorm_cup;
  if (weekday === 'Sun' || day % 7 === 0) return SCHOOL_EVENTS.tag_force_festival;
  if (day % 10 === 3 || day % 10 === 8) return SCHOOL_EVENTS.championship_eve;
  return null;
}

export const SUBJECT_LESSONS: Record<SubjectId, SubjectLesson[]> = {
  duel_theory: [
    {
      id: 'dt_1',
      subjectId: 'duel_theory',
      title: 'Lesson 1: Official Skyscraper Damage Calculation',
      lectureNotes: [
        'Skyscraper reads: "If an \'Elemental HERO\' monster attacks a monster that has a higher ATK, the attacking monster gains 1000 ATK during damage calculation only."',
        'Crucial Ruling: Skyscraper compares the attacking HERO\'s ATK against the attacked monster\'s ATK even if the attacked monster is in Defense Position!',
        'The +1000 ATK applies strictly during damage calculation and never boosts attacks when your opponent attacks your HERO.',
      ],
      featuredPasscodes: ['63035430', '21844576', '70095154'],
      questions: [
        {
          id: 'dt_1_q1',
          prompt:
            'Skyscraper is face-up. Your Elemental HERO Avian (1000 ATK) attacks a Defense Position Cyber Dragon (2100 ATK / 1600 DEF). What happens?',
          featuredPasscodes: ['63035430', '21844576', '70095154'],
          choices: [
            'Avian gains +1000 ATK (to 2000) because Cyber Dragon has higher ATK (2100 > 1000), shattering its 1600 DEF!',
            'Skyscraper does not trigger because Cyber Dragon is in Defense Position.',
            'Avian only gains +1000 ATK if Cyber Dragon\'s DEF exceeds Avian\'s ATK.',
            'Avian permanently keeps 2000 ATK after the Battle Phase ends.',
          ],
          correctIndex: 0,
          explanation:
            'Official Ruling: Skyscraper checks whether the attacked monster has higher ATK than the attacking "Elemental HERO", regardless of whether the target is in ATK or DEF position!',
        },
        {
          id: 'dt_1_q2',
          prompt:
            'Your opponent attacks your face-up Elemental HERO Sparkman (1600 ATK) with Summoned Skull (2500 ATK) while Skyscraper is active. Does Sparkman gain 1000 ATK?',
          choices: [
            'No. Skyscraper only boosts an "Elemental HERO" monster when it attacks.',
            'Yes, Skyscraper boosts during any battle involving an Elemental HERO.',
            'Yes, if Sparkman is in Attack Position.',
            'Only during your opponent\'s Battle Phase.',
          ],
          correctIndex: 0,
          explanation:
            'Skyscraper specifically triggers "If an \'Elemental HERO\' monster attacks...". Being attacked grants no boost.',
        },
      ],
    },
    {
      id: 'dt_2',
      subjectId: 'duel_theory',
      title: 'Lesson 2: Tribute Rules & Summon Restrictions',
      lectureNotes: [
        'Level 5–6 monsters require 1 Tribute for a Normal Summon or Set; Level 7+ monsters require 2 Tributes.',
        'Cards like Ancient Gear Golem state "Cannot be Special Summoned." Neither Monster Reborn nor Call of the Haunted can revive it from the GY.',
        'A Legendary Ocean lowers WATER monsters\' Levels by 1 in hand and on the field, letting a Level 5 WATER monster be Normal Summoned with 0 Tributes.',
      ],
      featuredPasscodes: ['83104731', '70095154'],
      questions: [
        {
          id: 'dt_2_q1',
          prompt:
            'Your Ancient Gear Golem is in your Graveyard. Can you activate Monster Reborn targeting it?',
          featuredPasscodes: ['83104731'],
          choices: [
            'No. Ancient Gear Golem states "Cannot be Special Summoned."',
            'Yes, as long as it was Tribute Summoned first.',
            'Yes, Monster Reborn ignores summoning restrictions.',
            'Only if you pay 1000 LP.',
          ],
          correctIndex: 0,
          explanation:
            'Monsters that state "Cannot be Special Summoned." can never be Special Summoned by any card effect.',
        },
        {
          id: 'dt_2_q2',
          prompt:
            'Which statement accurately describes Turn 1 and Tribute Summoning in Duel Academy rules?',
          choices: [
            'The turn-1 player cannot conduct a Battle Phase, and Level 7+ monsters require 2 Tributes to Normal Summon.',
            'Both players can attack on Turn 1.',
            'Special Summons count toward your 1 Normal Summon per turn limit.',
            'A Set monster enters the field face-up in Defense Position.',
          ],
          correctIndex: 0,
          explanation:
            'Turn 1 has no Battle Phase, Special Summons do not consume your Normal Summon, and Level 7+ monsters need 2 Tributes.',
        },
      ],
    },
    {
      id: 'dt_3',
      subjectId: 'duel_theory',
      title: 'Lesson 3: Card Identification & Chain Resolution',
      lectureNotes: [
        'Chains resolve strictly in Last-In, First-Out (LIFO) order: Chain Link 2 resolves before Chain Link 1.',
        'Recognizing card attributes, Spell icons (Quick-Play ⚡ vs Continuous ∞ vs Field ◈), and Level thresholds at a glance speeds up live duels.',
      ],
      featuredPasscodes: ['05318639', '44095762', '63035430'],
      questions: [
        {
          id: 'dt_3_q1',
          questionKind: 'card_id',
          prompt:
            'Inspect the three cards above. Which one is a Quick-Play Spell that can be activated during either player\'s turn when Set?',
          featuredPasscodes: ['05318639', '44095762', '63035430'],
          choices: [
            'Mystical Space Typhoon (Quick-Play Spell)',
            'Mirror Force (Normal Trap)',
            'Skyscraper (Field Spell)',
            'Elemental HERO Clayman (Normal Monster)',
          ],
          correctIndex: 0,
          explanation:
            'Mystical Space Typhoon carries the ⚡ Quick-Play icon — it can activate from hand during your turn or be Set to ambush during your opponent\'s turn.',
        },
        {
          id: 'dt_3_q2',
          questionKind: 'effect_chain',
          prompt:
            'You activate Call of the Haunted (CL1) and your opponent chains Mystical Space Typhoon targeting it (CL2). What happens when the Chain resolves?',
          featuredPasscodes: ['97077563', '05318639'],
          choices: [
            'CL2 MST destroys Call of the Haunted first; CL1 Call resolves without effect because Continuous Traps must remain face-up to resolve.',
            'Call of the Haunted revives the monster permanently first.',
            'Both cards negate each other and return to hand.',
            'MST cannot chain to a Trap Card.',
          ],
          correctIndex: 0,
          explanation:
            'Chains resolve backward (CL2 → CL1). Because Call of the Haunted is destroyed before CL1 resolves, it cannot Special Summon the monster.',
        },
      ],
    },
  ],
  monster_studies: [
    {
      id: 'ms_1',
      subjectId: 'monster_studies',
      title: 'Lesson 1: Graveyard Triggers & Sangan\'s Errata',
      lectureNotes: [
        'Sangan triggers when sent from the field to the GY, adding 1 monster with 1500 or less ATK from Deck to hand.',
        'Under official card text, for the rest of that turn, you cannot activate cards, or the effects of cards, with the searched card\'s name.',
        'Elemental HERO Flame Wingman deals burn damage equal to the destroyed monster\'s ATK even if that monster was destroyed while in Defense Position!',
      ],
      featuredPasscodes: ['26202165', '35809262', '86188410'],
      questions: [
        {
          id: 'ms_1_q1',
          prompt:
            'Your Elemental HERO Flame Wingman (2100 ATK) destroys an opponent\'s Defense Position monster (1800 ATK / 1000 DEF) by battle. How much effect damage does the opponent take?',
          featuredPasscodes: ['35809262'],
          choices: [
            '1800 damage (its ATK), even though it was in Defense Position.',
            '0 damage because Defense Position monsters deal no battle damage.',
            '1000 damage (its DEF).',
            '300 damage (2100 - 1800).',
          ],
          correctIndex: 0,
          explanation:
            'Flame Wingman checks the destroyed monster\'s original/printed ATK regardless of battle position!',
        },
        {
          id: 'ms_1_q2',
          prompt:
            'Your Sangan is sent from the field to the GY and you search Winged Kuriboh (300 ATK). When can you activate Winged Kuriboh\'s effect if you immediately discard or send it?',
          featuredPasscodes: ['26202165', '57116033'],
          choices: [
            'Not until the next turn — Sangan restricts activating cards or effects with that name for the rest of the turn.',
            'Immediately on the same turn.',
            'Only during Main Phase 2.',
            'Never for the rest of the duel.',
          ],
          correctIndex: 0,
          explanation:
            'Official Sangan text prevents activating cards or effects with the added monster\'s name for the rest of that turn.',
        },
      ],
    },
    {
      id: 'ms_2',
      subjectId: 'monster_studies',
      title: 'Lesson 2: Trap Immunity & Spell Counters',
      lectureNotes: [
        'Elemental HERO Wildheart is unaffected by Trap effects (Mirror Force, Sakuretsu Armor, Trap Hole).',
        'Breaker the Magical Warrior gains 1 Spell Counter (+300 ATK, to 1900) when Normal Summoned, and can remove 1 counter during your Main Phase to destroy 1 Spell/Trap on the field.',
      ],
      featuredPasscodes: ['86188410', '71413901'],
      questions: [
        {
          id: 'ms_2_q1',
          prompt:
            'Your Elemental HERO Wildheart declares an attack and your opponent has Mirror Force Set. What occurs?',
          featuredPasscodes: ['86188410', '44095762'],
          choices: [
            'Wildheart is unaffected by Trap effects and will not be destroyed by Mirror Force.',
            'Wildheart is destroyed along with all other Attack Position monsters.',
            'Wildheart loses 1000 ATK instead.',
            'Mirror Force cannot be Set while Wildheart is on the field.',
          ],
          correctIndex: 0,
          explanation:
            'Wildheart\'s Continuous Effect renders it completely unaffected by Trap effects.',
        },
        {
          id: 'ms_2_q2',
          prompt:
            'You Normal Summon Breaker the Magical Warrior (1600 base ATK) and remove its Spell Counter to destroy an opponent\'s Set Trap. What is Breaker\'s ATK afterward?',
          featuredPasscodes: ['71413901'],
          choices: [
            '1600 ATK, because its +300 ATK comes from each Spell Counter currently on it.',
            '1900 ATK permanently.',
            '1300 ATK as a penalty.',
            '0 ATK until End Phase.',
          ],
          correctIndex: 0,
          explanation:
            'Removing the Spell Counter drops Breaker back to its 1600 base ATK.',
        },
      ],
    },
    {
      id: 'ms_3',
      subjectId: 'monster_studies',
      title: 'Guest Seminar: Cyber Angel Rituals & Flip Control',
      isGuestLecture: true,
      guestSpeaker: 'Alexis Rhodes (Guest Speaker)',
      lectureNotes: [
        'Guest Lecture with Alexis Rhodes: Ritual Monsters (Blue frame) require a matching Ritual Spell + Tributes from Hand or Field whose Levels equal or exceed the Ritual Monster.',
        'Cyber Angel Dakini (Level 8) forces your opponent to send 1 monster they control to the Graveyard — bypassing destruction immunity!',
      ],
      featuredPasscodes: ['59934749', '77235086', '54652250'],
      questions: [
        {
          id: 'ms_3_q1',
          questionKind: 'card_id',
          prompt:
            'Examine the Ritual Monster card shown above. Which statement accurately describes Cyber Angel Dakini\'s summon & effect?',
          featuredPasscodes: ['59934749'],
          choices: [
            'It is a Level 8 LIGHT Fairy Ritual Monster that makes your opponent send 1 monster they control to the GY on Ritual Summon.',
            'It is an Extra Deck Fusion Monster summoned by Polymerization.',
            'It is a Level 4 Warrior that searches Traps.',
            'It can be Normal Summoned with 1 Tribute.',
          ],
          correctIndex: 0,
          explanation:
            'Cyber Angel Dakini is Alexis\'s signature Level 8 Ritual Monster — its send effect goes around "cannot be destroyed" protections!',
        },
        {
          id: 'ms_3_q2',
          questionKind: 'ruling',
          prompt:
            'An opponent attacks your face-down Defense Position Man-Eater Bug (450 ATK / 600 DEF) with a 1900 ATK monster. Does Man-Eater Bug\'s Flip Effect still trigger?',
          featuredPasscodes: ['54652250'],
          choices: [
            'Yes! It flips face-up before damage calculation and its Flip Effect still destroys 1 monster on the field after battle.',
            'No, monsters destroyed by battle lose their Flip Effects.',
            'Only if Man-Eater Bug had higher DEF.',
            'Only during your Main Phase.',
          ],
          correctIndex: 0,
          explanation:
            'Even when destroyed by battle, a Flip monster is flipped face-up during damage calculation and activates its Flip effect.',
        },
      ],
    },
  ],
  spell_trap: [
    {
      id: 'st_1',
      subjectId: 'spell_trap',
      title: 'Lesson 1: Continuous Traps, Swords & Hero Signal',
      lectureNotes: [
        'Call of the Haunted remains face-up in your Spell & Trap Zone linked to the revived monster. If Call leaves the field, that monster is destroyed.',
        'Swords of Revealing Light stays face-up on the field for 3 of your opponent\'s turns, so Mystical Space Typhoon or Stratos can destroy it early!',
        'Hero Signal activates when your monster is destroyed by battle, Special Summoning 1 Level 4 or lower "Elemental HERO" monster from your Hand or Deck.',
      ],
      featuredPasscodes: ['97077563', '72302403', '22020907'],
      questions: [
        {
          id: 'st_1_q1',
          prompt:
            'Your opponent activates Mystical Space Typhoon targeting your face-up Swords of Revealing Light. What happens?',
          featuredPasscodes: ['05318639', '72302403'],
          choices: [
            'Swords of Revealing Light is destroyed and its attack-prevention seal ends immediately.',
            'MST cannot target Swords of Revealing Light because its effect lasts 3 turns.',
            'Your opponent can still not attack for 3 turns.',
            'Swords bounces back to your hand.',
          ],
          correctIndex: 0,
          explanation:
            'Swords of Revealing Light must remain face-up on the field for its effect to apply; destroying it with MST removes the lock.',
        },
        {
          id: 'st_1_q2',
          prompt:
            'Hero Signal resolves after your monster is destroyed by battle. Which monster is legal to Special Summon from your Deck?',
          featuredPasscodes: ['22020907', '40044918', '35809262'],
          choices: [
            'Elemental HERO Stratos (Level 4 Elemental HERO)',
            'Elemental HERO Flame Wingman (Fusion Monster in Extra Deck)',
            'Elemental HERO Neos (Level 7)',
            'Cyber Dragon (Level 5 Machine)',
          ],
          correctIndex: 0,
          explanation:
            'Hero Signal Special Summons 1 Level 4 or lower "Elemental HERO" monster from your hand or Deck.',
        },
      ],
    },
    {
      id: 'st_2',
      subjectId: 'spell_trap',
      title: 'Lesson 2: H - E - R - O Support Spells',
      lectureNotes: [
        'E - Emergency Call searches any "Elemental HERO" monster from your Deck (including Level 5+ HEROes!).',
        'R - Righteous Justice destroys Spell/Trap Cards on the field up to the number of "Elemental HERO" cards you control.',
        'H - Heated Heart grants 1 face-up monster +500 ATK and Piercing battle damage until the End Phase.',
      ],
      featuredPasscodes: ['00213326', '37318031', '74825788'],
      questions: [
        {
          id: 'st_2_q1',
          prompt:
            'How does E - Emergency Call differ from Reinforcement of the Army (ROTA)?',
          featuredPasscodes: ['00213326', '32807846'],
          choices: [
            'E - Emergency Call adds ANY "Elemental HERO" monster regardless of Level or Type, while ROTA adds any Level 4 or lower Warrior.',
            'E - Emergency Call Special Summons directly to the field.',
            'ROTA can add Spell Cards.',
            'E - Emergency Call only works on Normal Monsters.',
          ],
          correctIndex: 0,
          explanation:
            'E - Emergency Call searches any "Elemental HERO" monster of any Level; ROTA searches any Level 4 or lower Warrior monster.',
        },
        {
          id: 'st_2_q2',
          prompt:
            'What does H - Heated Heart grant to the targeted monster for the turn?',
          featuredPasscodes: ['74825788'],
          choices: [
            '+500 ATK and Piercing battle damage against Defense Position monsters.',
            '+1000 ATK during Damage Calculation only.',
            'Trap immunity for 3 turns.',
            'Two attacks per Battle Phase.',
          ],
          correctIndex: 0,
          explanation:
            'H - Heated Heart increases ATK by 500 and grants Piercing damage until the end of the turn.',
        },
      ],
    },
    {
      id: 'st_3',
      subjectId: 'spell_trap',
      title: 'Lesson 3: Defensive Traps & Attack Negation',
      lectureNotes: [
        'Magic Cylinder negates a single opponent monster\'s attack and inflicts effect damage equal to that monster\'s ATK — lethal against boosted boss monsters!',
        'Waboku prevents your monsters from being destroyed by battle and reduces battle damage you take to 0 for the whole turn.',
      ],
      featuredPasscodes: ['62279055', '12607053', '56120475'],
      questions: [
        {
          id: 'st_3_q1',
          questionKind: 'card_id',
          prompt:
            'Which Trap Card shown above negates an attack AND burns the opponent for that monster\'s ATK without destroying the monster?',
          featuredPasscodes: ['62279055', '56120475', '12607053'],
          choices: [
            'Magic Cylinder',
            'Sakuretsu Armor',
            'Waboku',
            'Hero Signal',
          ],
          correctIndex: 0,
          explanation:
            'Magic Cylinder negates the attack and deals direct effect damage equal to the attacking monster\'s ATK.',
        },
        {
          id: 'st_3_q2',
          questionKind: 'strategy',
          prompt:
            'Your opponent controls 3 monsters able to attack for game (6000 total damage). You have Waboku and Sakuretsu Armor Set. Which Trap saves you against all 3 attacks?',
          featuredPasscodes: ['12607053', '56120475'],
          choices: [
            'Waboku (protects your LP and monsters from battle all turn)',
            'Sakuretsu Armor (only stops 1 attacker)',
            'Neither Trap can stop multiple attackers.',
            'Activate Sakuretsu Armor 3 times on 1 copy.',
          ],
          correctIndex: 0,
          explanation:
            'Waboku applies for the entire turn, reducing all battle damage you take to 0 and protecting your monsters from battle destruction.',
        },
      ],
    },
  ],
  fusion_summoning: [
    {
      id: 'fu_1',
      subjectId: 'fusion_summoning',
      title: 'Lesson 1: Polymerization, Power Bond & Miracle Fusion',
      lectureNotes: [
        'Polymerization sends Fusion Materials from your Hand or Field to the GY to Fusion Summon from the Extra Deck.',
        'Miracle Fusion Fusion Summons an "Elemental HERO" Fusion Monster by banishing materials from your Field or Graveyard!',
        'Power Bond doubles the Fusion-Summoned Machine monster\'s ATK, though you take damage equal to its original ATK during the End Phase.',
      ],
      featuredPasscodes: ['24094653', '45906428', '37630732'],
      questions: [
        {
          id: 'fu_1_q1',
          prompt:
            'Both Avian and Burstinatrix are in your Graveyard. Which card lets you Fusion Summon Elemental HERO Flame Wingman right away?',
          featuredPasscodes: ['45906428', '35809262'],
          choices: [
            'Miracle Fusion (banishes materials from your Field or GY)',
            'Polymerization (only uses Hand or Field)',
            'O - Oversoul (revives 1 Normal Monster)',
            'Hero Signal',
          ],
          correctIndex: 0,
          explanation:
            'Miracle Fusion specifically banishes materials from your field or GY to Fusion Summon an "Elemental HERO" Fusion Monster.',
        },
        {
          id: 'fu_1_q2',
          prompt:
            'If a Fusion Monster says "Must be Fusion Summoned" (like Elemental HERO Flame Wingman), can Monster Reborn revive it from the GY?',
          featuredPasscodes: ['35809262'],
          choices: [
            'No. Monsters stating "Must be Fusion Summoned" cannot be Special Summoned by other ways.',
            'Yes, if it was Fusion Summoned earlier.',
            'Yes, with Call of the Haunted only.',
            'Only during Main Phase 2.',
          ],
          correctIndex: 0,
          explanation:
            '"Must be Fusion Summoned" is a strict Nomi restriction — unlike "Must first be Fusion Summoned", it cannot be revived from the GY.',
        },
      ],
    },
    {
      id: 'fu_2',
      subjectId: 'fusion_summoning',
      title: 'Lesson 2: Hero City & O - Oversoul Recovery',
      lectureNotes: [
        'Skyscraper 2 - Hero City lets you Special Summon 1 "Elemental HERO" monster from your GY that was destroyed by battle once per turn.',
        'O - Oversoul targets 1 "Elemental HERO" Normal Monster (Avian, Burstinatrix, Clayman, Sparkman, Neos) in your GY and Special Summons it.',
      ],
      featuredPasscodes: ['47596607', '63703130'],
      questions: [
        {
          id: 'fu_2_q1',
          prompt:
            'Your Elemental HERO Stratos was discarded for Graceful Charity (not destroyed by battle). Can Skyscraper 2 - Hero City Special Summon it?',
          featuredPasscodes: ['47596607', '40044918'],
          choices: [
            'No. Hero City only revives "Elemental HERO" monsters that were destroyed by battle.',
            'Yes, Hero City revives any HERO in the GY.',
            'Yes, if Stratos is Level 4.',
            'Only if you discard 1 card.',
          ],
          correctIndex: 0,
          explanation:
            'Skyscraper 2 - Hero City specifically requires the target "Elemental HERO" in your GY to have been destroyed by battle.',
        },
        {
          id: 'fu_2_q2',
          prompt:
            'Which monster in your GY is a legal target for O - Oversoul?',
          featuredPasscodes: ['63703130', '21844576', '40044918'],
          choices: [
            'Elemental HERO Sparkman (Normal Monster)',
            'Elemental HERO Stratos (Effect Monster)',
            'Elemental HERO Flame Wingman (Fusion Monster)',
            'Cyber Dragon (Non-HERO Effect Monster)',
          ],
          correctIndex: 0,
          explanation:
            'O - Oversoul strictly targets an "Elemental HERO" Normal Monster in your GY.',
        },
      ],
    },
    {
      id: 'fu_3',
      subjectId: 'fusion_summoning',
      title: 'Guest Lecture: Cyber Style & Power Bond Mastery',
      isGuestLecture: true,
      guestSpeaker: 'Zane Truesdale (Guest Lecturer)',
      lectureNotes: [
        'Guest Lecture with Zane Truesdale: Power Bond doubles the original ATK of a Machine Fusion Monster (Cyber Twin Dragon → 5600 ATK; Cyber End Dragon → 8000 ATK!).',
        'Respect the End Phase recoil: if you fail to end the duel that turn, Power Bond inflicts damage equal to the monster\'s printed original ATK.',
      ],
      featuredPasscodes: ['37630732', '74157028', '01546123'],
      questions: [
        {
          id: 'fu_3_q1',
          questionKind: 'card_id',
          prompt:
            'Zane activates Power Bond using 3 Cyber Dragons to summon Cyber End Dragon (4000 original ATK). What is its ATK this turn, and how much recoil damage applies if the duel reaches End Phase?',
          featuredPasscodes: ['37630732', '01546123'],
          choices: [
            '8000 ATK during the turn; 4000 damage at the End Phase.',
            '8000 ATK during the turn; 8000 damage at the End Phase.',
            '6000 ATK during the turn; 2000 damage at the End Phase.',
            '4000 ATK; no damage.',
          ],
          correctIndex: 0,
          explanation:
            'Power Bond boosts ATK by an amount equal to its original ATK (4000 → 8000), and inflicts its original ATK (4000) in End Phase damage.',
        },
        {
          id: 'fu_3_q2',
          questionKind: 'strategy',
          prompt:
            'Proto-Cyber Dragon\'s name becomes "Cyber Dragon" while face-up on the field. Can you fuse it from your HAND with Polymerization as "Cyber Dragon"?',
          featuredPasscodes: ['26439287', '70095154', '24094653'],
          choices: [
            'No! Proto-Cyber Dragon only treats its name as "Cyber Dragon" while on the field, not in hand.',
            'Yes, it counts as Cyber Dragon everywhere.',
            'Only if Power Bond is used.',
            'Only in the Graveyard.',
          ],
          correctIndex: 0,
          explanation:
            'Proto-Cyber Dragon\'s Continuous Effect only applies while face-up on the field — summon it first before fusing!',
        },
      ],
    },
  ],
  deck_construction: [
    {
      id: 'dc_1',
      subjectId: 'deck_construction',
      title: 'Workshop 1: Search Consistency & Ratio Discipline',
      lectureNotes: [
        'A balanced 40-card GX Deck avoids stuffing too many Level 7+ Tribute monsters that brick your opening hand.',
        'Search Spells like E - Emergency Call, Reinforcement of the Army, and Terraforming thin your Deck and assemble Fusion materials reliably.',
        'Choose your exact search target intentionally rather than guessing — grab Stratos for follow-up or the missing half of a Fusion!',
      ],
      featuredPasscodes: ['00213326', '73628505', '32807846'],
      questions: [
        {
          id: 'dc_1_q1',
          prompt:
            'You already hold Polymerization and Elemental HERO Avian in hand, plus E - Emergency Call. Which search yields an immediate Fusion Summon?',
          featuredPasscodes: ['00213326', '24094653', '58932615'],
          choices: [
            'Elemental HERO Burstinatrix (completes Flame Wingman)',
            'A second copy of Polymerization',
            'Blue-Eyes White Dragon',
            'Ancient Gear Golem',
          ],
          correctIndex: 0,
          explanation:
            'Searching Burstinatrix completes Avian + Burstinatrix + Polymerization for an immediate Flame Wingman Fusion Summon.',
        },
        {
          id: 'dc_1_q2',
          prompt:
            'Which Field Spell search card ensures you find Skyscraper or A Legendary Ocean early in a duel?',
          featuredPasscodes: ['73628505', '63035430'],
          choices: [
            'Terraforming (Add 1 Field Spell from Deck to hand)',
            'Mystical Space Typhoon',
            'Hero Signal',
            'Fissure',
          ],
          correctIndex: 0,
          explanation:
            'Terraforming adds any Field Spell directly from your Deck to your hand.',
        },
      ],
    },
    {
      id: 'dc_2',
      subjectId: 'deck_construction',
      title: 'Workshop 2: Fixing Brick Hands & Backrow Balance',
      lectureNotes: [
        'Running 8–12 Level 4 or lower monsters ensures a Turn 1 play every duel.',
        'Pairing 1–2 Field Spells with Terraforming plus Mystical Space Typhoon answers opponent Floodgates like Swords of Revealing Light.',
      ],
      featuredPasscodes: ['40044918', '05318639', '44095762'],
      questions: [
        {
          id: 'dc_2_q1',
          prompt:
            'If a Deck runs 14 Level 7+ monsters and only 4 Level 4 monsters, what is its primary structural flaw?',
          choices: [
            'Severe Tribute clog — you will frequently draw unplayable opening hands with no fodder.',
            'Too many Field Spells.',
            'Extra Deck overflow.',
            'No Trap immunity.',
          ],
          correctIndex: 0,
          explanation:
            'High-Level monsters require Tributes on the field; without enough Level 4 or Special Summonable starters, the Deck stalls.',
        },
        {
          id: 'dc_2_q2',
          prompt:
            'Your opponent relies heavily on Mirror Force and Sakuretsu Armor. Which Elemental HERO card naturally shuts down both Traps when attacking?',
          featuredPasscodes: ['86188410', '44095762'],
          choices: [
            'Elemental HERO Wildheart',
            'Elemental HERO Clayman',
            'Winged Kuriboh',
            'Sangan',
          ],
          correctIndex: 0,
          explanation:
            'Elemental HERO Wildheart is unaffected by Trap effects, letting it attack right through Mirror Force and Sakuretsu Armor.',
        },
      ],
    },
  ],
  practical_training: [
    {
      id: 'pt_1',
      subjectId: 'practical_training',
      title: 'Practical Lab 1: Battle Damage & Live Sparring',
      lectureNotes: [
        'Calculate Battle Damage before declaring risky attacks: ATK vs ATK deals the difference; ATK vs DEF deals 0 unless the attacker has Piercing.',
        'When Skyscraper boosts an Elemental HERO against a higher-ATK Defense monster, your HERO survives and destroys the defender if its boosted ATK exceeds the defender\'s DEF!',
        'Complete the combat calculation, then step onto the Training Mat for a live practical duel.',
      ],
      featuredPasscodes: ['63035430', '35809262', '83104731'],
      includesPracticalDuel: true,
      duelOpponentId: 'crowler',
      duelDeckKey: 'syrus_roid',
      questions: [
        {
          id: 'pt_1_q1',
          prompt:
            'Ancient Gear Golem (3000 ATK, Piercing) attacks your Defense Position Elemental HERO Clayman (2000 DEF). How much Battle Damage do you take?',
          featuredPasscodes: ['83104731'],
          choices: [
            '1000 Battle Damage (3000 ATK - 2000 DEF) via Piercing.',
            '0 damage because Clayman is in Defense Position.',
            '3000 direct damage.',
            '2000 damage.',
          ],
          correctIndex: 0,
          explanation:
            'Ancient Gear Golem inflicts Piercing Battle Damage equal to the difference between its ATK and the Defense Position target\'s DEF.',
        },
      ],
    },
    {
      id: 'pt_2',
      subjectId: 'practical_training',
      title: 'Practical Lab 2: Fusion Finisher Execution',
      lectureNotes: [
        'Use Stratos, E - Emergency Call, or Hero Signal to assemble Fusion materials quickly.',
        'Defeat your academy training partner using official rules to earn full Practical Lab credit.',
      ],
      featuredPasscodes: ['40044918', '24094653', '35809262'],
      includesPracticalDuel: true,
      duelOpponentId: 'bastion',
      duelDeckKey: 'chumley_beast',
      questions: [
        {
          id: 'pt_2_q1',
          prompt:
            'Opponent has 1400 LP and controls a face-up monster with 1500 ATK / 1000 DEF. Your Flame Wingman (2100 ATK) destroys it. Does Flame Wingman win the duel?',
          featuredPasscodes: ['35809262'],
          choices: [
            'Yes! 600 Battle Damage + 1500 effect burn = 2100 total damage!',
            'No, only 600 battle damage is inflicted.',
            'No, Flame Wingman only burns on direct attacks.',
            'It is a draw.',
          ],
          correctIndex: 0,
          explanation:
            'Flame Wingman deals 600 Battle Damage (2100 - 1500) and then inflicts 1500 effect damage equal to the destroyed monster\'s ATK!',
        },
      ],
    },
    {
      id: 'pt_3',
      subjectId: 'practical_training',
      title: 'Practical Lab 3: Top-Table Cyber Threat Drill',
      isGuestLecture: true,
      guestSpeaker: 'Zane Truesdale (Practical Evaluator)',
      lectureNotes: [
        'Against high-ATK Machine decks, protect your LP with Waboku/Mirror Force and time Mystical Space Typhoon cleanly.',
        'Clear the ruling quiz below, then step into an optional high-level live Practical Duel!',
      ],
      featuredPasscodes: ['70095154', '05318639', '44095762'],
      includesPracticalDuel: true,
      duelOpponentId: 'alexis',
      duelDeckKey: 'alexis_cyber',
      questions: [
        {
          id: 'pt_3_q1',
          questionKind: 'strategy',
          prompt:
            'You go second: your opponent controls Vorse Raider (1900 ATK) and you control 0 monsters. Can Cyber Dragon be Special Summoned from your hand?',
          featuredPasscodes: ['70095154', '14898066'],
          choices: [
            'Yes! If only your opponent controls a monster, Cyber Dragon Special Summons itself for free without using your Normal Summon.',
            'No, Cyber Dragon always requires 1 Tribute.',
            'Only during Battle Phase.',
            'Yes, and it consumes your Normal Summon.',
          ],
          correctIndex: 0,
          explanation:
            'Cyber Dragon\'s inherent Special Summon lets you drop 2100 ATK onto an empty board and still Normal Summon afterward!',
        },
      ],
    },
  ],
  duel_history: [
    {
      id: 'dh_1',
      subjectId: 'duel_history',
      title: 'Seminar: Founding of Duel Academy & KaibaCorp Legacy',
      lectureNotes: [
        'Chancellor Sheppard oversees Duel Academy Island, founded by Seto Kaiba to train the next generation of duelists.',
        'Domino City\'s Battle City tournament standardized 4000 LP arena rules, Sacrifice (Tribute) requirements for Level 5+ monsters, and Fusion versatility.',
        'A true Academy scholar balances tactical card advantage with respect for their opponent and Deck.',
      ],
      featuredPasscodes: ['89631139', '46986414'],
      questions: [
        {
          id: 'dh_1_q1',
          prompt:
            'Who founded Duel Academy Island and designed its three-dorm ranking structure?',
          featuredPasscodes: ['89631139'],
          choices: [
            'Seto Kaiba (KaibaCorp)',
            'Dr. Vellian Crowler',
            'Bandit Keith',
            'Rex Raptor',
          ],
          correctIndex: 0,
          explanation:
            'Seto Kaiba established Duel Academy Island, naming its dorms after the three Egyptian God Cards: Slifer Red, Ra Yellow, and Obelisk Blue.',
        },
        {
          id: 'dh_1_q2',
          prompt:
            'In Duel Academy tradition, why are Slifer Red, Ra Yellow, and Obelisk Blue each respected?',
          choices: [
            'Skill and determination can raise any student from Slifer Red to Ra Yellow or Obelisk Blue regardless of entry placement.',
            'Only Obelisk Blue students are allowed to enter tournaments.',
            'Dorm jackets determine monster ATK.',
            'Slifer Red students cannot take written exams.',
          ],
          correctIndex: 0,
          explanation:
            'Chancellor Sheppard reminds every class that dorm advancement is always open to students who prove their academic and dueling growth.',
        },
      ],
    },
    {
      id: 'dh_2',
      subjectId: 'duel_history',
      title: 'Guest Archive: Battle City & Duelist Kingdom Relics',
      isGuestLecture: true,
      guestSpeaker: 'Domino Museum Archivist',
      lectureNotes: [
        'Maximillion Pegasus introduced Relinquished & Toon World during Duelist Kingdom, showcasing Ritual absorption and Illusion strategies.',
        'Yugi Muto\'s Dark Magician paired with Dark Magician Girl demonstrates grave-scaling synergy across generations.',
      ],
      featuredPasscodes: ['64631466', '15259703', '38033121'],
      questions: [
        {
          id: 'dh_2_q1',
          questionKind: 'card_id',
          prompt:
            'Inspect the cards above. Which card depicts Maximillion Pegasus\'s iconic Level 1 Ritual Monster that equips an opponent\'s monster to gain its ATK/DEF?',
          featuredPasscodes: ['64631466', '15259703', '38033121'],
          choices: [
            'Relinquished',
            'Toon World',
            'Dark Magician Girl',
            'Celtic Guardian',
          ],
          correctIndex: 0,
          explanation:
            'Relinquished (64631466) absorbs an opponent\'s monster as an Equip Spell and copies its ATK and DEF.',
        },
        {
          id: 'dh_2_q2',
          questionKind: 'ruling',
          prompt:
            'When Dark Magician (Level 7) is in your Graveyard, how much bonus ATK does Dark Magician Girl gain?',
          featuredPasscodes: ['38033121', '46986414'],
          choices: [
            '+300 ATK (bringing her from 2000 to 2300 ATK)',
            '+500 ATK',
            '+1000 ATK',
            '0 ATK — only Magician of Black Chaos counts.',
          ],
          correctIndex: 0,
          explanation:
            'Dark Magician Girl gains 300 ATK for every "Dark Magician" or "Magician of Black Chaos" in either player\'s Graveyard.',
        },
      ],
    },
  ],
};

export interface AcademyExamDef {
  id: 'entrance' | 'quiz_w1' | 'midterm' | 'final' | 'promotion';
  title: string;
  minDay: number;
  minCredits: number;
  proctorId: string;
  opponentName: string;
  opponentTitle: string;
  opponentDeckKey: string;
  hasPracticalDuel: boolean;
  questions: LessonQuestion[];
  rewardDp: number;
  rewardCardPasscode: string;
  description: string;
}

export const ENTRANCE_EXAM_QUESTIONS: LessonQuestion[] = [
  {
    id: 'ent_q1',
    prompt:
      'How many Tributes are required to Normal Summon a Level 7 monster such as Elemental HERO Neos or Dark Magician?',
    featuredPasscodes: ['46986414'],
    choices: ['2 Tributes', '1 Tribute', '0 Tributes', '3 Tributes'],
    correctIndex: 0,
    explanation:
      'Official Rules: Level 1–4 require 0 Tributes, Level 5–6 require 1 Tribute, and Level 7 or higher require 2 Tributes.',
  },
  {
    id: 'ent_q2',
    prompt:
      'While "Skyscraper" is active, an "Elemental HERO" attacks an opponent\'s Defense Position monster whose ATK is higher than the HERO\'s ATK. Does Skyscraper apply?',
    featuredPasscodes: ['63035430', '21844576'],
    choices: [
      'Yes — the HERO gains +1000 ATK during damage calculation only.',
      'No — Skyscraper only checks Defense Position monsters\' DEF.',
      'No — Skyscraper only activates when attacked.',
      'Yes — and the +1000 ATK stays permanently.',
    ],
    correctIndex: 0,
    explanation:
      'Skyscraper compares ATK to the attacked monster\'s ATK even when the defender is in Defense Position!',
  },
  {
    id: 'ent_q3',
    prompt:
      'Which Spell Card lets you choose 1 "Elemental HERO" monster from your Deck and add it to your hand?',
    featuredPasscodes: ['00213326'],
    choices: [
      'E - Emergency Call',
      'Hero Signal',
      'Skyscraper 2 - Hero City',
      'Polymerization',
    ],
    correctIndex: 0,
    explanation:
      'E - Emergency Call adds any 1 "Elemental HERO" monster from your Deck to your hand.',
  },
  {
    id: 'ent_q4',
    prompt:
      'Can a Trap Card such as Mirror Force or Call of the Haunted be activated on the same turn it was Set?',
    featuredPasscodes: ['44095762', '97077563'],
    choices: [
      'No — Trap Cards must wait until the next turn after being Set.',
      'Yes — Traps can always activate immediately.',
      'Only during Main Phase 2.',
      'Only if you control 0 monsters.',
    ],
    correctIndex: 0,
    explanation:
      'By core Yu-Gi-Oh! TCG rules, Trap Cards cannot be activated during the turn they were Set.',
  },
  {
    id: 'ent_q5',
    prompt:
      'Your Elemental HERO Wildheart (1500 ATK) attacks while your opponent has Trap Hole and Mirror Force Set. What happens?',
    featuredPasscodes: ['86188410'],
    choices: [
      'Wildheart is unaffected by Trap effects and completes its attack safely.',
      'Wildheart is destroyed by Mirror Force.',
      'Wildheart is negated for the rest of the duel.',
      'Both players discard 1 card.',
    ],
    correctIndex: 0,
    explanation:
      'Elemental HERO Wildheart is unaffected by Trap effects.',
  },
];

export const ACADEMY_EXAMS: Record<AcademyExamDef['id'], AcademyExamDef> = {
  entrance: {
    id: 'entrance',
    title: 'Duel Academy Entrance Examination',
    minDay: 1,
    minCredits: 0,
    proctorId: 'crowler',
    opponentName: 'Dr. Vellian Crowler (Proctor)',
    opponentTitle: 'Entrance Practical Examiner',
    opponentDeckKey: 'syrus_roid',
    hasPracticalDuel: true,
    questions: ENTRANCE_EXAM_QUESTIONS,
    rewardDp: 400,
    rewardCardPasscode: '63035430',
    description:
      'Complete the Written Theory Check and Practical Admission Duel to officially enroll at Duel Academy and receive your Dorm Assignment & Timetable.',
  },
  quiz_w1: {
    id: 'quiz_w1',
    title: 'Week 1 Academic Checkup Quiz',
    minDay: 3,
    minCredits: 2,
    proctorId: 'banner',
    opponentName: 'Prof. Lyman Banner',
    opponentTitle: 'Alchemy Quiz Proctor',
    opponentDeckKey: 'chumley_beast',
    hasPracticalDuel: false,
    questions: [
      SUBJECT_LESSONS.duel_theory[0].questions[0],
      SUBJECT_LESSONS.monster_studies[0].questions[0],
      SUBJECT_LESSONS.spell_trap[0].questions[0],
      SUBJECT_LESSONS.fusion_summoning[0].questions[0],
    ],
    rewardDp: 350,
    rewardCardPasscode: '00213326',
    description:
      'Short written checkup covering Duel Theory, Monster Studies, Spell/Trap timing, and Fusion basics.',
  },
  midterm: {
    id: 'midterm',
    title: 'Term Midterm Examination',
    minDay: 6,
    minCredits: 5,
    proctorId: 'crowler',
    opponentName: 'Bastion Misawa (Midterm Proctor)',
    opponentTitle: 'Ra Yellow Top Scholar',
    opponentDeckKey: 'alexis_cyber',
    hasPracticalDuel: true,
    questions: [
      SUBJECT_LESSONS.duel_theory[0].questions[1],
      SUBJECT_LESSONS.duel_theory[1].questions[0],
      SUBJECT_LESSONS.monster_studies[0].questions[1],
      SUBJECT_LESSONS.spell_trap[1].questions[0],
      SUBJECT_LESSONS.deck_construction[0].questions[0],
    ],
    rewardDp: 650,
    rewardCardPasscode: '47596607',
    description:
      'Mid-semester evaluation combining a 5-question ruling exam with a Practical Duel against Ra Yellow top scholar Bastion Misawa!',
  },
  final: {
    id: 'final',
    title: 'Semester Final Examination',
    minDay: 10,
    minCredits: 9,
    proctorId: 'crowler',
    opponentName: 'Dr. Vellian Crowler',
    opponentTitle: 'Ph.D. Practical Examiner',
    opponentDeckKey: 'crowler_gear',
    hasPracticalDuel: true,
    questions: [
      SUBJECT_LESSONS.duel_theory[0].questions[0],
      SUBJECT_LESSONS.monster_studies[1].questions[0],
      SUBJECT_LESSONS.spell_trap[0].questions[1],
      SUBJECT_LESSONS.fusion_summoning[0].questions[1],
      SUBJECT_LESSONS.fusion_summoning[1].questions[0],
      SUBJECT_LESSONS.practical_training[1].questions[0],
    ],
    rewardDp: 1000,
    rewardCardPasscode: '45906428',
    description:
      'Full semester final examination: master-level rulings test followed by a Practical Duel against Dr. Crowler\'s Ancient Gear Deck!',
  },
  promotion: {
    id: 'promotion',
    title: 'Dorm & Year-End Promotion Exam',
    minDay: 14,
    minCredits: 12,
    proctorId: 'sheppard',
    opponentName: 'Zane Truesdale (Kaiser)',
    opponentTitle: 'Promotion Duel Champion',
    opponentDeckKey: 'zane_cyber',
    hasPracticalDuel: true,
    questions: [
      SUBJECT_LESSONS.duel_theory[1].questions[0],
      SUBJECT_LESSONS.monster_studies[0].questions[0],
      SUBJECT_LESSONS.spell_trap[1].questions[1],
      SUBJECT_LESSONS.fusion_summoning[0].questions[0],
      SUBJECT_LESSONS.duel_history[0].questions[0],
    ],
    rewardDp: 1500,
    rewardCardPasscode: '40044918',
    description:
      'Chancellor Sheppard\'s Year-End Advancement & Dorm Promotion evaluation — earn honors standing and advance to the next academic tier!',
  },
};

export const FACULTY_ROSTER = [
  {
    id: 'sheppard',
    name: 'Chancellor Sheppard',
    role: 'Academy Chancellor',
    specialty: 'Duel History & Year-End Advancement',
    note: 'Encourages growth across every dorm and oversees promotion ceremonies.',
  },
  {
    id: 'crowler',
    name: 'Dr. Vellian Crowler',
    role: 'Head of Practical Affairs (Ph.D.)',
    specialty: 'Duel Theory & Practical Duel Training',
    note: 'Strict about punctuality, Ancient Gear precision, and exam excellence.',
  },
  {
    id: 'banner',
    name: 'Prof. Lyman Banner',
    role: 'Professor of Alchemy & Monsters',
    specialty: 'Monster Studies & Fusion Summoning',
    note: 'Kind, eccentric mentor teaching Fusion synergy, Graveyard triggers, and HERO combos.',
  },
  {
    id: 'fontaine',
    name: 'Coach Fontaine',
    role: 'Spell & Trap Instructor',
    specialty: 'Spell & Trap Studies',
    note: 'Focuses on Trap timing, Field Spell control, and protecting your field.',
  },
  {
    id: 'sartyr',
    name: 'Prof. Sartyr',
    role: 'Dorm Advisor & Deck Strategist',
    specialty: 'Deck Construction Workshop',
    note: 'Teaches deck ratios, search consistency, and balanced synergy.',
  },
] as const;
