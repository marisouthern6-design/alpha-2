/**
 * Complete DM + GX Era Card Database Auditor & Synchronizer
 * Fetches authentic Yu-Gi-Oh! cards from YGOPRODeck v7 API (`misc=yes`) and outputs
 * a deduplicated, historically accurate DM + GX catalog to `src/data/importedGxCards.json`:
 *
 *   1. Official DM-Era releases (OCG 1999-02-04..2004-09-30, or TCG <= 2004-12-31 when OCG absent)
 *      spanning Booster Packs, Starters/Structures, Promos, Tournaments, Magazines, Movies,
 *      OCG-exclusives, and TCG-exclusives.
 *   2. Official GX-Era releases (OCG 2004-10-01..2008-03-14 prior to 5DS1/TDGS launch,
 *      plus GX TCG-exclusives <= 2008-07-31 such as TAEV/GLAS/PTDN/LODT exclusives).
 *   3. Canonical DM/GX Anime cards printed later in physical TCG/OCG (flagged `laterAnimePrint: true`).
 *
 * Strictly excludes: Synchro, Xyz, Pendulum, Link, Tuner, Skill, Token, Rush-Duel-only cards,
 * 5D's-era debuts (5DS1/TDGS except GX anime Geartown), and duplicate alt-art rows
 * (alt-art IDs are stored in `altArtPasscodes` and registered as legacy aliases).
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_PATH = path.resolve('src/data/importedGxCards.json');
const ALL_CARDS_URL = 'https://db.ygoprodeck.com/api/v7/cardinfo.php?misc=yes';

// Canonical Duel Monsters anime cards printed physically after DM/GX
const DM_ANIME_LATER_PRINTED = new Set([
  'Slifer the Sky Dragon',
  'Obelisk the Tormentor',
  'The Winged Dragon of Ra',
  'Card of Demise',
  'The Seal of Orichalcos',
  'Toon Kingdom',
  'The Eye of Timaeus',
  'The Fang of Critias',
  'The Claw of Hermos',
  'Legend of Heart',
  'Amulet Dragon',
  'Dark Magician Girl the Dragon Knight',
  'Mirror Force Dragon',
  'Time Magic Hammer',
  'Berserker Soul',
  'Dark Sanctuary',
  'Curse of Necrofear',
]);

// Canonical Yu-Gi-Oh! GX anime cards printed physically after Aug 2008
const GX_ANIME_LATER_PRINTED = new Set([
  // Sacred Beasts & Wicked Gods
  'Uria, Lord of Searing Flames',
  'Hamon, Lord of Striking Thunder',
  'Raviel, Lord of Phantasms',
  'Armityle the Chaos Phantasm',
  'The Wicked Dreadroot',
  'The Wicked Avatar',
  'The Wicked Eraser',
  // Yubel / Clear / Darkness (GX Season 3-4)
  'Yubel',
  'Yubel - Terror Incarnate',
  'Yubel - The Ultimate Nightmare',
  'Clear World',
  'Clear Vice Dragon',
  'Darkness Neosphere',
  'Darkness Destroyer',
  // Jaden HERO / Neo-Spacian / Neos GX Anime originals
  'Elemental HERO Prisma',
  'Elemental HERO Woodsman',
  'Elemental HERO Ocean',
  'Elemental HERO Ice Edge',
  'Elemental HERO Heat',
  'Elemental HERO Lady Heat',
  'Elemental HERO Inferno',
  'Elemental HERO Gaia',
  'Elemental HERO Neos Knight',
  'Elemental HERO Divine Neos',
  'Elemental HERO Chaos Neos',
  'Elemental HERO Storm Neos',
  'Elemental HERO Magma Neos',
  'Elemental HERO Rainbow Neos',
  'Rainbow Neos',
  'Neos Wiseman',
  'Wrath of Neos',
  'Super Polymerization',
  'Miracle Fusion',
  'Sabatiel - The Philosopher\'s Stone',
  'Winged Kuriboh LV9',
  'Winged Kuriboh LV10',
  // Aster Phoenix Destiny HERO originals
  'Destiny HERO - Malicious',
  'Destiny HERO - Disk Commander',
  'Destiny HERO - Plasma',
  'Destiny HERO - Dogma',
  'Destiny End Dragoon',
  'Destiny Draw',
  // Supreme King Evil HERO originals
  'Evil HERO Malicious Edge',
  'Evil HERO Infernal Prodigy',
  'Evil HERO Infernal Gainer',
  'Evil HERO Malicious Fiend',
  'Evil HERO Dark Gaia',
  'Evil HERO Lightning Golem',
  'Evil HERO Inferno Wing',
  'Evil HERO Wild Cyclone',
  'Dark Fusion',
  'Dark Calling',
  // Alexis Rhodes Cyber Angels (GX Season 1-2)
  'Cyber Angel Benten',
  'Cyber Angel Idaten',
  'Cyber Angel Dakini',
  'Cyber Petite Angel',
  'Machine Angel Ritual',
  // Jim Crocodile Cook Fossil Fusion (GX Season 3)
  'Fossil Fusion',
  'Fossil Warrior Skull Bone',
  'Fossil Warrior Skull Knight',
  'Fossil Warrior Skull King',
  'Fossil Dragon Skullgar',
  'Fossil Dragon Skullgios',
  'Fossil Machine Skull Buggy',
  'Fossil Machine Skull Wagon',
  'Fossil Machine Skull Convoy',
  'Weathering Soldier',
  'Shell Knight',
  'Flint Cragger',
  'Miracle Rupture',
  'Time Stream',
  'Specimen Inspection',
  // Jesse / Chazz / Zane / Axel / Crowler / Syrus / Sartorius / Blair GX originals
  'Rainbow Dark Dragon',
  'Armed Dragon LV10',
  'Ojama Red',
  'Ojama Blue',
  'Ojama Country',
  'Chimeratech Fortress Dragon',
  'Volcanic Queen',
  'Volcanic Scattershot',
  'Geartown',
  'Super Vehicroid - Stealth Union',
  'Maiden in Love',
  'Cupid\'s Kiss',
  'Arcana Force EX - The Light Ruler',
  'Arcana Force EX - The Dark Ruler',
  'Light Barrier',
  'Card of Sanctity',
]);

const ALLOWED_FRAMES = new Set(['normal', 'effect', 'fusion', 'ritual', 'spell', 'trap']);

function mapAttr(rawAttr, frame) {
  if (frame === 'spell') return 'SPELL';
  if (frame === 'trap') return 'TRAP';
  const a = String(rawAttr || 'DARK').toUpperCase();
  if (a === 'DIVINE') return 'LIGHT';
  if (['LIGHT', 'DARK', 'FIRE', 'WATER', 'EARTH', 'WIND'].includes(a)) return a;
  return 'DARK';
}

function mapSpellTrapKind(race, frame) {
  if (frame !== 'spell' && frame !== 'trap') return undefined;
  const r = String(race || 'Normal');
  if (['Normal', 'Quick-Play', 'Continuous', 'Field', 'Equip', 'Counter', 'Ritual'].includes(r)) {
    return r;
  }
  return 'Normal';
}

function inferRarity(card) {
  const sets = card.card_sets || [];
  const rarities = new Set(sets.map((s) => s.set_rarity || ''));
  if (rarities.has('Secret Rare')) return 'Secret Rare';
  if (rarities.has('Ultra Rare')) return 'Ultra Rare';
  if (rarities.has('Super Rare')) return 'Super Rare';
  if (rarities.has('Rare')) return 'Rare';
  return 'Common';
}

function isModernExclusion(raw) {
  const frame = String(raw.frameType || '').toLowerCase();
  const type = String(raw.type || '').toLowerCase();
  const text = String(raw.desc || '').toLowerCase();
  const formats = raw.misc_info?.[0]?.formats || [];

  if (!ALLOWED_FRAMES.has(frame)) return true;
  if (
    type.includes('skill') ||
    type.includes('token') ||
    type.includes('tuner') ||
    type.includes('pendulum') ||
    type.includes('synchro') ||
    type.includes('xyz') ||
    type.includes('link')
  ) {
    return true;
  }
  if (
    text.includes('pendulum') ||
    text.includes('link monster') ||
    text.includes('xyz monster') ||
    text.includes('synchro monster') ||
    text.includes('[requirement]')
  ) {
    return true;
  }
  if (formats.length === 1 && formats[0] === 'Rush Duel') return true;
  if (!raw.card_images || raw.card_images.length === 0) return true;
  return false;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`HTTP ${res.status} for ${url}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

function classifyEra(raw) {
  const misc = raw.misc_info?.[0] || {};
  const ocgDate = misc.ocg_date || '';
  const tcgDate = misc.tcg_date || '';

  if (tcgDate === '1990-01-01' || ocgDate === '1990-01-01') return null;

  // 1. Official Duel Monsters release window (Vol.1 Feb 1999 through Rise of Destiny Aug/Sep 2004)
  if ((ocgDate && ocgDate <= '2004-09-30') || (!ocgDate && tcgDate && tcgDate <= '2004-12-31')) {
    return { era: 'DM', laterAnimePrint: false, ocgDate, tcgDate };
  }

  // 2. Official GX release window (FET Oct/Nov 2004 through LODT Feb/Mar 2008 pre-5DS1)
  if (ocgDate && ocgDate >= '2004-10-01' && ocgDate <= '2008-03-14') {
    return { era: 'GX', laterAnimePrint: false, ocgDate, tcgDate };
  }

  // 3. Official GX TCG-exclusives (TAEV/GLAS/PTDN/LODT/GLD1/RP01) printed before TCG 5DS1 (Aug 2008)
  //    excluding genuine 5D's-debut sets (whose OCG release was 2008-03-15..2008-07-31)
  if (
    tcgDate &&
    tcgDate >= '2004-10-01' &&
    tcgDate <= '2008-07-31' &&
    !(ocgDate && ocgDate >= '2008-03-15' && ocgDate <= '2008-07-31')
  ) {
    return { era: 'GX', laterAnimePrint: false, ocgDate, tcgDate };
  }

  // 4. Canonical DM/GX Anime cards printed later in physical TCG/OCG
  if (DM_ANIME_LATER_PRINTED.has(raw.name)) {
    return { era: 'DM', laterAnimePrint: true, ocgDate, tcgDate };
  }
  if (GX_ANIME_LATER_PRINTED.has(raw.name)) {
    return { era: 'GX', laterAnimePrint: true, ocgDate, tcgDate };
  }

  return null;
}

async function main() {
  const existing = fs.existsSync(OUT_PATH) ? JSON.parse(fs.readFileSync(OUT_PATH, 'utf8')) : [];
  console.log(`Existing importedGxCards.json count: ${existing.length}`);

  console.log('Fetching full YGOPRODeck card catalog...');
  const payload = await fetchJson(ALL_CARDS_URL);
  const allCards = payload.data || [];
  console.log(`Received ${allCards.length} total YGOPRODeck records.`);

  const byPasscode = new Map();
  const seenNames = new Set();

  for (const raw of allCards) {
    if (isModernExclusion(raw)) continue;
    if (!raw.name || raw.name === '???') continue;

    const classification = classifyEra(raw);
    if (!classification) continue;

    const nameKey = raw.name.trim().toLowerCase();
    if (seenNames.has(nameKey)) continue;

    const passcode = String(raw.id).padStart(8, '0');
    if (byPasscode.has(passcode)) continue;

    const altArtPasscodes = (raw.card_images || [])
      .map((img) => String(img.id).padStart(8, '0'))
      .filter((id) => id !== passcode);

    const frame = raw.frameType;
    const category = frame === 'spell' ? 'spell' : frame === 'trap' ? 'trap' : 'monster';
    const attribute = mapAttr(raw.attribute, frame);
    const firstSet = raw.card_sets?.[0]?.set_code || raw.card_sets?.[0]?.set_name || undefined;

    const rec = {
      passcode,
      name: raw.name,
      category,
      frame,
      attribute,
      ...(raw.attribute === 'DIVINE' ? { divineAttribute: true } : {}),
      ...(category === 'monster' ? { monsterType: raw.race || 'Beast' } : {}),
      ...(category !== 'monster' ? { spellTrapKind: mapSpellTrapKind(raw.race, frame) } : {}),
      ...(raw.level !== undefined && category === 'monster' ? { level: raw.level } : {}),
      ...(raw.atk !== undefined && category === 'monster'
        ? {
            atk: Math.max(0, raw.atk),
            ...(raw.atk < 0 ? { questionAtk: true } : {}),
          }
        : {}),
      ...(raw.def !== undefined && category === 'monster'
        ? {
            def: Math.max(0, raw.def),
            ...(raw.def < 0 ? { questionDef: true } : {}),
          }
        : {}),
      text: raw.desc || '',
      archetype: raw.archetype || 'Generic',
      rarity: inferRarity(raw),
      era: classification.era,
      source: 'TCG',
      ...(classification.ocgDate ? { ocgDate: classification.ocgDate } : {}),
      ...(classification.tcgDate ? { tcgDate: classification.tcgDate } : {}),
      ...(firstSet ? { firstSet } : {}),
      ...(classification.laterAnimePrint ? { laterAnimePrint: true } : {}),
      ...(altArtPasscodes.length > 0 ? { altArtPasscodes } : {}),
    };

    seenNames.add(nameKey);
    byPasscode.set(passcode, rec);
  }

  const sorted = Array.from(byPasscode.values()).sort((a, b) => a.name.localeCompare(b.name));
  fs.writeFileSync(OUT_PATH, JSON.stringify(sorted), 'utf8');

  const stats = {
    previousCount: existing.length,
    newCount: sorted.length,
    dm: sorted.filter((c) => c.era === 'DM').length,
    gx: sorted.filter((c) => c.era === 'GX').length,
    laterAnimePrint: sorted.filter((c) => c.laterAnimePrint).length,
    withAltArtAliases: sorted.filter((c) => (c.altArtPasscodes?.length ?? 0) > 0).length,
    normal: sorted.filter((c) => c.frame === 'normal').length,
    effect: sorted.filter((c) => c.frame === 'effect').length,
    fusion: sorted.filter((c) => c.frame === 'fusion').length,
    ritual: sorted.filter((c) => c.frame === 'ritual').length,
    spell: sorted.filter((c) => c.frame === 'spell').length,
    trap: sorted.filter((c) => c.frame === 'trap').length,
  };
  console.log('Synchronized', OUT_PATH, stats);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
