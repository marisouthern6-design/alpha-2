/**
 * Tag Force-Inspired Social Bonds, Rivalry, Gift Inventory, Card Gifting,
 * Hangouts, Affinity Milestones, and Living Campus Context Remarks.
 */

import { getActiveSchoolEvent } from '../data/academyData';
import { CARD_BY_PASSCODE } from '../data/tcgCards';
import type { AffinityTier, NpcBondState, SaveData } from '../types/game';
import { isRainyWeather } from './academicSystem';

export interface GiftItemDef {
  id: string;
  name: string;
  costDp: number;
  desc: string;
  baseFriendship: number;
  baseRivalry: number;
  category: 'food' | 'drink' | 'duel_gear';
}

export const GIFT_CATALOG: GiftItemDef[] = [
  {
    id: 'gift_eggwich',
    name: 'Golden Eggwich',
    costDp: 60,
    desc: 'Cafeteria legend! Slifer Red duelists go wild for it.',
    baseFriendship: 10,
    baseRivalry: 2,
    category: 'food',
  },
  {
    id: 'gift_soda',
    name: 'Academy Melon Soda',
    costDp: 40,
    desc: 'Refreshing carbonated campus drink between periods.',
    baseFriendship: 7,
    baseRivalry: 1,
    category: 'drink',
  },
  {
    id: 'gift_energy_bar',
    name: 'Duelist Crunch Bar',
    costDp: 50,
    desc: 'Quick arena ration packed with nuts and caramel.',
    baseFriendship: 8,
    baseRivalry: 4,
    category: 'food',
  },
  {
    id: 'gift_espresso',
    name: 'Obelisk Roast Coffee',
    costDp: 95,
    desc: 'Velvety dark roast favored by senior duelists & faculty.',
    baseFriendship: 10,
    baseRivalry: 5,
    category: 'drink',
  },
  {
    id: 'gift_sleeve_pack',
    name: 'Holographic Card Sleeves',
    costDp: 120,
    desc: 'Tournament-grade prismatic sleeves for ace cards.',
    baseFriendship: 12,
    baseRivalry: 6,
    category: 'duel_gear',
  },
  {
    id: 'gift_spirit_tea',
    name: 'Alchemy Herbal Tea',
    costDp: 85,
    desc: 'Soothing botanical blend from Prof. Banner’s wing.',
    baseFriendship: 11,
    baseRivalry: 2,
    category: 'drink',
  },
];

export const GIFT_BY_ID: Record<string, GiftItemDef> = Object.fromEntries(
  GIFT_CATALOG.map((g) => [g.id, g])
);

export interface NpcSocialProfile {
  npcId: string;
  name: string;
  title: string;
  dormLabel: string;
  favoriteGifts: string[];
  likedCardKeywords: string[];
  preferredAttribute?: string;
  hangoutSummary: string;
  deckTip: string;
  milestoneRewardCard: string;
  milestoneRewardLabel: string;
}

