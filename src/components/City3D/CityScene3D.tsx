import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  CITIZEN_COUNT,
  CITY_HALF_EXTENT,
  ROAD_LINES,
  WORLD_UNITS_PER_KM,
  computeCitizenLivePos,
  resolveLiveCitizenStatus,
  type CitizenRuntimeInfo,
  type CitizenStatus,
  type GeneratedCityLayout,
} from './cityGenerator';

export interface CityScene3DProps {
  layout: GeneratedCityLayout;
  citizensRuntime: CitizenRuntimeInfo[];
  radiusKm: number;
  coverageRatio: number;
  monthlyFrequency: number;
  spend: number;
  isCrowdMoving: boolean;
  selectedCitizenIndex: number | null;
  storeSelected: boolean;
  cameraResetSignal: number;
  onSelectCitizen: (index: number, liveStatus?: CitizenStatus, liveDistKm?: number) => void;
  onSelectStore: () => void;
  onClearSelection: () => void;
  onWebGLFallback: (reason: string) => void;
}

const COLOR_BG = 0xdfe6d7;

// High-visibility Vivid Red & Vivid Yellow audience palette
const COLOR_COVERED_SHIRT = new THREE.Color('#E53935');     // Vivid Red (In-radius TA, covered)
const COLOR_POTENTIAL_SHIRT = new THREE.Color('#B71C1C');   // Deep Crimson (In-radius TA, uncovered)
const COLOR_OUTSIDE_TA_SHIRT = new THREE.Color('#FFD600');  // Vivid Yellow (Out-of-radius TA)
const COLOR_GENERAL_SHIRT = new THREE.Color('#97A299');     // Neutral Sage Gray (General residents)

const COLOR_COVERED_PANTS = new THREE.Color('#2E2A2B');
const COLOR_POTENTIAL_PANTS = new THREE.Color('#3B2A2C');
const COLOR_OUTSIDE_TA_PANTS = new THREE.Color('#3B3620');
const COLOR_GENERAL_PANTS = new THREE.Color('#545E57');

const COLOR_SKIN_TA = new THREE.Color('#FCEEE2');
const COLOR_SKIN_GENERAL = new THREE.Color('#E3E0D8');

const BUILDING_PALETTE = [
  new THREE.Color('#BDC7B6'),
  new THREE.Color('#C8CFC2'),
  new THREE.Color('#B0BCA9'),
  new THREE.Color('#D1D7CA'),
];

const ROOF_CAP_PALETTE = [
  new THREE.Color('#ABB6A4'),
  new THREE.Color('#B8C1B2'),
  new THREE.Color('#9EA997'),
  new THREE.Color('#C1C8BA'),
];

const TREE_PALETTE = [
  new THREE.Color('#7C975E'),
  new THREE.Color('#6E8A52'),
  new THREE.Color('#89A26B'),
];

function detectSoftwareWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(25, 61, 49, 0.36)');
  grad.addColorStop(0.55, 'rgba(25, 61, 49, 0.14)');
  grad.addColorStop(1, 'rgba(25, 61, 49, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds articulated miniature human figurine parts:
 * - singleLegGeo: pivoted at the hip (y = 0 at hip joint, extends downward to y = -0.37)
 *   so left & right legs swing smoothly in a natural grounded walking gait (ZERO hopping!)
 * - upperBodyGeo: tailored torso + rounded shoulders + two arms
 * - headGeo: neck + naturally proportioned head
 */
function buildArticulatedHumanGeometries(): {
  singleLegGeo: THREE.BufferGeometry;
  upperBodyGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
} {
  const leg = new THREE.CapsuleGeometry(0.048, 0.275, 4, 8);
  leg.translate(0, -0.185, 0);

  const torso = new THREE.CylinderGeometry(0.125, 0.105, 0.36, 10);
  torso.scale(1.15, 1, 0.72);
  torso.translate(0, 0.54, 0);

  const shoulders = new THREE.CapsuleGeometry(0.076, 0.17, 4, 8);
  shoulders.rotateZ(Math.PI / 2);
  shoulders.translate(0, 0.68, 0);

  const leftArm = new THREE.CapsuleGeometry(0.037, 0.23, 4, 8);
  leftArm.rotateZ(0.14);
  leftArm.translate(-0.165, 0.525, 0);

  const rightArm = new THREE.CapsuleGeometry(0.037, 0.23, 4, 8);
  rightArm.rotateZ(-0.14);
  rightArm.translate(0.165, 0.525, 0);

  const upperBodyGeo = mergeGeometries([torso, shoulders, leftArm, rightArm])!;
  torso.dispose();
  shoulders.dispose();
  leftArm.dispose();
  rightArm.dispose();

  const neck = new THREE.CylinderGeometry(0.042, 0.048, 0.07, 8);
  neck.translate(0, 0.755, 0);

  const cranium = new THREE.SphereGeometry(0.112, 12, 10);
  cranium.scale(0.96, 1.04, 0.98);
  cranium.translate(0, 0.885, 0);

  const headGeo = mergeGeometries([neck, cranium])!;
  neck.dispose();
  cranium.dispose();

  return { singleLegGeo: leg, upperBodyGeo, headGeo };
}

function buildFlagshipStoreGroup(shadowTex: THREE.CanvasTexture): {
  group: THREE.Group;
  hitProxy: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = 'bac-flagship-store';

  const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  group.add(shadowPlane);

  const plinthMat = new THREE.MeshStandardMaterial({
    color: '#E5EAE0',
    roughness: 0.9,
    metalness: 0.02,
  });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 4.2), plinthMat);
  plinth.position.y = 0.11;
  plinth.receiveShadow = true;
  group.add(plinth);

  const wallMat = new THREE.MeshStandardMaterial({
    color: '#193D31',
    roughness: 0.78,
    metalness: 0.06,
  });
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(3.35, 2.05, 3.15), wallMat);
  mainBody.position.y = 0.22 + 1.025;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  const roofTrimMat = new THREE.MeshStandardMaterial({
    color: '#244B3D',
    roughness: 0.72,
    metalness: 0.08,
  });
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.2, 3.35), roofTrimMat);
  roofTrim.position.y = 2.34;
  roofTrim.castShadow = true;
  roofTrim.receiveShadow = true;
  group.add(roofTrim);

  const roofDeckMat = new THREE.MeshStandardMaterial({
    color: '#739057',
    roughness: 0.82,
    metalness: 0.03,
  });
  const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.16, 2.92), roofDeckMat);
  roofDeck.position.y = 2.52;
  roofDeck.castShadow = true;
  roofDeck.receiveShadow = true;
  group.add(roofDeck);

  const skylightFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.14, 1.02),
    roofTrimMat
  );
  skylightFrame.position.set(-0.25, 2.66, -0.2);
  group.add(skylightFrame);

  const skylightGlassMat = new THREE.MeshStandardMaterial({
    color: '#DCE8DF',
    roughness: 0.22,
    metalness: 0.18,
  });
  const skylightGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.06, 0.86),
    skylightGlassMat
  );
  skylightGlass.position.set(-0.25, 2.74, -0.2);
  group.add(skylightGlass);

  const hvacMat = new THREE.MeshStandardMaterial({
    color: '#B5C0B0',
    roughness: 0.62,
    metalness: 0.25,
  });
  const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.52), hvacMat);
  hvac.position.set(0.95, 2.72, -0.65);
  hvac.castShadow = true;
  group.add(hvac);

  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: '#FCFCF8',
    emissive: '#F5EFE0',
    emissiveIntensity: 0.28,
    roughness: 0.35,
    metalness: 0.05,
  });
  const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.12), doorGlowMat);
  frontDoor.position.set(0, 0.22 + 0.575, 1.56);
  group.add(frontDoor);

  const sideWindow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, 1.2), doorGlowMat);
  sideWindow.position.set(1.66, 0.22 + 0.62, 0.15);
  group.add(sideWindow);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 0.52), roofTrimMat);
  canopy.position.set(0, 1.5, 1.78);
  canopy.castShadow = true;
  group.add(canopy);

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: '#D3A044',
    roughness: 0.38,
    metalness: 0.52,
  });
  const signStrip = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.1, 0.08), goldTrimMat);
  signStrip.position.set(0, 1.98, 1.6);
  group.add(signStrip);

  const sideStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 1.48), goldTrimMat);
  sideStrip.position.set(1.7, 1.98, 0.15);
  group.add(sideStrip);

  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 3.0, 4.2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 1.5;
  hitProxy.userData = { kind: 'store' };
  group.add(hitProxy);

  return { group, hitProxy };
}

