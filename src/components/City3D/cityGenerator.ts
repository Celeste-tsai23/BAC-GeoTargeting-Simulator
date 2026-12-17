import type { ScopeId } from '../../data/types';
import { getStateCityProfile, type LandmarkFootprint } from './stateProfiles';

export interface CityBuilding {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  hasRoofCap: boolean;
  roofCapHeight: number;
  toneIndex: number;
  zoneType: 'commercial' | 'residential';
}

export interface CityTree {
  x: number;
  z: number;
  scale: number;
  toneShift: number;
}

/**
 * 4 audience visualization states (vivid red & vivid yellow for TA):
 * - covered:    Inside radius + TA + allocated budget (顯眼亮紅色小人)
 * - potential:  Inside radius + TA + uncovered by budget (深紅小人 + 菱形標記)
 * - outside_ta: Outside radius + TA (顯眼亮黃色小人)
 * - general:    Non-TA residents (灰綠小人)
 */
export type CitizenStatus = 'general' | 'outside_ta' | 'potential' | 'covered';

export interface SimulatedCitizen {
  index: number;
  simId: string;
  x: number;
  z: number;
  distanceKm: number;
  homeRadius: number;
  homeAngle: number;
  angularSpan: number;
  radialSway: number;
  walkSpeed: number;
  walkPhase: number;
  strideFreq: number;
  taScore: number; // Independent random score in [0, 1) — uncorrelated with angle
  reachRank: number; // Independent random priority in [0, 1)
  interest: string;
  neighborhoodZone: string;
}

export interface CitizenRuntimeInfo extends SimulatedCitizen {
  inRadius: boolean;
  isPotentialBuyer: boolean; // True for TA both inside and outside radius
  isInRadiusTA: boolean;
  isCovered: boolean;
  status: CitizenStatus;
}

export interface GeneratedCityLayout {
  scope: ScopeId;
  buildings: CityBuilding[];
  trees: CityTree[];
  citizens: SimulatedCitizen[];
}

export const WORLD_UNITS_PER_KM = 0.44;
export const CITY_HALF_EXTENT = 19.5;
export const CITIZEN_COUNT = 240;

export const ROAD_LINES = [-17.2, -11.6, -5.6, 0, 5.6, 11.6, 17.2];
const ROAD_HALF_WIDTH = 0.82;
const MAIN_ROAD_HALF_WIDTH = 1.05;

const FICTIONAL_ELECTRONICS_INTERESTS = [
  '大尺寸 4K 電視與家庭劇院',
  '高效能筆電與居家辦公設備',
  '降噪耳機與無線音響系統',
  '節能智慧家電與空調設備',
  '微單眼相機與影音創作配件',
  '電競螢幕與家用遊戲主機',
  '智慧手錶與穿戴式裝置',
  '平板電腦與學習數位周邊',
];

const NEIGHBORHOOD_ZONES = [
  '核心商業區',
  '中環住宅區',
  '公園綠帶社區',
  '外環通勤生活圈',
];

// Deterministic Mulberry32 PRNG
function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function collidesWithLandmarks(
  x: number,
  z: number,
  padX: number,
  padZ: number,
  landmarks: LandmarkFootprint[]
): boolean {
  for (const lm of landmarks) {
    if (Math.abs(x - lm.x) < lm.rx + padX && Math.abs(z - lm.z) < lm.rz + padZ) {
      return true;
    }
  }
  return false;
}

