import * as THREE from 'three';
import type { ScopeId } from '../../data/types';
import { getStateCityProfile, type LandmarkFootprint } from './stateProfiles';

export interface AnimatedLandmarkRefs {
  ferrisWheel?: THREE.Object3D;
  fountainJets?: THREE.Mesh[];
  balloons?: Array<{ group: THREE.Object3D; baseY: number; phase: number; amp: number }>;
  lighthouseBeacon?: THREE.Mesh;
}

export interface BuiltLandmarksResult {
  group: THREE.Group;
  hitProxies: THREE.Mesh[];
  animated: AnimatedLandmarkRefs;
}

function makeMat(
  color: string,
  roughness = 0.72,
  metalness = 0.08,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function attachHitProxy(
  parent: THREE.Group,
  lm: LandmarkFootprint,
  hitHeight: number,
  hitProxies: THREE.Mesh[]
) {
  const proxy = new THREE.Mesh(
    new THREE.BoxGeometry(lm.rx * 1.85, hitHeight, lm.rz * 1.85),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  proxy.position.set(0, hitHeight * 0.5, 0);
  proxy.userData = {
    kind: 'landmark',
    landmark: lm,
  };
  parent.add(proxy);
  hitProxies.push(proxy);
}

/* ============================================================================
 * 1. NEVADA — LAS VEGAS STRIP ICONIC LANDMARKS
 * ============================================================================ */

function buildStratTower(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const concrete = makeMat('#EAE7DF', 0.78, 0.04);
  const darkGlass = makeMat('#223E4A', 0.18, 0.52);
  const glowRing = makeMat('#FFE9A8', 0.25, 0.15, { emissive: '#FFD066', emissiveIntensity: 0.45 });
  const steel = makeMat('#9EA8A4', 0.35, 0.65);

  // Hotel podium base
  addBox(g, 3.0, 0.75, 2.5, 0, 0.375, 0, concrete, cast);
  addBox(g, 2.5, 0.4, 2.0, 0, 0.95, 0, makeMat('#D9D3C7', 0.8, 0.04), cast);

  // Tapered main concrete shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, 6.2, 12), concrete);
  shaft.position.y = 3.85;
  shaft.castShadow = cast;
  g.add(shaft);

  // 3 Iconic angled buttress legs gripping the lower shaft
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.34), concrete);
    leg.position.set(Math.cos(a) * 0.68, 2.15, Math.sin(a) * 0.68);
    leg.rotation.y = -a;
    leg.rotation.z = 0.2;
    leg.castShadow = cast;
    g.add(leg);
  }

  // Flared SkyPod observation deck (Lathe profile matching real STRAT pod!)
  const podPoints = [
    new THREE.Vector2(0.3, 0),
    new THREE.Vector2(0.95, 0.55),
    new THREE.Vector2(1.02, 1.05),
    new THREE.Vector2(0.84, 1.38),
    new THREE.Vector2(0.38, 1.5),
  ];
  const pod = new THREE.Mesh(new THREE.LatheGeometry(podPoints, 20), concrete);
  pod.position.y = 6.55;
  pod.castShadow = cast;
  g.add(pod);

  // Panoramic dark observation glass band + warm lit lounge ring
  const obsGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 0.99, 0.46, 20), darkGlass);
  obsGlass.position.y = 7.35;
  g.add(obsGlass);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.055, 8, 24), glowRing);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 7.1;
  g.add(ring);

  // Big Shot thrill tower mast & red aviation tip
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.12, 2.1, 8), steel);
  spire.position.y = 9.0;
  g.add(spire);

  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    makeMat('#E53935', 0.3, 0.1, { emissive: '#E53935', emissiveIntensity: 0.7 })
  );
  tip.position.y = 10.05;
  g.add(tip);

  attachHitProxy(g, lm, 10.2, hitProxies);
  return g;
}

function buildLuxorPyramid(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const obsidian = makeMat('#1D2428', 0.16, 0.62);
  const gold = makeMat('#D9A744', 0.28, 0.75);
  const sand = makeMat('#DDD0B8', 0.85, 0.03);

  // Sandstone Egyptian terrace
  addBox(g, 5.2, 0.2, 5.2, 0, 0.1, 0, sand, false);

  // Iconic 4-sided black glass pyramid
  const pyramid = new THREE.Mesh(new THREE.ConeGeometry(3.25, 3.85, 4), obsidian);
  pyramid.rotation.y = Math.PI / 4;
  pyramid.position.y = 0.2 + 1.925;
  pyramid.castShadow = cast;
  pyramid.receiveShadow = true;
  g.add(pyramid);

  // Illuminated golden capstone
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.5, 4), gold);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 3.88;
  g.add(cap);

  // Famous Luxor Sky Beam shooting upward
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#FFF9DE',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.16, 5.4, 12, 1, true), beamMat);
  beam.position.y = 6.75;
  g.add(beam);

  // Front Obelisk & Sphinx entrance gateway
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 2.0, 4), sand);
  obelisk.rotation.y = Math.PI / 4;
  obelisk.position.set(0, 1.2, 2.32);
  obelisk.castShadow = cast;
  g.add(obelisk);

  const obCap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 4), gold);
  obCap.rotation.y = Math.PI / 4;
  obCap.position.set(0, 2.31, 2.32);
  g.add(obCap);

  attachHitProxy(g, lm, 5.5, hitProxies);
  return g;
}

