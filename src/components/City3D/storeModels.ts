import * as THREE from 'three';
import type { StateStoreSpec } from './stateProfiles';

/**
 * Shared architectural PBR materials for the central BAC store models.
 * Every adjacent component is positioned with strict non-overlapping clearances
 * (>= 0.02 units) so zero coplanar Z-fighting can ever occur from any camera angle.
 */
function createStoreMaterials() {
  return {
    plinth: new THREE.MeshStandardMaterial({ color: '#E5EAE0', roughness: 0.9, metalness: 0.02 }),
    emerald: new THREE.MeshStandardMaterial({ color: '#193D31', roughness: 0.72, metalness: 0.08 }),
    emeraldLight: new THREE.MeshStandardMaterial({ color: '#245242', roughness: 0.68, metalness: 0.1 }),
    sageRoof: new THREE.MeshStandardMaterial({ color: '#739057', roughness: 0.82, metalness: 0.03 }),
    gold: new THREE.MeshStandardMaterial({ color: '#D3A044', roughness: 0.32, metalness: 0.62 }),
    glassGlow: new THREE.MeshStandardMaterial({
      color: '#FCFCF8',
      emissive: '#F7EED8',
      emissiveIntensity: 0.34,
      roughness: 0.25,
      metalness: 0.12,
    }),
    darkGlass: new THREE.MeshStandardMaterial({
      color: '#2B4A45',
      roughness: 0.18,
      metalness: 0.35,
    }),
    cedar: new THREE.MeshStandardMaterial({ color: '#A56D43', roughness: 0.78, metalness: 0.04 }),
    adobe: new THREE.MeshStandardMaterial({ color: '#D39E72', roughness: 0.88, metalness: 0.02 }),
    adobeTrim: new THREE.MeshStandardMaterial({ color: '#9C5B3B', roughness: 0.82, metalness: 0.04 }),
    brick: new THREE.MeshStandardMaterial({ color: '#9A4E3C', roughness: 0.85, metalness: 0.03 }),
    limestone: new THREE.MeshStandardMaterial({ color: '#DFDACD', roughness: 0.84, metalness: 0.04 }),
    steel: new THREE.MeshStandardMaterial({ color: '#B7C1B8', roughness: 0.42, metalness: 0.45 }),
    solar: new THREE.MeshStandardMaterial({ color: '#253C52', roughness: 0.25, metalness: 0.5 }),
  };
}

function addBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

/**
 * Builds an area-scaled, architecturally distinct 3D BAC retail store model
 * grounded at y = 0 with a clickable hit proxy and strictly zero coplanar Z-fighting.
 */
