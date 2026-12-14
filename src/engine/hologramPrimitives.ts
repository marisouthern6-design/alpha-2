import * as THREE from 'three';
import type { HologramStyleId } from '../types/game';
import { createSolidVisionHoloMaterial } from './solidVisionMaterials';

export type HologramAttributeKey =
  | 'LIGHT'
  | 'DARK'
  | 'FIRE'
  | 'WATER'
  | 'WIND'
  | 'EARTH'
  | 'DIVINE';

export interface HologramPaletteSpec {
  primary: number;
  secondary: number;
  glow: number;
  rimHex: string;
  particleCss: string;
}

export const ATTRIBUTE_HOLO_PALETTE: Record<HologramAttributeKey, HologramPaletteSpec> = {
  LIGHT: {
    primary: 0xfef08a,
    secondary: 0x7dd3fc,
    glow: 0xfde047,
    rimHex: '#fef08a',
    particleCss: '#fde047',
  },
  DARK: {
    primary: 0xc084fc,
    secondary: 0x312e81,
    glow: 0xa855f7,
    rimHex: '#c084fc',
    particleCss: '#a855f7',
  },
  FIRE: {
    primary: 0xfb923c,
    secondary: 0xef4444,
    glow: 0xf97316,
    rimHex: '#fb923c',
    particleCss: '#ef4444',
  },
  WATER: {
    primary: 0x38bdf8,
    secondary: 0x0284c7,
    glow: 0x22d3ee,
    rimHex: '#38bdf8',
    particleCss: '#22d3ee',
  },
  WIND: {
    primary: 0x4ade80,
    secondary: 0x10b981,
    glow: 0x34d399,
    rimHex: '#4ade80',
    particleCss: '#34d399',
  },
  EARTH: {
    primary: 0xfbbf24,
    secondary: 0xb45309,
    glow: 0xd97706,
    rimHex: '#fbbf24',
    particleCss: '#d97706',
  },
  DIVINE: {
    primary: 0xfacc15,
    secondary: 0xfffbeb,
    glow: 0xfde047,
    rimHex: '#facc15',
    particleCss: '#fef08a',
  },
};

export const STYLE_TINT_HEX: Record<HologramStyleId, number> = {
  solid_vision_cyan: 0x38bdf8,
  obelisk_gold: 0xfacc15,
  crimson_flare: 0xfb7185,
  cyber_neon: 0x22d3ee,
  millennium_prism: 0xfbbf24,
  shadow_obsidian: 0xc084fc,
};

export interface AnimatedPartMeta {
  kind: 'wingL' | 'wingR' | 'spin' | 'bob' | 'orbit' | 'tail' | 'ring' | 'sway' | 'hover';
  speed?: number;
  amp?: number;
  baseY?: number;
  baseRotZ?: number;
  baseZ?: number;
}

export function makeHoloMat(
  color: number,
  emissive: number,
  opacity = 0.92,
  wireframe = false,
  shaderEnabled = true,
  roughness = 0.34,
  metalness = 0.46
): THREE.MeshStandardMaterial {
  return createSolidVisionHoloMaterial({
    color,
    emissive,
    rimColor: emissive,
    opacity,
    wireframe,
    shaderEnabled,
    roughness,
    metalness,
  }).material;
}

export function addEdgeHighlight(mesh: THREE.Mesh, edgeColor: number, opacity = 0.62): void {
  const edges = new THREE.EdgesGeometry(mesh.geometry, 28);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity })
  );
  mesh.add(line);
}

export function tagAnim(obj: THREE.Object3D, meta: AnimatedPartMeta): THREE.Object3D {
  obj.userData.anim = meta;
  return obj;
}

export type HumanoidWeaponKind =
  | 'sword'
  | 'staff'
  | 'cannon'
  | 'dualblade'
  | 'shield'
  | 'lance'
  | 'axe'
  | 'scythe'
  | 'glaive';