function buildBellagio(
  lm: LandmarkFootprint,
  cast: boolean,
  hitProxies: THREE.Mesh[],
  animated: AnimatedLandmarkRefs
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const cream = makeMat('#E7DAC3', 0.72, 0.05);
  const roof = makeMat('#9E6346', 0.78, 0.06);
  const water = makeMat('#2F8FA3', 0.14, 0.25);
  const stone = makeMat('#D9D2C4', 0.85, 0.03);
  const jetMat = new THREE.MeshBasicMaterial({
    color: '#F6FCFF',
    transparent: true,
    opacity: 0.76,
  });

  // Grand curved resort main tower + two angled Tuscan wings
  addBox(g, 2.1, 3.85, 1.15, 0, 1.925, -0.75, cream, cast);
  addBox(g, 2.25, 0.22, 1.25, 0, 3.92, -0.75, roof, cast);

  const leftWing = addBox(g, 1.85, 3.15, 0.95, -1.6, 1.575, -0.25, cream, cast);
  leftWing.rotation.y = 0.36;
  const rightWing = addBox(g, 1.85, 3.15, 0.95, 1.6, 1.575, -0.25, cream, cast);
  rightWing.rotation.y = -0.36;

  // Classic Bellagio fountain lagoon in front
  addBox(g, 4.9, 0.16, 2.05, 0, 0.08, 1.25, stone, false);
  const pool = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.1, 1.65), water);
  pool.position.set(0, 0.14, 1.25);
  g.add(pool);

  // Sculpted dancing water fountain plumes
  const jets: THREE.Mesh[] = [];
  for (let i = -3; i <= 3; i++) {
    const h = 1.15 - Math.abs(i) * 0.16;
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.11, h, 8), jetMat);
    jet.position.set(i * 0.56, 0.2 + h * 0.5, 1.25);
    g.add(jet);
    jets.push(jet);
  }
  animated.fountainJets = jets;

  attachHitProxy(g, lm, 4.4, hitProxies);
  return g;
}

function buildParisEiffel(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const bronze = makeMat('#6C5D4E', 0.42, 0.62);
  const deckGold = makeMat('#D9AF52', 0.35, 0.55);
  const plaza = makeMat('#DFD7C8', 0.85, 0.03);

  addBox(g, 3.2, 0.18, 3.2, 0, 0.09, 0, plaza, false);

  // 4 sweeping lattice legs angling inward to Deck 1
  const legOffsets = [
    [-0.95, -0.95],
    [0.95, -0.95],
    [0.95, 0.95],
    [-0.95, 0.95],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 2.45, 6), bronze);
    leg.position.set(lx * 0.72, 1.28, lz * 0.72);
    leg.rotation.z = lx > 0 ? 0.26 : -0.26;
    leg.rotation.x = lz > 0 ? -0.26 : 0.26;
    leg.castShadow = cast;
    g.add(leg);
  }

  // First observation platform
  addBox(g, 1.65, 0.2, 1.65, 0, 2.38, 0, deckGold, cast);

  // Mid tapering section (4 tighter struts)
  for (const [lx, lz] of legOffsets) {
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.9, 6), bronze);
    mid.position.set(lx * 0.42, 3.35, lz * 0.42);
    mid.rotation.z = lx > 0 ? 0.16 : -0.16;
    mid.rotation.x = lz > 0 ? -0.16 : 0.16;
    mid.castShadow = cast;
    g.add(mid);
  }

  // Second observation platform
  addBox(g, 1.05, 0.16, 1.05, 0, 4.28, 0, deckGold, cast);

  // Tall upper spire pyramid + pinnacle
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.44, 3.1, 4), bronze);
  upper.rotation.y = Math.PI / 4;
  upper.position.y = 5.88;
  upper.castShadow = cast;
  g.add(upper);

  addBox(g, 0.42, 0.14, 0.42, 0, 7.45, 0, deckGold, false);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.06, 0.9, 6), bronze);
  antenna.position.y = 7.95;
  g.add(antenna);

  attachHitProxy(g, lm, 8.4, hitProxies);
  return g;
}

function buildHighRollerWheel(
  lm: LandmarkFootprint,
  cast: boolean,
  hitProxies: THREE.Mesh[],
  animated: AnimatedLandmarkRefs
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);
  g.rotation.y = -Math.PI / 4;

  const whiteSteel = makeMat('#F2F2EE', 0.38, 0.48);
  const accentBlue = makeMat('#3584B5', 0.25, 0.35, { emissive: '#1E5A82', emissiveIntensity: 0.25 });
  const podGlass = makeMat('#F9F8F2', 0.18, 0.35);

  addBox(g, 3.2, 0.2, 2.2, 0, 0.1, 0, makeMat('#DCD5C6', 0.85, 0.03), false);

  // Twin A-frame support legs
  for (const side of [-0.55, 0.55]) {
    const legA = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 3.4, 8), whiteSteel);
    legA.position.set(-0.62, 1.65, side);
    legA.rotation.z = -0.22;
    legA.castShadow = cast;
    g.add(legA);

    const legB = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 3.4, 8), whiteSteel);
    legB.position.set(0.62, 1.65, side);
    legB.rotation.z = 0.22;
    legB.castShadow = cast;
    g.add(legB);
  }

  // Rotating wheel assembly
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(0, 3.2, 0);
  g.add(wheelGroup);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.085, 10, 36), whiteSteel);
  rim.castShadow = cast;
  wheelGroup.add(rim);

  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.045, 8, 32), accentBlue);
  wheelGroup.add(innerRim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.2, 14), whiteSteel);
  hub.rotation.x = Math.PI / 2;
  wheelGroup.add(hub);

  const spokeCount = 12;
  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4.42, 4), whiteSteel);
    spoke.rotation.z = a;
    wheelGroup.add(spoke);

    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), podGlass);
    pod.position.set(Math.cos(a) * 2.38, Math.sin(a) * 2.38, 0);
    wheelGroup.add(pod);
  }

  animated.ferrisWheel = wheelGroup;
  attachHitProxy(g, lm, 5.8, hitProxies);
  return g;
}

function buildMandalayGoldTower(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const goldGlass = makeMat('#CFA146', 0.2, 0.72);
  const goldTrim = makeMat('#E8C676', 0.26, 0.68);
  const podium = makeMat('#D9CEBA', 0.8, 0.06);

  addBox(g, 3.4, 0.55, 3.2, 0, 0.275, 0, podium, cast);

  // Central hexagonal core prevents the 3 Y-wings from sharing coplanar faces at the hub
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 4.78, 6), goldGlass);
  core.position.y = 0.55 + 2.39;
  core.castShadow = cast;
  g.add(core);

  // Signature 3-wing Y-plan Mandalay Bay golden glass resort tower
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const hOffset = i * 0.04;
    const wingH = 4.55 + hOffset;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.72, wingH, 1.45), goldGlass);
    wing.position.set(Math.sin(a) * 0.92, 0.55 + wingH * 0.5, Math.cos(a) * 0.92);
    wing.rotation.y = a;
    wing.castShadow = cast;
    g.add(wing);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.2, 1.5), goldTrim);
    crown.position.set(Math.sin(a) * 0.92, 0.55 + wingH + 0.1, Math.cos(a) * 0.92);
    crown.rotation.y = a;
    g.add(crown);
  }

  attachHitProxy(g, lm, 5.6, hitProxies);
  return g;
}

