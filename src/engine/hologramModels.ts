import * as THREE from 'three';
import type { TcgCard } from '../data/tcgCards';
import type { HologramStyleId } from '../types/game';
import {
  getSolidVisionProfile,
  TIER1_PASSCODE_SET,
  type EquipAttachmentKind,
  type SolidVisionAnimationProfile,
  type SolidVisionDestructionPresentation,
  type SolidVisionEffectCategory,
} from './solidVisionRegistry';
import {
  createSolidVisionHoloMaterial,
  disposeSharedSolidVisionResources,
  getHolographicCardBackTexture,
  getOrBuild25DCardTextures,
  getSummoningCircleTexture,
  updateObjectSolidVisionUniforms,
} from './solidVisionMaterials';
import {
  addEdgeHighlight,
  ATTRIBUTE_HOLO_PALETTE,
  buildDragonWyrmBody,
  buildHumanoidBody,
  buildQuadrupedBeastBody,
  makeHoloMat,
  STYLE_TINT_HEX,
  tagAnim,
  type AnimatedPartMeta,
  type HologramAttributeKey,
  type HologramPaletteSpec,
  type HumanoidWeaponKind,
} from './hologramPrimitives';
import { buildExpandedTier1Model } from './hologramTier1Expanded';

export {
  ATTRIBUTE_HOLO_PALETTE,
  STYLE_TINT_HEX,
  type AnimatedPartMeta,
  type HologramAttributeKey,
  type HologramPaletteSpec,
};

// Original 18 Phase 9 signature aces preserved for backward compatibility
export const FEATURED_TIER1_PASSCODES = [
  '89943723', // Elemental HERO Neos
  '35809262', // Elemental HERO Flame Wingman
  '59793705', // Elemental HERO Bladedge
  '25366484', // Elemental HERO Shining Flare Wingman
  '70095154', // Cyber Dragon
  '01546123', // Cyber End Dragon
  '89631139', // Blue-Eyes White Dragon
  '46986414', // Dark Magician
  '38033121', // Dark Magician Girl
  '83104731', // Ancient Gear Golem
  '73879377', // Armed Dragon LV7
  '78371393', // Yubel
  '06007213', // Uria, Lord of Searing Flames
  '32491822', // Hamon, Lord of Striking Thunder
  '69890967', // Raviel, Lord of Phantasms
  '79856792', // Rainbow Dragon
  '57116033', // Winged Kuriboh
  '77585513', // Jinzo
] as const;

export type HologramTier = 'tier1' | 'tier2' | 'tier3';

export interface HologramClassification {
  tier: HologramTier;
  modelKey: string;
  label: string;
}

export function classifyHologramTier(card: TcgCard): HologramClassification {
  const profile = getSolidVisionProfile(card);
  if (profile.renderingTier === 'tier1_3d_bespoke' || TIER1_PASSCODE_SET.has(card.passcode)) {
    return {
      tier: 'tier1',
      modelKey: profile.modelKey,
      label: `${card.name} (Tier 1 Bespoke 3D)`,
    };
  }
  if (profile.renderingTier === 'tier2_3d_archetype_rig') {
    return {
      tier: 'tier2',
      modelKey: profile.modelKey,
      label: `${card.name} (Tier 2 Custom 3D Rig)`,
    };
  }
  return {
    tier: 'tier3',
    modelKey: profile.modelKey,
    label: `${card.name} (Tier 3 2.5D Holo Cutout)`,
  };
}

export function resolveCardHoloPalette(card: TcgCard): HologramPaletteSpec {
  if (card.divineAttribute) return ATTRIBUTE_HOLO_PALETTE.DIVINE;
  const attr = (card.attribute ?? 'LIGHT') as HologramAttributeKey;
  return ATTRIBUTE_HOLO_PALETTE[attr] ?? ATTRIBUTE_HOLO_PALETTE.LIGHT;
}