export function buildHumanoidBody(
  bodyCol: number,
  trimCol: number,
  edgeCol: number,
  opts?: {
    bulky?: boolean;
    slender?: boolean;
    cape?: boolean;
    wings?: boolean;
    quadWings?: boolean;
    horns?: boolean;
    helmet?: boolean;
    halo?: boolean;
    shoulderSpikes?: boolean;
    tail?: boolean;
    weapon?: HumanoidWeaponKind;
  }
): THREE.Group {
  const g = new THREE.Group();
  const s = opts?.bulky ? 1.24 : opts?.slender ? 0.85 : 1;
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * s, 0.13 * s, 0.36, 7),
    makeHoloMat(bodyCol, trimCol, 0.94)
  );
  torso.position.y = 0.46;
  addEdgeHighlight(torso, edgeCol, 0.65);
  g.add(torso);

  // Chest core prism
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.055 * s, 0),
    makeHoloMat(edgeCol, 0xffffff, 0.96, false, false, 0.2, 0.8)
  );
  core.position.set(0, 0.5, 0.14 * s);
  g.add(core);

  const head = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 1),
    makeHoloMat(trimCol, edgeCol, 0.96)
  );
  head.position.y = 0.75;
  addEdgeHighlight(head, edgeCol, 0.75);
  g.add(head);

  if (opts?.helmet) {
    const crest = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.22, 4),
      makeHoloMat(edgeCol, 0xfef08a, 0.95)
    );
    crest.position.set(0, 0.89, 0.02);
    g.add(crest);
  }

  if (opts?.horns) {
    for (const dir of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.035, 0.22, 5),
        makeHoloMat(edgeCol, trimCol, 0.95)
      );
      horn.position.set(dir * 0.09, 0.86, 0.02);
      horn.rotation.z = -dir * 0.45;
      g.add(horn);
    }
  }

  if (opts?.halo) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.018, 6, 20),
      makeHoloMat(edgeCol, 0xffffff, 0.92, false, false, 0.15, 0.85)
    );
    halo.position.set(0, 0.78, -0.14);
    tagAnim(halo, { kind: 'spin', speed: 1.6 });
    g.add(halo);
  }

  for (const dir of [-1, 1]) {
    const sh = new THREE.Mesh(
      new THREE.BoxGeometry(0.14 * s, 0.11, 0.14 * s),
      makeHoloMat(trimCol, bodyCol, 0.94)
    );
    sh.position.set(dir * 0.22 * s, 0.59, 0);
    addEdgeHighlight(sh, edgeCol, 0.55);
    g.add(sh);

    if (opts?.shoulderSpikes) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.045, 0.18, 4),
        makeHoloMat(edgeCol, trimCol, 0.95)
      );
      spike.position.set(dir * 0.28 * s, 0.7, 0);
      spike.rotation.z = -dir * 0.55;
      g.add(spike);
    }

    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055 * s, 0.045 * s, 0.28, 6),
      makeHoloMat(bodyCol, trimCol, 0.92)
    );
    leg.position.set(dir * 0.09 * s, 0.19, 0);
    g.add(leg);
  }

  if (opts?.wings || opts?.quadWings) {
    const pairs = opts.quadWings ? [0, 1] : [0];
    for (const pIdx of pairs) {
      for (const dir of [-1, 1]) {
        const wing = new THREE.Mesh(
          new THREE.ConeGeometry(0.18 - pIdx * 0.04, 0.56 - pIdx * 0.1, 4),
          makeHoloMat(edgeCol, trimCol, 0.78)
        );
        wing.scale.set(0.35, 1, 1.35);
        wing.position.set(dir * (0.28 + pIdx * 0.05), 0.58 - pIdx * 0.16, -0.14 - pIdx * 0.04);
        wing.rotation.z = -dir * (0.95 + pIdx * 0.28);
        tagAnim(wing, {
          kind: dir < 0 ? 'wingL' : 'wingR',
          speed: 3.4 - pIdx * 0.4,
          amp: 0.22,
          baseRotZ: -dir * (0.95 + pIdx * 0.28),
        });
        addEdgeHighlight(wing, edgeCol, 0.8);
        g.add(wing);
      }
    }
  }

  if (opts?.cape) {
    const cape = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.58, 4, 1, true),
      makeHoloMat(trimCol, bodyCol, 0.72)
    );
    cape.position.set(0, 0.42, -0.16);
    cape.rotation.x = 0.25;
    g.add(cape);
  }

  if (opts?.tail) {
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.36, 5),
      makeHoloMat(trimCol, edgeCol, 0.9)
    );
    tail.rotation.x = -1.2;
    tail.position.set(0, 0.24, -0.2);
    tagAnim(tail, { kind: 'tail', speed: 2.6, amp: 0.18 });
    g.add(tail);
  }

  if (opts?.weapon === 'sword') {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.55, 0.08),
      makeHoloMat(edgeCol, 0xffffff, 0.96, false, true, 0.18, 0.75)
    );
    blade.position.set(0.32 * s, 0.68, 0.16);
    blade.rotation.x = 0.65;
    addEdgeHighlight(blade, 0xffffff, 0.85);
    g.add(blade);
  } else if (opts?.weapon === 'axe') {
    const haft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.62, 6),
      makeHoloMat(trimCol, bodyCol, 0.94)
    );
    haft.position.set(0.3 * s, 0.54, 0.16);
    haft.rotation.x = 0.55;
    const headAxe = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      makeHoloMat(edgeCol, 0xfef08a, 0.95)
    );
    headAxe.scale.set(0.5, 1.1, 1.3);
    headAxe.position.set(0.3 * s, 0.74, 0.28);
    addEdgeHighlight(headAxe, 0xffffff, 0.8);
    g.add(haft, headAxe);
  } else if (opts?.weapon === 'scythe') {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.86, 6),
      makeHoloMat(trimCol, edgeCol, 0.94)
    );
    pole.position.set(0.28 * s, 0.52, 0.1);
    pole.rotation.z = -0.18;
    const crescent = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.42, 4),
      makeHoloMat(edgeCol, 0xffffff, 0.96)
    );
    crescent.rotation.z = 1.35;
    crescent.position.set(0.16 * s, 0.9, 0.14);
    addEdgeHighlight(crescent, 0xffffff, 0.85);
    g.add(pole, crescent);
  } else if (opts?.weapon === 'glaive') {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.92, 6),
      makeHoloMat(trimCol, edgeCol, 0.94)
    );
    pole.position.set(0.3 * s, 0.52, 0.12);
    for (const dy of [-0.42, 0.44]) {
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.24, 4),
        makeHoloMat(edgeCol, 0xffffff, 0.96)
      );
      tip.position.set(0.3 * s, 0.52 + dy, 0.12);
      if (dy < 0) tip.rotation.x = Math.PI;
      g.add(tip);
    }
    g.add(pole);
  } else if (opts?.weapon === 'lance') {
    const spear = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.78, 6),
      makeHoloMat(edgeCol, 0xfef08a, 0.96)
    );
    spear.position.set(0.3 * s, 0.62, 0.22);
    spear.rotation.x = 0.9;
    g.add(spear);
  } else if (opts?.weapon === 'shield') {
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.2, 0.05, 6),
      makeHoloMat(trimCol, edgeCol, 0.94)
    );
    shield.rotation.x = Math.PI / 2;
    shield.position.set(-0.26 * s, 0.52, 0.18);
    addEdgeHighlight(shield, 0xffffff, 0.8);
    g.add(shield);
  } else if (opts?.weapon === 'staff') {
    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.86, 6),
      makeHoloMat(trimCol, edgeCol, 0.94)
    );
    staff.position.set(0.28, 0.48, 0.08);
    staff.rotation.z = -0.14;
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      makeHoloMat(edgeCol, 0xffffff, 0.95)
    );
    orb.position.set(0.34, 0.9, 0.08);
    tagAnim(orb, { kind: 'spin', speed: 2.5 });
    g.add(staff, orb);
  } else if (opts?.weapon === 'cannon') {
    const cannon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.42, 8),
      makeHoloMat(0xf59e0b, trimCol, 0.94)
    );
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(0.26 * s, 0.52, 0.22);
    addEdgeHighlight(cannon, 0xfef08a, 0.7);
    g.add(cannon);
  } else if (opts?.weapon === 'dualblade') {
    for (const dir of [-1, 1]) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.44, 0.07),
        makeHoloMat(edgeCol, 0xfacc15, 0.95)
      );
      blade.position.set(dir * 0.28 * s, 0.62, 0.14);
      blade.rotation.z = -dir * 0.4;
      blade.rotation.x = 0.55;
      addEdgeHighlight(blade, 0xfef08a, 0.8);
      g.add(blade);
    }
  }
  return g;
}