export function generateCityLayout(scope: ScopeId = 'all'): GeneratedCityLayout {
  const profile = getStateCityProfile(scope);
  const rng = createSeededRng(20261209 + profile.seedOffset * 7919);
  const taRng = createSeededRng(987654321 + profile.seedOffset * 3571);

  const plazaHalf = profile.storeSpec.plazaHalfSize;
  const isInCentralStorePlaza = (x: number, z: number) =>
    Math.abs(x) < plazaHalf && Math.abs(z) < plazaHalf;

  const buildings: CityBuilding[] = [];
  const trees: CityTree[] = [];

  const blockCenters: Array<{ cx: number; cz: number; sizeX: number; sizeZ: number }> = [];
  for (let ix = 0; ix < ROAD_LINES.length - 1; ix++) {
    for (let iz = 0; iz < ROAD_LINES.length - 1; iz++) {
      const x0 =
        ROAD_LINES[ix] + (ROAD_LINES[ix] === 0 ? MAIN_ROAD_HALF_WIDTH : ROAD_HALF_WIDTH) + 0.35;
      const x1 =
        ROAD_LINES[ix + 1] -
        (ROAD_LINES[ix + 1] === 0 ? MAIN_ROAD_HALF_WIDTH : ROAD_HALF_WIDTH) -
        0.35;
      const z0 =
        ROAD_LINES[iz] + (ROAD_LINES[iz] === 0 ? MAIN_ROAD_HALF_WIDTH : ROAD_HALF_WIDTH) + 0.35;
      const z1 =
        ROAD_LINES[iz + 1] -
        (ROAD_LINES[iz + 1] === 0 ? MAIN_ROAD_HALF_WIDTH : ROAD_HALF_WIDTH) -
        0.35;
      blockCenters.push({
        cx: (x0 + x1) * 0.5,
        cz: (z0 + z1) * 0.5,
        sizeX: x1 - x0,
        sizeZ: z1 - z0,
      });
    }
  }

  let bIdx = 0;
  for (const block of blockCenters) {
    const distFromCenter = Math.hypot(block.cx, block.cz);
    if (distFromCenter < plazaHalf - 0.1) continue;

    // Skip generic block buildings wherever a real-world state landmark sits
    if (collidesWithLandmarks(block.cx, block.cz, 0.35, 0.35, profile.landmarks)) {
      continue;
    }

    const isParkBlock =
      (Math.abs(block.cx - 8.6) < 1.5 && Math.abs(block.cz + 8.6) < 1.5) ||
      (Math.abs(block.cx + 8.6) < 1.5 && Math.abs(block.cz - 8.6) < 1.5) ||
      (Math.abs(block.cx + 14.4) < 1.5 && Math.abs(block.cz + 2.8) < 1.5);

    if (isParkBlock) {
      for (let t = 0; t < 5; t++) {
        const tx = block.cx + (rng() - 0.5) * (block.sizeX * 0.72);
        const tz = block.cz + (rng() - 0.5) * (block.sizeZ * 0.72);
        if (!collidesWithLandmarks(tx, tz, 0.4, 0.4, profile.landmarks)) {
          trees.push({
            x: tx,
            z: tz,
            scale: 0.78 + rng() * 0.48,
            toneShift: rng(),
          });
        }
      }
      continue;
    }

    const subCount = distFromCenter < 13.5 ? 2 : 1;
    const splitX = rng() > 0.5;

    for (let s = 0; s < subCount; s++) {
      let bx = block.cx;
      let bz = block.cz;
      let bw = block.sizeX * (0.58 + rng() * 0.2);
      let bd = block.sizeZ * (0.58 + rng() * 0.2);

      if (subCount === 2) {
        if (splitX) {
          bw = block.sizeX * (0.36 + rng() * 0.08);
          bd = block.sizeZ * (0.52 + rng() * 0.22);
          bx = block.cx + (s === 0 ? -block.sizeX * 0.24 : block.sizeX * 0.24);
          bz = block.cz + (rng() - 0.5) * block.sizeZ * 0.16;
        } else {
          bw = block.sizeX * (0.52 + rng() * 0.22);
          bd = block.sizeZ * (0.36 + rng() * 0.08);
          bz = block.cz + (s === 0 ? -block.sizeZ * 0.24 : block.sizeZ * 0.24);
          bx = block.cx + (rng() - 0.5) * block.sizeX * 0.16;
        }
      }

      if (isInCentralStorePlaza(bx, bz)) continue;
      if (collidesWithLandmarks(bx, bz, bw * 0.5 + 0.3, bd * 0.5 + 0.3, profile.landmarks)) {
        continue;
      }

      const isCommercial = distFromCenter < profile.theme.commercialRadius;
      const baseH =
        (isCommercial ? 1.55 + rng() * 1.65 : 0.9 + rng() * 1.15) *
        profile.theme.heightMultiplier;

      buildings.push({
        id: `B-${++bIdx}`,
        x: bx,
        z: bz,
        width: Math.max(0.95, bw),
        depth: Math.max(0.95, bd),
        height: baseH,
        hasRoofCap: rng() > 0.35,
        roofCapHeight: 0.16 + rng() * 0.22,
        toneIndex: Math.floor(rng() * 4),
        zoneType: isCommercial ? 'commercial' : 'residential',
      });
    }

    const treeCount = distFromCenter < 17 ? 2 : 1;
    for (let t = 0; t < treeCount; t++) {
      const cornerX = block.cx + (t === 0 ? -1 : 1) * (block.sizeX * 0.44);
      const cornerZ = block.cz + (rng() > 0.5 ? 1 : -1) * (block.sizeZ * 0.44);
      if (
        !isInCentralStorePlaza(cornerX, cornerZ) &&
        !collidesWithLandmarks(cornerX, cornerZ, 0.45, 0.45, profile.landmarks)
      ) {
        trees.push({
          x: cornerX,
          z: cornerZ,
          scale: 0.68 + rng() * 0.36,
          toneShift: rng(),
        });
      }
    }
  }

  // Generate CITIZEN_COUNT spatially well-distributed citizens across all 360° (inner + outer zones)
  const rawPositions: Array<{
    cx: number;
    cz: number;
    distKm: number;
    homeRadius: number;
    homeAngle: number;
  }> = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < CITIZEN_COUNT; i++) {
    const u = (i + 0.5) / CITIZEN_COUNT;
    const distKm = 3.6 + Math.sqrt(u) * 34.8;
    const worldR = distKm * WORLD_UNITS_PER_KM;
    let angle = i * goldenAngle + (rng() - 0.5) * 0.45;

    let cx = Math.cos(angle) * worldR;
    let cz = Math.sin(angle) * worldR;

    let attempts = 0;
    while (attempts < 18) {
      const collidesBuilding = buildings.some(
        (b) =>
          Math.abs(cx - b.x) < b.width * 0.5 + 0.42 &&
          Math.abs(cz - b.z) < b.depth * 0.5 + 0.42
      );
      const collidesLm = collidesWithLandmarks(cx, cz, 0.45, 0.45, profile.landmarks);
      if (
        !collidesBuilding &&
        !collidesLm &&
        !isInCentralStorePlaza(cx, cz) &&
        Math.abs(cx) < CITY_HALF_EXTENT - 0.75 &&
        Math.abs(cz) < CITY_HALF_EXTENT - 0.75
      ) {
        break;
      }
      angle += 0.37;
      cx = Math.cos(angle) * worldR;
      cz = Math.sin(angle) * worldR;
      attempts++;
    }

    cx = Math.max(-CITY_HALF_EXTENT + 0.75, Math.min(CITY_HALF_EXTENT - 0.75, cx));
    cz = Math.max(-CITY_HALF_EXTENT + 0.75, Math.min(CITY_HALF_EXTENT - 0.75, cz));
    const homeRadius = Math.hypot(cx, cz);
    const homeAngle = Math.atan2(cz, cx);
    const actualDistKm = homeRadius / WORLD_UNITS_PER_KM;
    rawPositions.push({ cx, cz, distKm: actualDistKm, homeRadius, homeAngle });
  }

  // Independent Fisher-Yates shuffles within radial buckets so TA is randomly scattered 360°
  const taScores = new Array<number>(CITIZEN_COUNT);
  const reachRanks = new Array<number>(CITIZEN_COUNT);

  const buckets = [
    rawPositions.map((p, idx) => ({ p, idx })).filter((o) => o.p.distKm <= 12),
    rawPositions.map((p, idx) => ({ p, idx })).filter((o) => o.p.distKm > 12 && o.p.distKm <= 20),
    rawPositions.map((p, idx) => ({ p, idx })).filter((o) => o.p.distKm > 20 && o.p.distKm <= 30),
    rawPositions.map((p, idx) => ({ p, idx })).filter((o) => o.p.distKm > 30),
  ];

  for (const bucket of buckets) {
    const n = bucket.length;
    if (n === 0) continue;
    const shuffled = shuffleInPlace([...bucket], taRng);
    for (let k = 0; k < n; k++) {
      taScores[shuffled[k].idx] = (k + taRng() * 0.65) / n;
    }
    const shuffledReach = shuffleInPlace([...bucket], taRng);
    for (let k = 0; k < n; k++) {
      reachRanks[shuffledReach[k].idx] = (k + taRng() * 0.5) / n;
    }
  }

  const citizens: SimulatedCitizen[] = rawPositions.map((pos, i) => {
    const arcLengthWorld = 1.6 + rng() * 2.1;
    const angularSpan = Math.min(0.46, arcLengthWorld / Math.max(3.2, pos.homeRadius));
    // Generous radial walking range so TA pedestrians visibly cross the radius line
    const radialSway = 1.35 + rng() * 1.1;
    const walkSpeed = 0.24 + rng() * 0.24;
    const walkPhase = rng() * Math.PI * 2;
    const strideFreq = 3.2 + rng() * 1.1;

    const zoneIdx =
      pos.distKm < 10 ? 0 : pos.distKm < 20 ? 1 : pos.distKm < 28 ? 2 : 3;

    return {
      index: i,
      simId: `SIM-${String(i + 1).padStart(3, '0')}`,
      x: pos.cx,
      z: pos.cz,
      distanceKm: Number(pos.distKm.toFixed(1)),
      homeRadius: pos.homeRadius,
      homeAngle: pos.homeAngle,
      angularSpan,
      radialSway,
      walkSpeed,
      walkPhase,
      strideFreq,
      taScore: taScores[i],
      reachRank: reachRanks[i],
      interest: FICTIONAL_ELECTRONICS_INTERESTS[i % FICTIONAL_ELECTRONICS_INTERESTS.length],
      neighborhoodZone: NEIGHBORHOOD_ZONES[zoneIdx],
    };
  });

  return { scope, buildings, trees, citizens };
}