export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function hashCardIdentity(card: TcgCard): number {
  const str = `${card.passcode}:${card.name}`;
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shiftHexColor(hex: number, hueOffset: number, satDelta = 0, litDelta = 0): number {
  const c = new THREE.Color(hex);
  c.offsetHSL(hueOffset, satDelta, litDelta);
  return c.getHex();
}

function addPedestalBase(
  group: THREE.Group,
  pal: HologramPaletteSpec,
  styleId: HologramStyleId,
  defense: boolean,
  summonType?: string
): void {
  const tint = STYLE_TINT_HEX[styleId] ?? pal.glow;
  const ringGeo = new THREE.TorusGeometry(0.46, 0.025, 8, 28);
  const ringMat = new THREE.MeshBasicMaterial({
    color: defense ? 0x38bdf8 : tint,
    transparent: true,
    opacity: 0.85,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.03;
  tagAnim(ring, { kind: 'ring', speed: 1.4 });
  group.add(ring);

  const circleColor =
    summonType === 'RITUAL'
      ? '#60a5fa'
      : summonType === 'FUSION'
        ? '#e879f9'
        : defense
          ? '#38bdf8'
          : pal.rimHex;
  const circleTex = getSummoningCircleTexture(circleColor);
  const innerGeo = circleTex ? new THREE.PlaneGeometry(0.84, 0.84) : new THREE.RingGeometry(0.22, 0.38, 6);
  const innerMatOpts: THREE.MeshBasicMaterialParameters = {
    color: circleTex ? 0xffffff : pal.primary,
    transparent: true,
    opacity: circleTex ? 0.45 : 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  };
  if (circleTex) innerMatOpts.map = circleTex;
  const disc = new THREE.Mesh(innerGeo, new THREE.MeshBasicMaterial(innerMatOpts));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.015;
  tagAnim(disc, { kind: 'spin', speed: 0.55 });
  group.add(disc);

  if (defense) {
    const shieldGeo = new THREE.CylinderGeometry(0.48, 0.52, 0.72, 6, 1, true);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      wireframe: true,
    });
    const shield = new THREE.Mesh(shieldGeo, shieldMat);
    shield.position.y = 0.42;
    tagAnim(shield, { kind: 'spin', speed: 0.8 });
    group.add(shield);
  }
}

function buildTier1Model(passcode: string, pal: HologramPaletteSpec): THREE.Group | null {
  switch (passcode) {
    // Original 18 Phase 9 signature aces
    case '89943723': // Elemental HERO Neos
      return buildHumanoidBody(0xe2e8f0, 0x38bdf8, 0x7dd3fc, { slender: true, cape: true, helmet: true });
    case '35809262': // Flame Wingman
      return buildHumanoidBody(0x10b981, 0xf97316, 0xfde047, { wings: true, weapon: 'cannon' });
    case '59793705': // Bladedge
      return buildHumanoidBody(0xd97706, 0x991b1b, 0xfef08a, { bulky: true, shoulderSpikes: true, weapon: 'dualblade' });
    case '25366484': // Shining Flare Wingman
      return buildHumanoidBody(0xfacc15, 0xf97316, 0xffffff, { quadWings: true, halo: true, weapon: 'cannon' });
    case '70095154': // Cyber Dragon
      return buildDragonWyrmBody(0xcbd5e1, 0x38bdf8, 0xe0f2fe, { mech: true, serpentine: true });
    case '01546123': // Cyber End Dragon
      return buildDragonWyrmBody(0xe2e8f0, 0x0284c7, 0x7dd3fc, { multiHeads: 3, mech: true, halo: true });
    case '89631139': // Blue-Eyes White Dragon
      return buildDragonWyrmBody(0xf8fafc, 0x60a5fa, 0xbae6fd, { horns: true });
    case '46986414': // Dark Magician
      return buildHumanoidBody(0x6d28d9, 0x312e81, 0xc084fc, { cape: true, helmet: true, weapon: 'staff' });
    case '38033121': // Dark Magician Girl
      return buildHumanoidBody(0x2563eb, 0xf472b6, 0xfde047, { slender: true, helmet: true, weapon: 'staff' });
    case '83104731': { // Ancient Gear Golem
      const golem = buildHumanoidBody(0x78716c, 0xd97706, 0xfbbf24, { bulky: true, shoulderSpikes: true, weapon: 'cannon' });
      const gear = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.04, 6, 8),
        makeHoloMat(0xf59e0b, 0x78350f, 0.95)
      );
      gear.position.set(0, 0.56, -0.18);
      tagAnim(gear, { kind: 'spin', speed: 2.0 });
      golem.add(gear);
      return golem;
    }
    case '73879377': // Armed Dragon LV7
      return buildDragonWyrmBody(0xef4444, 0xfbbf24, 0xfef08a, { mech: true, horns: true });
    case '78371393': // Yubel
      return buildHumanoidBody(0x4c1d95, 0xec4899, 0xe879f9, { wings: true, horns: true, tail: true });
    case '06007213': // Uria, Lord of Searing Flames
      return buildDragonWyrmBody(0xdc2626, 0xf97316, 0xfef08a, { horns: true, serpentine: true });
    case '32491822': // Hamon, Lord of Striking Thunder
      return buildDragonWyrmBody(0xfacc15, 0xd97706, 0xffffff, { crystal: true, halo: true });
    case '69890967': // Raviel, Lord of Phantasms
      return buildHumanoidBody(0x1d4ed8, 0x0f172a, 0x60a5fa, { bulky: true, wings: true, horns: true, shoulderSpikes: true });
    case '79856792': // Rainbow Dragon
      return buildDragonWyrmBody(0xf8fafc, 0xec4899, 0x22d3ee, { crystal: true, halo: true });
    case '57116033': { // Winged Kuriboh
      const g = new THREE.Group();
      const fur = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24, 1),
        makeHoloMat(0xa16207, 0xf59e0b, 0.94)
      );
      fur.position.y = 0.44;
      addEdgeHighlight(fur, 0xfef08a, 0.7);
      g.add(fur);
      for (const dir of [-1, 1]) {
        const wing = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 0.36, 4),
          makeHoloMat(0xf8fafc, 0xfde047, 0.88)
        );
        wing.scale.set(0.3, 1, 1.3);
        wing.position.set(dir * 0.25, 0.54, -0.06);
        wing.rotation.z = -dir * 0.9;
        tagAnim(wing, { kind: dir < 0 ? 'wingL' : 'wingR', speed: 4.5, amp: 0.28, baseRotZ: -dir * 0.9 });
        g.add(wing);
      }
      return g;
    }
    case '77585513': // Jinzo
      return buildHumanoidBody(0x334155, 0x10b981, 0x34d399, { slender: true, cape: true, halo: true });

    // Phase 9.5 GX & DM Bespoke Roster
    case '21844576': // Elemental HERO Avian
      return buildHumanoidBody(0x16a34a, 0xdc2626, 0x4ade80, { slender: true, wings: true });
    case '58932615': // Elemental HERO Burstinatrix
      return buildHumanoidBody(0xdc2626, 0xf97316, 0xfef08a, { slender: true, helmet: true });
    case '20721928': // Elemental HERO Sparkman
      return buildHumanoidBody(0x2563eb, 0xfacc15, 0xfef08a, { helmet: true, weapon: 'sword' });
    case '84327329': // Elemental HERO Clayman
      return buildHumanoidBody(0x92400e, 0xd97706, 0xfbbf24, { bulky: true, weapon: 'shield' });
    case '79979666': // Elemental HERO Bubbleman
      return buildHumanoidBody(0x0284c7, 0x22d3ee, 0xbae6fd, { helmet: true, weapon: 'cannon' });
    case '86188410': // Elemental HERO Wildheart
      return buildHumanoidBody(0xb45309, 0xef4444, 0xfde047, { weapon: 'sword' });
    case '40044918': // Elemental HERO Stratos
      return buildHumanoidBody(0x0284c7, 0xe2e8f0, 0x4ade80, { wings: true, helmet: true });
    case '61204971': // Elemental HERO Thunder Giant
      return buildHumanoidBody(0xfacc15, 0x1e293b, 0x7dd3fc, { bulky: true, shoulderSpikes: true, weapon: 'cannon' });
    case '83121692': // Elemental HERO Tempest
      return buildHumanoidBody(0x0ea5e9, 0xfacc15, 0xbae6fd, { wings: true, halo: true, weapon: 'dualblade' });
    case '74157028': // Cyber Twin Dragon
      return buildDragonWyrmBody(0xe2e8f0, 0x38bdf8, 0xbae6fd, { multiHeads: 2, mech: true });
    case '03370104': // Cyber Phoenix
      return buildDragonWyrmBody(0xf97316, 0x94a3b8, 0xfde047, { mech: true });
    case '77235086': // Cyber Angel Benten
      return buildHumanoidBody(0xfef08a, 0x38bdf8, 0xffffff, { wings: true, helmet: true, halo: true });
    case '39618799': // Cyber Angel Dakini
      return buildHumanoidBody(0x2563eb, 0xfacc15, 0xfef08a, { slender: true, cape: true, halo: true, weapon: 'dualblade' });
    case '10248389': // Cyber Blader
      return buildHumanoidBody(0xf472b6, 0xe2e8f0, 0xfde047, { slender: true, weapon: 'dualblade' });
    case '46384672': // Armed Dragon LV5
      return buildDragonWyrmBody(0xdc2626, 0xf59e0b, 0xfde047, { mech: true });
    case '00980973': // Armed Dragon LV3
      return buildDragonWyrmBody(0xf97316, 0x475569, 0xfef08a);
    case '10509340': // Ancient Gear Beast
      return buildQuadrupedBeastBody(0x78716c, 0xd97706, 0xfbbf24, { mech: true, horns: true });
    case '85066822': // Water Dragon
      return buildDragonWyrmBody(0x0ea5e9, 0x38bdf8, 0xbae6fd, { serpentine: true });
    case '22587018': // Hydrogeddon
      return buildQuadrupedBeastBody(0x0284c7, 0x22d3ee, 0xbae6fd);
    case '90140980': // Ojama King
      return buildHumanoidBody(0xfacc15, 0x4ade80, 0xfef08a, { bulky: true, helmet: true });
    case '42941100': // Ojama Yellow
      return buildHumanoidBody(0xfacc15, 0xfef08a, 0xffffff, { slender: true });
    case '12482652': // Ojama Green
      return buildHumanoidBody(0x22c55e, 0x86efac, 0xffffff, { slender: true });
    case '79335209': // Ojama Black
      return buildHumanoidBody(0x1e293b, 0x94a3b8, 0xc084fc, { slender: true });
    case '74677427': // Red-Eyes Black Dragon
      return buildDragonWyrmBody(0x0f172a, 0xef4444, 0xf87171, { horns: true });
    case '64631466': { // Relinquished
      const rel = new THREE.Group();
      const shell = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 1),
        makeHoloMat(0x312e81, 0xc084fc, 0.92)
      );
      shell.position.y = 0.5;
      addEdgeHighlight(shell, 0xe879f9, 0.8);
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 12, 12),
        makeHoloMat(0xfacc15, 0xef4444, 0.98)
      );
      eye.position.set(0, 0.52, 0.22);
      const sealRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.02, 6, 20),
        makeHoloMat(0xe879f9, 0xffffff, 0.85, false, false)
      );
      sealRing.position.y = 0.5;
      tagAnim(sealRing, { kind: 'spin', speed: 2.2 });
      rel.add(shell, eye, sealRing);
      return rel;
    }
    case '33396948': // Exodia the Forbidden One
      return buildHumanoidBody(0xf59e0b, 0x78350f, 0xfef08a, { bulky: true, horns: true, halo: true });
    case '82301904': // Chaos Emperor Dragon
      return buildDragonWyrmBody(0xfef08a, 0x7c3aed, 0xf472b6, { crystal: true, halo: true });
    case '53839837': // Vampire Lord
      return buildHumanoidBody(0x7f1d1d, 0x1e1b4b, 0xf43f5e, { cape: true, wings: true, horns: true });
    case '07093411': // Crystal Beast Sapphire Pegasus
      return buildQuadrupedBeastBody(0x38bdf8, 0xe0f2fe, 0x22d3ee, { crystal: true, wings: true });
    case '32710364': // Crystal Beast Ruby Carbuncle
      return buildQuadrupedBeastBody(0xf472b6, 0xfef08a, 0xfda4af, { crystal: true });
    case '32543380': // Volcanic Doomfire
      return buildHumanoidBody(0xdc2626, 0xf97316, 0xfde047, { bulky: true, horns: true, shoulderSpikes: true, weapon: 'cannon' });
    case '83965310': // Destiny HERO - Plasma
      return buildHumanoidBody(0x1e1b4b, 0x6d28d9, 0xef4444, { cape: true, quadWings: true, horns: true });
    case '65192027': // Dark Armed Dragon
      return buildDragonWyrmBody(0x0f172a, 0xa855f7, 0xef4444, { mech: true, horns: true });

    // Trap Monsters (5 exact DB entries)
    case '28649820': // Embodiment of Apophis
      return buildDragonWyrmBody(0xfacc15, 0x10b981, 0xfef08a, { serpentine: true, horns: true });
    case '26905245': { // Metal Reflect Slime
      const slime = new THREE.Group();
      const dome = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28, 1),
        makeHoloMat(0x94a3b8, 0x38bdf8, 0.92, false, true, 0.15, 0.85)
      );
      dome.scale.set(1.2, 0.9, 1.2);
      dome.position.y = 0.34;
      addEdgeHighlight(dome, 0xe0f2fe, 0.8);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.02, 6, 18),
        makeHoloMat(0x38bdf8, 0xffffff, 0.8, false, false)
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.28;
      tagAnim(ring, { kind: 'spin', speed: 1.6 });
      slime.add(dome, ring);
      return slime;
    }
    case '13955608': // Stronghold the Moving Fortress
      return buildHumanoidBody(0x64748b, 0xf59e0b, 0xfef08a, { bulky: true, shoulderSpikes: true, weapon: 'shield' });
    case '79852326': // Zoma the Spirit
      return buildHumanoidBody(0x312e81, 0xa855f7, 0xf472b6, { cape: true, horns: true, weapon: 'scythe' });
    case '90440725': // Cyber Shadow Gardna
      return buildHumanoidBody(0x334155, 0x22d3ee, 0x7dd3fc, { bulky: true, helmet: true, weapon: 'shield' });
    default:
      return buildExpandedTier1Model(passcode, pal);
  }
}