export const NPC_SOCIAL_PROFILES: NpcSocialProfile[] = [
  {
    npcId: 'jaden',
    name: 'Jaden Yuki',
    title: 'Slifer Red Prodigy',
    dormLabel: 'Slifer Red',
    favoriteGifts: ['gift_eggwich', 'gift_energy_bar'],
    likedCardKeywords: ['Elemental HERO', 'Kuriboh', 'Polymerization', 'Skyscraper', 'Fusion'],
    preferredAttribute: 'LIGHT',
    hangoutSummary: 'Grabs Golden Eggwiches and runs wild tag-combo practice hands!',
    deckTip: 'Keep Miracle Fusion tucked behind an early defense — you can fuse right out of the GY!',
    milestoneRewardCard: '45906428',
    milestoneRewardLabel: 'Miracle Fusion',
  },
  {
    npcId: 'syrus',
    name: 'Syrus Truesdale',
    title: 'Loyal Vehicroid Student',
    dormLabel: 'Slifer Red',
    favoriteGifts: ['gift_soda', 'gift_eggwich'],
    likedCardKeywords: ['roid', 'Polymerization', 'Power Bond', 'Winged Kuriboh'],
    preferredAttribute: 'EARTH',
    hangoutSummary: 'Sketches Fusion lines and builds confidence reviewing deck ratios.',
    deckTip: 'Drillroid cracks high-DEF walls effortlessly before your big beaters swing in.',
    milestoneRewardCard: '37630732',
    milestoneRewardLabel: 'Power Bond',
  },
  {
    npcId: 'alexis',
    name: 'Alexis Rhodes',
    title: 'Obelisk Queen',
    dormLabel: 'Obelisk Blue',
    favoriteGifts: ['gift_espresso', 'gift_spirit_tea', 'gift_sleeve_pack'],
    likedCardKeywords: ['Cyber', 'Ritual', 'Cyber Angel'],
    preferredAttribute: 'LIGHT',
    hangoutSummary: 'Practices disciplined Ritual sequencing by the pier and lounge.',
    deckTip: 'Force awkward trades with removal spells before dropping your Ritual boss.',
    milestoneRewardCard: '59934749',
    milestoneRewardLabel: 'Cyber Angel Dakini',
  },
  {
    npcId: 'chazz',
    name: 'Chazz Princeton',
    title: 'Armed & Ojama Ace',
    dormLabel: 'Obelisk Blue',
    favoriteGifts: ['gift_espresso', 'gift_sleeve_pack'],
    likedCardKeywords: ['Armed Dragon', 'Ojama', 'Dragon'],
    preferredAttribute: 'WIND',
    hangoutSummary: 'Argues strategy loudly while secretly refining lethal LVUP timings.',
    deckTip: 'Never burn every card on Turn 1 when holding Armed Dragon LV5 — hold 1 discard ammo!',
    milestoneRewardCard: '73879377',
    milestoneRewardLabel: 'Armed Dragon LV7',
  },
  {
    npcId: 'zane',
    name: 'Zane Truesdale',
    title: 'Kaiser of Obelisk Blue',
    dormLabel: 'Obelisk Blue',
    favoriteGifts: ['gift_espresso', 'gift_sleeve_pack'],
    likedCardKeywords: ['Cyber Dragon', 'Power Bond', 'Proto-Cyber'],
    preferredAttribute: 'LIGHT',
    hangoutSummary: 'Silent high-precision duel drills overlooking the harbor cliffs.',
    deckTip: 'Respect your opponent’s backrow before committing Power Bond — clear Traps with MST first.',
    milestoneRewardCard: '70095154',
    milestoneRewardLabel: 'Cyber Dragon',
  },
  {
    npcId: 'bastion',
    name: 'Bastion Misawa',
    title: 'Ra Yellow Strategist',
    dormLabel: 'Ra Yellow',
    favoriteGifts: ['gift_spirit_tea', 'gift_sleeve_pack'],
    likedCardKeywords: ['Hydrogeddon', 'Water Dragon', 'Legendary Ocean', 'Sangan'],
    preferredAttribute: 'WATER',
    hangoutSummary: 'Runs probability simulations across six color-coded notebooks in the Library.',
    deckTip: 'Hydrogeddon snowballs immediately if you remove big blockers cleanly first.',
    milestoneRewardCard: '85066822',
    milestoneRewardLabel: 'Water Dragon',
  },
  {
    npcId: 'chumley',
    name: 'Chumley Huffington',
    title: 'Cafeteria Connoisseur',
    dormLabel: 'Slifer Red',
    favoriteGifts: ['gift_eggwich', 'gift_soda'],
    likedCardKeywords: ['Beast', 'Ojama', 'Waboku'],
    preferredAttribute: 'EARTH',
    hangoutSummary: 'Shares grilled sandwiches and sketches new card-art concepts.',
    deckTip: 'Waboku buys one extra turn — enough to turn a losing board around completely.',
    milestoneRewardCard: '12607053',
    milestoneRewardLabel: 'Waboku',
  },
  {
    npcId: 'kaito',
    name: 'Kaito Vance',
    title: 'Volcanic Duelist Rival',
    dormLabel: 'Ra Yellow',
    favoriteGifts: ['gift_energy_bar', 'gift_sleeve_pack'],
    likedCardKeywords: ['HERO', 'Dragon', 'Mirror Force', 'Raigeki'],
    preferredAttribute: 'FIRE',
    hangoutSummary: 'Tests nerve and offensive pressure near Volcano Ridge and the Arena.',
    deckTip: 'Aggressive tempo wins before slow control decks stabilize — keep pressure on LP!',
    milestoneRewardCard: '74825788',
    milestoneRewardLabel: 'H - Heated Heart',
  },
  {
    npcId: 'crowler',
    name: 'Dr. Vellian Crowler',
    title: 'Head of Practical Affairs',
    dormLabel: 'Faculty',
    favoriteGifts: ['gift_espresso', 'gift_spirit_tea'],
    likedCardKeywords: ['Ancient Gear', 'Power Bond'],
    preferredAttribute: 'EARTH',
    hangoutSummary: 'Inspects attendance logs and lectures passionately about Ph.D. dueling.',
    deckTip: 'Ancient Gear Golem ignores Traps during battle AND punches straight through Defense!',
    milestoneRewardCard: '83104731',
    milestoneRewardLabel: 'Ancient Gear Golem',
  },
  {
    npcId: 'banner',
    name: 'Prof. Lyman Banner',
    title: 'Professor of Alchemy',
    dormLabel: 'Faculty',
    favoriteGifts: ['gift_spirit_tea', 'gift_eggwich'],
    likedCardKeywords: ['Dark Magician', 'Sangan', 'Monster Reborn', 'Polymerization'],
    preferredAttribute: 'DARK',
    hangoutSummary: 'Sips herbal tea beside Pharaoh the cat and explains Graveyard alchemy.',
    deckTip: 'The Graveyard is a second hand once you run Monster Reborn, Call, and Miracle Fusion.',
    milestoneRewardCard: '83764718',
    milestoneRewardLabel: 'Monster Reborn',
  },
];