/**
 * Computes live grounded pedestrian walking position, heading yaw, and smooth leg-stride phase.
 * ZERO vertical hopping — feet stay grounded while legs alternate smoothly in stride!
 */
export function computeCitizenLivePos(
  c: SimulatedCitizen,
  elapsedSec: number,
  out: {
    x: number;
    z: number;
    liveDistKm: number;
    headingYaw: number;
    stridePhase: number;
    speedNorm: number;
  }
): void {
  const omega = c.walkSpeed;
  const phase = elapsedSec * omega + c.walkPhase;
  const radialPhase = elapsedSec * omega * 0.85 + c.walkPhase * 1.3 + c.index * 0.7;

  const angle = c.homeAngle + Math.sin(phase) * c.angularSpan;
  const dAngle = Math.cos(phase) * c.angularSpan * omega;

  const radius = Math.max(
    2.9,
    Math.min(CITY_HALF_EXTENT - 1.1, c.homeRadius + Math.sin(radialPhase) * c.radialSway)
  );
  const dRadius = Math.cos(radialPhase) * c.radialSway * omega * 0.85;

  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  let lx = cosA * radius;
  let lz = sinA * radius;

  const vx = dRadius * cosA - radius * sinA * dAngle;
  const vz = dRadius * sinA + radius * cosA * dAngle;
  const speed = Math.hypot(vx, vz);

  const limit = CITY_HALF_EXTENT - 0.75;
  if (lx > limit) lx = limit;
  if (lx < -limit) lx = -limit;
  if (lz > limit) lz = limit;
  if (lz < -limit) lz = -limit;

  out.x = lx;
  out.z = lz;
  out.liveDistKm = Math.hypot(lx, lz) / WORLD_UNITS_PER_KM;
  out.headingYaw = speed > 0.01 ? Math.atan2(vx, vz) : c.homeAngle;
  out.stridePhase = elapsedSec * c.strideFreq + c.walkPhase;
  out.speedNorm = Math.min(1, speed / 0.55);
}

