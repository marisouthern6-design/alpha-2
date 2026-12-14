import * as THREE from 'three';
import type { FieldEnvironmentId } from './solidVisionRegistry';
import { getHoloGridTexture, getSummoningCircleTexture } from './solidVisionMaterials';

export interface FieldEnvironmentSpec {
  id: FieldEnvironmentId;
  skyColor: number;
  fogColor: number;
  accentColor: number;
  secondaryColor: number;
  floorOpacity: number;
}

export const FIELD_ENVIRONMENT_SPECS: Record<FieldEnvironmentId, FieldEnvironmentSpec> = {
  skyscraper_city: {
    id: 'skyscraper_city',
    skyColor: 0x0b162c,
    fogColor: 0x0f172a,
    accentColor: 0xef4444,
    secondaryColor: 0x38bdf8,
    floorOpacity: 0.24,
  },
  hero_city_twilight: {
    id: 'hero_city_twilight',
    skyColor: 0x172554,
    fogColor: 0x1e3a8a,
    accentColor: 0xfacc15,
    secondaryColor: 0x60a5fa,
    floorOpacity: 0.26,
  },
  neo_space_cosmos: {
    id: 'neo_space_cosmos',
    skyColor: 0x09051f,
    fogColor: 0x1e1b4b,
    accentColor: 0x22d3ee,
    secondaryColor: 0xc084fc,
    floorOpacity: 0.22,
  },
  ocean_umi: {
    id: 'ocean_umi',
    skyColor: 0x042f4b,
    fogColor: 0x075985,
    accentColor: 0x22d3ee,
    secondaryColor: 0x0284c7,
    floorOpacity: 0.3,
  },
  clock_tower_gothic: {
    id: 'clock_tower_gothic',
    skyColor: 0x120b24,
    fogColor: 0x2e1065,
    accentColor: 0xf59e0b,
    secondaryColor: 0xa855f7,
    floorOpacity: 0.24,
  },
  rainbow_ruins: {
    id: 'rainbow_ruins',
    skyColor: 0x0f1c38,
    fogColor: 0x1e293b,
    accentColor: 0x22d3ee,
    secondaryColor: 0xf472b6,
    floorOpacity: 0.24,
  },
  geartown_clockwork: {
    id: 'geartown_clockwork',
    skyColor: 0x1f140a,
    fogColor: 0x451a03,
    accentColor: 0xf59e0b,
    secondaryColor: 0xd97706,
    floorOpacity: 0.25,
  },
  necrovalley_desert: {
    id: 'necrovalley_desert',
    skyColor: 0x22170a,
    fogColor: 0x451a03,
    accentColor: 0xfacc15,
    secondaryColor: 0xb45309,
    floorOpacity: 0.24,
  },
  fusion_gate_portal: {
    id: 'fusion_gate_portal',
    skyColor: 0x1c0836,
    fogColor: 0x3b0764,
    accentColor: 0xe879f9,
    secondaryColor: 0x38bdf8,
    floorOpacity: 0.24,
  },
  molten_volcano: {
    id: 'molten_volcano',
    skyColor: 0x280909,
    fogColor: 0x450a0a,
    accentColor: 0xf97316,
    secondaryColor: 0xef4444,
    floorOpacity: 0.28,
  },
  forest_canopy: {
    id: 'forest_canopy',
    skyColor: 0x052416,
    fogColor: 0x064e3b,
    accentColor: 0x4ade80,
    secondaryColor: 0x10b981,
    floorOpacity: 0.24,
  },
  venom_swamp: {
    id: 'venom_swamp',
    skyColor: 0x170d2e,
    fogColor: 0x14532d,
    accentColor: 0xa3e635,
    secondaryColor: 0x9333ea,
    floorOpacity: 0.26,
  },
  sanctuary_sky: {
    id: 'sanctuary_sky',
    skyColor: 0x0c2440,
    fogColor: 0x1d4ed8,
    accentColor: 0xfef08a,
    secondaryColor: 0xbae6fd,
    floorOpacity: 0.22,
  },
  shadow_sanctum: {
    id: 'shadow_sanctum',
    skyColor: 0x0a0414,
    fogColor: 0x1e1b4b,
    accentColor: 0xa855f7,
    secondaryColor: 0xf43f5e,
    floorOpacity: 0.26,
  },
  dark_city_noir: {
    id: 'dark_city_noir',
    skyColor: 0x090b14,
    fogColor: 0x18181b,
    accentColor: 0xf43f5e,
    secondaryColor: 0x64748b,
    floorOpacity: 0.24,
  },
  orichalcos_seal: {
    id: 'orichalcos_seal',
    skyColor: 0x032620,
    fogColor: 0x064e3b,
    accentColor: 0x2dd4bf,
    secondaryColor: 0x34d399,
    floorOpacity: 0.28,
  },
  ojama_country: {
    id: 'ojama_country',
    skyColor: 0x1b1530,
    fogColor: 0x312e81,
    accentColor: 0xfde047,
    secondaryColor: 0x4ade80,
    floorOpacity: 0.22,
  },
  toon_kingdom: {
    id: 'toon_kingdom',
    skyColor: 0x1d113a,
    fogColor: 0x4c1d95,
    accentColor: 0xf472b6,
    secondaryColor: 0xfef08a,
    floorOpacity: 0.24,
  },
  colosseum_arena: {
    id: 'colosseum_arena',
    skyColor: 0x24130a,
    fogColor: 0x7c2d12,
    accentColor: 0xfbbf24,
    secondaryColor: 0xf87171,
    floorOpacity: 0.24,
  },
  shien_mist_castle: {
    id: 'shien_mist_castle',
    skyColor: 0x1f0a14,
    fogColor: 0x4c0519,
    accentColor: 0xfb7185,
    secondaryColor: 0xcbd5e1,
    floorOpacity: 0.25,
  },
  canyon_rock: {
    id: 'canyon_rock',
    skyColor: 0x21140c,
    fogColor: 0x78350f,
    accentColor: 0xfbbf24,
    secondaryColor: 0xa8a29e,
    floorOpacity: 0.24,
  },
  light_barrier_prism: {
    id: 'light_barrier_prism',
    skyColor: 0x0e1d3b,
    fogColor: 0x1e3a8a,
    accentColor: 0xfef08a,
    secondaryColor: 0x38bdf8,
    floorOpacity: 0.22,
  },
  jurassic_wilds: {
    id: 'jurassic_wilds',
    skyColor: 0x18210a,
    fogColor: 0x365314,
    accentColor: 0xa3e635,
    secondaryColor: 0xf59e0b,
    floorOpacity: 0.24,
  },
  arcana_nexus: {
    id: 'arcana_nexus',
    skyColor: 0x0b132b,
    fogColor: 0x1e293b,
    accentColor: 0x38bdf8,
    secondaryColor: 0xc084fc,
    floorOpacity: 0.22,
  },
};