/* ============================================================================
 * 2. OREGON — PORTLAND ICONIC LANDMARKS
 * ============================================================================ */

function buildWellsFargoPortland(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const whiteQuartz = makeMat('#ECECE6', 0.65, 0.08);
  const darkGlass = makeMat('#24383F', 0.2, 0.55);

  // Sloped dark glass podium
  addBox(g, 3.1, 0.8, 2.8, 0, 0.4, 0, darkGlass, cast);
  // Iconic tall ribbed white vertical tower
  addBox(g, 2.0, 6.2, 1.7, 0, 0.8 + 3.1, 0, whiteQuartz, cast);
  // Vertical window recesses (ribs)
  for (let k = -2; k <= 2; k++) {
    addBox(g, 0.14, 5.8, 1.76, k * 0.36, 3.85, 0, darkGlass, false);
  }
  addBox(g, 1.85, 0.35, 1.55, 0, 7.15, 0, whiteQuartz, cast);

  attachHitProxy(g, lm, 7.5, hitProxies);
  return g;
}

function buildBigPinkPortland(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);
  g.rotation.y = 0.28;

  // Signature rose-pink granite & glass of U.S. Bancorp Tower ("Big Pink")
  const pinkGranite = makeMat('#D59FA0', 0.48, 0.25);
  const pinkGlass = makeMat('#B97E84', 0.22, 0.52);

  addBox(g, 3.0, 0.55, 2.4, 0, 0.275, 0, makeMat('#C58F91', 0.65, 0.15), cast);
  // Twin offset parallelogram-like stepped slabs creating Big Pink's iconic notch
  addBox(g, 1.55, 6.4, 1.45, -0.42, 0.55 + 3.2, -0.18, pinkGranite, cast);
  addBox(g, 1.45, 5.3, 1.45, 0.48, 0.55 + 2.65, 0.22, pinkGlass, cast);
  // Signature stepped horizontal bands
  addBox(g, 1.62, 0.16, 1.52, -0.42, 6.98, -0.18, pinkGlass, false);

  attachHitProxy(g, lm, 7.4, hitProxies);
  return g;
}

function buildKoinCenter(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const brick = makeMat('#A95B48', 0.82, 0.05);
  const trim = makeMat('#E4DDD0', 0.75, 0.05);
  const bluePyramid = makeMat('#2B5D9E', 0.26, 0.42);

  addBox(g, 2.8, 2.1, 2.6, 0, 1.05, 0, brick, cast);
  addBox(g, 2.9, 0.14, 2.7, 0, 2.14, 0, trim, false);
  addBox(g, 2.25, 1.9, 2.1, 0, 2.2 + 0.95, 0, brick, cast);
  addBox(g, 2.35, 0.12, 2.2, 0, 4.14, 0, trim, false);
  addBox(g, 1.7, 1.1, 1.65, 0, 4.2 + 0.55, 0, brick, cast);

  // Iconic bright blue pyramidal roof + white broadcasting spire
  const py = new THREE.Mesh(new THREE.ConeGeometry(1.32, 1.75, 4), bluePyramid);
  py.rotation.y = Math.PI / 4;
  py.position.y = 5.3 + 0.875;
  py.castShadow = cast;
  g.add(py);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 1.25, 8), trim);
  spire.position.y = 7.55;
  g.add(spire);

  attachHitProxy(g, lm, 8.2, hitProxies);
  return g;
}

function buildStJohnsBridge(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);
  g.rotation.y = -0.3;

  const riverMat = makeMat('#4D7A8B', 0.16, 0.28);
  const seafoamSteel = makeMat('#689988', 0.48, 0.48);
  const deckMat = makeMat('#6B7370', 0.85, 0.12);

  // Willamette River channel strip
  const river = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.1, 5.4), riverMat);
  river.position.set(0, 0.05, 0);
  g.add(river);

  // Bridge roadway deck spanning river
  addBox(g, 7.8, 0.22, 1.05, 0, 1.25, 0, deckMat, cast);

  // Twin signature seafoam-green Gothic spire towers
  for (const tx of [-1.85, 1.85]) {
    for (const tz of [-0.46, 0.46]) {
      addBox(g, 0.22, 4.2, 0.22, tx, 2.1, tz, seafoamSteel, cast);
      const spireTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 4), seafoamSteel);
      spireTip.rotation.y = Math.PI / 4;
      spireTip.position.set(tx, 4.55, tz);
      g.add(spireTip);
    }
    // Cross-beams forming Gothic arch portal
    addBox(g, 0.2, 0.24, 1.02, tx, 2.75, 0, seafoamSteel, cast);
    addBox(g, 0.2, 0.22, 1.02, tx, 3.85, 0, seafoamSteel, cast);
  }

  // Sweeping catenary suspension cables using TubeGeometry
  for (const cz of [-0.46, 0.46]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.8, 1.35, cz),
      new THREE.Vector3(-1.85, 4.15, cz),
      new THREE.Vector3(0, 1.85, cz),
      new THREE.Vector3(1.85, 4.15, cz),
      new THREE.Vector3(3.8, 1.35, cz),
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.04, 6, false), seafoamSteel);
    g.add(cable);
  }

  attachHitProxy(g, lm, 5.0, hitProxies);
  return g;
}

/* ============================================================================
 * 3. NEW MEXICO — ALBUQUERQUE ICONIC LANDMARKS
 * ============================================================================ */

function buildAlbuquerquePlaza(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const sandstone = makeMat('#D4A378', 0.76, 0.05);
  const tealGlass = makeMat('#2F6F73', 0.2, 0.48);

  // Stepped Southwest postmodern tower (tallest in New Mexico)
  addBox(g, 3.0, 1.2, 2.8, 0, 0.6, 0, sandstone, cast);
  addBox(g, 2.35, 3.2, 2.2, 0, 1.2 + 1.6, 0, sandstone, cast);
  addBox(g, 2.43, 2.7, 0.85, 0, 2.85, 0, tealGlass, false);
  addBox(g, 0.85, 2.66, 2.28, 0, 2.85, 0, tealGlass, false);
  addBox(g, 1.75, 1.25, 1.65, 0, 4.4 + 0.625, 0, sandstone, cast);

  // Signature Southwest teal-glass stepped pyramid crown
  const py = new THREE.Mesh(new THREE.ConeGeometry(1.22, 1.3, 4), tealGlass);
  py.rotation.y = Math.PI / 4;
  py.position.y = 5.65 + 0.65;
  py.castShadow = cast;
  g.add(py);

  attachHitProxy(g, lm, 7.2, hitProxies);
  return g;
}