/**
 * Real-time boundary evaluation: switches TA between Red (inside) and Yellow (outside) as they walk!
 */
export function resolveLiveCitizenStatus(
  isPotentialBuyer: boolean,
  reachRank: number,
  liveDistKm: number,
  radiusKm: number,
  coverageRatio: number,
  spend: number
): CitizenStatus {
  if (!isPotentialBuyer) return 'general';
  if (liveDistKm > radiusKm) return 'outside_ta';
  if (spend > 0 && coverageRatio > 0) {
    if (coverageRatio >= 0.999 || reachRank <= coverageRatio) {
      return 'covered';
    }
  }
  return 'potential';
}

export function evaluateCitizensRuntime(
  citizens: SimulatedCitizen[],
  radiusKm: number,
  targetRatio: number,
  coverageRatio: number,
  spend: number
): CitizenRuntimeInfo[] {
  const TA_VISUAL_SCALE = 3.0;
  const effectiveTaThreshold = Math.min(0.95, targetRatio * TA_VISUAL_SCALE);

  return citizens.map((c) => {
    const inRadius = c.distanceKm <= radiusKm;
    const isPotentialBuyer = c.taScore < effectiveTaThreshold;
    const isInRadiusTA = inRadius && isPotentialBuyer;
    const status = resolveLiveCitizenStatus(
      isPotentialBuyer,
      c.reachRank,
      c.distanceKm,
      radiusKm,
      coverageRatio,
      spend
    );

    return {
      ...c,
      inRadius,
      isPotentialBuyer,
      isInRadiusTA,
      isCovered: status === 'covered',
      status,
    };
  });
}