interface EnvAnimTag {
  kind: 'spinZ' | 'spinY' | 'wave' | 'float' | 'pulse';
  speed: number;
  phase?: number;
  baseY?: number;
}

function tagEnvAnim(obj: THREE.Object3D, anim: EnvAnimTag): THREE.Object3D {
  obj.userData.envAnim = anim;
  return obj;
}

function addMat(color: number, emissive: number, opacity = 0.72, wireframe = false): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.42,
    roughness: 0.45,
    metalness: 0.38,
    transparent: true,
    opacity,
    wireframe,
    depthWrite: false,
  });
}

function addBackdropPerimeter(
  group: THREE.Group,
  spec: FieldEnvironmentSpec,
  count: number,
  buildPillar: (idx: number, side: number) => THREE.Object3D
): void {
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const rank = Math.floor(i / 2);
    const obj = buildPillar(rank, side);
    // Keep props strictly framing the left/right edges & deep rear horizon so center cards stay crisp
    const x = side * (4.1 + (rank % 3) * 1.15);
    const z = -2.2 - rank * 1.15;
    obj.position.set(x, obj.position.y, z);
    group.add(obj);
  }
  // Ambient floor grid plane
  const gridTex = getHoloGridTexture();
  const floorMatOpts: THREE.MeshBasicMaterialParameters = {
    color: spec.secondaryColor,
    transparent: true,
    opacity: spec.floorOpacity,
    depthWrite: false,
  };
  if (gridTex) floorMatOpts.map = gridTex;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshBasicMaterial(floorMatOpts));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.02, -1.6);
  floor.userData.baseOpacity = spec.floorOpacity;
  group.add(floor);
}