function buildSanFelipeChurch(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const adobe = makeMat('#DFC7AC', 0.88, 0.02);
  const whiteCap = makeMat('#F4F1EA', 0.82, 0.02);
  const wood = makeMat('#7B5237', 0.85, 0.04);

  addBox(g, 3.8, 0.16, 3.4, 0, 0.08, 0, makeMat('#CEB79C', 0.9, 0.02), false);
  // Main adobe nave
  addBox(g, 2.2, 1.65, 2.8, 0, 0.16 + 0.825, -0.1, adobe, cast);
  // Iconic twin white-capped bell towers
  for (const tx of [-0.95, 0.95]) {
    addBox(g, 0.68, 2.6, 0.68, tx, 0.16 + 1.3, 1.05, adobe, cast);
    addBox(g, 0.56, 0.55, 0.56, tx, 3.02, 1.05, whiteCap, cast);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 4), whiteCap);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(tx, 3.65, 1.05);
    g.add(spire);
  }
  // Wooden arched church doors
  addBox(g, 0.62, 0.95, 0.12, 0, 0.64, 1.32, wood, false);

  attachHitProxy(g, lm, 4.2, hitProxies);
  return g;
}

function buildSandiaFoothillsAndTram(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const mesaRose = makeMat('#C98F74', 0.88, 0.03);
  const mesaShadow = makeMat('#B1785F', 0.9, 0.02);
  const steel = makeMat('#949D9A', 0.4, 0.58);
  const redCar = makeMat('#D94136', 0.35, 0.25);

  // Sculpted Sandia granite peaks
  const p1 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.4, 5), mesaRose);
  p1.position.set(0.6, 1.7, -0.4);
  p1.castShadow = cast;
  g.add(p1);

  const p2 = new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.5, 5), mesaShadow);
  p2.position.set(-1.3, 1.25, 0.5);
  p2.castShadow = cast;
  g.add(p2);

  // Sandia Peak Aerial Tramway steel lattice tower + cable + red tram cabin
  const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 3.3, 4), steel);
  pylon.position.set(-1.7, 1.65, -0.3);
  pylon.rotation.z = -0.18;
  pylon.castShadow = cast;
  g.add(pylon);

  const curve = new THREE.LineCurve3(new THREE.Vector3(-2.8, 0.7, 0.4), new THREE.Vector3(0.6, 3.35, -0.4));
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.03, 5, false), steel);
  g.add(cable);

  addBox(g, 0.42, 0.28, 0.26, -0.7, 2.1, 0.02, redCar, cast);

  attachHitProxy(g, lm, 4.0, hitProxies);
  return g;
}

function buildBalloonFiesta(
  lm: LandmarkFootprint,
  hitProxies: THREE.Mesh[],
  animated: AnimatedLandmarkRefs
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  // Festival green launch lawn
  const lawn = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 24),
    makeMat('#8BA56A', 0.9, 0.02)
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = 0.03;
  g.add(lawn);

  const balloonConfigs = [
    { x: -1.1, z: -0.7, y: 3.1, color: '#E53935', stripe: '#FFD600', scale: 1.0, phase: 0.0 },
    { x: 0.95, z: -0.9, y: 4.2, color: '#1E88E5', stripe: '#FFFFFF', scale: 1.15, phase: 1.4 },
    { x: 0.1, z: 0.65, y: 2.6, color: '#F59E0B', stripe: '#193D31', scale: 0.92, phase: 2.7 },
    { x: -0.75, z: 1.15, y: 4.8, color: '#8E24AA', stripe: '#FFD600', scale: 0.86, phase: 4.1 },
    { x: 1.35, z: 0.7, y: 3.55, color: '#00897B', stripe: '#F7D060', scale: 0.95, phase: 5.2 },
  ];

  // Authentic teardrop hot-air balloon Lathe profile
  const envPoints = [
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.24, 0.28),
    new THREE.Vector2(0.56, 0.72),
    new THREE.Vector2(0.62, 1.02),
    new THREE.Vector2(0.46, 1.36),
    new THREE.Vector2(0.0, 1.5),
  ];
  const envGeo = new THREE.LatheGeometry(envPoints, 16);
  const basketMat = makeMat('#8B6443', 0.86, 0.04);

  const balloons: Array<{ group: THREE.Object3D; baseY: number; phase: number; amp: number }> = [];

  for (const cfg of balloonConfigs) {
    const bg = new THREE.Group();
    bg.position.set(cfg.x, cfg.y, cfg.z);
    bg.scale.setScalar(cfg.scale);

    const envelope = new THREE.Mesh(envGeo, makeMat(cfg.color, 0.55, 0.06));
    bg.add(envelope);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.61, 0.06, 8, 18),
      makeMat(cfg.stripe, 0.45, 0.06)
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.96;
    bg.add(band);

    addBox(bg, 0.22, 0.18, 0.22, 0, -0.22, 0, basketMat, false);

    g.add(bg);
    balloons.push({ group: bg, baseY: cfg.y, phase: cfg.phase, amp: 0.32 });
  }

  animated.balloons = balloons;
  attachHitProxy(g, lm, 6.0, hitProxies);
  return g;
}

/* ============================================================================
 * 4. CONNECTICUT — FAIRFIELD COUNTY ICONIC LANDMARKS
 * ============================================================================ */

function buildLandmarkSquareCT(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const limestone = makeMat('#E5E2D9', 0.72, 0.06);
  const glass = makeMat('#2F4E5C', 0.18, 0.52);

  addBox(g, 3.1, 0.65, 2.6, 0, 0.325, 0, limestone, cast);
  addBox(g, 2.2, 5.2, 1.85, 0, 0.65 + 2.6, 0, glass, cast);
  // Iconic modernist waffle-grid facade mullions (staggered depths prevent Z-fighting)
  for (let y = 1.2; y <= 5.5; y += 0.68) {
    addBox(g, 2.28, 0.12, 1.92, 0, y, 0, limestone, false);
  }
  for (const vx of [-0.95, -0.32, 0.32, 0.95]) {
    addBox(g, 0.12, 5.18, 1.98, vx, 3.25, 0, limestone, false);
  }
  addBox(g, 2.32, 0.28, 2.02, 0, 5.99, 0, limestone, cast);

  attachHitProxy(g, lm, 6.4, hitProxies);
  return g;
}