export const NPC_SOCIAL_BY_ID: Record<string, NpcSocialProfile> = Object.fromEntries(
  NPC_SOCIAL_PROFILES.map((p) => [p.npcId, p])
);

export function getNpcBond(save: SaveData, npcId: string): NpcBondState {
  const existing = save.npcBonds?.[npcId];
  if (existing) return existing;
  const rel = save.relationships[npcId] ?? 0;
  return {
    friendship: Math.max(0, rel),
    rivalry: rel < 0 ? Math.abs(rel) : 0,
    totalGifts: 0,
    tagPartnerUnlocked: rel >= 55,
    claimedMilestones: [],
  };
}

export function getNpcAffinityTier(bond: NpcBondState): AffinityTier {
  if (bond.tagPartnerUnlocked || bond.friendship >= 55) {
    return bond.friendship >= 80 ? 'Tag Partner' : 'Close Ally';
  }
  if (bond.friendship >= 35) return 'Friend';
  if (bond.friendship >= 18) return 'Classmate';
  if (bond.friendship >= 6) return 'Acquaintance';
  if (bond.rivalry >= 25 && bond.friendship < 10) return 'Rival';
  return 'Stranger';
}

export function getSocialMilestoneSummary(bond: NpcBondState): Array<{
  id: string;
  label: string;
  threshold: number;
  reached: boolean;
  claimed: boolean;
}> {
  return [
    {
      id: 'tier_20',
      label: 'Classmate Tip & +150 DP',
      threshold: 20,
      reached: bond.friendship >= 20,
      claimed: bond.claimedMilestones.includes('tier_20'),
    },
    {
      id: 'tier_55',
      label: 'Tag Partner Unlock & Signature Card',
      threshold: 55,
      reached: bond.friendship >= 55,
      claimed: bond.claimedMilestones.includes('tier_55'),
    },
    {
      id: 'tier_85',
      label: 'Best Buddy Bonus (+400 DP & +5 Rep)',
      threshold: 85,
      reached: bond.friendship >= 85,
      claimed: bond.claimedMilestones.includes('tier_85'),
    },
  ];
}