/**
 * Tier 2: Card-Customized Archetype & Type 3D Rig Builder.
 * Uses the individual card's passcode, name keywords, level, ATK/DEF, frame, and attribute
 * to customize body proportions, headgear, wings, weapons, armor, colors, and floating crests
 * so shared rigs never produce identical monster clones.
 */
function buildTier2Rig(card: TcgCard, modelKey: string, pal: HologramPaletteSpec): THREE.Group {
  const baseKey = modelKey.split(':')[0];
  const hash = hashCardIdentity(card);
  const textBlob = `${card.name} ${card.archetype ?? ''} ${card.text ?? ''}`.toLowerCase();

  // Deterministic per-card color shift so monsters sharing an attribute/archetype look distinct
  const hueShift = ((hash % 17) - 8) * 0.018;
  const primary = shiftHexColor(pal.primary, hueShift, 0.04, ((hash >> 4) % 3 - 1) * 0.04);
  const secondary = shiftHexColor(pal.secondary, -hueShift * 0.7, 0, 0);
  const edge = shiftHexColor(pal.glow, hueShift * 0.5, 0.06, 0.04);

  // Extract card-specific traits from name & text
  const hasWings = /wing|feather|bird|hawk|eagle|owl|phoenix|harpie|angel|dragon|bat|moth|bee|fairy/i.test(textBlob);
  const isQuadWings = /seraph|archlord|chaos|ultimate|shin/i.test(textBlob);
  const hasHorns = /horn|demon|fiend|beast|bull|minotaur|dragon|rex|skull|archfiend/i.test(textBlob);
  const hasHelmet = /knight|paladin|samurai|soldier|guard|captain|hero|warrior|sentinel|lord/i.test(textBlob);
  const hasCape = /magician|witch|sage|sorcer|vampire|lord|king|queen|prince|hero|phantom/i.test(textBlob);
  const isBossOrRoyal = (card.level ?? 4) >= 7 || card.frame === 'fusion' || card.frame === 'ritual' || /king|queen|emperor|master|lord|overlord|god/i.test(textBlob);
  const isMultiHead = /twin|two-headed|double|triple|hydra|cerberus|chimer/i.test(textBlob);
  const isMech = card.monsterType === 'Machine' || /cyber|mech|gear|roid|bot|droid|cannon|golem/i.test(textBlob);
  const isCrystal = /crystal|gem|jewel|diamond|prism|ruby|sapphire|emerald|topaz/i.test(textBlob);

  // Choose card-specific weapon
  let weapon: HumanoidWeaponKind | undefined;
  if (/scythe|reaper|death|doom/i.test(textBlob)) weapon = 'scythe';
  else if (/axe|hatchet|hammer|club|crusher/i.test(textBlob)) weapon = 'axe';
  else if (/cannon|gun|blaster|rifle|laser|turret|launcher/i.test(textBlob)) weapon = 'cannon';
  else if (/lance|spear|pike|javelin|halberd/i.test(textBlob)) weapon = 'lance';
  else if (/shield|wall|guard|defender|tortoise|barrier|armor/i.test(textBlob) || ((card.def ?? 0) > (card.atk ?? 0) + 500)) weapon = 'shield';
  else if (/twin|dual|ninja|assassin|blade|claw|fang/i.test(textBlob)) weapon = 'dualblade';
  else if (/staff|wand|rod|mage|wizard|witch|caster|priest|cleric|oracle/i.test(textBlob)) weapon = 'staff';
  else if (/sword|knight|saber|warrior|hero|samurai|slayer/i.test(textBlob)) weapon = 'sword';
  else if ((hash % 5) === 0) weapon = 'sword';
  else if ((hash % 5) === 1) weapon = 'staff';

  const atk = card.atk ?? 1000;
  const def = card.def ?? 1000;
  const bulky = def >= 2000 || def > atk + 400 || baseKey.includes('rock') || baseKey.includes('ancient_gear');
  const slender = !bulky && (atk < 1500 || card.monsterType === 'Fairy' || card.monsterType === 'Spellcaster' || (hash % 4 === 2));

  let g: THREE.Group;
  const isDragonArchetype =
    baseKey === 'rig_dragon' ||
    baseKey === 'arch_blue_eyes' ||
    baseKey === 'arch_red_eyes' ||
    baseKey === 'arch_armed_dragon' ||
    baseKey === 'rig_divine' ||
    (baseKey === 'arch_cyber' && /dragon|wyvern|serpent/i.test(textBlob));
  const isBeastArchetype =
    baseKey === 'rig_beast' ||
    baseKey === 'rig_dinosaur' ||
    baseKey === 'rig_reptile' ||
    baseKey === 'rig_aqua' ||
    baseKey === 'arch_crystal_beast' ||
    baseKey === 'arch_cloudian' ||
    baseKey === 'arch_roid';

  if (isDragonArchetype) {
    g = buildDragonWyrmBody(primary, secondary, edge, {
      multiHeads: isMultiHead ? ((hash % 2) + 2) : 1,
      mech: isMech,
      crystal: isCrystal,
      horns: hasHorns || (hash % 2 === 0),
      serpentine: /serpent|worm|eel|snake|wyrm/i.test(textBlob),
      halo: isBossOrRoyal,
    });
  } else if (isBeastArchetype && !/warrior|soldier|hero|man|knight/i.test(textBlob)) {
    g = buildQuadrupedBeastBody(primary, secondary, edge, {
      mech: isMech,
      crystal: isCrystal,
      wings: hasWings,
      horns: hasHorns || (hash % 2 === 1),
      shell: /turtle|tortoise|crab|shell|beetle|scarab|bug/i.test(textBlob),
      cannon: weapon === 'cannon' || isMech,
    });
  } else {
    g = buildHumanoidBody(primary, secondary, edge, {
      bulky,
      slender,
      cape: hasCape || card.frame === 'ritual',
      wings: hasWings,
      quadWings: isQuadWings,
      horns: hasHorns || baseKey.includes('fiend') || baseKey.includes('d_hero'),
      helmet: hasHelmet || (hash % 3 === 0),
      halo: isBossOrRoyal,
      shoulderSpikes: (card.level ?? 4) >= 6 || /spike|blade|doom|evil|dark/i.test(textBlob),
      tail: /dragon|fiend|beast|panther|cat|devil/i.test(textBlob),
      weapon: weapon ?? (baseKey.includes('machine') ? 'cannon' : baseKey.includes('spellcaster') ? 'staff' : 'sword'),
    });
  }

  // Archetype-specific mechanical / arcane accents
  if (isMech || baseKey === 'arch_ancient_gear' || baseKey === 'arch_cyber') {
    const cog = new THREE.Mesh(
      new THREE.TorusGeometry(0.18 + (hash % 3) * 0.03, 0.025, 6, 8 + (hash % 4)),
      makeHoloMat(edge, primary, 0.88, false, false)
    );
    cog.position.set(0, 0.54, -0.17);
    tagAnim(cog, { kind: 'spin', speed: (hash % 2 === 0 ? 1 : -1) * 1.9 });
    g.add(cog);
  }

  // Unique per-card floating Identity Sigil colored by frame (Fusion/Ritual/Effect/Normal)
  const frameColor =
    card.frame === 'fusion'
      ? 0xc084fc
      : card.frame === 'ritual'
        ? 0x60a5fa
        : card.frame === 'normal'
          ? 0xfacc15
          : 0xf97316;
  const sigilShape = hash % 3;
  const sigilGeo =
    sigilShape === 0
      ? new THREE.OctahedronGeometry(0.065, 0)
      : sigilShape === 1
        ? new THREE.TetrahedronGeometry(0.075, 0)
        : new THREE.TorusGeometry(0.075, 0.016, 5, 6);
  const sigil = new THREE.Mesh(
    sigilGeo,
    makeHoloMat(frameColor, edge, 0.92, false, false)
  );
  sigil.position.set(((hash % 3) - 1) * 0.24, 0.92, -0.1);
  tagAnim(sigil, { kind: 'orbit', speed: 1.7 + (hash % 5) * 0.25 });
  g.add(sigil);

  // Subtle proportion customization from card stats/level
  const lvScale = Math.min(1.16, Math.max(0.84, 0.86 + (card.level ?? 4) * 0.028));
  const widthScale = bulky ? 1.07 : slender ? 0.93 : 1.0;
  g.scale.set(widthScale * lvScale, lvScale, widthScale * lvScale);
  g.userData.customizedForPasscode = card.passcode;
  return g;
}