export function buildFieldEnvironmentGroup(envId: FieldEnvironmentId): {
  group: THREE.Group;
  spec: FieldEnvironmentSpec;
} {
  const spec = FIELD_ENVIRONMENT_SPECS[envId] ?? FIELD_ENVIRONMENT_SPECS.arcana_nexus;
  const group = new THREE.Group();
  group.name = `field_env_${envId}`;

  switch (envId) {
    case 'skyscraper_city': {
      addBackdropPerimeter(group, spec, 10, (rank, side) => {
        const h = 2.8 + ((rank * 17) % 5) * 0.72;
        const w = 0.85 + (rank % 2) * 0.22;
        const bldg = new THREE.Group();
        const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), addMat(spec.skyColor, spec.secondaryColor, 0.74));
        tower.position.y = h / 2 - 0.1;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.75, 4), addMat(spec.accentColor, spec.accentColor, 0.88));
        cap.position.y = h + 0.26;
        const wire = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, h * 0.98, w * 1.02), addMat(spec.secondaryColor, spec.secondaryColor, 0.34, true));
        wire.position.y = h / 2 - 0.1;
        bldg.add(tower, cap, wire);
        bldg.rotation.y = side * 0.12;
        return bldg;
      });
      break;
    }

    case 'hero_city_twilight': {
      addBackdropPerimeter(group, spec, 10, (rank, side) => {
        const h = 2.5 + (rank % 4) * 0.65;
        const w = 0.92;
        const bldg = new THREE.Group();
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.45, w * 0.6, h, 6), addMat(spec.skyColor, spec.secondaryColor, 0.74));
        tower.position.y = h / 2 - 0.1;
        const beacon = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 12), addMat(spec.accentColor, spec.accentColor, 0.88));
        beacon.rotation.x = Math.PI / 2;
        beacon.position.y = h;
        bldg.add(tower, beacon);
        bldg.rotation.y = side * 0.2;
        return bldg;
      });
      const heroArc = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.08, 6, 36, Math.PI), addMat(spec.accentColor, spec.secondaryColor, 0.68));
      heroArc.position.set(0, 0.4, -6.0);
      group.add(heroArc);
      break;
    }

    case 'dark_city_noir': {
      addBackdropPerimeter(group, spec, 10, (rank, side) => {
        const h = 2.9 + (rank % 4) * 0.7;
        const bldg = new THREE.Group();
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.88, h, 0.88), addMat(0x090b14, 0x334155, 0.8));
        tower.position.y = h / 2 - 0.1;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.95, 4), addMat(spec.accentColor, spec.accentColor, 0.78));
        roof.rotation.y = Math.PI / 4;
        roof.position.y = h + 0.35;
        bldg.add(tower, roof);
        bldg.rotation.z = side * 0.04;
        return bldg;
      });
      break;
    }

    case 'ocean_umi': {
      addBackdropPerimeter(group, spec, 8, (rank, side) => {
        const coral = new THREE.Mesh(
          new THREE.ConeGeometry(0.48 + (rank % 2) * 0.22, 2.2 + rank * 0.35, 6),
          addMat(spec.secondaryColor, spec.accentColor, 0.62)
        );
        coral.position.y = 1.0;
        coral.rotation.z = side * 0.12;
        return coral;
      });
      for (let w = 0; w < 3; w++) {
        const wave = new THREE.Mesh(new THREE.TorusGeometry(3.4 + w * 1.5, 0.05, 8, 42), addMat(spec.accentColor, spec.secondaryColor, 0.42));
        wave.rotation.x = Math.PI / 2;
        wave.position.set(0, 0.08 + w * 0.04, -2.5);
        tagEnvAnim(wave, { kind: 'wave', speed: 1.5, phase: w * 1.4, baseY: 0.08 + w * 0.04 });
        group.add(wave);
      }
      break;
    }

    case 'venom_swamp': {
      addBackdropPerimeter(group, spec, 8, (rank, side) => {
        const stalk = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.44, 2.5 + rank * 0.3, 6), addMat(0x14532d, spec.secondaryColor, 0.7));
        trunk.position.y = 1.2;
        trunk.rotation.z = side * 0.18;
        const pod = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), addMat(spec.accentColor, spec.secondaryColor, 0.8));
        pod.position.set(side * 0.2, 2.5 + rank * 0.25, 0);
        tagEnvAnim(pod, { kind: 'float', speed: 1.4, phase: rank, baseY: pod.position.y });
        stalk.add(trunk, pod);
        return stalk;
      });
      break;
    }

    case 'clock_tower_gothic': {
      addBackdropPerimeter(group, spec, 6, (rank) => {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.8 + rank * 0.4, 5), addMat(0x1e1b4b, spec.secondaryColor, 0.72));
        spire.position.y = 1.8;
        return spire;
      });
      const clockGroup = new THREE.Group();
      clockGroup.position.set(0, 2.6, -5.8);
      const face = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.11, 8, 36), addMat(spec.accentColor, spec.accentColor, 0.78));
      const innerRing = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.5, 24), addMat(0x31105c, spec.secondaryColor, 0.45));
      const handLong = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 0.06), addMat(0xfef08a, spec.accentColor, 0.9));
      handLong.position.y = 0.45;
      tagEnvAnim(handLong, { kind: 'spinZ', speed: 0.35 });
      clockGroup.add(face, innerRing, handLong);
      group.add(clockGroup);
      break;
    }

    case 'geartown_clockwork': {
      addBackdropPerimeter(group, spec, 6, (rank, side) => {
        const g = new THREE.Group();
        const cog = new THREE.Mesh(new THREE.TorusGeometry(1.0 + (rank % 2) * 0.35, 0.22, 6, 10), addMat(spec.accentColor, spec.secondaryColor, 0.74));
        cog.position.y = 1.6 + rank * 0.55;
        cog.rotation.y = side * 0.45;
        tagEnvAnim(cog, { kind: 'spinZ', speed: side * (0.45 + rank * 0.12) });
        g.add(cog);
        return g;
      });
      break;
    }

    case 'rainbow_ruins': {
      const crystalColors = [0xef4444, 0xf97316, 0xfacc15, 0x4ade80, 0x38bdf8, 0x6366f1, 0xe879f9];
      addBackdropPerimeter(group, spec, 7, (rank) => {
        const col = crystalColors[rank % crystalColors.length];
        const monolith = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), addMat(col, col, 0.8));
        monolith.scale.set(0.75, 2.8, 0.75);
        monolith.position.y = 1.65 + (rank % 3) * 0.35;
        tagEnvAnim(monolith, { kind: 'float', speed: 1.3 + rank * 0.2, phase: rank, baseY: monolith.position.y });
        return monolith;
      });
      const rainbowArc = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.12, 8, 36, Math.PI), addMat(0x22d3ee, 0xf472b6, 0.72));
      rainbowArc.position.set(0, 0.2, -6.2);
      group.add(rainbowArc);
      break;
    }

    case 'light_barrier_prism': {
      addBackdropPerimeter(group, spec, 8, (rank) => {
        const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.48, 3.1 + (rank % 3) * 0.4, 3), addMat(spec.accentColor, spec.secondaryColor, 0.76));
        prism.position.y = 1.5;
        tagEnvAnim(prism, { kind: 'spinY', speed: 0.4 + rank * 0.1 });
        return prism;
      });
      const lattice = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), addMat(spec.secondaryColor, spec.accentColor, 0.35, true));
      lattice.position.set(0, 2.5, -6.1);
      tagEnvAnim(lattice, { kind: 'spinY', speed: 0.55 });
      group.add(lattice);
      break;
    }

    case 'necrovalley_desert': {
      addBackdropPerimeter(group, spec, 8, (rank) => {
        const pyr = new THREE.Mesh(new THREE.ConeGeometry(1.1 + (rank % 2) * 0.35, 2.5 + rank * 0.35, 4), addMat(spec.secondaryColor, spec.accentColor, 0.72));
        pyr.rotation.y = Math.PI / 4;
        pyr.position.y = 1.25;
        return pyr;
      });
      const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.55, 3.6, 4), addMat(spec.accentColor, 0xb45309, 0.74));
      obelisk.rotation.y = Math.PI / 4;
      obelisk.position.set(0, 1.8, -6.2);
      group.add(obelisk);
      break;
    }

    case 'canyon_rock': {
      addBackdropPerimeter(group, spec, 8, (rank, side) => {
        const mesa = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.15, 2.4 + (rank % 3) * 0.55, 6), addMat(0x78350f, spec.accentColor, 0.76));
        mesa.position.y = 1.2;
        mesa.rotation.y = side * 0.35;
        return mesa;
      });
      break;
    }

    case 'molten_volcano': {
      addBackdropPerimeter(group, spec, 8, (rank) => {
        const peak = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.7 + (rank % 3) * 0.6, 6), addMat(0x27100c, spec.accentColor, 0.76));
        peak.position.y = 1.2;
        return peak;
      });
      for (let e = 0; e < 6; e++) {
        const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), addMat(0xfde047, 0xf97316, 0.86));
        ember.position.set((e - 2.5) * 1.4, 1.2 + (e % 3) * 0.6, -4.5);
        tagEnvAnim(ember, { kind: 'float', speed: 1.9, phase: e, baseY: ember.position.y });
        group.add(ember);
      }
      break;
    }

    case 'fusion_gate_portal': {
      addBackdropPerimeter(group, spec, 6, (rank) => {
        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 3.0 + (rank % 2) * 0.5, 6), addMat(0x3b0764, spec.accentColor, 0.72));
        pylon.position.y = 1.45;
        return pylon;
      });
      for (let r = 0; r < 2; r++) {
        const vortex = new THREE.Mesh(new THREE.TorusGeometry(2.3 - r * 0.65, 0.14, 8, 40), addMat(r === 0 ? spec.accentColor : spec.secondaryColor, spec.accentColor, 0.76));
        vortex.position.set(0, 2.5, -6.2 + r * 0.18);
        tagEnvAnim(vortex, { kind: 'spinZ', speed: r === 0 ? 0.75 : -1.1 });
        group.add(vortex);
      }
      break;
    }

    case 'neo_space_cosmos': {
      addBackdropPerimeter(group, spec, 8, (rank) => {
        const planet = new THREE.Group();
        const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + (rank % 2) * 0.16, 1), addMat(spec.secondaryColor, spec.accentColor, 0.74));
        sphere.position.y = 1.7 + (rank % 3) * 0.6;
        const satRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.04, 6, 20), addMat(spec.accentColor, 0xffffff, 0.65));
        satRing.rotation.x = Math.PI / 2.6;
        satRing.position.y = sphere.position.y;
        tagEnvAnim(planet, { kind: 'float', speed: 1.2 + rank * 0.15, phase: rank, baseY: 0 });
        planet.add(sphere, satRing);
        return planet;
      });
      const cosmosRing = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.08, 6, 36), addMat(0x22d3ee, 0xc084fc, 0.68));
      cosmosRing.rotation.x = Math.PI / 3;
      cosmosRing.position.set(0, 2.6, -6.2);
      tagEnvAnim(cosmosRing, { kind: 'spinZ', speed: 0.45 });
      group.add(cosmosRing);
      break;
    }

    case 'arcana_nexus': {
      addBackdropPerimeter(group, spec, 6, (rank) => {
        const cardMonolith = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.6 + (rank % 2) * 0.5, 0.14), addMat(spec.skyColor, spec.accentColor, 0.74));
        cardMonolith.position.y = 1.5;
        tagEnvAnim(cardMonolith, { kind: 'float', speed: 1.4, phase: rank, baseY: 1.5 });
        return cardMonolith;
      });
      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.1, 0.12, 48, 8), addMat(spec.accentColor, spec.secondaryColor, 0.7));
      knot.position.set(0, 2.4, -6.1);
      tagEnvAnim(knot, { kind: 'spinZ', speed: 0.5 });
      group.add(knot);
      break;
    }

    case 'orichalcos_seal': {
      addBackdropPerimeter(group, spec, 6, (rank) => {
        const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 3.0 + rank * 0.25, 6), addMat(0x064e3b, spec.accentColor, 0.72));
        obelisk.position.y = 1.4;
        return obelisk;
      });
      const sealTex = getSummoningCircleTexture('#2dd4bf');
      const sealMatOpts: THREE.MeshBasicMaterialParameters = {
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      };
      if (sealTex) sealMatOpts.map = sealTex;
      const seal = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), new THREE.MeshBasicMaterial(sealMatOpts));
      seal.rotation.x = -Math.PI / 2;
      seal.position.set(0, 0.02, -1.6);
      tagEnvAnim(seal, { kind: 'spinZ', speed: 0.28 });
      group.add(seal);
      break;
    }

    case 'forest_canopy': {
      addBackdropPerimeter(group, spec, 8, (rank) => {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.0, 6), addMat(0x78350f, 0x064e3b, 0.76));
        trunk.position.y = 1.0;
        const crown = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.8 + (rank % 2) * 0.4, 7), addMat(0x065f46, spec.accentColor, 0.74));
        crown.position.y = 2.4;
        tree.add(trunk, crown);
        return tree;
      });
      break;
    }

    case 'sanctuary_sky': {
      addBackdropPerimeter(group, spec, 8, (rank) => {
        const col = new THREE.Group();
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 3.1 + (rank % 2) * 0.4, 12), addMat(0xe0f2fe, spec.accentColor, 0.76));
        pillar.position.y = 1.5;
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 18), addMat(spec.accentColor, 0xffffff, 0.85));
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 3.2;
        col.add(pillar, halo);
        return col;
      });
      const skyRing = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.1, 8, 36), addMat(0xfef08a, 0xbae6fd, 0.72));
      skyRing.position.set(0, 2.7, -6.1);
      tagEnvAnim(skyRing, { kind: 'spinZ', speed: 0.4 });
      group.add(skyRing);
      break;
    }

    case 'shadow_sanctum': {
      addBackdropPerimeter(group, spec, 8, (rank, side) => {
        const brazier = new THREE.Group();
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 2.4, 5), addMat(0x1e1b4b, spec.accentColor, 0.76));
        pillar.position.y = 1.2;
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.8, 5), addMat(spec.secondaryColor, spec.accentColor, 0.85));
        flame.position.y = 2.75;
        tagEnvAnim(flame, { kind: 'float', speed: 2.1, phase: rank + side, baseY: 2.75 });
        brazier.add(pillar, flame);
        return brazier;
      });
      break;
    }

    case 'ojama_country': {
      addBackdropPerimeter(group, spec, 8, (rank, side) => {
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.36, 2.2 + (rank % 3) * 0.45, 8),
          addMat(rank % 3 === 0 ? 0xfacc15 : rank % 3 === 1 ? 0x4ade80 : 0x64748b, spec.accentColor, 0.75)
        );
        pillar.position.y = 1.1;
        pillar.rotation.z = side * 0.22;
        return pillar;
      });
      break;
    }

    case 'toon_kingdom': {
      addBackdropPerimeter(group, spec, 8, (rank, side) => {
        const turret = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 2.5 + (rank % 2) * 0.5, 8), addMat(0x4c1d95, spec.accentColor, 0.76));
        body.position.y = 1.25;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 8), addMat(spec.accentColor, spec.secondaryColor, 0.86));
        cap.position.y = 2.8;
        turret.add(body, cap);
        turret.rotation.z = side * 0.14;
        return turret;
      });
      break;
    }

    case 'colosseum_arena': {
      addBackdropPerimeter(group, spec, 10, (rank) => {
        const arch = new THREE.Group();
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.7, 0.62), addMat(0x7c2d12, spec.accentColor, 0.76));
        col.position.y = 1.35;
        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), addMat(spec.secondaryColor, spec.accentColor, 0.88));
        flame.position.y = 2.95;
        tagEnvAnim(flame, { kind: 'float', speed: 2.0, phase: rank, baseY: 2.95 });
        arch.add(col, flame);
        return arch;
      });
      break;
    }

    case 'shien_mist_castle': {
      addBackdropPerimeter(group, spec, 8, (rank) => {
        const pagoda = new THREE.Group();
        for (let tier = 0; tier < 3; tier++) {
          const roof = new THREE.Mesh(
            new THREE.ConeGeometry(0.85 - tier * 0.18, 0.55, 4),
            addMat(0x4c0519, spec.accentColor, 0.78)
          );
          roof.rotation.y = Math.PI / 4;
          roof.position.y = 1.0 + tier * 0.8 + (rank % 2) * 0.25;
          pagoda.add(roof);
        }
        return pagoda;
      });
      break;
    }

    case 'jurassic_wilds': {
      addBackdropPerimeter(group, spec, 8, (rank, side) => {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(1.1 + (rank % 2) * 0.2, 0.14, 6, 12, Math.PI * 0.75), addMat(0x78350f, spec.accentColor, 0.76));
        rib.position.y = 0.8;
        rib.rotation.z = side * 0.35;
        return rib;
      });
      break;
    }
  }

  // Record base opacity on every child material so 1.5s crossfade scales smoothly
  group.traverse((child) => {
    const anyChild = child as unknown as { material?: THREE.Material | THREE.Material[] };
    if (!anyChild.material) return;
    const mats = Array.isArray(anyChild.material) ? anyChild.material : [anyChild.material];
    for (const m of mats) {
      m.userData.baseOpacity = m.opacity;
    }
  });

  return { group, spec };
}