export function buyGiftItem(
  save: SaveData,
  giftId: string
): { next: SaveData; ok: boolean; message: string } {
  const gift = GIFT_BY_ID[giftId];
  if (!gift) return { next: save, ok: false, message: 'Gift item not found.' };
  if (save.player.dp < gift.costDp) {
    return { next: save, ok: false, message: `Need ${gift.costDp} DP to purchase ${gift.name}.` };
  }
  const inv = save.giftInventory ?? {};
  return {
    ok: true,
    message: `Bought ${gift.name} (-${gift.costDp} DP).`,
    next: {
      ...save,
      player: { ...save.player, dp: save.player.dp - gift.costDp },
      giftInventory: {
        ...inv,
        [giftId]: (inv[giftId] ?? 0) + 1,
      },
    },
  };
}

export function giveGiftToNpc(
  save: SaveData,
  npcId: string,
  giftId: string
): { next: SaveData; ok: boolean; message: string; reaction: string; unlockedTagPartner?: boolean } {
  const gift = GIFT_BY_ID[giftId];
  const profile = NPC_SOCIAL_BY_ID[npcId];
  if (!gift) return { next: save, ok: false, message: 'Unknown gift.', reaction: '' };
  const inv = save.giftInventory ?? {};
  if ((inv[giftId] ?? 0) <= 0) {
    return { next: save, ok: false, message: `You have no ${gift.name} left in your bag.`, reaction: '' };
  }

  const prevBond = getNpcBond(save, npcId);
  const day = save.academic.day;
  const activeEvent = getActiveSchoolEvent(day, save.academic.weekday);
  const eventBoost = activeEvent?.giftAffinityBonus ?? 0;
  const isFav = Boolean(profile?.favoriteGifts.includes(giftId));
  const sameDayDiminish = prevBond.lastGiftDay === day ? 0.5 : 1;

  const gainFriend = Math.max(
    3,
    Math.round((gift.baseFriendship * (isFav ? 1.8 : 1) + eventBoost) * sameDayDiminish)
  );
  const gainRivalry = Math.max(1, Math.round(gift.baseRivalry * sameDayDiminish));

  const nextFriend = Math.min(100, prevBond.friendship + gainFriend);
  const nextRivalry = Math.min(100, prevBond.rivalry + gainRivalry);
  const unlockedNow = !prevBond.tagPartnerUnlocked && nextFriend >= 55;

  const nextBond: NpcBondState = {
    ...prevBond,
    friendship: nextFriend,
    rivalry: nextRivalry,
    totalGifts: prevBond.totalGifts + 1,
    lastGiftDay: day,
    lastGiftName: gift.name,
    tagPartnerUnlocked: prevBond.tagPartnerUnlocked || nextFriend >= 55,
  };

  const reaction = isFav
    ? `${profile?.name ?? npcId}: "Wait, ${gift.name}?! That's seriously my favorite! (+${gainFriend} Friendship)"`
    : `${profile?.name ?? npcId}: "Thanks for the ${gift.name}! Let's duel again soon. (+${gainFriend} Friendship)"`;

  const next: SaveData = {
    ...save,
    relationships: {
      ...save.relationships,
      [npcId]: nextFriend,
    },
    npcBonds: {
      ...(save.npcBonds ?? {}),
      [npcId]: nextBond,
    },
    giftInventory: {
      ...inv,
      [giftId]: Math.max(0, (inv[giftId] ?? 1) - 1),
    },
    player: {
      ...save.player,
      reputation: save.player.reputation + (isFav ? 2 : 1),
    },
  };

  return {
    next,
    ok: true,
    message: `Gave ${gift.name} to ${profile?.name ?? npcId} (+${gainFriend} Bond)${
      unlockedNow ? ' · TAG PARTNER UNLOCKED!' : ''
    }`,
    reaction,
    unlockedTagPartner: unlockedNow,
  };
}