/**
 * Tier 3: Card-Specific 4-Layer 2.5D Holographic Depth Reconstruction.
 * Layer 1: Card Frame Backing Plate (z=-0.06)
 * Layer 2: Beveled Depth Frame + Frame-colored Emitter Brackets (z=-0.01)
 * Layer 3: Mid-Depth Energy Aura & Archetype Sigil Plane (z=+0.035)
 * Layer 4: Elevated Foreground Subject Cutout Plane (z=+0.135) with parallax hover
 */
function buildTier3LayeredHolo25D(
  card: TcgCard,
  pal: HologramPaletteSpec,
  animProfile: SolidVisionAnimationProfile
): THREE.Group {
  const g = new THREE.Group();
  const bundle = getOrBuild25DCardTextures(card.passcode, card);
  const hash = hashCardIdentity(card);
  const frameGlow =
    card.frame === 'fusion'
      ? 0xc084fc
      : card.frame === 'ritual'
        ? 0x60a5fa
        : card.frame === 'normal'
          ? 0xfacc15
          : pal.glow;

  // Layer 1: Rear Holographic Card Frame Backing Plate
  const backMat = createSolidVisionHoloMaterial({
    color: bundle ? 0xffffff : pal.primary,
    emissive: pal.secondary,
    rimColor: frameGlow,
    opacity: 0.9,
    map: bundle?.artTexture ?? null,
    doubleSide: true,
  }).material;
  const backPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.64), backMat);
  backPlane.position.set(0, 0.5, -0.055);
  g.add(backPlane);

  // Layer 2: Beveled Wireframe Depth Enclosure + Corner Emitter Brackets
  const frameBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.51, 0.69, 0.08),
    new THREE.MeshBasicMaterial({
      color: frameGlow,
      transparent: true,
      opacity: 0.28,
      wireframe: true,
    })
  );
  frameBox.position.set(0, 0.5, 0.01);
  g.add(frameBox);

  // Layer 3: Mid-Depth Energy Aura & Archetype Sigil Plate
  const midMat = createSolidVisionHoloMaterial({
    color: 0xffffff,
    emissive: frameGlow,
    rimColor: pal.primary,
    opacity: 0.68,
    map: bundle?.midAuraTexture ?? null,
    doubleSide: true,
  }).material;
  midMat.depthWrite = false;
  const midPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), midMat);
  midPlane.position.set(0, 0.52, 0.035);
  tagAnim(midPlane, { kind: 'sway', speed: 1.9, amp: 0.08, baseY: 0.52 });
  g.add(midPlane);

  // Layer 4: Foreground 2.5D Popped Subject Cutout Offset Forward in Z
  const cutoutMat = createSolidVisionHoloMaterial({
    color: 0xffffff,
    emissive: pal.glow,
    rimColor: pal.primary,
    opacity: 0.98,
    map: bundle?.cutoutTexture ?? null,
    doubleSide: true,
  }).material;
  cutoutMat.alphaTest = 0.07;
  const cutoutPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.48), cutoutMat);
  cutoutPlane.position.set(0, 0.55, 0.135);
  tagAnim(cutoutPlane, { kind: 'hover', speed: 2.7, amp: 0.036, baseY: 0.55, baseZ: 0.135 });
  g.add(cutoutPlane);

  // Card-specific Attribute Crest behind top of frame
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.014, 6, 6 + (hash % 4)),
    new THREE.MeshBasicMaterial({ color: frameGlow, transparent: true, opacity: 0.58 })
  );
  haloRing.position.set(0, 0.6, -0.08);
  tagAnim(haloRing, { kind: 'spin', speed: animProfile === 'dragon_aerial' ? 1.8 : 1.1 });
  g.add(haloRing);

  // Attribute / Level Star Pips orbiting crest (up to 6 pips)
  const pipCount = Math.min(6, Math.max(1, Math.ceil((card.level ?? 4) / 2)));
  for (let i = 0; i < pipCount; i++) {
    const pip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.03, 0),
      makeHoloMat(pal.primary, frameGlow, 0.95, false, false)
    );
    const angle = (i / pipCount) * Math.PI * 2;
    pip.position.set(Math.cos(angle) * 0.31, 0.87, Math.sin(angle) * 0.15);
    tagAnim(pip, { kind: 'orbit', speed: animProfile === 'dragon_aerial' ? 2.4 : 1.6 });
    g.add(pip);
  }

  g.userData.cardPasscode = card.passcode;
  return g;
}