export function CityScene3D({
  layout,
  citizensRuntime,
  radiusKm,
  coverageRatio,
  monthlyFrequency,
  spend,
  isCrowdMoving,
  selectedCitizenIndex,
  storeSelected,
  cameraResetSignal,
  onSelectCitizen,
  onSelectStore,
  onClearSelection,
  onWebGLFallback,
}: CityScene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef({
    radiusKm,
    coverageRatio,
    monthlyFrequency,
    spend,
    isCrowdMoving,
    citizensRuntime,
    selectedCitizenIndex,
    storeSelected,
  });
  stateRef.current = {
    radiusKm,
    coverageRatio,
    monthlyFrequency,
    spend,
    isCrowdMoving,
    citizensRuntime,
    selectedCitizenIndex,
    storeSelected,
  };

  const callbacksRef = useRef({
    onSelectCitizen,
    onSelectStore,
    onClearSelection,
    onWebGLFallback,
  });
  callbacksRef.current = {
    onSelectCitizen,
    onSelectStore,
    onClearSelection,
    onWebGLFallback,
  };

  const resetCameraFlagRef = useRef(false);
  const forceSyncRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    forceSyncRef.current?.();
  }, [citizensRuntime, radiusKm, coverageRatio, spend, selectedCitizenIndex, storeSelected]);

  useEffect(() => {
    if (cameraResetSignal > 0) {
      resetCameraFlagRef.current = true;
    }
  }, [cameraResetSignal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const probe = detectSoftwareWebGL();
    if (!probe.supported) {
      callbacksRef.current.onWebGLFallback('目前無法啟用 WebGL，已自動切換為 2D 平面示意圖');
      return;
    }
    const isSoftwareGl = probe.isSoftwareGl;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);
    const aspect = width / height;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(COLOR_BG);
    scene.fog = new THREE.Fog(COLOR_BG, 52, 108);

    const FRUSTUM_SIZE = 25.5;
    const camera = new THREE.OrthographicCamera(
      (-FRUSTUM_SIZE * aspect) / 2,
      (FRUSTUM_SIZE * aspect) / 2,
      FRUSTUM_SIZE / 2,
      -FRUSTUM_SIZE / 2,
      0.1,
      200
    );
    const DEFAULT_CAM_POS = new THREE.Vector3(26, 23.5, 26);
    const DEFAULT_TARGET = new THREE.Vector3(0, 0.25, 0);
    camera.position.copy(DEFAULT_CAM_POS);
    camera.zoom = 1.12;
    camera.lookAt(DEFAULT_TARGET);
    camera.updateProjectionMatrix();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      callbacksRef.current.onWebGLFallback('WebGL 啟動失敗，已自動切換為 2D 平面示意圖');
      return;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const domEl = renderer.domElement;
    domEl.style.position = 'absolute';
    domEl.style.inset = '0';
    domEl.style.display = 'block';
    domEl.style.width = '100%';
    domEl.style.height = '100%';
    domEl.style.cursor = 'grab';
    container.appendChild(domEl);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      callbacksRef.current.onWebGLFallback('3D 繪圖環境中斷，已自動切換為 2D 平面示意圖');
    };
    domEl.addEventListener('webglcontextlost', handleContextLost);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight('#F7FAF4', '#B9C7B0', 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF6E6', 1.45);
    keyLight.position.set(22, 34, 16);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1536, 1536);
      keyLight.shadow.camera.left = -22;
      keyLight.shadow.camera.right = 22;
      keyLight.shadow.camera.top = 22;
      keyLight.shadow.camera.bottom = -22;
      keyLight.shadow.camera.near = 4;
      keyLight.shadow.camera.far = 90;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#D9E8DE', 0.45);
    rimLight.position.set(-24, 18, -20);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, domEl);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.minZoom = 0.62;
    controls.maxZoom = 2.6;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2.3;
    controls.panSpeed = 0.7;
    controls.rotateSpeed = 0.75;
    controls.update();

    controls.addEventListener('start', () => {
      resetCameraFlagRef.current = false;
      domEl.style.cursor = 'grabbing';
    });
    controls.addEventListener('end', () => {
      domEl.style.cursor = 'grab';
    });

    // === 1. Horizon Ground & Architectural City Plinth ===
    const horizonGeo = new THREE.PlaneGeometry(180, 180);
    const horizonMat = new THREE.MeshStandardMaterial({
      color: '#DFE6D7',
      roughness: 1.0,
      metalness: 0,
    });
    const horizonGround = new THREE.Mesh(horizonGeo, horizonMat);
    horizonGround.rotation.x = -Math.PI / 2;
    horizonGround.position.y = -0.82;
    scene.add(horizonGround);

    const boardSize = CITY_HALF_EXTENT * 2 + 1.2;
    const plinthGeo = new THREE.BoxGeometry(boardSize, 0.82, boardSize);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#CDD7C5',
      roughness: 0.92,
      metalness: 0.02,
    });
    const cityPlinth = new THREE.Mesh(plinthGeo, plinthMat);
    cityPlinth.position.y = -0.41;
    cityPlinth.receiveShadow = true;
    scene.add(cityPlinth);

    const topDeckGeo = new THREE.PlaneGeometry(boardSize - 0.16, boardSize - 0.16);
    const topDeckMat = new THREE.MeshStandardMaterial({
      color: '#E5ECE0',
      roughness: 0.94,
      metalness: 0.01,
    });
    const topDeck = new THREE.Mesh(topDeckGeo, topDeckMat);
    topDeck.rotation.x = -Math.PI / 2;
    topDeck.position.y = 0.005;
    topDeck.receiveShadow = true;
    scene.add(topDeck);

    // === 2. Road Network ===
    const roadMat = new THREE.MeshStandardMaterial({
      color: '#F4F5EF',
      roughness: 0.92,
      metalness: 0.01,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const roadSpan = boardSize - 0.5;
    const roadGroup = new THREE.Group();
    for (const coord of ROAD_LINES) {
      const w = coord === 0 ? 1.95 : 1.38;
      const roadX = new THREE.Mesh(new THREE.PlaneGeometry(roadSpan, w), roadMat);
      roadX.rotation.x = -Math.PI / 2;
      roadX.position.set(0, 0.018, coord);
      roadX.receiveShadow = true;
      roadGroup.add(roadX);

      const roadZ = new THREE.Mesh(new THREE.PlaneGeometry(w, roadSpan), roadMat);
      roadZ.rotation.x = -Math.PI / 2;
      roadZ.position.set(coord, 0.019, 0);
      roadZ.receiveShadow = true;
      roadGroup.add(roadZ);
    }
    scene.add(roadGroup);

    // === 3. Central BAC Flagship Store ===
    const shadowTex = createContactShadowTexture();
    const { group: storeGroup, hitProxy: storeHitProxy } = buildFlagshipStoreGroup(shadowTex);
    scene.add(storeGroup);

    // === 4. Surrounding Architectural Buildings ===
    const dummy = new THREE.Object3D();
    const bCount = layout.buildings.length;
    const bGeo = new THREE.BoxGeometry(1, 1, 1);
    const bMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.88,
      metalness: 0.03,
    });
    const buildingMesh = new THREE.InstancedMesh(bGeo, bMat, Math.max(1, bCount));
    buildingMesh.castShadow = !isSoftwareGl;
    buildingMesh.receiveShadow = true;

    const capBuildings = layout.buildings.filter((b) => b.hasRoofCap);
    const capMesh = new THREE.InstancedMesh(
      bGeo,
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.78,
        metalness: 0.05,
      }),
      Math.max(1, capBuildings.length)
    );
    capMesh.castShadow = !isSoftwareGl;
    capMesh.receiveShadow = true;

    layout.buildings.forEach((b, i) => {
      dummy.position.set(b.x, b.height * 0.5, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.width, b.height, b.depth);
      dummy.updateMatrix();
      buildingMesh.setMatrixAt(i, dummy.matrix);
      buildingMesh.setColorAt(i, BUILDING_PALETTE[b.toneIndex % BUILDING_PALETTE.length]);
    });
    buildingMesh.instanceMatrix.needsUpdate = true;
    if (buildingMesh.instanceColor) buildingMesh.instanceColor.needsUpdate = true;
    buildingMesh.computeBoundingSphere();
    scene.add(buildingMesh);

    capBuildings.forEach((b, i) => {
      dummy.position.set(b.x, b.height + b.roofCapHeight * 0.5, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.width * 0.76, b.roofCapHeight, b.depth * 0.76);
      dummy.updateMatrix();
      capMesh.setMatrixAt(i, dummy.matrix);
      capMesh.setColorAt(i, ROOF_CAP_PALETTE[b.toneIndex % ROOF_CAP_PALETTE.length]);
    });
    capMesh.instanceMatrix.needsUpdate = true;
    if (capMesh.instanceColor) capMesh.instanceColor.needsUpdate = true;
    capMesh.computeBoundingSphere();
    scene.add(capMesh);

    // === 5. Urban Trees ===
    const tCount = layout.trees.length;
    const trunkGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.42, 6);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: '#7E6E5B',
      roughness: 0.92,
      metalness: 0,
    });
    const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, Math.max(1, tCount));

    const canopyGeo = new THREE.DodecahedronGeometry(0.36, 0);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.86,
      metalness: 0.02,
    });
    const canopyMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, Math.max(1, tCount));
    canopyMesh.castShadow = !isSoftwareGl;
    canopyMesh.receiveShadow = true;

    layout.trees.forEach((t, i) => {
      dummy.position.set(t.x, 0.21 * t.scale, t.z);
      dummy.rotation.set(0, t.toneShift * Math.PI, 0);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 0.6 * t.scale, t.z);
      dummy.rotation.set(0, t.toneShift * Math.PI * 2, 0);
      dummy.scale.set(t.scale * 1.05, t.scale * 1.2, t.scale * 1.05);
      dummy.updateMatrix();
      canopyMesh.setMatrixAt(i, dummy.matrix);
      canopyMesh.setColorAt(
        i,
        TREE_PALETTE[Math.floor(t.toneShift * TREE_PALETTE.length) % TREE_PALETTE.length]
      );
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    canopyMesh.instanceMatrix.needsUpdate = true;
    if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
    trunkMesh.computeBoundingSphere();
    canopyMesh.computeBoundingSphere();
    scene.add(trunkMesh, canopyMesh);

    // === 6. Catchment Radius Zone ===
    const radiusGroup = new THREE.Group();
    radiusGroup.position.y = 0.044;

    const fillDiscGeo = new THREE.CircleGeometry(1, 72);
    const fillDiscMat = new THREE.MeshBasicMaterial({
      color: '#E53935',
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const fillDisc = new THREE.Mesh(fillDiscGeo, fillDiscMat);
    fillDisc.rotation.x = -Math.PI / 2;
    radiusGroup.add(fillDisc);

    const dashCount = 68;
    const dashGeo = new THREE.BoxGeometry(0.056, 0.018, 0.02);
    const dashMat = new THREE.MeshBasicMaterial({
      color: '#193D31',
      transparent: true,
      opacity: 0.9,
    });
    const dashRingMesh = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
    for (let i = 0; i < dashCount; i++) {
      const angle = (i / dashCount) * Math.PI * 2;
      dummy.position.set(Math.cos(angle), 0.01, Math.sin(angle));
      dummy.rotation.set(0, -angle + Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dashRingMesh.setMatrixAt(i, dummy.matrix);
    }
    dashRingMesh.instanceMatrix.needsUpdate = true;
    radiusGroup.add(dashRingMesh);

    let currentWorldRadius = stateRef.current.radiusKm * WORLD_UNITS_PER_KM;
    radiusGroup.scale.set(currentWorldRadius, 1, currentWorldRadius);
    scene.add(radiusGroup);

    // === 7. Ad Signal Pulse Rings ===
    const pulseRingGeo = new THREE.RingGeometry(0.955, 1.0, 64);
    const pulseRingMat1 = new THREE.MeshBasicMaterial({
      color: '#E53935',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pulseRingMat2 = new THREE.MeshBasicMaterial({
      color: '#193D31',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pulseRing1 = new THREE.Mesh(pulseRingGeo, pulseRingMat1);
    pulseRing1.rotation.x = -Math.PI / 2;
    pulseRing1.position.y = 0.058;
    const pulseRing2 = new THREE.Mesh(pulseRingGeo, pulseRingMat2);
    pulseRing2.rotation.x = -Math.PI / 2;
    pulseRing2.position.y = 0.054;
    scene.add(pulseRing1, pulseRing2);

    // === 8. Articulated Grounded Walking Human Figurines (Left Leg, Right Leg, Upper Body, Head) ===
    const { singleLegGeo, upperBodyGeo, headGeo } = buildArticulatedHumanGeometries();

    const legMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.82,
      metalness: 0.04,
    });
    const citizenLeftLegs = new THREE.InstancedMesh(singleLegGeo, legMat, CITIZEN_COUNT);
    citizenLeftLegs.castShadow = !isSoftwareGl;
    citizenLeftLegs.frustumCulled = false;

    const citizenRightLegs = new THREE.InstancedMesh(singleLegGeo, legMat, CITIZEN_COUNT);
    citizenRightLegs.castShadow = !isSoftwareGl;
    citizenRightLegs.frustumCulled = false;

    const shirtMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.56,
      metalness: 0.05,
    });
    const citizenShirts = new THREE.InstancedMesh(upperBodyGeo, shirtMat, CITIZEN_COUNT);
    citizenShirts.castShadow = !isSoftwareGl;
    citizenShirts.frustumCulled = false;

    const headMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.55,
      metalness: 0.04,
    });
    const citizenHeads = new THREE.InstancedMesh(headGeo, headMat, CITIZEN_COUNT);
    citizenHeads.castShadow = !isSoftwareGl;
    citizenHeads.frustumCulled = false;

    const coveredRingGeo = new THREE.RingGeometry(0.24, 0.35, 24);
    const coveredRingMat = new THREE.MeshBasicMaterial({
      color: '#E53935',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const citizenCoveredRings = new THREE.InstancedMesh(
      coveredRingGeo,
      coveredRingMat,
      CITIZEN_COUNT
    );
    citizenCoveredRings.frustumCulled = false;

    const diamondGeo = new THREE.OctahedronGeometry(0.13, 0);
    const diamondMat = new THREE.MeshStandardMaterial({
      color: '#C62828',
      roughness: 0.4,
      metalness: 0.14,
    });
    const citizenDiamonds = new THREE.InstancedMesh(diamondGeo, diamondMat, CITIZEN_COUNT);
    citizenDiamonds.frustumCulled = false;

    const outsideRingGeo = new THREE.RingGeometry(0.23, 0.34, 6);
    const outsideRingMat = new THREE.MeshBasicMaterial({
      color: '#F59E0B',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const citizenOutsideRings = new THREE.InstancedMesh(
      outsideRingGeo,
      outsideRingMat,
      CITIZEN_COUNT
    );
    citizenOutsideRings.frustumCulled = false;

    const hitGeo = new THREE.CylinderGeometry(0.45, 0.45, 1.5, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const citizenHitProxies = new THREE.InstancedMesh(hitGeo, hitMat, CITIZEN_COUNT);
    citizenHitProxies.frustumCulled = false;
    citizenHitProxies.userData = { kind: 'citizens' };

    scene.add(
      citizenLeftLegs,
      citizenRightLegs,
      citizenShirts,
      citizenHeads,
      citizenCoveredRings,
      citizenDiamonds,
      citizenOutsideRings,
      citizenHitProxies
    );

    const selRingGeo = new THREE.RingGeometry(0.42, 0.56, 32);
    const selRingMat = new THREE.MeshBasicMaterial({
      color: '#193D31',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    const selectionRing = new THREE.Mesh(selRingGeo, selRingMat);
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 0.072;
    selectionRing.visible = false;
    scene.add(selectionRing);

    const liveStatuses: Array<CitizenStatus | null> = new Array(CITIZEN_COUNT).fill(null);
    const liveDistKms = new Float32Array(CITIZEN_COUNT);
    const livePos = { x: 0, z: 0, liveDistKm: 0, headingYaw: 0, stridePhase: 0, speedNorm: 0 };
    let crowdClockSec = 0;

    const legDummy = new THREE.Object3D();
    legDummy.rotation.order = 'YXZ';

    const applyColorForStatus = (i: number, status: CitizenStatus) => {
      if (status === 'covered') {
        citizenShirts.setColorAt(i, COLOR_COVERED_SHIRT);
        citizenLeftLegs.setColorAt(i, COLOR_COVERED_PANTS);
        citizenRightLegs.setColorAt(i, COLOR_COVERED_PANTS);
        citizenHeads.setColorAt(i, COLOR_SKIN_TA);
      } else if (status === 'potential') {
        citizenShirts.setColorAt(i, COLOR_POTENTIAL_SHIRT);
        citizenLeftLegs.setColorAt(i, COLOR_POTENTIAL_PANTS);
        citizenRightLegs.setColorAt(i, COLOR_POTENTIAL_PANTS);
        citizenHeads.setColorAt(i, COLOR_SKIN_TA);
      } else if (status === 'outside_ta') {
        citizenShirts.setColorAt(i, COLOR_OUTSIDE_TA_SHIRT);
        citizenLeftLegs.setColorAt(i, COLOR_OUTSIDE_TA_PANTS);
        citizenRightLegs.setColorAt(i, COLOR_OUTSIDE_TA_PANTS);
        citizenHeads.setColorAt(i, COLOR_SKIN_TA);
      } else {
        citizenShirts.setColorAt(i, COLOR_GENERAL_SHIRT);
        citizenLeftLegs.setColorAt(i, COLOR_GENERAL_PANTS);
        citizenRightLegs.setColorAt(i, COLOR_GENERAL_PANTS);
        citizenHeads.setColorAt(i, COLOR_SKIN_GENERAL);
      }
    };

    const updateCitizensFrame = (simSec: number, forceRecolor = false) => {
      const {
        citizensRuntime: list,
        radiusKm: curRadiusKm,
        coverageRatio: curCoverage,
        spend: curSpend,
        selectedCitizenIndex: selIdx,
        storeSelected: isStoreSel,
      } = stateRef.current;

      let colorsDirty = false;
      const hipY = 0.37;
      const hipHalfWidth = 0.072;

      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        computeCitizenLivePos(c, simSec, livePos);
        const lx = livePos.x;
        const lz = livePos.z;
        const yaw = livePos.headingYaw;
        const liveKm = livePos.liveDistKm;
        liveDistKms[i] = liveKm;

        const liveStatus = resolveLiveCitizenStatus(
          c.isPotentialBuyer,
          c.reachRank,
          liveKm,
          curRadiusKm,
          curCoverage,
          curSpend
        );

        if (forceRecolor || liveStatuses[i] !== liveStatus) {
          liveStatuses[i] = liveStatus;
          applyColorForStatus(i, liveStatus);
          colorsDirty = true;
        }

        const isSelected = selIdx === i;
        const scaleMult =
          liveStatus === 'covered'
            ? isSelected
              ? 1.52
              : 1.3
            : liveStatus === 'potential' || liveStatus === 'outside_ta'
              ? isSelected
                ? 1.46
                : 1.26
              : isSelected
                ? 1.15
                : 0.84;

        // Grounded torso + head (ZERO hopping!)
        dummy.position.set(lx, 0, lz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(scaleMult, scaleMult, scaleMult);
        dummy.updateMatrix();
        citizenShirts.setMatrixAt(i, dummy.matrix);
        citizenHeads.setMatrixAt(i, dummy.matrix);

        // Articulated alternating bipedal walking legs
        const legSwing = Math.sin(livePos.stridePhase) * 0.46 * livePos.speedNorm;
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const sideOffset = hipHalfWidth * scaleMult;

        legDummy.position.set(lx - cosY * sideOffset, hipY * scaleMult, lz + sinY * sideOffset);
        legDummy.rotation.set(legSwing, yaw, 0);
        legDummy.scale.set(scaleMult, scaleMult, scaleMult);
        legDummy.updateMatrix();
        citizenLeftLegs.setMatrixAt(i, legDummy.matrix);

        legDummy.position.set(lx + cosY * sideOffset, hipY * scaleMult, lz - sinY * sideOffset);
        legDummy.rotation.set(-legSwing, yaw, 0);
        legDummy.scale.set(scaleMult, scaleMult, scaleMult);
        legDummy.updateMatrix();
        citizenRightLegs.setMatrixAt(i, legDummy.matrix);

        dummy.position.set(lx, 0.68, lz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        citizenHitProxies.setMatrixAt(i, dummy.matrix);

        if (liveStatus === 'covered') {
          dummy.position.set(lx, 0.06, lz);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.scale.set(scaleMult, scaleMult, 1);
          dummy.updateMatrix();
          citizenCoveredRings.setMatrixAt(i, dummy.matrix);

          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          citizenDiamonds.setMatrixAt(i, dummy.matrix);
          citizenOutsideRings.setMatrixAt(i, dummy.matrix);
        } else if (liveStatus === 'potential') {
          dummy.position.set(lx, 1.24 * scaleMult, lz);
          dummy.rotation.set(0, simSec * 1.4 + c.walkPhase, 0);
          dummy.scale.set(scaleMult, scaleMult * 1.15, scaleMult);
          dummy.updateMatrix();
          citizenDiamonds.setMatrixAt(i, dummy.matrix);

          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          citizenCoveredRings.setMatrixAt(i, dummy.matrix);
          citizenOutsideRings.setMatrixAt(i, dummy.matrix);
        } else if (liveStatus === 'outside_ta') {
          dummy.position.set(lx, 0.058, lz);
          dummy.rotation.set(-Math.PI / 2, 0, simSec * 0.4 + c.walkPhase);
          dummy.scale.set(scaleMult, scaleMult, 1);
          dummy.updateMatrix();
          citizenOutsideRings.setMatrixAt(i, dummy.matrix);

          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          citizenCoveredRings.setMatrixAt(i, dummy.matrix);
          citizenDiamonds.setMatrixAt(i, dummy.matrix);
        } else {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          citizenCoveredRings.setMatrixAt(i, dummy.matrix);
          citizenDiamonds.setMatrixAt(i, dummy.matrix);
          citizenOutsideRings.setMatrixAt(i, dummy.matrix);
        }

        if (isSelected && !isStoreSel) {
          selectionRing.visible = true;
          selectionRing.position.set(lx, 0.072, lz);
          selectionRing.scale.set(1.28, 1.28, 1);
        }
      }

      if (isStoreSel) {
        selectionRing.visible = true;
        selectionRing.position.set(0, 0.072, 0);
        selectionRing.scale.set(5.4, 5.4, 1);
      } else if (selIdx === null) {
        selectionRing.visible = false;
      }

      if (colorsDirty) {
        if (citizenShirts.instanceColor) citizenShirts.instanceColor.needsUpdate = true;
        if (citizenLeftLegs.instanceColor) citizenLeftLegs.instanceColor.needsUpdate = true;
        if (citizenRightLegs.instanceColor) citizenRightLegs.instanceColor.needsUpdate = true;
        if (citizenHeads.instanceColor) citizenHeads.instanceColor.needsUpdate = true;
      }

      citizenLeftLegs.instanceMatrix.needsUpdate = true;
      citizenRightLegs.instanceMatrix.needsUpdate = true;
      citizenShirts.instanceMatrix.needsUpdate = true;
      citizenHeads.instanceMatrix.needsUpdate = true;
      citizenCoveredRings.instanceMatrix.needsUpdate = true;
      citizenDiamonds.instanceMatrix.needsUpdate = true;
      citizenOutsideRings.instanceMatrix.needsUpdate = true;
      citizenHitProxies.instanceMatrix.needsUpdate = true;
    };

    forceSyncRef.current = () => {
      updateCitizensFrame(crowdClockSec, true);
    };
    updateCitizensFrame(0, true);

    // === 9. Raycasting ===
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const pickables: THREE.Object3D[] = [storeHitProxy, citizenHitProxies];

    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;

      const rect = domEl.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);

      if (hits.length > 0) {
        const hit = hits[0];
        if (hit.object.userData.kind === 'store') {
          callbacksRef.current.onSelectStore();
        } else if (hit.object.userData.kind === 'citizens' && typeof hit.instanceId === 'number') {
          const idx = hit.instanceId;
          callbacksRef.current.onSelectCitizen(
            idx,
            liveStatuses[idx] ?? undefined,
            liveDistKms[idx]
          );
        }
      } else {
        callbacksRef.current.onClearSelection();
      }
    };

    let lastMoveCheck = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveCheck < 60) return;
      lastMoveCheck = now;

      const rect = domEl.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      domEl.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('pointermove', onPointerMove);

    // === 10. Responsive ResizeObserver (rAF deferred, updateStyle=false) ===
    let lastObservedW = width;
    let lastObservedH = height;
    let resizeRafId = 0;

    const applyResize = () => {
      resizeRafId = 0;
      if (disposed || !container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      if (w === lastObservedW && h === lastObservedH) return;
      lastObservedW = w;
      lastObservedH = h;
      const a = w / h;
      camera.left = (-FRUSTUM_SIZE * a) / 2;
      camera.right = (FRUSTUM_SIZE * a) / 2;
      camera.top = FRUSTUM_SIZE / 2;
      camera.bottom = -FRUSTUM_SIZE / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    const resizeObserver = new ResizeObserver(() => {
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(applyResize);
    });
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // === 11. Animation Loop ===
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let pulsePhase = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 75);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    }

    function tick() {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const {
        radiusKm: targetKm,
        monthlyFrequency: freq,
        spend: currentSpend,
        isCrowdMoving: moving,
      } = stateRef.current;

      if (moving && !prefersReducedMotion) {
        crowdClockSec += dt;
        updateCitizensFrame(crowdClockSec, false);
      }

      const targetWorldR = targetKm * WORLD_UNITS_PER_KM;
      currentWorldRadius = THREE.MathUtils.damp(currentWorldRadius, targetWorldR, 9, dt);
      radiusGroup.scale.set(currentWorldRadius, 1, currentWorldRadius);

      if (currentSpend > 0 && !prefersReducedMotion) {
        const speed = 0.28 + (freq - 1) * 0.14;
        pulsePhase = (pulsePhase + dt * speed) % 1;
        const p1 = pulsePhase;
        const p2 = (pulsePhase + 0.5) % 1;

        const r1 = 1.6 + p1 * Math.max(0.5, currentWorldRadius - 1.6);
        pulseRing1.visible = true;
        pulseRing1.scale.set(r1, r1, 1);
        pulseRingMat1.opacity = Math.sin(p1 * Math.PI) * 0.34;

        const r2 = 1.6 + p2 * Math.max(0.5, currentWorldRadius - 1.6);
        pulseRing2.visible = true;
        pulseRing2.scale.set(r2, r2, 1);
        pulseRingMat2.opacity = Math.sin(p2 * Math.PI) * 0.22;
      } else {
        pulseRing1.visible = false;
        pulseRing2.visible = false;
      }

      if (resetCameraFlagRef.current) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, DEFAULT_CAM_POS.x, 7, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, DEFAULT_CAM_POS.y, 7, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, DEFAULT_CAM_POS.z, 7, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, DEFAULT_TARGET.x, 7, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, DEFAULT_TARGET.y, 7, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, DEFAULT_TARGET.z, 7, dt);
        camera.zoom = THREE.MathUtils.damp(camera.zoom, 1.12, 7, dt);
        camera.updateProjectionMatrix();

        if (
          camera.position.distanceTo(DEFAULT_CAM_POS) < 0.08 &&
          controls.target.distanceTo(DEFAULT_TARGET) < 0.04 &&
          Math.abs(camera.zoom - 1.12) < 0.01
        ) {
          camera.position.copy(DEFAULT_CAM_POS);
          controls.target.copy(DEFAULT_TARGET);
          camera.zoom = 1.12;
          camera.updateProjectionMatrix();
          resetCameraFlagRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      envRT.dispose();
      shadowTex.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });

      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
      forceSyncRef.current = null;
    };
  }, [layout]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none"
      aria-label="3D 等角微縮城市商圈模擬場景"
    />
  );
}