export function giveCardGiftToNpc(
  save: SaveData,
  npcId: string,
  passcode: string
): { next: SaveData; ok: boolean; message: string; reaction: string } {
  const count = save.cardCollection[passcode] ?? 0;
  const inDeckCount = save.activeDeck.filter((p) => p === passcode).length;
  if (count <= 1 || count <= inDeckCount) {
    return {
      next: save,
      ok: false,
      message: 'Keep at least 1 spare copy outside your active deck before gifting a card!',
      reaction: '',
    };
  }
  const card = CARD_BY_PASSCODE[passcode];
  const profile = NPC_SOCIAL_BY_ID[npcId];
  if (!card) return { next: save, ok: false, message: 'Card not found.', reaction: '' };

  const prevBond = getNpcBond(save, npcId);
  const activeEvent = getActiveSchoolEvent(save.academic.day, save.academic.weekday);
  const keywordMatch = Boolean(
    profile?.likedCardKeywords.some(
      (kw) =>
        card.name.toLowerCase().includes(kw.toLowerCase()) ||
        (card.archetype ?? '').toLowerCase().includes(kw.toLowerCase()) ||
        card.text.toLowerCase().includes(kw.toLowerCase())
    )
  );
  const attrMatch = Boolean(profile?.preferredAttribute && card.attribute === profile.preferredAttribute);
  const rareBonus = card.rarity === 'Ultra Rare' || card.rarity === 'Secret Rare' ? 6 : card.rarity === 'Super Rare' ? 4 : 2;
  const gainFriend = Math.min(
    26,
    8 + (keywordMatch ? 9 : 0) + (attrMatch ? 3 : 0) + rareBonus + (activeEvent?.giftAffinityBonus ?? 0)
  );

  const nextFriend = Math.min(100, prevBond.friendship + gainFriend);
  const nextBond: NpcBondState = {
    ...prevBond,
    friendship: nextFriend,
    rivalry: Math.min(100, prevBond.rivalry + 3),
    totalGifts: prevBond.totalGifts + 1,
    lastGiftDay: save.academic.day,
    lastGiftName: card.name,
    tagPartnerUnlocked: prevBond.tagPartnerUnlocked || nextFriend >= 55,
  };

  const reaction = keywordMatch
    ? `${profile?.name ?? npcId}: "Whoa—${card.name} fits my Deck like a glove! Thank you! (+${gainFriend} Friendship)"`
    : `${profile?.name ?? npcId}: "Giving me a copy of ${card.name}? Generous move—I'll sleeve this right up! (+${gainFriend} Friendship)"`;

  return {
    ok: true,
    message: `Gifted ${card.name} to ${profile?.name ?? npcId} (+${gainFriend} Bond)!`,
    reaction,
    next: {
      ...save,
      cardCollection: {
        ...save.cardCollection,
        [passcode]: Math.max(0, count - 1),
      },
      relationships: {
        ...save.relationships,
        [npcId]: nextFriend,
      },
      npcBonds: {
        ...(save.npcBonds ?? {}),
        [npcId]: nextBond,
      },
      player: {
        ...save.player,
        reputation: save.player.reputation + (keywordMatch ? 3 : 1),
      },
    },
  };
}

export function hangOutWithNpc(
  save: SaveData,
  npcId: string
): { next: SaveData; ok: boolean; message: string } {
  const prevBond = getNpcBond(save, npcId);
  const profile = NPC_SOCIAL_BY_ID[npcId];
  const day = save.academic.day;
  if (prevBond.lastHangoutDay === day) {
    return {
      next: save,
      ok: false,
      message: `Already trained & hung out with ${profile?.name ?? npcId} today!`,
    };
  }
  const activeEvent = getActiveSchoolEvent(day, save.academic.weekday);
  const gain = 9 + (activeEvent?.id === 'tag_force_festival' ? 6 : 0);
  const nextFriend = Math.min(100, prevBond.friendship + gain);
  const nextRivalry = Math.min(100, prevBond.rivalry + 5);
  const unlockedNow = !prevBond.tagPartnerUnlocked && nextFriend >= 55;

  const dormKey: 'slifer' | 'ra' | 'obelisk' =
    save.player.dorm === 'obelisk'
      ? 'obelisk'
      : save.player.dorm === 'ra'
        ? 'ra'
        : 'slifer';
  const prevDormState = save.dormState;

  return {
    ok: true,
    message: `${profile?.name ?? npcId}: +${gain} Friendship, +5 Rivalry, +60 DP${
      unlockedNow ? ' · TAG PARTNER UNLOCKED!' : ''
    }`,
    next: {
      ...save,
      player: {
        ...save.player,
        dp: save.player.dp + 60,
        reputation: save.player.reputation + 1,
      },
      ...(prevDormState
        ? {
            dormState: {
              ...prevDormState,
              dormPoints: {
                ...prevDormState.dormPoints,
                [dormKey]: (prevDormState.dormPoints[dormKey] ?? 0) + 5,
              },
            },
          }
        : {}),
      relationships: {
        ...save.relationships,
        [npcId]: nextFriend,
      },
      npcBonds: {
        ...(save.npcBonds ?? {}),
        [npcId]: {
          ...prevBond,
          friendship: nextFriend,
          rivalry: nextRivalry,
          lastHangoutDay: day,
          tagPartnerUnlocked: prevBond.tagPartnerUnlocked || nextFriend >= 55,
        },
      },
    },
  };
}