/**
 * Authentic horizontal giant YGO card-back projection for Face-Down Defense Monsters (zero info leak).
 */
export function buildConcealedCapsuleGroup(styleId: HologramStyleId): THREE.Group {
  const root = new THREE.Group();
  const tint = STYLE_TINT_HEX[styleId] ?? 0x38bdf8;
  const backTex = getHolographicCardBackTexture();

  const cardBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.024, 0.44),
    createSolidVisionHoloMaterial({
      color: backTex ? 0xffffff : 0x451a03,
      emissive: tint,
      rimColor: tint,
      opacity: 0.95,
      map: backTex,
      shaderEnabled: true,
    }).material
  );
  cardBack.position.y = 0.24;
  addEdgeHighlight(cardBack, tint, 0.85);
  tagAnim(cardBack, { kind: 'bob', baseY: 0.24 });
  root.add(cardBack);

  addPedestalBase(root, ATTRIBUTE_HOLO_PALETTE.DARK, styleId, true);
  return root;
}

/**
 * Builds an Equip Spell 3D attachment mesh (all 9 kinds visually distinct)
 * that attaches directly onto the equipped monster's hologram rig.
 */
export function buildEquipAttachmentGroup(
  kind: EquipAttachmentKind,
  pal: HologramPaletteSpec
): THREE.Group {
  const g = new THREE.Group();
  g.name = `equip_attach_${kind}`;

  if (kind === 'wings') {
    for (const dir of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.54, 4),
        makeHoloMat(0xfef08a, pal.glow, 0.88, false, false)
      );
      wing.scale.set(0.3, 1, 1.3);
      wing.position.set(dir * 0.38, 0.62, -0.14);
      wing.rotation.z = -dir * 0.9;
      tagAnim(wing, { kind: dir < 0 ? 'wingL' : 'wingR', speed: 3.6, amp: 0.2, baseRotZ: -dir * 0.9 });
      g.add(wing);
    }
  } else if (kind === 'shield') {
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.22, 0.05, 6),
      makeHoloMat(0x38bdf8, 0xe0f2fe, 0.9, false, false)
    );
    shield.rotation.x = Math.PI / 2;
    shield.position.set(-0.3, 0.54, 0.24);
    addEdgeHighlight(shield, 0xffffff, 0.85);
    g.add(shield);
  } else if (kind === 'armor') {
    const plate = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.04, 6, 8),
      makeHoloMat(0xfacc15, pal.glow, 0.9, false, false)
    );
    plate.rotation.x = Math.PI / 2;
    plate.position.set(0, 0.54, 0);
    tagAnim(plate, { kind: 'spin', speed: 1.4 });
    g.add(plate);
  } else if (kind === 'blade') {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.62, 0.09),
      makeHoloMat(0xfef08a, 0x38bdf8, 0.95, false, false)
    );
    blade.position.set(0.36, 0.68, 0.2);
    blade.rotation.x = 0.55;
    blade.rotation.z = -0.3;
    addEdgeHighlight(blade, 0xffffff, 0.85);
    g.add(blade);
  } else if (kind === 'axe') {
    const haft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.58, 6),
      makeHoloMat(0x78350f, 0xef4444, 0.94, false, false)
    );
    haft.position.set(0.34, 0.58, 0.16);
    haft.rotation.z = -0.35;
    const head = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      makeHoloMat(0xef4444, 0xfef08a, 0.95, false, false)
    );
    head.scale.set(0.45, 1.1, 1.35);
    head.position.set(0.42, 0.78, 0.18);
    addEdgeHighlight(head, 0xffffff, 0.85);
    g.add(haft, head);
  } else if (kind === 'mech_upgrade') {
    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.1, 0.36, 8),
      makeHoloMat(0x22d3ee, 0x0284c7, 0.94, false, false)
    );
    pod.rotation.x = Math.PI / 2;
    pod.position.set(-0.34, 0.64, 0.16);
    addEdgeHighlight(pod, 0xe0f2fe, 0.8);
    g.add(pod);
  } else if (kind === 'cursed_aura') {
    const hex = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.025, 6, 6),
      makeHoloMat(0xc084fc, 0x9333ea, 0.9, false, false)
    );
    hex.rotation.x = Math.PI / 2;
    hex.position.y = 0.45;
    tagAnim(hex, { kind: 'spin', speed: -2.2 });
    g.add(hex);
  } else if (kind === 'ribbon') {
    const ribbon = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.02, 5, 16),
      makeHoloMat(0xf472b6, 0xfef08a, 0.88, false, false)
    );
    ribbon.rotation.x = Math.PI / 3;
    ribbon.position.set(0, 0.56, 0);
    tagAnim(ribbon, { kind: 'spin', speed: 2.0 });
    g.add(ribbon);
  } else {
    // orb
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      makeHoloMat(0x22d3ee, pal.glow, 0.95, false, false)
    );
    orb.position.set(-0.34, 0.74, 0.14);
    tagAnim(orb, { kind: 'orbit', speed: 2.6 });
    g.add(orb);
  }
  return g;
}