function buildTrumpParcStamford(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const blueGlass = makeMat('#48778C', 0.18, 0.58);
  const stone = makeMat('#DFDDD6', 0.72, 0.06);

  addBox(g, 2.6, 1.2, 2.4, 0, 0.6, 0, stone, cast);
  addBox(g, 1.85, 4.9, 1.75, 0, 1.2 + 2.45, 0, blueGlass, cast);
  addBox(g, 1.4, 0.85, 1.35, 0, 6.1 + 0.425, 0, blueGlass, cast);
  addBox(g, 1.5, 0.14, 1.45, 0, 7.0, 0, stone, false);

  attachHitProxy(g, lm, 7.3, hitProxies);
  return g;
}

function buildNewEnglandSteeple(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const brick = makeMat('#9E4A3B', 0.84, 0.04);
  const whiteWood = makeMat('#F7F6F0', 0.72, 0.04);
  const slate = makeMat('#414E52', 0.74, 0.12);
  const gold = makeMat('#D9A744', 0.3, 0.68);

  addBox(g, 3.4, 0.16, 3.0, 0, 0.08, 0, makeMat('#CFD6CE', 0.88, 0.02), false);
  // Classic red-brick hall + pitched slate roof
  addBox(g, 2.35, 1.55, 2.2, 0, 0.16 + 0.775, -0.1, brick, cast);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.95, 4), slate);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, 2.18, -0.1);
  roof.castShadow = cast;
  g.add(roof);

  // White colonnade portico
  for (const cx of [-0.72, -0.24, 0.24, 0.72]) {
    addBox(g, 0.12, 1.35, 0.12, cx, 0.84, 1.18, whiteWood, cast);
  }
  addBox(g, 1.75, 0.22, 0.55, 0, 1.58, 1.12, whiteWood, cast);

  // Tiered New England colonial white clock steeple
  addBox(g, 0.75, 1.15, 0.75, 0, 2.7, 0.52, whiteWood, cast);
  const belfry = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.75, 8), whiteWood);
  belfry.position.set(0, 3.6, 0.52);
  belfry.castShadow = cast;
  g.add(belfry);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.45, 8), whiteWood);
  spire.position.set(0, 4.7, 0.52);
  spire.castShadow = cast;
  g.add(spire);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), gold);
  finial.position.set(0, 5.46, 0.52);
  g.add(finial);

  attachHitProxy(g, lm, 5.7, hitProxies);
  return g;
}

function buildPenfieldLighthouse(
  lm: LandmarkFootprint,
  cast: boolean,
  hitProxies: THREE.Mesh[],
  animated: AnimatedLandmarkRefs
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const harborWater = makeMat('#3B6F84', 0.15, 0.28);
  const granite = makeMat('#8B8F8A', 0.88, 0.05);
  const white = makeMat('#F7F7F2', 0.72, 0.04);
  const red = makeMat('#C83E37', 0.65, 0.08);
  const beaconMat = makeMat('#FFF1A8', 0.15, 0.1, { emissive: '#FFD24C', emissiveIntensity: 0.9 });

  // Long Island Sound coastal cove corner
  const water = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.1, 4.8), harborWater);
  water.position.set(0.4, 0.05, 0.3);
  g.add(water);

  // Granite riprap jetty & foundation pier
  addBox(g, 3.2, 0.38, 1.4, -0.6, 0.2, 0, granite, cast);
  const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.55, 8), granite);
  pier.position.set(0.7, 0.32, 0);
  pier.castShadow = cast;
  g.add(pier);

  // Classic octagonal white & red-roofed lighthouse keeper's tower
  addBox(g, 1.15, 1.05, 0.95, 0.55, 1.1, 0, white, cast);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 2.35, 8), white);
  tower.position.set(0.9, 2.15, 0);
  tower.castShadow = cast;
  g.add(tower);

  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.38, 0.16, 8), red);
  gallery.position.set(0.9, 3.38, 0);
  g.add(gallery);

  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 10), beaconMat);
  beacon.position.set(0.9, 3.64, 0);
  g.add(beacon);
  animated.lighthouseBeacon = beacon;

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.52, 8), red);
  cap.position.set(0.9, 4.08, 0);
  cap.castShadow = cast;
  g.add(cap);

  attachHitProxy(g, lm, 4.8, hitProxies);
  return g;
}

/* ============================================================================
 * 5. IOWA — DES MOINES ICONIC LANDMARKS
 * ============================================================================ */

function build801Grand(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const granite = makeMat('#CFC7BC', 0.7, 0.08);
  const glass = makeMat('#2F4C58', 0.2, 0.5);
  const copperGreen = makeMat('#4D8A76', 0.42, 0.38);

  // Tallest skyscraper in Iowa — octagonal granite shaft + copper-green stepped pyramid spire
  addBox(g, 2.9, 0.75, 2.9, 0, 0.375, 0, granite, cast);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 5.4, 8), granite);
  shaft.rotation.y = Math.PI / 8;
  shaft.position.y = 0.75 + 2.7;
  shaft.castShadow = cast;
  g.add(shaft);

  const glassBand = new THREE.Mesh(new THREE.CylinderGeometry(1.21, 1.25, 4.6, 8), glass);
  glassBand.rotation.y = Math.PI / 8;
  glassBand.position.y = 3.4;
  g.add(glassBand);

  // Signature oxidized copper-green stepped pyramidal crown
  const py1 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.95, 8), copperGreen);
  py1.rotation.y = Math.PI / 8;
  py1.position.y = 6.62;
  py1.castShadow = cast;
  g.add(py1);

  const py2 = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.45, 8), copperGreen);
  py2.rotation.y = Math.PI / 8;
  py2.position.y = 7.45;
  py2.castShadow = cast;
  g.add(py2);

  attachHitProxy(g, lm, 8.4, hitProxies);
  return g;
}