export function buildDragonWyrmBody(
  bodyCol: number,
  trimCol: number,
  edgeCol: number,
  opts?: { multiHeads?: number; mech?: boolean; crystal?: boolean; horns?: boolean; serpentine?: boolean; halo?: boolean }
): THREE.Group {
  const g = new THREE.Group();
  if (opts?.serpentine) {
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13 - i * 0.012, 0.15 - i * 0.012, 0.19, 7),
        makeHoloMat(bodyCol, trimCol, 0.94)
      );
      seg.position.set(Math.sin(i * 0.95) * 0.12, 0.16 + i * 0.13, Math.cos(i * 0.95) * 0.09);
      seg.rotation.z = Math.cos(i * 0.95) * 0.25;
      addEdgeHighlight(seg, edgeCol, 0.72);
      g.add(seg);
    }
  } else {
    const torso = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.52, opts?.mech ? 6 : 8),
      makeHoloMat(bodyCol, trimCol, 0.92)
    );
    torso.position.y = 0.42;
    torso.rotation.x = 0.28;
    addEdgeHighlight(torso, edgeCol, 0.7);
    g.add(torso);
  }

  const heads = opts?.multiHeads ?? 1;
  for (let h = 0; h < heads; h++) {
    const offset = heads === 1 ? 0 : heads === 2 ? (h === 0 ? -0.14 : 0.14) : (h - 1) * 0.2;
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.085, 0.34, 6),
      makeHoloMat(bodyCol, trimCol, 0.94)
    );
    neck.position.set(offset, 0.68, 0.14);
    neck.rotation.x = -0.35;
    neck.rotation.z = -offset * 0.6;
    const head = new THREE.Mesh(
      opts?.mech ? new THREE.BoxGeometry(0.14, 0.11, 0.24) : new THREE.ConeGeometry(0.095, 0.25, 5),
      makeHoloMat(trimCol, edgeCol, 0.96)
    );
    head.rotation.x = Math.PI / 2;
    head.position.set(offset * 1.15, 0.84, 0.24);
    addEdgeHighlight(head, edgeCol, 0.8);
    g.add(neck, head);

    if (opts?.horns) {
      for (const dir of [-1, 1]) {
        const horn = new THREE.Mesh(
          new THREE.ConeGeometry(0.025, 0.16, 4),
          makeHoloMat(edgeCol, 0xffffff, 0.95)
        );
        horn.position.set(offset * 1.15 + dir * 0.06, 0.92, 0.18);
        horn.rotation.z = -dir * 0.4;
        g.add(horn);
      }
    }
  }

  for (const dir of [-1, 1]) {
    const wing = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.64, opts?.crystal ? 4 : 3),
      makeHoloMat(edgeCol, trimCol, opts?.crystal ? 0.78 : 0.85)
    );
    wing.scale.set(0.28, 1, 1.5);
    wing.position.set(dir * 0.32, 0.6, -0.06);
    wing.rotation.z = -dir * 1.05;
    tagAnim(wing, {
      kind: dir < 0 ? 'wingL' : 'wingR',
      speed: 3.1,
      amp: 0.24,
      baseRotZ: -dir * 1.05,
    });
    addEdgeHighlight(wing, edgeCol, 0.8);
    g.add(wing);
  }

  if (opts?.halo) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.022, 6, 22),
      makeHoloMat(edgeCol, 0xffffff, 0.9, false, false)
    );
    halo.position.set(0, 0.72, -0.14);
    tagAnim(halo, { kind: 'spin', speed: 1.5 });
    g.add(halo);
  }

  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.44, 5),
    makeHoloMat(trimCol, bodyCol, 0.9)
  );
  tail.rotation.x = -1.25;
  tail.position.set(0, 0.26, -0.26);
  tagAnim(tail, { kind: 'tail', speed: 2.8, amp: 0.16 });
  g.add(tail);

  if (opts?.crystal) {
    for (let i = 0; i < 4; i++) {
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.06, 0),
        makeHoloMat(i % 2 === 0 ? 0xf472b6 : 0x22d3ee, 0xffffff, 0.95)
      );
      const ang = (i / 4) * Math.PI * 2;
      gem.position.set(Math.cos(ang) * 0.36, 0.54 + (i % 2) * 0.12, Math.sin(ang) * 0.36);
      tagAnim(gem, { kind: 'orbit', speed: 2.2 });
      g.add(gem);
    }
  }
  return g;
}