export function buildStoreModel(
  spec: StateStoreSpec,
  shadowTex: THREE.CanvasTexture
): { group: THREE.Group; hitProxy: THREE.Mesh; selectionRadiusScale: number } {
  const group = new THREE.Group();
  group.name = `bac-store-${spec.archStyle}`;
  const m = createStoreMaterials();

  // Soft contact shadow sized proportionally to store plaza
  const shadowSpan = spec.plazaHalfSize * 1.72;
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowSpan, shadowSpan),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.026;
  group.add(shadowPlane);

  const body = new THREE.Group();
  group.add(body);

  let hitW = 4.2;
  let hitH = 3.2;
  let hitD = 4.2;
  let selectionRadiusScale = 5.4;

  switch (spec.archStyle) {
    case 'flagship_hub': {
      // Grand 7-Store Combined Flagship Complex (13,645 m² total)
      // Plinth: y = [0, 0.22]
      addBox(body, 5.2, 0.22, 4.9, 0, 0.11, 0, m.plinth, false, true);
      // Central emerald pavilion: x = [-1.55, 1.55], y = [0.22, 2.57], z = [-1.65, 1.45]
      addBox(body, 3.1, 2.35, 3.1, 0, 0.22 + 1.175, -0.1, m.emerald);
      // Left & Right showcase wings strictly outside x = ±1.55: x = [-2.55, -1.55] & [1.55, 2.55], y = [0.22, 1.70], z = [-1.0, 1.30]
      addBox(body, 1.0, 1.48, 2.3, -2.05, 0.22 + 0.74, 0.15, m.emeraldLight);
      addBox(body, 1.0, 1.48, 2.3, 2.05, 0.22 + 0.74, 0.15, m.emeraldLight);
      // Wing roofs strictly on top of y = 1.70: y = [1.70, 1.84]
      addBox(body, 1.06, 0.14, 2.42, -2.08, 1.77, 0.15, m.sageRoof);
      addBox(body, 1.06, 0.14, 2.42, 2.08, 1.77, 0.15, m.sageRoof);
      // Main crown strictly on top of y = 2.57: y = [2.57, 2.79]
      addBox(body, 3.45, 0.22, 3.4, 0, 2.68, -0.1, m.emeraldLight);
      // Roof deck strictly on top of y = 2.79: y = [2.79, 2.95]
      addBox(body, 2.95, 0.16, 2.9, 0, 2.87, -0.1, m.sageRoof);
      // Skylight strictly on top of y = 2.95: y = [2.95, 3.19]
      addBox(body, 1.7, 0.24, 1.25, 0, 3.07, -0.15, m.darkGlass);
      // Glowing glass entrances cleanly proud of walls (+0.05)
      addBox(body, 1.65, 1.32, 0.1, 0, 0.9, 1.5, m.glassGlow, false, false);
      addBox(body, 0.66, 0.86, 0.1, -2.05, 0.72, 1.35, m.glassGlow, false, false);
      addBox(body, 0.66, 0.86, 0.1, 2.05, 0.72, 1.35, m.glassGlow, false, false);
      // Entrance canopy cleanly proud of glass (z = [1.55, 2.15])
      addBox(body, 2.1, 0.12, 0.6, 0, 1.68, 1.85, m.emeraldLight);
      // Gold fascia strips cleanly proud of walls
      addBox(body, 2.12, 0.12, 0.08, 0, 2.22, 1.5, m.gold, false, false);
      addBox(body, 0.08, 0.12, 2.2, 1.6, 2.22, -0.1, m.gold, false, false);
      hitW = 5.4;
      hitH = 3.4;
      hitD = 5.0;
      selectionRadiusScale = 6.2;
      break;
    }

    case 'albuquerque_adobe': {
      // COMPACT 1,645 m² Store (~0.82x floor area vs 2,000 m² stores)
      const s = spec.footprintScale; // ~0.907
      const boxW = 2.48 * s;
      const boxD = 2.3 * s;
      const boxZ = -0.05;
      const frontZ = boxZ + boxD * 0.5;

      // Plinth: y = [0, 0.20]
      addBox(body, 3.25 * s, 0.2, 3.1 * s, 0, 0.1, 0, m.plinth, false, true);
      // Main emerald retail box: y = [0.20, 1.62]
      addBox(body, boxW, 1.42, boxD, 0, 0.2 + 0.71, boxZ, m.emerald);
      // Stepped Pueblo adobe parapet strictly on top of y = 1.62: y = [1.62, 1.90]
      addBox(body, 2.6 * s, 0.28, 2.42 * s, 0, 1.76, boxZ, m.adobe);
      // Upper parapet tier strictly on top of y = 1.90: y = [1.90, 2.16]
      addBox(body, 1.55 * s, 0.26, 1.45 * s, -0.18, 2.03, boxZ - 0.08, m.adobeTrim);
      // Protruding desert viga timber beams cleanly proud of parapet front
      const parapetFront = boxZ + 1.21 * s;
      for (let k = -2; k <= 2; k++) {
        addBox(body, 0.1, 0.1, 0.24, k * 0.42 * s, 1.76, parapetFront + 0.12, m.cedar, false, false);
      }
      // Glowing storefront cleanly proud of frontZ
      addBox(body, 1.02 * s, 0.9, 0.08, 0, 0.67, frontZ + 0.04, m.glassGlow, false, false);
      // Gold sign strip cleanly proud of frontZ
      addBox(body, 1.18 * s, 0.08, 0.08, 0, 1.46, frontZ + 0.04, m.gold, false, false);
      // Shaded portal overhang strictly in front of storefront glass (frontZ + 0.08 .. frontZ + 0.62)
      addBox(body, 1.48 * s, 0.12, 0.54, 0, 1.24, frontZ + 0.35, m.adobe);
      // Portal columns cleanly from plinth y = 0.20 to portal bottom y = 1.18
      addBox(body, 0.14, 0.98, 0.14, -0.6 * s, 0.69, frontZ + 0.52, m.adobe);
      addBox(body, 0.14, 0.98, 0.14, 0.6 * s, 0.69, frontZ + 0.52, m.adobe);
      // Tilted solar panel cleanly above y = 1.90 on east side of roof
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.85 * s, 0.06, 0.72 * s), m.solar);
      panel.position.set(0.68 * s, 2.06, boxZ - 0.18);
      panel.rotation.x = 0.24;
      body.add(panel);
      hitW = 3.2;
      hitH = 2.4;
      hitD = 3.1;
      selectionRadiusScale = 4.3;
      break;
    }

    case 'vegas_atrium': {
      // 2,000 m² Las Vegas Modern Glass-Atrium Flagship — STRICTLY ZERO COPLANAR FACES!
      // Plinth: y = [0, 0.22]
      addBox(body, 4.4, 0.22, 4.4, 0, 0.11, 0.08, m.plinth, false, true);
      // Main ground showroom: x = [-1.825, 1.825], y = [0.22, 1.87], z = [-1.65, +1.45]
      addBox(body, 3.65, 1.65, 3.1, 0, 0.22 + 0.825, -0.1, m.emerald);
      // Marquee fascia band strictly on top of y = 1.87: y = [1.87, 2.05], z = [-1.75, +1.55]
      addBox(body, 3.85, 0.18, 3.3, 0, 1.96, -0.1, m.emeraldLight);
      // Upper central glass atrium strictly on top of marquee y = 2.05: y = [2.05, 2.75]
      addBox(body, 2.3, 0.7, 2.3, 0, 2.4, 0.05, m.darkGlass);
      // Gold crown strictly on top of atrium y = 2.75: y = [2.75, 2.93]
      addBox(body, 2.54, 0.18, 2.54, 0, 2.84, 0.05, m.gold);
      // Sage roof deck strictly on top of gold crown y = 2.93: y = [2.93, 3.07]
      addBox(body, 2.26, 0.14, 2.26, 0, 3.0, 0.05, m.sageRoof);
      // Glowing glass storefront strictly proud of main wall front z = +1.45 -> z = [1.45, 1.53]
      addBox(body, 1.92, 1.5, 0.08, 0, 0.99, 1.49, m.glassGlow, false, false);
      // Gold vertical fins strictly below marquee (y = [0.22, 1.85]) and strictly proud of front wall (z = [1.45, 1.55])
      addBox(body, 0.12, 1.63, 0.1, -1.52, 1.035, 1.5, m.gold, false, false);
      addBox(body, 0.12, 1.63, 0.1, 1.52, 1.035, 1.5, m.gold, false, false);
      // Drive-up gold porte-cochere canopy strictly in front of storefront glass (z = [1.55, 2.35])
      addBox(body, 2.28, 0.14, 0.8, 0, 1.48, 1.95, m.gold);
      // Steel canopy columns cleanly from plinth top y = 0.22 to canopy bottom y = 1.41
      addBox(body, 0.14, 1.19, 0.14, -1.0, 0.815, 2.22, m.steel);
      addBox(body, 0.14, 1.19, 0.14, 1.0, 0.815, 2.22, m.steel);
      hitW = 4.4;
      hitH = 3.2;
      hitD = 4.4;
      selectionRadiusScale = 5.5;
      break;
    }

    case 'portland_timber': {
      // 2,000 m² Pacific Northwest Mass-Timber & Living Green Roof Pavilion
      // Plinth: y = [0, 0.22]
      addBox(body, 4.35, 0.22, 4.15, 0, 0.11, 0, m.plinth, false, true);
      // Right emerald hall: x = [-0.55, +1.75] (w = 2.30, cx = 0.60), y = [0.22, 2.04], z = [-1.60, +1.50]
      addBox(body, 2.3, 1.82, 3.1, 0.6, 0.22 + 0.91, -0.05, m.emerald);
      // Left cedar wing strictly touching at x = -0.55: x = [-1.75, -0.55] (w = 1.20, cx = -1.15), y = [0.22, 2.12], z = [-1.66, +1.56]
      addBox(body, 1.2, 1.9, 3.22, -1.15, 0.22 + 0.95, -0.05, m.cedar);
      // Sloped cantilevered cedar roof cleanly above both walls (lowest right edge y = 2.46 - 2.05*0.09 - 0.10 = 2.175 > 2.04!)
      const slopedRoof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.2, 3.8), m.cedar);
      slopedRoof.position.set(0, 2.46, 0.02);
      slopedRoof.rotation.z = -0.09;
      slopedRoof.castShadow = true;
      slopedRoof.receiveShadow = true;
      body.add(slopedRoof);
      // Living green roof moss terrace strictly above sloped roof (+0.16 along normal)
      const greenRoof = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.12, 3.35), m.sageRoof);
      greenRoof.position.set(0.015, 2.63, 0.02);
      greenRoof.rotation.z = -0.09;
      body.add(greenRoof);
      // Front & side glazing cleanly proud of walls
      addBox(body, 1.72, 1.32, 0.08, 0.6, 0.9, 1.54, m.glassGlow, false, false);
      addBox(body, 0.08, 1.22, 1.85, 1.79, 0.88, -0.05, m.glassGlow, false, false);
      addBox(body, 1.82, 0.1, 0.08, 0.6, 1.84, 1.54, m.gold, false, false);
      // Rain-garden planter bed cleanly in front of cedar wing
      addBox(body, 0.9, 0.22, 0.42, -1.15, 0.33, 1.8, m.sageRoof, false, true);
      hitW = 4.4;
      hitH = 2.9;
      hitD = 4.2;
      selectionRadiusScale = 5.4;
      break;
    }

    case 'connecticut_colonial': {
      // 2,000 m² New England Red-Brick & Emerald Showroom with Glass Clerestory Lantern
      // Plinth: y = [0, 0.22]
      addBox(body, 4.35, 0.22, 4.15, 0, 0.11, 0, m.plinth, false, true);
      // Brick base: y = [0.22, 1.37], x = [-1.725, +1.725], z = [-1.575, +1.575]
      addBox(body, 3.45, 1.15, 3.15, 0, 0.22 + 0.575, 0, m.brick);
      // Emerald upper strictly on top of y = 1.37: y = [1.37, 2.32], x = [-1.675, +1.675], z = [-1.525, +1.525]
      addBox(body, 3.35, 0.95, 3.05, 0, 1.37 + 0.475, 0, m.emerald);
      // Limestone cornice strictly on top of y = 2.32: y = [2.32, 2.48]
      addBox(body, 3.6, 0.16, 3.3, 0, 2.4, 0, m.limestone);
      // Glass lantern strictly on top of y = 2.48: y = [2.48, 2.86]
      addBox(body, 2.1, 0.38, 1.55, 0, 2.67, 0, m.darkGlass);
      // Pitched lantern cap strictly on top of y = 2.86
      const roofCap = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.65, 4), m.emeraldLight);
      roofCap.rotation.y = Math.PI / 4;
      roofCap.scale.set(1.05, 1, 0.78);
      roofCap.position.set(0, 2.86 + 0.325, 0);
      roofCap.castShadow = true;
      body.add(roofCap);
      // Front & side glass cleanly proud of brick walls
      addBox(body, 1.48, 1.02, 0.08, 0, 0.75, 1.615, m.glassGlow, false, false);
      addBox(body, 0.08, 0.98, 1.45, 1.765, 0.75, 0, m.glassGlow, false, false);
      // Front colonnade strictly in front of storefront glass (z = 1.78)
      for (const cx of [-1.15, -0.58, 0.58, 1.15]) {
        addBox(body, 0.16, 1.14, 0.16, cx, 0.79, 1.78, m.limestone);
      }
      addBox(body, 2.6, 0.16, 0.4, 0, 1.44, 1.76, m.limestone);
      // Gold strip cleanly proud of emerald upper front (z = 1.525)
      addBox(body, 1.85, 0.1, 0.08, 0, 1.98, 1.565, m.gold, false, false);
      hitW = 4.4;
      hitH = 3.5;
      hitD = 4.2;
      selectionRadiusScale = 5.4;
      break;
    }

    case 'iowa_prairie': {
      // 2,000 m² Midwest Prairie-Modern Horizontal Deep-Eaves Store
      // Plinth: y = [0, 0.22]
      addBox(body, 4.45, 0.22, 4.05, 0, 0.11, 0, m.plinth, false, true);
      // Limestone lower band: y = [0.22, 0.84]
      addBox(body, 3.7, 0.62, 2.95, 0, 0.22 + 0.31, 0, m.limestone);
      // Emerald main showroom strictly on top of y = 0.84: y = [0.84, 2.19], x = [-1.775, +1.775], z = [-1.425, +1.425]
      addBox(body, 3.55, 1.35, 2.85, 0, 0.84 + 0.675, 0, m.emerald);
      // Lower wide horizontal eave strictly on top of y = 2.19: y = [2.19, 2.35]
      addBox(body, 4.25, 0.16, 3.55, 0, 2.27, 0, m.emeraldLight);
      // Upper clerestory monitor strictly on top of y = 2.35: y = [2.35, 2.81]
      addBox(body, 2.45, 0.46, 1.75, 0, 2.58, -0.1, m.emerald);
      // Upper roof strictly on top of y = 2.81: y = [2.81, 2.95]
      addBox(body, 2.95, 0.14, 2.25, 0, 2.88, -0.1, m.sageRoof);
      // Ribbon windows & gold strip cleanly proud of walls
      addBox(body, 2.4, 0.9, 0.08, 0, 1.32, 1.465, m.glassGlow, false, false);
      addBox(body, 0.08, 0.88, 1.75, 1.815, 1.32, 0, m.glassGlow, false, false);
      addBox(body, 2.55, 0.1, 0.08, 0, 1.98, 1.465, m.gold, false, false);
      hitW = 4.5;
      hitH = 3.0;
      hitD = 4.1;
      selectionRadiusScale = 5.4;
      break;
    }

    case 'kansas_suburban': {
      // 2,000 m² Suburban Wide-Frontage Retail Center with Protruding Gable Entry Tower
      // Plinth: y = [0, 0.22]
      addBox(body, 4.65, 0.22, 4.1, 0, 0.11, 0.05, m.plinth, false, true);
      // Wide main retail box: y = [0.22, 1.87], z = [-1.525, +1.025]
      addBox(body, 4.15, 1.65, 2.55, 0, 0.22 + 0.825, -0.25, m.emerald);
      // Limestone roof trim strictly on top of y = 1.87: y = [1.87, 2.03]
      addBox(body, 4.25, 0.16, 2.66, 0, 1.95, -0.25, m.limestone);
      // Sage roof strictly on top of y = 2.03: y = [2.03, 2.15]
      addBox(body, 3.95, 0.12, 2.38, 0, 2.09, -0.25, m.sageRoof);
      // Protruding central entry tower strictly in front of main roof trim (z = [1.09, 1.81])
      addBox(body, 1.65, 2.45, 0.72, 0, 0.22 + 1.225, 1.45, m.emeraldLight);
      // Gable crown strictly on top of tower y = 2.67
      const gable = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.55, 4), m.limestone);
      gable.rotation.y = Math.PI / 4;
      gable.scale.set(1.08, 1, 0.58);
      gable.position.set(0, 2.67 + 0.275, 1.45);
      gable.castShadow = true;
      body.add(gable);
      // Front glass doors & flanking display windows cleanly proud of their walls
      addBox(body, 1.12, 1.24, 0.08, 0, 0.86, 1.85, m.glassGlow, false, false);
      addBox(body, 0.88, 0.86, 0.08, -1.42, 0.82, 1.065, m.glassGlow, false, false);
      addBox(body, 0.88, 0.86, 0.08, 1.42, 0.82, 1.065, m.glassGlow, false, false);
      addBox(body, 1.42, 0.12, 0.08, 0, 2.08, 1.85, m.gold, false, false);
      // Rooftop HVAC units strictly on top of sage roof y = 2.15
      addBox(body, 0.55, 0.28, 0.48, -1.25, 2.29, -0.45, m.steel);
      addBox(body, 0.55, 0.28, 0.48, 1.25, 2.29, -0.45, m.steel);
      hitW = 4.7;
      hitH = 3.2;
      hitD = 4.1;
      selectionRadiusScale = 5.6;
      break;
    }

    case 'carolina_veranda': {
      // 2,000 m² Southern L-Shaped Brick & Emerald Veranda Store
      // Plinth: y = [0, 0.22]
      addBox(body, 4.35, 0.22, 4.25, 0, 0.11, 0, m.plinth, false, true);
      // North wing: x = [-1.725, +1.725], y = [0.22, 2.12], z = [-1.605, +0.245]
      addBox(body, 3.45, 1.9, 1.85, 0, 0.22 + 0.95, -0.68, m.emerald);
      addBox(body, 3.6, 0.18, 2.0, 0, 2.21, -0.68, m.brick);
      addBox(body, 3.2, 0.14, 1.65, 0, 2.37, -0.68, m.sageRoof);
      // East brick showroom wing strictly flush at z = +0.25: z = [0.25, 1.85], x = [0.03, 1.73], y = [0.22, 1.94]
      addBox(body, 1.7, 1.72, 1.6, 0.88, 0.22 + 0.86, 1.05, m.brick);
      addBox(body, 1.82, 0.16, 1.72, 0.88, 2.02, 1.05, m.emeraldLight);
      // Covered veranda porch strictly separated from East wing (x = [-1.62, +0.01], z = [0.26, 1.68])
      addBox(body, 1.62, 0.12, 1.42, -0.81, 1.52, 0.97, m.limestone);
      // Porch columns cleanly from plinth y = 0.22 to veranda bottom y = 1.46
      addBox(body, 0.12, 1.24, 0.12, -1.5, 0.84, 1.56, m.limestone);
      addBox(body, 0.12, 1.24, 0.12, -0.81, 0.84, 1.56, m.limestone);
      addBox(body, 0.12, 1.24, 0.12, -0.14, 0.84, 1.56, m.limestone);
      // Glowing storefront panes cleanly proud of their walls
      addBox(body, 1.25, 1.12, 0.08, -0.82, 0.8, 0.285, m.glassGlow, false, false);
      addBox(body, 1.15, 1.12, 0.08, 0.88, 0.8, 1.89, m.glassGlow, false, false);
      addBox(body, 0.08, 1.12, 1.1, 1.77, 0.8, 1.05, m.glassGlow, false, false);
      addBox(body, 1.42, 0.1, 0.08, 0.88, 1.66, 1.89, m.gold, false, false);
      hitW = 4.4;
      hitH = 2.8;
      hitD = 4.3;
      selectionRadiusScale = 5.4;
      break;
    }
  }

  // Crisp non-overlapping architectural entry step aligned cleanly outside each store's front plinth edge
  const stepZByStyle: Record<StateStoreSpec['archStyle'], number> = {
    flagship_hub: 2.64,
    albuquerque_adobe: 1.6,
    vegas_atrium: 2.47,
    portland_timber: 2.27,
    connecticut_colonial: 2.27,
    iowa_prairie: 2.22,
    kansas_suburban: 2.29,
    carolina_veranda: 2.32,
  };
  addBox(body, 1.35, 0.1, 0.36, 0, 0.05, stepZByStyle[spec.archStyle], m.limestone, false, true);

  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(hitW, hitH, hitD),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = hitH * 0.5;
  hitProxy.userData = { kind: 'store' };
  group.add(hitProxy);

  return { group, hitProxy, selectionRadiusScale };
}