function buildIowaStateCapitol(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const limestone = makeMat('#E4DEC9', 0.78, 0.04);
  const goldLeaf = makeMat('#EAB938', 0.2, 0.86);
  const slate = makeMat('#5D6D69', 0.65, 0.18);

  // Grand Beaux-Arts limestone base + portico wings
  addBox(g, 4.8, 0.25, 3.3, 0, 0.125, 0, makeMat('#C9C5B5', 0.86, 0.02), false);
  addBox(g, 4.2, 1.35, 2.3, 0, 0.25 + 0.675, 0, limestone, cast);
  addBox(g, 2.0, 1.55, 2.85, 0, 0.25 + 0.775, 0, limestone, cast);

  // Central drum & iconic 23-karat gleaming gold dome
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.84, 0.95, 16), limestone);
  drum.position.y = 2.25;
  drum.castShadow = cast;
  g.add(drum);

  const mainDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    goldLeaf
  );
  mainDome.scale.set(1, 1.28, 1);
  mainDome.position.y = 2.68;
  mainDome.castShadow = cast;
  g.add(mainDome);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.52, 8), goldLeaf);
  lantern.position.y = 3.82;
  g.add(lantern);

  // Signature 4 corner mini-domes (only 5-domed state capitol in the US!)
  for (const cx of [-1.75, 1.75]) {
    for (const cz of [-0.85, 0.85]) {
      const miniDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.45, 10), limestone);
      miniDrum.position.set(cx, 1.82, cz);
      g.add(miniDrum);
      const miniDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        slate
      );
      miniDome.position.set(cx, 2.02, cz);
      g.add(miniDome);
      const goldFinial = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), goldLeaf);
      goldFinial.position.set(cx, 2.34, cz);
      g.add(goldFinial);
    }
  }

  attachHitProxy(g, lm, 4.4, hitProxies);
  return g;
}

function buildRuanCenter(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  // Iconic Corten weathered steel bronze-rust tower ("Rusty")
  const corten = makeMat('#8B4C35', 0.68, 0.35);
  const darkWindow = makeMat('#2E2623', 0.25, 0.4);

  addBox(g, 2.5, 0.55, 2.2, 0, 0.275, 0, corten, cast);
  addBox(g, 1.9, 5.1, 1.65, 0, 0.55 + 2.55, 0, corten, cast);
  for (let k = -2; k <= 2; k++) {
    addBox(g, 0.14, 4.85, 1.72, k * 0.34, 3.05, 0, darkWindow, false);
  }
  addBox(g, 1.98, 0.24, 1.72, 0, 5.75, 0, corten, cast);

  attachHitProxy(g, lm, 6.1, hitProxies);
  return g;
}

function buildPappajohnSculpturePark(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const lawn = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 4.0), makeMat('#88A568', 0.9, 0.02));
  lawn.position.y = 0.06;
  g.add(lawn);

  // Iconic white lattice "Nomade" arched sculpture + crimson geometric portal
  const nomade = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.18, 8, 18, Math.PI * 1.2),
    makeMat('#F5F5F0', 0.55, 0.12)
  );
  nomade.position.set(-0.7, 0.88, -0.3);
  nomade.castShadow = cast;
  g.add(nomade);

  addBox(g, 0.24, 1.65, 0.24, 0.75, 0.9, 0.4, makeMat('#C84236', 0.45, 0.2), cast);
  addBox(g, 1.1, 0.24, 0.24, 1.15, 1.65, 0.4, makeMat('#C84236', 0.45, 0.2), cast);

  attachHitProxy(g, lm, 2.4, hitProxies);
  return g;
}

/* ============================================================================
 * 6. KANSAS — OVERLAND PARK / GREATER KANSAS CITY LANDMARKS
 * ============================================================================ */

function buildPrairiefireMuseum(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  // Famous dichroic iridescent amber/ruby/gold faceted glass & limestone museum
  const stone = makeMat('#DDD6C5', 0.82, 0.04);
  const fireAmber = makeMat('#D9772B', 0.2, 0.65, { emissive: '#7A2D0C', emissiveIntensity: 0.18 });
  const fireRuby = makeMat('#B5342E', 0.18, 0.68, { emissive: '#5E1310', emissiveIntensity: 0.16 });
  const fireGold = makeMat('#E4B43E', 0.2, 0.72);

  addBox(g, 4.6, 0.18, 3.6, 0, 0.09, 0, stone, false);
  addBox(g, 3.6, 1.15, 2.2, 0, 0.75, -0.25, stone, cast);

  // Sweeping angular iridescent prisms bursting out of the facade
  const p1 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.55, 4), fireAmber);
  p1.position.set(-0.85, 1.55, 0.35);
  p1.rotation.set(0.32, 0.4, -0.36);
  p1.castShadow = cast;
  g.add(p1);

  const p2 = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.95, 4), fireRuby);
  p2.position.set(0.15, 1.75, 0.25);
  p2.rotation.set(0.18, -0.3, 0.22);
  p2.castShadow = cast;
  g.add(p2);

  const p3 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.25, 4), fireGold);
  p3.position.set(1.1, 1.42, 0.45);
  p3.rotation.set(0.28, 0.5, 0.38);
  p3.castShadow = cast;
  g.add(p3);

  attachHitProxy(g, lm, 3.5, hitProxies);
  return g;
}

function buildKauffmanCenter(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const silverShell = makeMat('#EDF0EE', 0.32, 0.55);
  const glassLobby = makeMat('#7CA3B5', 0.16, 0.48);
  const plaza = makeMat('#D9DCCF', 0.85, 0.03);

  addBox(g, 5.2, 0.2, 3.8, 0, 0.1, 0, plaza, false);

  // Twin iconic Moshe Safdie swooping concentric silver shell halls
  for (const side of [-1.08, 1.08]) {
    for (let k = 0; k < 4; k++) {
      const r = 1.05 - k * 0.16;
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(r, 16, 12, 0, Math.PI, 0, Math.PI * 0.55),
        silverShell
      );
      shell.scale.set(0.95, 1.45, 1.25);
      shell.position.set(side, 0.2, -0.65 + k * 0.38);
      shell.castShadow = cast;
      g.add(shell);
    }
  }

  // Sweeping glass atrium tent in front
  const lobby = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.15, 0.9), glassLobby);
  lobby.position.set(0, 0.78, 0.95);
  lobby.rotation.x = 0.22;
  g.add(lobby);

  attachHitProxy(g, lm, 3.2, hitProxies);
  return g;
}

