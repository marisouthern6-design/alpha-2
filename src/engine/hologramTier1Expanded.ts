import * as THREE from 'three';
import {
  addEdgeHighlight,
  buildDragonWyrmBody,
  buildHumanoidBody,
  buildQuadrupedBeastBody,
  type HologramPaletteSpec,
  makeHoloMat,
  tagAnim,
} from './hologramPrimitives';

/**
 * Phase 9.75 Expanded Bespoke 3D Monster Models (82 iconic DM, GX, God, Ritual, Fusion & Campaign Bosses).
 * Each case builds a distinct multi-part THREE.Group silhouette grounded at y=0.
 */
export function buildExpandedTier1Model(passcode: string, _pal: HologramPaletteSpec): THREE.Group | null {
  switch (passcode) {
    // ── Egyptian God Cards ──
    case '10000000': { // Obelisk the Tormentor
      const g = buildHumanoidBody(0x1d4ed8, 0x38bdf8, 0xe0f2fe, {
        bulky: true,
        horns: true,
        shoulderSpikes: true,
        wings: true,
      });
      const fistL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.2), makeHoloMat(0x2563eb, 0x7dd3fc, 0.96));
      fistL.position.set(-0.34, 0.44, 0.2);
      const fistR = fistL.clone();
      fistR.position.x = 0.34;
      g.add(fistL, fistR);
      return g;
    }
    case '10000020': { // Slifer the Sky Dragon
      const g = buildDragonWyrmBody(0xdc2626, 0x991b1b, 0xfef08a, {
        serpentine: true,
        horns: true,
        halo: true,
      });
      const lowerJaw = new THREE.Mesh(
        new THREE.ConeGeometry(0.085, 0.22, 5),
        makeHoloMat(0x991b1b, 0xfbbf24, 0.96)
      );
      lowerJaw.rotation.x = Math.PI / 2;
      lowerJaw.position.set(0, 0.78, 0.26);
      g.add(lowerJaw);
      return g;
    }
    case '10000010': { // The Winged Dragon of Ra
      const g = buildDragonWyrmBody(0xfacc15, 0xf59e0b, 0xfffbeb, {
        horns: true,
        halo: true,
        crystal: true,
      });
      const sunHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.34, 0.03, 8, 24),
        makeHoloMat(0xfef08a, 0xf97316, 0.95, false, false)
      );
      sunHalo.position.set(0, 0.68, -0.08);
      tagAnim(sunHalo, { kind: 'spin', speed: 2.2 });
      g.add(sunHalo);
      return g;
    }

    // ── Iconic DM Rituals, Knights & Bosses ──
    case '05405694': // Black Luster Soldier
      return buildHumanoidBody(0x1e3a8a, 0xf59e0b, 0xfef08a, {
        helmet: true,
        shoulderSpikes: true,
        cape: true,
        weapon: 'sword',
      });
    case '72989439': // Black Luster Soldier - Envoy of the Beginning
      return buildHumanoidBody(0x1e1b4b, 0xfacc15, 0x38bdf8, {
        helmet: true,
        halo: true,
        cape: true,
        weapon: 'dualblade',
      });
    case '70781052': { // Summoned Skull
      const g = buildHumanoidBody(0x334155, 0xe2e8f0, 0xc084fc, {
        bulky: true,
        horns: true,
        wings: true,
        shoulderSpikes: true,
      });
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.26, 0.018, 6, 16),
        makeHoloMat(0xa855f7, 0xfef08a, 0.85, false, false)
      );
      arc.position.set(0, 0.62, 0.06);
      tagAnim(arc, { kind: 'spin', speed: 3.1 });
      g.add(arc);
      return g;
    }
    case '78193831': // Buster Blader
      return buildHumanoidBody(0x475569, 0x991b1b, 0x38bdf8, {
        bulky: true,
        helmet: true,
        shoulderSpikes: true,
        weapon: 'sword',
      });
    case '98502113': // Dark Paladin
      return buildHumanoidBody(0x065f46, 0x6d28d9, 0xe879f9, {
        helmet: true,
        cape: true,
        shoulderSpikes: true,
        weapon: 'glaive',
      });
    case '40640057': { // Kuriboh
      const g = new THREE.Group();
      const sphere = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.22, 1),
        makeHoloMat(0x78350f, 0xd97706, 0.94)
      );
      sphere.position.y = 0.4;
      addEdgeHighlight(sphere, 0xfef08a, 0.72);
      g.add(sphere);
      for (const dir of [-1, 1]) {
        const eye = new THREE.Mesh(
          new THREE.SphereGeometry(0.036, 8, 8),
          makeHoloMat(0xfef08a, 0xffffff, 0.98)
        );
        eye.position.set(dir * 0.075, 0.43, 0.19);
        g.add(eye);
      }
      return g;
    }
    case '91152256': // Celtic Guardian
      return buildHumanoidBody(0x15803d, 0xfacc15, 0x86efac, {
        slender: true,
        helmet: true,
        weapon: 'sword',
      });
    case '45231178': // Flame Swordsman
      return buildHumanoidBody(0xdc2626, 0xf59e0b, 0xfef08a, {
        helmet: true,
        cape: true,
        weapon: 'sword',
      });
    case '06368038': { // Gaia The Fierce Knight
      const g = buildHumanoidBody(0x4338ca, 0xc084fc, 0xfef08a, {
        helmet: true,
        shoulderSpikes: true,
        weapon: 'lance',
      });
      const steed = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.18, 0.44),
        makeHoloMat(0x312e81, 0x818cf8, 0.88)
      );
      steed.position.set(0, 0.24, -0.02);
      addEdgeHighlight(steed, 0xa5b4fc, 0.65);
      g.add(steed);
      return g;
    }
    case '28279543': // Curse of Dragon
      return buildDragonWyrmBody(0x78350f, 0xf59e0b, 0xfef08a, { horns: true });
    case '23995348': // Blue-Eyes Ultimate Dragon
      return buildDragonWyrmBody(0xf8fafc, 0x38bdf8, 0xe0f2fe, { multiHeads: 3, horns: true });
    case '62873545': { // Dragon Master Knight
      const g = buildDragonWyrmBody(0xf8fafc, 0x38bdf8, 0xfef08a, { multiHeads: 3, halo: true });
      const rider = buildHumanoidBody(0x1e3a8a, 0xfacc15, 0xffffff, {
        slender: true,
        helmet: true,
        weapon: 'sword',
      });
      rider.scale.setScalar(0.55);
      rider.position.set(0, 0.56, -0.02);
      g.add(rider);
      return g;
    }
    case '11901678': // Black Skull Dragon
      return buildDragonWyrmBody(0x1e293b, 0xef4444, 0xc084fc, { horns: true, crystal: true });
    case '30208479': // Magician of Black Chaos
      return buildHumanoidBody(0x312e81, 0xdc2626, 0xc084fc, {
        helmet: true,
        cape: true,
        shoulderSpikes: true,
        weapon: 'staff',
      });
    case '40737112': // Dark Magician of Chaos
      return buildHumanoidBody(0x1e1b4b, 0x38bdf8, 0xe879f9, {
        helmet: true,
        cape: true,
        halo: true,
        weapon: 'staff',
      });
    case '91842653': // Toon Summoned Skull
      return buildHumanoidBody(0x475569, 0xf472b6, 0xfef08a, {
        horns: true,
        wings: true,
      });
    case '75347539': // Valkyrion the Magna Warrior
      return buildHumanoidBody(0x94a3b8, 0xd97706, 0x38bdf8, {
        bulky: true,
        helmet: true,
        shoulderSpikes: true,
        weapon: 'sword',
      });
    case '91998119': // XYZ-Dragon Cannon
      return buildDragonWyrmBody(0xe2e8f0, 0xfacc15, 0x38bdf8, { mech: true, multiHeads: 2 });
    case '84243274': { // VWXYZ-Dragon Catapult Cannon
      const g = buildDragonWyrmBody(0xe2e8f0, 0xef4444, 0xfacc15, { mech: true, multiHeads: 3, halo: true });
      const canon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 0.46, 8),
        makeHoloMat(0xf59e0b, 0xfef08a, 0.95)
      );
      canon.rotation.x = Math.PI / 2;
      canon.position.set(0, 0.52, 0.24);
      g.add(canon);
      return g;
    }

    // ── Cyberdark, Chimeratech & GX Bosses ──
    case '40418351': // Cyberdark Dragon
      return buildDragonWyrmBody(0x1e293b, 0x991b1b, 0xc084fc, { mech: true, horns: true });
    case '41230939': // Cyberdark Horn
      return buildQuadrupedBeastBody(0x334155, 0xef4444, 0xfef08a, { mech: true, horns: true });
    case '77625948': // Cyberdark Edge
      return buildDragonWyrmBody(0x334155, 0x38bdf8, 0x7dd3fc, { mech: true });
    case '03019642': // Cyberdark Keel
      return buildHumanoidBody(0x1e293b, 0x64748b, 0xef4444, { helmet: true, shoulderSpikes: true, wings: true, weapon: 'dualblade' });
    case '64599569': // Chimeratech Overdragon
      return buildDragonWyrmBody(0x0f172a, 0x22d3ee, 0xf43f5e, { multiHeads: 3, mech: true, serpentine: true });
    case '79229522': // Chimeratech Fortress Dragon
      return buildDragonWyrmBody(0x334155, 0x38bdf8, 0xfacc15, { multiHeads: 2, mech: true, halo: true });
    case '59464593': // Armed Dragon LV10
      return buildDragonWyrmBody(0xb91c1c, 0xfacc15, 0xffffff, { mech: true, horns: true, halo: true });
    case '48229808': // Horus the Black Flame Dragon LV8
      return buildDragonWyrmBody(0x0f172a, 0xf59e0b, 0xfde047, { horns: true, halo: true });
    case '72443568': // Silent Magician LV8
      return buildHumanoidBody(0xe2e8f0, 0x2563eb, 0x7dd3fc, { slender: true, helmet: true, cape: true, weapon: 'staff' });
    case '37267041': // Silent Swordsman LV7
      return buildHumanoidBody(0xe2e8f0, 0x38bdf8, 0xfef08a, { helmet: true, cape: true, weapon: 'sword' });

    // ── Destiny HERO & Evil HERO ──
    case '17132130': // Destiny HERO - Dogma
      return buildHumanoidBody(0x1e1b4b, 0xbe123c, 0xfde047, { bulky: true, cape: true, horns: true, shoulderSpikes: true });
    case '40591390': // Destiny HERO - Dreadmaster
      return buildHumanoidBody(0x312e81, 0x475569, 0x38bdf8, { cape: true, halo: true, weapon: 'dualblade' });
    case '76263644': // Destiny End Dragoon
      return buildDragonWyrmBody(0x312e81, 0xf43f5e, 0xfef08a, { horns: true, crystal: true, halo: true });
    case '86676862': // Evil HERO Malicious Fiend
      return buildHumanoidBody(0x450a0a, 0xfacc15, 0xf87171, { bulky: true, wings: true, horns: true, shoulderSpikes: true });
    case '58332301': // Evil HERO Dark Gaia
      return buildHumanoidBody(0x451a03, 0xb45309, 0xfbbf24, { bulky: true, shoulderSpikes: true, weapon: 'axe' });

    // ── Elemental HERO Neos Fusions & Classic Fusions ──
    case '55171412': // Aqua Neos
      return buildHumanoidBody(0x0284c7, 0x38bdf8, 0xe0f2fe, { slender: true, helmet: true, wings: true });
    case '81566151': // Flare Neos
      return buildHumanoidBody(0xdc2626, 0xf97316, 0xfef08a, { helmet: true, quadWings: true, weapon: 'dualblade' });
    case '28677304': // Dark Neos
      return buildHumanoidBody(0x1e1b4b, 0xa855f7, 0xf472b6, { slender: true, cape: true, helmet: true, tail: true });
    case '11502550': // Air Neos
      return buildHumanoidBody(0x16a34a, 0xef4444, 0x86efac, { slender: true, quadWings: true, helmet: true });
    case '48996569': // Grand Neos
      return buildHumanoidBody(0x92400e, 0xf59e0b, 0xfef08a, { bulky: true, helmet: true, weapon: 'axe' });
    case '85507811': // Glow Neos
      return buildHumanoidBody(0xfacc15, 0x38bdf8, 0xffffff, { helmet: true, halo: true, cape: true });
    case '17032740': // Chaos Neos
      return buildHumanoidBody(0x1e293b, 0xc084fc, 0x38bdf8, { quadWings: true, horns: true, halo: true });
    case '78512663': // Magma Neos
      return buildHumanoidBody(0xb91c1c, 0xfbbf24, 0xfde047, { bulky: true, quadWings: true, shoulderSpikes: true });
    case '31111109': // Divine Neos
      return buildHumanoidBody(0xf8fafc, 0xfacc15, 0x38bdf8, { quadWings: true, halo: true, helmet: true, weapon: 'sword' });
    case '52031567': // Mudballman
      return buildHumanoidBody(0x78350f, 0x0284c7, 0x38bdf8, { bulky: true, weapon: 'shield' });
    case '47737087': // Rampart Blaster
      return buildHumanoidBody(0xb91c1c, 0x92400e, 0xfbbf24, { bulky: true, weapon: 'cannon' });
    case '81197327': // Steam Healer
      return buildHumanoidBody(0xec4899, 0x38bdf8, 0xfef08a, { slender: true, helmet: true, halo: true });
    case '14225239': // Mariner
      return buildHumanoidBody(0x0284c7, 0x10b981, 0xfef08a, { wings: true, weapon: 'cannon' });
    case '81003500': // Necroid Shaman
      return buildHumanoidBody(0x581c87, 0xb45309, 0x4ade80, { horns: true, weapon: 'staff' });
    case '60493189': // Plasma Vice
      return buildHumanoidBody(0x2563eb, 0xd97706, 0xfef08a, { bulky: true, shoulderSpikes: true, weapon: 'dualblade' });
    case '29343734': // Electrum
      return buildHumanoidBody(0xfacc15, 0x0ea5e9, 0xffffff, { cape: true, wings: true, helmet: true, halo: true });
    case '88820235': // Shining Phoenix Enforcer
      return buildHumanoidBody(0xfacc15, 0xef4444, 0xffffff, { wings: true, helmet: true, weapon: 'sword' });
    case '41436536': // Phoenix Enforcer
      return buildHumanoidBody(0xdc2626, 0x10b981, 0xfde047, { wings: true, slender: true });
    case '10526791': // Wildedge
      return buildHumanoidBody(0xb45309, 0xf59e0b, 0xfef08a, { bulky: true, weapon: 'dualblade' });
    case '74711057': // Terra Firma
      return buildHumanoidBody(0x92400e, 0x065f46, 0x4ade80, { bulky: true, shoulderSpikes: true, weapon: 'shield' });

    // ── Neo-Spacians (all 6) ──
    case '17955766': // Aqua Dolphin
      return buildHumanoidBody(0x0284c7, 0x38bdf8, 0xe0f2fe, { slender: true, helmet: true, tail: true });
    case '89621922': // Flare Scarab
      return buildQuadrupedBeastBody(0xdc2626, 0xf97316, 0xfef08a, { shell: true, wings: true });
    case '43237273': // Dark Panther
      return buildQuadrupedBeastBody(0x1e1b4b, 0xa855f7, 0xf472b6, { horns: true });
    case '54959865': // Air Hummingbird
      return buildHumanoidBody(0x10b981, 0xfef08a, 0x86efac, { slender: true, quadWings: true });
    case '80344569': // Grand Mole
      return buildHumanoidBody(0x78350f, 0xd97706, 0xfbbf24, { bulky: true, helmet: true, weapon: 'axe' });
    case '17732278': // Glow Moss
      return buildHumanoidBody(0xfacc15, 0x22c55e, 0xffffff, { slender: true, halo: true });

    // ── Lightsworn, Monarchs, Yubel Evolutions, Arcana, Sacred Phantasm ──
    case '57774843': // Judgment Dragon
      return buildDragonWyrmBody(0xf8fafc, 0xfacc15, 0xfffbeb, { horns: true, halo: true, crystal: true });
    case '09748752': // Caius the Shadow Monarch
      return buildHumanoidBody(0x1e1b4b, 0x7c3aed, 0xe879f9, { bulky: true, cape: true, shoulderSpikes: true, weapon: 'axe' });
    case '04929256': // Mobius the Frost Monarch
      return buildHumanoidBody(0x0369a1, 0x38bdf8, 0xe0f2fe, { bulky: true, cape: true, helmet: true });
    case '51945556': // Zaborg the Thunder Monarch
      return buildHumanoidBody(0xfacc15, 0x1e293b, 0x7dd3fc, { bulky: true, cape: true, shoulderSpikes: true });
    case '73125233': // Raiza the Storm Monarch
      return buildHumanoidBody(0x047857, 0x4ade80, 0xfef08a, { wings: true, cape: true, helmet: true });
    case '26205777': // Thestalos the Firestorm Monarch
      return buildHumanoidBody(0x991b1b, 0xf97316, 0xfde047, { bulky: true, cape: true, horns: true });
    case '50933533': // Ancient Gear Gadjiltron Dragon
      return buildDragonWyrmBody(0x57534e, 0xd97706, 0xfbbf24, { mech: true, horns: true });
    case '04779091': // Yubel - Terror Incarnate
      return buildHumanoidBody(0x3b0764, 0xf43f5e, 0xe879f9, { quadWings: true, horns: true, tail: true });
    case '31764700': // Yubel - The Ultimate Nightmare
      return buildHumanoidBody(0x1e1b4b, 0xe11d48, 0xfacc15, { quadWings: true, horns: true, halo: true, tail: true });
    case '05861892': // Arcana Force EX - The Light Ruler
      return buildHumanoidBody(0xfef08a, 0x38bdf8, 0xffffff, { quadWings: true, halo: true, weapon: 'lance' });
    case '69831560': // Arcana Force EX - The Dark Ruler
      return buildHumanoidBody(0x1e1b4b, 0xc084fc, 0xf43f5e, { quadWings: true, horns: true, halo: true, weapon: 'scythe' });
    case '23846921': // Arcana Force XXI - The World
      return buildHumanoidBody(0x312e81, 0xfacc15, 0x38bdf8, { wings: true, halo: true, cape: true });
    case '43378048': // Armityle the Chaos Phantasm
      return buildHumanoidBody(0x3b0764, 0xf59e0b, 0x22d3ee, { bulky: true, quadWings: true, horns: true, halo: true });
    case '60417395': // Darkness Neosphere
      return buildHumanoidBody(0x090d16, 0x7c3aed, 0xf43f5e, { bulky: true, quadWings: true, horns: true });
    case '37057012': // Cyber Ogre 2
      return buildHumanoidBody(0x64748b, 0xef4444, 0x38bdf8, { bulky: true, shoulderSpikes: true, weapon: 'cannon' });

    // ── Remaining 5 Crystal Beasts ──
    case '95600067': // Topaz Tiger
      return buildQuadrupedBeastBody(0xf59e0b, 0xfef08a, 0xfde047, { crystal: true });
    case '69937550': // Amber Mammoth
      return buildQuadrupedBeastBody(0xb45309, 0xfbbf24, 0xfef08a, { crystal: true, horns: true });
    case '21698716': // Cobalt Eagle
      return buildHumanoidBody(0x2563eb, 0x38bdf8, 0xbae6fd, { slender: true, wings: true });
    case '68215963': // Emerald Tortoise
      return buildQuadrupedBeastBody(0x10b981, 0x34d399, 0xa7f3d0, { crystal: true, shell: true });
    case '32933942': // Amethyst Cat
      return buildQuadrupedBeastBody(0xa855f7, 0xe879f9, 0xf5d0fe, { crystal: true });

    // ── Vehicroids, Vampires, Gladiator Beasts, Reptiles, Utility Staples ──
    case '36256625': { // Super Vehicroid Jumbo Drill
      const g = buildQuadrupedBeastBody(0xfacc15, 0x2563eb, 0xe0f2fe, { mech: true, cannon: true });
      const drill = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.36, 8),
        makeHoloMat(0xcbd5e1, 0x38bdf8, 0.96)
      );
      drill.rotation.x = Math.PI / 2;
      drill.position.set(0, 0.42, 0.4);
      tagAnim(drill, { kind: 'spin', speed: 4.5 });
      g.add(drill);
      return g;
    }
    case '05368615': // Steam Gyroid
      return buildHumanoidBody(0x0284c7, 0xfacc15, 0xbae6fd, { wings: true, weapon: 'cannon' });
    case '32752319': // UFOroid Fighter
      return buildHumanoidBody(0x38bdf8, 0xef4444, 0xfef08a, { bulky: true, halo: true, weapon: 'sword' });
    case '22056710': // Vampire Genesis
      return buildHumanoidBody(0x450a0a, 0x312e81, 0xf43f5e, { bulky: true, quadWings: true, cape: true, horns: true });
    case '96561011': // Red-Eyes Darkness Dragon
      return buildDragonWyrmBody(0x090d16, 0xef4444, 0xa855f7, { horns: true, halo: true });
    case '72426662': // Demise, King of Armageddon
      return buildHumanoidBody(0x1e1b4b, 0x991b1b, 0xfacc15, { bulky: true, horns: true, shoulderSpikes: true, weapon: 'axe' });
    case '46427957': // Ruin, Queen of Oblivion
      return buildHumanoidBody(0xe0f2fe, 0x2563eb, 0xfef08a, { slender: true, wings: true, halo: true, weapon: 'sword' });
    case '12206212': // Harpie Lady Sisters
      return buildHumanoidBody(0xa855f7, 0xf472b6, 0x4ade80, { slender: true, quadWings: true });
    case '27346636': // Gladiator Beast Heraklinos
      return buildHumanoidBody(0xb91c1c, 0xf59e0b, 0xfef08a, { bulky: true, horns: true, shoulderSpikes: true, weapon: 'dualblade' });
    case '48156348': // Gladiator Beast Gyzarus
      return buildHumanoidBody(0x0369a1, 0xfbbf24, 0x38bdf8, { wings: true, helmet: true, weapon: 'lance' });
    case '08062132': // Vennominaga the Deity of Poisonous Snakes
      return buildDragonWyrmBody(0x14532d, 0xa855f7, 0xa3e635, { serpentine: true, halo: true });
    case '87997872': // Theinen the Great Sphinx
      return buildQuadrupedBeastBody(0xfacc15, 0x1e293b, 0xfef08a, { wings: true, horns: true, crystal: true });
    case '42009836': // Fossil Dyna Pachycephalo
      return buildQuadrupedBeastBody(0x78716c, 0xd6d3d1, 0xfbbf24, { shell: true, horns: true });
    case '37742478': // Honest
      return buildHumanoidBody(0xf8fafc, 0xfef08a, 0xbae6fd, { slender: true, quadWings: true, halo: true });
    case '44330098': // Gorz the Emissary of Darkness
      return buildHumanoidBody(0x1e1b4b, 0xfbbf24, 0xc084fc, { cape: true, wings: true, weapon: 'sword' });
    case '26202165': { // Sangan
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), makeHoloMat(0x92400e, 0xd97706, 0.94));
      body.position.y = 0.36;
      addEdgeHighlight(body, 0xfbbf24, 0.72);
      g.add(body);
      for (const [ex, ey] of [[-0.07, 0.36], [0.07, 0.36], [0, 0.45]]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), makeHoloMat(0xfef08a, 0xef4444, 0.98));
        eye.position.set(ex, ey, 0.19);
        g.add(eye);
      }
      return g;
    }
    case '54652250': // Man-Eater Bug
      return buildQuadrupedBeastBody(0x15803d, 0xdc2626, 0xa3e635, { shell: true, horns: true });
    case '07898693': // Hane-Hane
      return buildQuadrupedBeastBody(0xd97706, 0xfef08a, 0x86efac, { wings: true, shell: true });
    case '31305911': { // Marshmallon
      const g = new THREE.Group();
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 12), makeHoloMat(0xf8fafc, 0xfef08a, 0.96));
      puff.scale.set(1.05, 0.92, 1.05);
      puff.position.y = 0.38;
      addEdgeHighlight(puff, 0xbae6fd, 0.65);
      g.add(puff);
      return g;
    }
    case '23205979': // Spirit Reaper
      return buildHumanoidBody(0x1e1b4b, 0x64748b, 0xc084fc, { slender: true, cape: true, weapon: 'scythe' });
    case '34124316': { // Cyber Jar
      const g = new THREE.Group();
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.38, 10), makeHoloMat(0x334155, 0x22d3ee, 0.94));
      urn.position.y = 0.36;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), makeHoloMat(0xf43f5e, 0xfef08a, 0.96));
      orb.position.y = 0.64;
      tagAnim(orb, { kind: 'spin', speed: 2.8 });
      addEdgeHighlight(urn, 0x38bdf8, 0.8);
      g.add(urn, orb);
      return g;
    }
    case '71413901': // Breaker the Magical Warrior
      return buildHumanoidBody(0x1d4ed8, 0xdc2626, 0xfef08a, { helmet: true, cape: true, weapon: 'sword' });
    case 'ANIME_GX_019': // White Knight Dragon (Anime)
      return buildDragonWyrmBody(0xe2e8f0, 0x38bdf8, 0xffffff, { horns: true, halo: true });
    default:
      return null;
  }
}