export function updateFieldEnvironmentAnimation(
  group: THREE.Object3D,
  elapsedSec: number,
  fadeOpacity: number,
  reducedEffects: boolean
): void {
  const amp = reducedEffects ? 0.25 : 1;
  group.traverse((child) => {
    const anim = child.userData?.envAnim as EnvAnimTag | undefined;
    if (anim) {
      if (anim.kind === 'spinZ') {
        child.rotation.z = elapsedSec * anim.speed * amp;
      } else if (anim.kind === 'spinY') {
        child.rotation.y = elapsedSec * anim.speed * amp;
      } else if (anim.kind === 'wave') {
        child.position.y = (anim.baseY ?? 0.08) + Math.sin(elapsedSec * anim.speed + (anim.phase ?? 0)) * 0.08 * amp;
        const s = 1 + Math.sin(elapsedSec * anim.speed + (anim.phase ?? 0)) * 0.04 * amp;
        child.scale.set(s, s, 1);
      } else if (anim.kind === 'float') {
        child.position.y = (anim.baseY ?? 1.5) + Math.sin(elapsedSec * anim.speed + (anim.phase ?? 0)) * 0.22 * amp;
      }
    }

    const anyChild = child as unknown as { material?: THREE.Material | THREE.Material[] };
    if (anyChild.material) {
      const mats = Array.isArray(anyChild.material) ? anyChild.material : [anyChild.material];
      for (const m of mats) {
        const base = typeof m.userData.baseOpacity === 'number' ? m.userData.baseOpacity : 0.72;
        m.opacity = base * fadeOpacity;
      }
    }
  });
}