function buildOneKansasCityPlace(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const granite = makeMat('#D7D2C8', 0.65, 0.12);
  const darkGlass = makeMat('#2A3E4C', 0.2, 0.52);
  const crownGlow = makeMat('#F8E8B5', 0.25, 0.2, { emissive: '#F2C96B', emissiveIntensity: 0.45 });

  // Tallest Kansas City metro Art-Deco Revival stepped skyscraper
  addBox(g, 2.5, 4.6, 2.3, 0, 2.3, 0, granite, cast);
  addBox(g, 2.58, 4.1, 1.5, 0, 2.35, 0, darkGlass, false);
  addBox(g, 1.5, 4.06, 2.38, 0, 2.35, 0, darkGlass, false);

  // Tri-tier illuminated Art-Deco stepped crown
  addBox(g, 1.9, 0.75, 1.8, 0, 4.98, 0, granite, cast);
  addBox(g, 1.96, 0.12, 1.86, 0, 5.36, 0, crownGlow, false);
  addBox(g, 1.32, 0.72, 1.26, 0, 5.72, 0, granite, cast);
  addBox(g, 1.38, 0.12, 1.32, 0, 6.08, 0, crownGlow, false);
  addBox(g, 0.78, 0.62, 0.78, 0, 6.4, 0, granite, cast);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 1.15, 8), crownGlow);
  spire.position.y = 7.25;
  g.add(spire);

  attachHitProxy(g, lm, 8.0, hitProxies);
  return g;
}

function buildOverlandParkClockTower(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const brick = makeMat('#A25743', 0.82, 0.04);
  const stone = makeMat('#E3DEC9', 0.76, 0.04);
  const copper = makeMat('#548374', 0.45, 0.42);
  const clockFace = makeMat('#FDFDF8', 0.4, 0.05);

  addBox(g, 3.6, 0.18, 3.2, 0, 0.09, 0, stone, false);
  // Corporate campus low wings
  addBox(g, 3.1, 1.15, 1.35, 0, 0.75, -0.65, brick, cast);
  // Iconic limestone & brick square campus clock tower
  addBox(g, 1.05, 3.65, 1.05, 0, 1.95, 0.35, stone, cast);
  addBox(g, 1.16, 0.16, 1.16, 0, 3.82, 0.35, stone, cast);
  // 4-sided clock faces
  for (let i = 0; i < 4; i++) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.28, 16), clockFace);
    const a = (i * Math.PI) / 2;
    face.position.set(Math.sin(a) * 0.54, 3.25, 0.35 + Math.cos(a) * 0.54);
    face.rotation.y = a;
    g.add(face);
  }
  const py = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.15, 4), copper);
  py.rotation.y = Math.PI / 4;
  py.position.set(0, 4.46, 0.35);
  py.castShadow = cast;
  g.add(py);

  attachHitProxy(g, lm, 5.2, hitProxies);
  return g;
}

/* ============================================================================
 * 7. SOUTH CAROLINA — GREENVILLE ICONIC LANDMARKS
 * ============================================================================ */

function buildLibertyBridgeFalls(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const water = makeMat('#388697', 0.14, 0.28);
  const foam = makeMat('#E6F5F7', 0.35, 0.05);
  const rock = makeMat('#8B8478', 0.9, 0.03);
  const steel = makeMat('#D9DFE0', 0.36, 0.58);
  const woodDeck = makeMat('#A2734B', 0.78, 0.04);

  // Reedy River Falls terraced rocky stream basin
  addBox(g, 4.2, 0.12, 5.4, 0, 0.06, 0, water, false);
  // Terraced granite boulders & cascading white waterfall steps
  addBox(g, 2.8, 0.45, 0.75, 0, 0.24, -1.6, rock, cast);
  addBox(g, 2.1, 0.14, 0.36, 0, 0.38, -1.18, foam, false);
  addBox(g, 2.5, 0.28, 0.65, 0.15, 0.16, -0.7, rock, cast);
  addBox(g, 1.9, 0.1, 0.32, 0.15, 0.22, -0.35, foam, false);

  // World-famous curved pedestrian deck of Liberty Bridge
  const deckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.8, 1.45, 0.8),
    new THREE.Vector3(-1.4, 1.65, 1.45),
    new THREE.Vector3(1.4, 1.65, 1.35),
    new THREE.Vector3(3.8, 1.45, 0.55),
  ]);
  const deckTube = new THREE.Mesh(new THREE.TubeGeometry(deckCurve, 28, 0.24, 6, false), woodDeck);
  deckTube.scale.set(1, 0.36, 1.45);
  deckTube.castShadow = cast;
  g.add(deckTube);

  // Signature single tilted twin-leg steel pylon leaning back from the curve!
  const pylonTop = new THREE.Vector3(0, 4.45, -0.65);
  for (const px of [-0.52, 0.52]) {
    const legCurve = new THREE.LineCurve3(new THREE.Vector3(px * 1.4, 0.15, 0.15), pylonTop);
    const leg = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 6, 0.11, 8, false), steel);
    leg.castShadow = cast;
    g.add(leg);
  }

  // Sweeping radial suspension stay cables from tilted pylon to curved bridge deck
  const anchors = [0.16, 0.32, 0.5, 0.68, 0.84];
  for (const t of anchors) {
    const pt = deckCurve.getPoint(t);
    const cableCurve = new THREE.LineCurve3(pylonTop, new THREE.Vector3(pt.x, pt.y + 0.08, pt.z));
    const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 4, 0.025, 5, false), steel);
    g.add(cable);
  }

  attachHitProxy(g, lm, 4.8, hitProxies);
  return g;
}

function buildGreenvilleLandmarkTower(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const charcoal = makeMat('#3B4447', 0.45, 0.45);
  const glass = makeMat('#5A8294', 0.18, 0.52);

  addBox(g, 2.7, 0.65, 2.4, 0, 0.325, 0, charcoal, cast);
  addBox(g, 2.0, 5.1, 1.65, 0, 0.65 + 2.55, 0, glass, cast);
  for (let k = -2; k <= 2; k++) {
    addBox(g, 0.14, 5.2, 1.78, k * 0.38, 3.25, 0, charcoal, false);
  }
  addBox(g, 2.12, 0.25, 1.76, 0, 5.88, 0, charcoal, cast);

  attachHitProxy(g, lm, 6.2, hitProxies);
  return g;
}