export function buildQuadrupedBeastBody(
  bodyCol: number,
  trimCol: number,
  edgeCol: number,
  opts?: { mech?: boolean; crystal?: boolean; wings?: boolean; horns?: boolean; shell?: boolean; cannon?: boolean }
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    opts?.shell ? new THREE.CylinderGeometry(0.22, 0.26, 0.22, 8) : new THREE.BoxGeometry(0.28, 0.22, 0.46),
    makeHoloMat(bodyCol, trimCol, 0.93)
  );
  body.position.y = 0.38;
  addEdgeHighlight(body, edgeCol, 0.72);

  const head = new THREE.Mesh(
    opts?.mech ? new THREE.BoxGeometry(0.16, 0.15, 0.2) : new THREE.ConeGeometry(0.13, 0.24, 5),
    makeHoloMat(trimCol, edgeCol, 0.95)
  );
  head.rotation.x = Math.PI / 2;
  head.position.set(0, 0.5, 0.28);
  addEdgeHighlight(head, edgeCol, 0.78);
  g.add(body, head);

  if (opts?.horns) {
    for (const dir of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.032, 0.18, 4),
        makeHoloMat(edgeCol, 0xffffff, 0.95)
      );
      horn.position.set(dir * 0.08, 0.62, 0.24);
      horn.rotation.z = -dir * 0.4;
      g.add(horn);
    }
  }

  for (const dx of [-0.11, 0.11]) {
    for (const dz of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.035, 0.26, 6),
        makeHoloMat(bodyCol, trimCol, 0.92)
      );
      leg.position.set(dx, 0.18, dz);
      g.add(leg);
    }
  }

  if (opts?.wings) {
    for (const dir of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.44, 4),
        makeHoloMat(edgeCol, 0xffffff, 0.84)
      );
      wing.scale.set(0.3, 1, 1.3);
      wing.position.set(dir * 0.24, 0.56, 0);
      wing.rotation.z = -dir * 0.95;
      tagAnim(wing, { kind: dir < 0 ? 'wingL' : 'wingR', speed: 3.4, amp: 0.2, baseRotZ: -dir * 0.95 });
      g.add(wing);
    }
  }

  if (opts?.cannon) {
    const turret = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.09, 0.34, 8),
      makeHoloMat(edgeCol, trimCol, 0.94)
    );
    turret.rotation.x = Math.PI / 2;
    turret.position.set(0, 0.58, 0.14);
    g.add(turret);
  }

  if (opts?.crystal) {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      makeHoloMat(edgeCol, 0xffffff, 0.96)
    );
    gem.position.set(0, 0.62, 0.05);
    tagAnim(gem, { kind: 'spin', speed: 2.2 });
    g.add(gem);
  }
  return g;
}