export function claimBondMilestone(
  save: SaveData,
  npcId: string,
  milestoneId: string
): { next: SaveData; ok: boolean; message: string } {
  const bond = getNpcBond(save, npcId);
  const profile = NPC_SOCIAL_BY_ID[npcId];
  if (bond.claimedMilestones.includes(milestoneId)) {
    return { next: save, ok: false, message: 'Milestone already claimed.' };
  }

  let dpGain = 0;
  let repGain = 0;
  let cardPasscode: string | undefined;
  let titleGain: string | undefined;

  if (milestoneId === 'tier_20' && bond.friendship >= 20) {
    dpGain = 150;
    repGain = 2;
  } else if (milestoneId === 'tier_55' && bond.friendship >= 55) {
    dpGain = 250;
    repGain = 4;
    cardPasscode = profile?.milestoneRewardCard;
  } else if (milestoneId === 'tier_85' && bond.friendship >= 85) {
    dpGain = 400;
    repGain = 5;
    titleGain = `${profile?.name.split(' ')[0] ?? 'Academy'} Best Tag`;
  } else {
    return { next: save, ok: false, message: 'Friendship requirement not yet met.' };
  }

  const nextTitles =
    titleGain && save.competitive && !save.competitive.titles.includes(titleGain)
      ? [...save.competitive.titles, titleGain]
      : save.competitive?.titles;

  const cardObj = cardPasscode ? CARD_BY_PASSCODE[cardPasscode] : undefined;

  return {
    ok: true,
    message: `Claimed ${profile?.name ?? npcId} bond reward: +${dpGain} DP${
      cardObj ? ` + ${cardObj.name}` : ''
    }${titleGain ? ` + Title "${titleGain}"` : ''}!`,
    next: {
      ...save,
      player: {
        ...save.player,
        dp: save.player.dp + dpGain,
        reputation: save.player.reputation + repGain,
      },
      cardCollection: cardPasscode
        ? {
            ...save.cardCollection,
            [cardPasscode]: (save.cardCollection[cardPasscode] ?? 0) + 1,
          }
        : save.cardCollection,
      ...(save.competitive && nextTitles
        ? {
            competitive: {
              ...save.competitive,
              titles: nextTitles,
            },
          }
        : {}),
      npcBonds: {
        ...(save.npcBonds ?? {}),
        [npcId]: {
          ...bond,
          claimedMilestones: [...bond.claimedMilestones, milestoneId],
        },
      },
    },
  };
}

export function getNpcContextGreeting(npcId: string, save: SaveData): string | null {
  const bond = getNpcBond(save, npcId);
  const tier = getNpcAffinityTier(bond);
  const ac = save.academic;
  const activeEvent = ac.enrolled ? getActiveSchoolEvent(ac.day, ac.weekday) : null;
  const raining = isRainyWeather(ac.weather);

  if (save.activeTagPartnerId === npcId) {
    return `[Tag Partner · ${tier}] "Right beside you, partner! Let's show the whole island our synergy!"`;
  }
  if (activeEvent && ac.enrolled && ac.period !== 'Class 1' && ac.period !== 'Class 2') {
    return `[${activeEvent.shortTitle} · ${tier}] "${activeEvent.title} is underway — ${activeEvent.dpMultiplierNote}!"`;
  }
  if (raining) {
    return `[Rainy Campus · ${tier}] "Good thing we're out of that downpour — ideal time to tune side-decks or talk strategy."`;
  }
  if (tier === 'Close Ally' || tier === 'Tag Partner') {
    return `[${tier} · Bond ${bond.friendship}] "Always great catching up between classes, ${save.player.name}!"`;
  }
  return null;
}