function buildPoinsettHotel(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const brick = makeMat('#A25140', 0.82, 0.05);
  const cream = makeMat('#ECE4D4', 0.75, 0.05);

  // Historic 1925 Southern Grand Brick Hotel with U-shaped upper wings (strictly non-overlapping)
  addBox(g, 3.4, 1.0, 2.6, 0, 0.5, 0, cream, cast);
  addBox(g, 3.2, 2.6, 1.15, 0, 1.0 + 1.3, -0.6, brick, cast);
  addBox(g, 1.05, 2.6, 1.24, -1.075, 1.0 + 1.3, 0.6, brick, cast);
  addBox(g, 1.05, 2.6, 1.24, 1.075, 1.0 + 1.3, 0.6, brick, cast);
  // Decorative cream stone rooftop cornice strictly on top of y = 3.60
  addBox(g, 3.35, 0.22, 1.25, 0, 3.71, -0.6, cream, cast);
  addBox(g, 1.14, 0.22, 1.26, -1.075, 3.71, 0.66, cream, cast);
  addBox(g, 1.14, 0.22, 1.26, 1.075, 3.71, 0.66, cream, cast);

  attachHitProxy(g, lm, 4.1, hitProxies);
  return g;
}

function buildPeaceCenter(lm: LandmarkFootprint, cast: boolean, hitProxies: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.x, 0, lm.z);

  const brick = makeMat('#9B5242', 0.82, 0.04);
  const glass = makeMat('#7BA2B0', 0.18, 0.45);
  const roof = makeMat('#475A54', 0.72, 0.15);

  addBox(g, 3.6, 0.16, 3.0, 0, 0.08, 0, makeMat('#D7D4C9', 0.85, 0.03), false);
  addBox(g, 2.7, 1.85, 1.9, 0, 0.16 + 0.925, -0.25, brick, cast);
  // Curved glass conservatory lobby rotunda
  const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.5, 18), glass);
  rotunda.position.set(0, 0.92, 0.78);
  rotunda.castShadow = cast;
  g.add(rotunda);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.18, 18), roof);
  cap.position.set(0, 1.72, 0.78);
  g.add(cap);

  attachHitProxy(g, lm, 2.6, hitProxies);
  return g;
}

/* ============================================================================
 * DISPATCHER — Builds all iconic real-world landmarks for the selected state
 * ============================================================================ */

export function buildStateLandmarks(scope: ScopeId, isSoftwareGl: boolean): BuiltLandmarksResult {
  const group = new THREE.Group();
  group.name = `state-landmarks-${scope}`;
  const hitProxies: THREE.Mesh[] = [];
  const animated: AnimatedLandmarkRefs = {};
  const cast = !isSoftwareGl;

  const profile = getStateCityProfile(scope);

  for (const lm of profile.landmarks) {
    let model: THREE.Group | null = null;
    switch (lm.id) {
      // Nevada — Las Vegas
      case 'nv-strat':
        model = buildStratTower(lm, cast, hitProxies);
        break;
      case 'nv-luxor':
        model = buildLuxorPyramid(lm, cast, hitProxies);
        break;
      case 'nv-bellagio':
        model = buildBellagio(lm, cast, hitProxies, animated);
        break;
      case 'nv-paris':
        model = buildParisEiffel(lm, cast, hitProxies);
        break;
      case 'nv-highroller':
        model = buildHighRollerWheel(lm, cast, hitProxies, animated);
        break;
      case 'nv-mandalay':
        model = buildMandalayGoldTower(lm, cast, hitProxies);
        break;

      // Oregon — Portland
      case 'or-wells':
        model = buildWellsFargoPortland(lm, cast, hitProxies);
        break;
      case 'or-bigpink':
        model = buildBigPinkPortland(lm, cast, hitProxies);
        break;
      case 'or-koin':
        model = buildKoinCenter(lm, cast, hitProxies);
        break;
      case 'or-stjohns':
        model = buildStJohnsBridge(lm, cast, hitProxies);
        break;

      // New Mexico — Albuquerque
      case 'nm-abqplaza':
        model = buildAlbuquerquePlaza(lm, cast, hitProxies);
        break;
      case 'nm-sanfelipe':
        model = buildSanFelipeChurch(lm, cast, hitProxies);
        break;
      case 'nm-sandia':
        model = buildSandiaFoothillsAndTram(lm, cast, hitProxies);
        break;
      case 'nm-balloons':
        model = buildBalloonFiesta(lm, hitProxies, animated);
        break;

      // Connecticut — Fairfield County
      case 'ct-landmarksq':
        model = buildLandmarkSquareCT(lm, cast, hitProxies);
        break;
      case 'ct-trumpparc':
        model = buildTrumpParcStamford(lm, cast, hitProxies);
        break;
      case 'ct-steeple':
        model = buildNewEnglandSteeple(lm, cast, hitProxies);
        break;
      case 'ct-lighthouse':
        model = buildPenfieldLighthouse(lm, cast, hitProxies, animated);
        break;

      // Iowa — Des Moines
      case 'ia-801grand':
        model = build801Grand(lm, cast, hitProxies);
        break;
      case 'ia-capitol':
        model = buildIowaStateCapitol(lm, cast, hitProxies);
        break;
      case 'ia-ruan':
        model = buildRuanCenter(lm, cast, hitProxies);
        break;
      case 'ia-sculpture':
        model = buildPappajohnSculpturePark(lm, cast, hitProxies);
        break;

      // Kansas — Overland Park / Greater KC
      case 'ks-prairiefire':
        model = buildPrairiefireMuseum(lm, cast, hitProxies);
        break;
      case 'ks-kauffman':
        model = buildKauffmanCenter(lm, cast, hitProxies);
        break;
      case 'ks-onekc':
        model = buildOneKansasCityPlace(lm, cast, hitProxies);
        break;
      case 'ks-campus':
        model = buildOverlandParkClockTower(lm, cast, hitProxies);
        break;

      // South Carolina — Greenville
      case 'sc-liberty':
        model = buildLibertyBridgeFalls(lm, cast, hitProxies);
        break;
      case 'sc-landmark':
        model = buildGreenvilleLandmarkTower(lm, cast, hitProxies);
        break;
      case 'sc-poinsett':
        model = buildPoinsettHotel(lm, cast, hitProxies);
        break;
      case 'sc-peace':
        model = buildPeaceCenter(lm, cast, hitProxies);
        break;
    }

    if (model) {
      group.add(model);
    }
  }

  return { group, hitProxies, animated };
}
