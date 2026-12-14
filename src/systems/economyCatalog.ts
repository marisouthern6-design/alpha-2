export interface BoosterPackDef {
  id: string;
  name: string;
  cost: number;
  desc: string;
  poolPasscodes: string[];
  accent: string;
}

export const FEATURED_SINGLES: Array<{ passcode: string; cost: number }> = [
  { passcode: '40044918', cost: 450 }, // Elemental HERO Stratos
  { passcode: '70095154', cost: 500 }, // Cyber Dragon
  { passcode: '83104731', cost: 550 }, // Ancient Gear Golem
  { passcode: '73879377', cost: 500 }, // Armed Dragon LV7
  { passcode: '39618799', cost: 480 }, // Cyber Angel Dakini
  { passcode: '24094653', cost: 220 }, // Polymerization
  { passcode: '45906428', cost: 380 }, // Miracle Fusion
  { passcode: '37630732', cost: 400 }, // Power Bond
  { passcode: '44095762', cost: 420 }, // Mirror Force
  { passcode: '83764718', cost: 460 }, // Monster Reborn
  { passcode: '05318639', cost: 260 }, // Mystical Space Typhoon
  { passcode: '55144522', cost: 340 }, // Pot of Greed
  { passcode: '77585513', cost: 520 }, // Jinzo
  { passcode: '41420027', cost: 490 }, // Solemn Judgment
  { passcode: '12580477', cost: 520 }, // Raigeki
  { passcode: '51452091', cost: 440 }, // Royal Decree
];

export const BOOSTER_PACKS: BoosterPackDef[] = [
  {
    id: 'pack_hero',
    name: 'Flame of Heroes Booster (3 Cards)',
    cost: 280,
    desc: 'Elemental HERO fusions, Skyscraper, and Hero support.',
    accent: 'border-rose-500 bg-rose-950/30',
    poolPasscodes: [
      '21844576',
      '58932615',
      '84327329',
      '20721928',
      '40044918',
      '79979666',
      '86188410',
      '59793705',
      '63035430',
      '45906428',
      '35809262',
      '22020907',
    ],
  },
  {
    id: 'pack_cyber',
    name: 'Cybernetic Revolution Booster (3 Cards)',
    cost: 320,
    desc: 'Cyber Dragons, Ancient Gears, Power Bond & Machine tech.',
    accent: 'border-sky-500 bg-sky-950/30',
    poolPasscodes: [
      '70095154',
      '26439287',
      '03370104',
      '37630732',
      '83104731',
      '10509340',
      '56094445',
      '44729197',
      '71218746',
      '74157028',
      '77585513',
      '69015963',
    ],
  },
  {
    id: 'pack_academy',
    name: 'Duel Academy Classics Booster (3 Cards)',
    cost: 250,
    desc: 'Dark Magician, Water Dragon, Armed Dragon & Staple Traps.',
    accent: 'border-amber-500 bg-amber-950/30',
    poolPasscodes: [
      '46986414',
      '38033121',
      '85066822',
      '22587018',
      '00295517',
      '46384672',
      '73879377',
      '44095762',
      '62279055',
      '56120475',
      '41420027',
      '51452091',
    ],
  },
];