export function buildMonsterHologramGroup(
  card: TcgCard,
  opts: {
    styleId: HologramStyleId;
    faceDown: boolean;
    defense: boolean;
    opponentSide: boolean;
    summonType?: string;
    equips?: TcgCard[];
  }
): { group: THREE.Group; classification: HologramClassification; palette: HologramPaletteSpec } {
  const profile = getSolidVisionProfile(card);
  const classification = classifyHologramTier(card);
  const palette = resolveCardHoloPalette(card);

  if (opts.faceDown) {
    return {
      group: buildConcealedCapsuleGroup(opts.styleId),
      classification,
      palette,
    };
  }

  const root = new THREE.Group();
  let model: THREE.Group | null = null;
  if (classification.tier === 'tier1') {
    model = buildTier1Model(card.passcode, palette);
  }
  if (!model && (classification.tier === 'tier1' || classification.tier === 'tier2')) {
    model = buildTier2Rig(card, classification.modelKey, palette);
  }
  if (!model) {
    model = buildTier3LayeredHolo25D(card, palette, profile.animationProfile);
  }

  model.userData.anim = { kind: 'bob', baseY: 0 };
  if (opts.opponentSide) {
    model.rotation.y = Math.PI;
  }

  // Attach any active Equip Spell 3D attachments directly onto the monster rig
  if (opts.equips && opts.equips.length > 0) {
    for (let idx = 0; idx < opts.equips.length; idx++) {
      const eqCard = opts.equips[idx];
      const eqProfile = getSolidVisionProfile(eqCard);
      const eqGroup = buildEquipAttachmentGroup(eqProfile.equipAttachmentKind ?? 'orb', palette);
      eqGroup.position.y = idx * 0.04;
      model.add(eqGroup);
    }
  }

  root.add(model);
  addPedestalBase(root, palette, opts.styleId, opts.defense, opts.summonType);
  root.userData.animationProfile = profile.animationProfile;
  root.userData.opponentSide = opts.opponentSide;
  return { group: root, classification, palette };
}

function addEffectCategoryEmblem(pivot: THREE.Group, cat: SolidVisionEffectCategory, accentCol: number): void {
  let geo: THREE.BufferGeometry | null = null;
  let col = accentCol;
  if (cat === 'destruction') {
    geo = new THREE.TetrahedronGeometry(0.08, 0);
    col = 0xf97316;
  } else if (cat === 'healing') {
    geo = new THREE.TorusGeometry(0.07, 0.018, 6, 14);
    col = 0x4ade80;
  } else if (cat === 'burn') {
    geo = new THREE.ConeGeometry(0.06, 0.14, 5);
    col = 0xef4444;
  } else if (cat === 'negation') {
    geo = new THREE.OctahedronGeometry(0.085, 0);
    col = 0xfacc15;
  } else if (cat === 'fusion' || cat === 'banishment') {
    geo = new THREE.TorusKnotGeometry(0.055, 0.015, 24, 6);
    col = cat === 'fusion' ? 0xe879f9 : 0xa855f7;
  }
  if (!geo) return;
  const mesh = new THREE.Mesh(geo, makeHoloMat(col, 0xffffff, 0.92, false, false));
  mesh.position.set(0, 0.48, 0.04);
  tagAnim(mesh, { kind: 'spin', speed: 2.2 });
  pivot.add(mesh);
}

/**
 * Distinct holographic Spell & Trap 3D projections differentiated by card subtype & effect category:
 * - Normal Spell, Quick-Play Spell, Ritual Spell, Continuous Spell, Equip Spell, Field Spell
 * - Normal Trap, Continuous Trap, Counter Trap (Spell Speed 3), Trap Monster Hybrid
 */
export function buildSpellTrapHologramGroup(
  card: TcgCard | null,
  opts: {
    styleId: HologramStyleId;
    faceDown: boolean;
    categoryHint?: 'spell' | 'trap';
    opponentSide: boolean;
  }
): THREE.Group {
  const root = new THREE.Group();
  const tint = STYLE_TINT_HEX[opts.styleId] ?? 0x38bdf8;
  const profile = !opts.faceDown && card ? getSolidVisionProfile(card) : null;
  const isTrap = card ? card.category === 'trap' : opts.categoryHint === 'trap';
  const kind = profile?.spellTrapKind ?? card?.spellTrapKind ?? 'Normal';

  let rimCol = opts.faceDown ? tint : isTrap ? 0xf472b6 : 0x34d399;
  let emissiveCol = opts.faceDown ? 0x1e293b : isTrap ? 0x701a75 : 0x065f46;
  if (!opts.faceDown && profile) {
    if (kind === 'Ritual') {
      rimCol = 0x60a5fa;
      emissiveCol = 0x1e3a8a;
    } else if (kind === 'Counter') {
      rimCol = 0xfacc15;
      emissiveCol = 0x991b1b;
    } else if (kind === 'Quick-Play') {
      rimCol = 0x22d3ee;
      emissiveCol = 0x065f46;
    } else if (kind === 'Equip') {
      rimCol = 0xfbbf24;
      emissiveCol = 0x047857;
    }
  }

  const cardPivot = new THREE.Group();
  cardPivot.name = 'stCardPivot';
  cardPivot.position.y = 0.48;
  if (opts.faceDown) {
    cardPivot.rotation.y = Math.PI;
  } else if (kind === 'Quick-Play') {
    cardPivot.rotation.x = -0.14;
  }

  const backTex = getHolographicCardBackTexture();
  const frontBundle = !opts.faceDown && card ? getOrBuild25DCardTextures(card.passcode, card) : null;

  const frontMat = createSolidVisionHoloMaterial({
    color: frontBundle ? 0xffffff : rimCol,
    emissive: emissiveCol,
    rimColor: rimCol,
    opacity: 0.94,
    map: frontBundle?.artTexture ?? backTex ?? null,
    shaderEnabled: true,
  }).material;

  const backMat = createSolidVisionHoloMaterial({
    color: backTex ? 0xffffff : 0x451a03,
    emissive: 0x0f172a,
    rimColor: tint,
    opacity: 0.95,
    map: backTex ?? null,
    shaderEnabled: true,
  }).material;

  // Front plane (+Z), Back plane (-Z), plus glowing holo rim
  const frontMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.72), frontMat);
  frontMesh.position.z = 0.012;
  const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.72), backMat);
  backMesh.rotation.y = Math.PI;
  backMesh.position.z = -0.012;

  const frameWire = new THREE.Mesh(
    new THREE.BoxGeometry(0.53, 0.75, 0.025),
    new THREE.MeshBasicMaterial({
      color: rimCol,
      transparent: true,
      opacity: 0.45,
      wireframe: true,
    })
  );

  cardPivot.add(frontMesh, backMesh, frameWire);

  // Subtype-specific 3D solid-vision framing when face-up
  if (!opts.faceDown && card) {
    if (kind === 'Quick-Play') {
      for (const dir of [-1, 1]) {
        const chevron = new THREE.Mesh(
          new THREE.ConeGeometry(0.06, 0.36, 3),
          makeHoloMat(0x22d3ee, 0x34d399, 0.88, false, false)
        );
        chevron.position.set(dir * 0.34, 0, 0);
        chevron.rotation.z = dir * 0.25;
        cardPivot.add(chevron);
      }
    } else if (kind === 'Ritual') {
      const ritualHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.018, 6, 24),
        makeHoloMat(0x60a5fa, 0xe0f2fe, 0.9, false, false)
      );
      ritualHalo.position.set(0, 0, -0.06);
      tagAnim(ritualHalo, { kind: 'spin', speed: 1.4 });
      cardPivot.add(ritualHalo);
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        const candle = new THREE.Mesh(
          new THREE.ConeGeometry(0.04, 0.16, 4),
          makeHoloMat(0x93c5fd, 0xffffff, 0.92, false, false)
        );
        candle.position.set(Math.cos(ang) * 0.34, 0.22 + (i % 2) * 0.1, Math.sin(ang) * 0.12);
        tagAnim(candle, { kind: 'orbit', speed: 2.0 });
        cardPivot.add(candle);
      }
    } else if (kind === 'Continuous') {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.34, 0.82, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: rimCol,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          wireframe: true,
        })
      );
      tagAnim(pillar, { kind: 'spin', speed: 0.7 });
      cardPivot.add(pillar);
    } else if (kind === 'Equip') {
      const tetherCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 0.32, 6),
        makeHoloMat(0xfbbf24, 0x34d399, 0.88, false, false)
      );
      tetherCone.rotation.x = opts.opponentSide ? -Math.PI / 2 : Math.PI / 2;
      tetherCone.position.set(0, 0.1, opts.opponentSide ? -0.24 : 0.24);
      cardPivot.add(tetherCone);
    } else if (kind === 'Counter') {
      const hexBarrier = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.024, 6, 6),
        makeHoloMat(0xfacc15, 0xf43f5e, 0.92, false, false)
      );
      hexBarrier.position.set(0, 0, 0.05);
      tagAnim(hexBarrier, { kind: 'spin', speed: -2.4 });
      cardPivot.add(hexBarrier);
    }

    if (profile) {
      addEffectCategoryEmblem(cardPivot, profile.effectCategory, rimCol);
    }
  }

  tagAnim(cardPivot, { kind: 'bob', baseY: 0.48 });
  root.add(cardPivot);

  // Emitter base ring (plus Ritual Summoning Circle on pedestal for Ritual Spells)
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(kind === 'Ritual' ? 0.4 : 0.32, 0.02, 8, 24),
    new THREE.MeshBasicMaterial({ color: rimCol, transparent: true, opacity: 0.75 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  tagAnim(ring, { kind: 'ring', speed: kind === 'Counter' ? 2.6 : 1.5 });
  root.add(ring);

  if (!opts.faceDown && kind === 'Ritual') {
    const tex = getSummoningCircleTexture('#60a5fa');
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.76),
      new THREE.MeshBasicMaterial({
        color: tex ? 0xffffff : 0x60a5fa,
        ...(tex ? { map: tex } : {}),
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.015;
    tagAnim(disc, { kind: 'spin', speed: 0.9 });
    root.add(disc);
  }

  root.userData.spellTrapKind = kind;
  return root;
}

export function updateMonsterHologramAnimation(
  root: THREE.Object3D,
  elapsedSec: number,
  opts: {
    reducedEffects?: boolean;
    defense?: boolean;
    summonProgress?: number;
    dissolveProgress?: number;
    dissolveKind?: SolidVisionDestructionPresentation;
    attackProgress?: number;
    hitProgress?: number;
    basePosition?: { x: number; z: number };
    opponentSide?: boolean;
  }
): void {
  const ampScale = opts.reducedEffects ? 0.25 : 1;
  const s = opts.summonProgress !== undefined ? Math.min(1, Math.max(0.05, opts.summonProgress)) : 1;
  const dissolve = opts.dissolveProgress ?? 0;
  const animProfile = root.userData?.animationProfile as SolidVisionAnimationProfile | undefined;

  // Profile-distinct hover frequency & breathing bounce
  let bobSpeed = 2.2;
  let bobAmp = opts.defense ? 0.02 : 0.052;
  if (animProfile === 'winged_hover' || animProfile === 'fairy_radiance' || animProfile === 'divine_ascendant') {
    bobSpeed = 2.9;
    bobAmp *= 1.45;
  } else if (animProfile === 'rock_titan' || animProfile === 'machine_artillery') {
    bobSpeed = 1.35;
    bobAmp *= 0.55;
  } else if (animProfile === 'thunder_surge' || animProfile === 'pyro_inferno') {
    bobSpeed = 3.6;
    bobAmp *= 1.15;
  }

  // Dissolution mode transforms (banish vortex spin/shrink, bounce upward recall, tribute beam)
  let scaleMod = 0.35 + 0.65 * s + dissolve * 0.18;
  let dissolveLift = 0;
  let dissolveSpin = 0;
  if (dissolve > 0.001) {
    if (opts.dissolveKind === 'banish_vortex') {
      scaleMod *= Math.max(0.15, 1 - dissolve * 0.85);
      dissolveSpin = dissolve * Math.PI * 3.5;
    } else if (opts.dissolveKind === 'bounce_recall' || opts.dissolveKind === 'tribute_ascension') {
      dissolveLift = dissolve * 0.85;
      scaleMod *= Math.max(0.25, 1 - dissolve * 0.55);
    }
  }
  root.scale.setScalar(scaleMod);

  // Combat lunge & hit recoil offsets
  const atkP = opts.attackProgress ?? 0;
  const hitP = opts.hitProgress ?? 0;
  const dirSign = opts.opponentSide ? 1 : -1;
  const lungeCurve = atkP > 0 ? Math.sin(atkP * Math.PI) : 0;
  const hitShake = hitP > 0 ? Math.sin(hitP * Math.PI * 6) * (1 - hitP) * 0.16 * ampScale : 0;
  if (opts.basePosition) {
    root.position.x = opts.basePosition.x + hitShake;
    root.position.z = opts.basePosition.z + dirSign * lungeCurve * 0.88 * ampScale;
    root.position.y = lungeCurve * 0.16 * ampScale + dissolveLift;
  } else {
    root.position.y = dissolveLift;
  }
  root.rotation.x = lungeCurve * dirSign * -0.18 * ampScale;
  root.rotation.y = dissolveSpin;

  updateObjectSolidVisionUniforms(root, {
    elapsedSec,
    spawnProgress: s,
    dissolveProgress: dissolve,
    reducedEffects: opts.reducedEffects,
  });

  root.traverse((child) => {
    const anim = child.userData?.anim as AnimatedPartMeta | undefined;
    if (!anim) return;
    if (anim.kind === 'bob') {
      const baseY = anim.baseY ?? 0;
      child.position.y = baseY + Math.sin(elapsedSec * bobSpeed) * bobAmp * ampScale;
    } else if (anim.kind === 'hover') {
      const baseY = anim.baseY ?? 0.54;
      const baseZ = anim.baseZ ?? 0.11;
      child.position.y = baseY + Math.sin(elapsedSec * (anim.speed ?? 2.8)) * (anim.amp ?? 0.03) * ampScale;
      child.position.z = baseZ + Math.cos(elapsedSec * 1.9) * 0.015 * ampScale;
    } else if (anim.kind === 'sway') {
      child.rotation.z = Math.sin(elapsedSec * (anim.speed ?? 1.9)) * (anim.amp ?? 0.08) * ampScale;
    } else if (anim.kind === 'spin' || anim.kind === 'ring') {
      child.rotation.y += (anim.speed ?? 1.5) * 0.016 * (opts.reducedEffects ? 0.4 : 1);
    } else if (anim.kind === 'wingL') {
      const baseZ = anim.baseRotZ ?? 0.9;
      child.rotation.z = baseZ + Math.sin(elapsedSec * (anim.speed ?? 3.2)) * (anim.amp ?? 0.22) * ampScale;
    } else if (anim.kind === 'wingR') {
      const baseZ = anim.baseRotZ ?? -0.9;
      child.rotation.z = baseZ - Math.sin(elapsedSec * (anim.speed ?? 3.2)) * (anim.amp ?? 0.22) * ampScale;
    } else if (anim.kind === 'tail') {
      child.rotation.y = Math.sin(elapsedSec * (anim.speed ?? 2.6)) * (anim.amp ?? 0.16) * ampScale;
    } else if (anim.kind === 'orbit') {
      child.rotation.y += 0.03 * ampScale;
      child.rotation.x += 0.02 * ampScale;
    }
  });
}

export function updateSpellTrapHologramAnimation(
  root: THREE.Object3D,
  elapsedSec: number,
  opts: {
    reducedEffects?: boolean;
    faceDown: boolean;
    flipProgress?: number;
    spawnProgress?: number;
    dissolveProgress?: number;
  }
): void {
  const spawn = opts.spawnProgress !== undefined ? Math.min(1, Math.max(0.08, opts.spawnProgress)) : 1;
  const dissolve = opts.dissolveProgress ?? 0;
  const amp = opts.reducedEffects ? 0.25 : 1;
  const stKind = root.userData?.spellTrapKind as string | undefined;

  updateObjectSolidVisionUniforms(root, {
    elapsedSec,
    spawnProgress: spawn,
    dissolveProgress: dissolve,
    reducedEffects: opts.reducedEffects,
  });

  const pivot = root.getObjectByName('stCardPivot');
  if (pivot) {
    const hoverSpeed = stKind === 'Quick-Play' || stKind === 'Counter' ? 3.2 : 2.0;
    pivot.position.y = 0.48 + Math.sin(elapsedSec * hoverSpeed) * 0.035 * amp + dissolve * 0.18;
    if (opts.faceDown) {
      pivot.rotation.y = Math.PI;
    } else if (opts.flipProgress !== undefined && opts.flipProgress < 1) {
      pivot.rotation.y = Math.PI * (1 - opts.flipProgress);
    } else {
      pivot.rotation.y = Math.sin(elapsedSec * 1.1) * 0.06 * amp;
    }
  }

  root.traverse((child) => {
    const anim = child.userData?.anim as AnimatedPartMeta | undefined;
    if (!anim) return;
    if (anim.kind === 'spin' || anim.kind === 'ring') {
      child.rotation.y += (anim.speed ?? 1.5) * 0.016 * (opts.reducedEffects ? 0.4 : 1);
    } else if (anim.kind === 'orbit') {
      child.rotation.y += 0.03 * amp;
    }
  });

  root.scale.setScalar(0.55 + 0.45 * spawn);
}

export function disposeThreeObject(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const anyChild = child as unknown as {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (anyChild.geometry) {
      anyChild.geometry.dispose();
    }
    if (anyChild.material) {
      const mats = Array.isArray(anyChild.material) ? anyChild.material : [anyChild.material];
      for (const m of mats) {
        m.dispose();
      }
    }
  });
}

export function clearHoloTextureCache(): void {
  disposeSharedSolidVisionResources();
}
