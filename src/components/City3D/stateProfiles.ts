import { getStoreById, geoData } from '../../data';
import type { ScopeId } from '../../data/types';

export type StoreArchStyle =
  | 'flagship_hub'
  | 'vegas_atrium'
  | 'portland_timber'
  | 'albuquerque_adobe'
  | 'connecticut_colonial'
  | 'iowa_prairie'
  | 'kansas_suburban'
  | 'carolina_veranda';

export type TreeFoliageStyle = 'deciduous' | 'palm' | 'conifer' | 'desert' | 'magnolia';

export interface LandmarkFootprint {
  id: string;
  nameZh: string;
  nameEn: string;
  city: string;
  description: string;
  x: number;
  z: number;
  rx: number;
  rz: number;
}

export interface StateStoreSpec {
  areaM2: number;
  /** Linear footprint scale derived from sqrt(areaM2 / 2000) for faithful area proportion */
  footprintScale: number;
  storeTypeLabel: string;
  storeBrief: string;
  archStyle: StoreArchStyle;
  plazaHalfSize: number;
}

export interface StateCityTheme {
  bgHex: string;
  plinthHex: string;
  deckHex: string;
  roadHex: string;
  buildingPalette: string[];
  roofCapPalette: string[];
  treePalette: string[];
  treeStyle: TreeFoliageStyle;
  heightMultiplier: number;
  commercialRadius: number;
}

export interface StateCityProfile {
  scope: ScopeId;
  cityLabelZh: string;
  skylineSummary: string;
  seedOffset: number;
  storeSpec: StateStoreSpec;
  theme: StateCityTheme;
  landmarks: LandmarkFootprint[];
}

const TOTAL_AREA_M2 = geoData.stores.reduce((sum, s) => sum + s.areaM2, 0);

function computeLinearScaleFromArea(areaM2: number): number {
  // 2000 m² => 1.00; 1645 m² => 0.907 (visually ~0.82x footprint area, further distinguished by compact massing)
  return Math.sqrt(areaM2 / 2000);
}

const PROFILES: Record<string, StateCityProfile> = {
  all: {
    scope: 'all',
    cityLabelZh: '群一 7 店總覽模型',
    skylineSummary: '7 家群一門市綜合商圈模擬（總賣場面積 13,645 m²）',
    seedOffset: 0,
    storeSpec: {
      areaM2: TOTAL_AREA_M2,
      footprintScale: 1.18,
      storeTypeLabel: '7 店旗艦總覽複合館',
      storeBrief: `代表群一 7 家策略門市合計 ${TOTAL_AREA_M2.toLocaleString()} m² 之旗艦展示模型`,
      archStyle: 'flagship_hub',
      plazaHalfSize: 3.7,
    },
    theme: {
      bgHex: '#DFE6D7',
      plinthHex: '#CDD7C5',
      deckHex: '#E5ECE0',
      roadHex: '#F4F5EF',
      buildingPalette: ['#BDC7B6', '#C8CFC2', '#B0BCA9', '#D1D7CA'],
      roofCapPalette: ['#ABB6A4', '#B8C1B2', '#9EA997', '#C1C8BA'],
      treePalette: ['#7C975E', '#6E8A52', '#89A26B'],
      treeStyle: 'deciduous',
      heightMultiplier: 1.0,
      commercialRadius: 9.8,
    },
    landmarks: [],
  },

  Nevada: {
    scope: 'Nevada',
    cityLabelZh: '內華達州 · 拉斯維加斯',
    skylineSummary: 'The STRAT 塔、盧克索金字塔、百樂宮噴泉、巴黎鐵塔與豪客摩天輪',
    seedOffset: 101,
    storeSpec: {
      areaM2: getStoreById('Nevada')?.areaM2 ?? 2000,
      footprintScale: computeLinearScaleFromArea(getStoreById('Nevada')?.areaM2 ?? 2000),
      storeTypeLabel: '2,000 m²',
      storeBrief: '',
      archStyle: 'vegas_atrium',
      plazaHalfSize: 3.55,
    },
    theme: {
      bgHex: '#E5E1D3',
      plinthHex: '#D5CBB8',
      deckHex: '#EAE3D3',
      roadHex: '#F5F1E6',
      buildingPalette: ['#D7CCB9', '#C9BFA9', '#DFD5C3', '#C5B89F'],
      roofCapPalette: ['#B8AC96', '#C3B7A2', '#A89B84', '#CFC4B0'],
      treePalette: ['#6E9052', '#5F8145', '#7DA15F'],
      treeStyle: 'palm',
      heightMultiplier: 1.32,
      commercialRadius: 11.4,
    },
    landmarks: [
      {
        id: 'nv-strat',
        nameZh: 'The STRAT 雲霄塔',
        nameEn: 'The STRAT SkyPod Tower',
        city: 'Las Vegas, NV',
        description: '拉斯維加斯最高觀景塔（高 350 公尺），三柱底座支撐圓形觀景層與頂部天線。',
        x: -7.8,
        z: -8.2,
        rx: 2.3,
        rz: 2.3,
      },
      {
        id: 'nv-luxor',
        nameZh: '盧克索金字塔飯店',
        nameEn: 'Luxor Hotel & Sky Beam',
        city: 'Las Vegas, NV',
        description: '位於拉斯維加斯大道南端，30 層黑色玻璃金字塔建築，夜間以頂端光束著稱。',
        x: 8.6,
        z: 8.6,
        rx: 3.1,
        rz: 3.1,
      },
      {
        id: 'nv-bellagio',
        nameZh: '百樂宮飯店與水舞湖',
        nameEn: 'Bellagio Resort & Fountains',
        city: 'Las Vegas, NV',
        description: '托斯卡尼風格主建築搭配前側人工湖與音樂水舞，為大道中段人潮核心。',
        x: -8.6,
        z: 8.4,
        rx: 3.3,
        rz: 2.8,
      },
      {
        id: 'nv-paris',
        nameZh: '拉斯維加斯巴黎鐵塔',
        nameEn: 'Eiffel Tower at Paris Las Vegas',
        city: 'Las Vegas, NV',
        description: '位於拉斯維加斯大道中段的半比例鐵塔觀景台，周邊為密集飯店與商場區。',
        x: 8.6,
        z: -8.4,
        rx: 2.4,
        rz: 2.4,
      },
      {
        id: 'nv-highroller',
        nameZh: '豪客觀景摩天輪',
        nameEn: 'High Roller Observation Wheel',
        city: 'Las Vegas, NV',
        description: '高 167 公尺的大型觀景摩天輪，坐落於 LINQ 戶外商業步行街東側。',
        x: 14.3,
        z: -2.8,
        rx: 2.6,
        rz: 2.6,
      },
      {
        id: 'nv-mandalay',
        nameZh: '曼德勒海灣飯店',
        nameEn: 'Mandalay Bay Gold Tower',
        city: 'Las Vegas, NV',
        description: '金色玻璃帷幕 Y 字型大型度假飯店與會展中心，鄰近機場與南段商圈。',
        x: -14.2,
        z: -2.8,
        rx: 2.6,
        rz: 2.4,
      },
    ],
  },

  Oregon: {
    scope: 'Oregon',
    cityLabelZh: '奧勒岡州 · 波特蘭',
    skylineSummary: '富國銀行中心、Big Pink、KOIN 中心與聖約翰斯吊橋',
    seedOffset: 202,
    storeSpec: {
      areaM2: getStoreById('Oregon')?.areaM2 ?? 2000,
      footprintScale: computeLinearScaleFromArea(getStoreById('Oregon')?.areaM2 ?? 2000),
      storeTypeLabel: '2,000 m²',
      storeBrief: '',
      archStyle: 'portland_timber',
      plazaHalfSize: 3.55,
    },
    theme: {
      bgHex: '#D8E3D6',
      plinthHex: '#C2D0BF',
      deckHex: '#DFE8DC',
      roadHex: '#F1F4EE',
      buildingPalette: ['#B8C5B8', '#C6CFC5', '#A9B8AC', '#CFD6CE'],
      roofCapPalette: ['#9BA99C', '#AEB9AF', '#8E9E91', '#BCC6BC'],
      treePalette: ['#3F6748', '#355A3E', '#4C7654'],
      treeStyle: 'conifer',
      heightMultiplier: 1.12,
      commercialRadius: 10.2,
    },
    landmarks: [
      {
        id: 'or-wells',
        nameZh: '富國銀行中心',
        nameEn: 'Wells Fargo Center Portland',
        city: 'Portland, OR',
        description: '奧勒岡州最高辦公大樓（40 層），位於波特蘭市中心金融區。',
        x: -8.6,
        z: -8.6,
        rx: 2.5,
        rz: 2.5,
      },
      {
        id: 'or-bigpink',
        nameZh: '美國合眾銀行大廈（Big Pink）',
        nameEn: 'U.S. Bancorp Tower ("Big Pink")',
        city: 'Portland, OR',
        description: '波特蘭 42 層粉紅花崗岩與玻璃帷幕商辦大樓，當地俗稱 Big Pink。',
        x: 8.6,
        z: -8.6,
        rx: 2.6,
        rz: 2.6,
      },
      {
        id: 'or-koin',
        nameZh: 'KOIN 中心',
        nameEn: 'KOIN Center',
        city: 'Portland, OR',
        description: '市中心南側紅磚退縮建築，以藍色金字塔屋頂與尖塔為主要辨識特徵。',
        x: -8.6,
        z: 8.6,
        rx: 2.5,
        rz: 2.5,
      },
      {
        id: 'or-stjohns',
        nameZh: '聖約翰斯吊橋與威拉米特河',
        nameEn: 'St. Johns Bridge & Willamette River',
        city: 'Portland, OR',
        description: '橫跨威拉米特河的灰綠色哥德式尖拱鋼構吊橋，串聯波特蘭北區交通。',
        x: 13.8,
        z: 8.6,
        rx: 4.5,
        rz: 3.1,
      },
    ],
  },

  'New Mexico': {
    scope: 'New Mexico',
    cityLabelZh: '新墨西哥州 · 阿布奎基',
    skylineSummary: '阿布奎基廣場大廈、聖費利佩教堂、桑迪亞纜車與熱氣球公園',
    seedOffset: 303,
    storeSpec: {
      areaM2: getStoreById('New Mexico')?.areaM2 ?? 1645,
      footprintScale: computeLinearScaleFromArea(getStoreById('New Mexico')?.areaM2 ?? 1645),
      storeTypeLabel: '1,645 m²',
      storeBrief: '',
      archStyle: 'albuquerque_adobe',
      plazaHalfSize: 2.95,
    },
    theme: {
      bgHex: '#E8DFCF',
      plinthHex: '#D5C3AA',
      deckHex: '#EEE5D6',
      roadHex: '#F7F2E8',
      buildingPalette: ['#D7C3AE', '#CEB69E', '#DFCEBC', '#C5AB92'],
      roofCapPalette: ['#B89F86', '#C2AA93', '#A88E75', '#CEB9A3'],
      treePalette: ['#7B8C5B', '#6B7D4E', '#8A9869'],
      treeStyle: 'desert',
      heightMultiplier: 0.84,
      commercialRadius: 8.6,
    },
    landmarks: [
      {
        id: 'nm-abqplaza',
        nameZh: '阿布奎基廣場大廈',
        nameEn: 'Albuquerque Plaza',
        city: 'Albuquerque, NM',
        description: '新墨西哥州最高商辦建築（22 層），赭色退縮外牆搭配青綠色金字塔屋頂。',
        x: -8.6,
        z: -8.6,
        rx: 2.6,
        rz: 2.6,
      },
      {
        id: 'nm-sanfelipe',
        nameZh: '聖費利佩教堂（舊城區）',
        nameEn: 'San Felipe de Neri Church (Old Town)',
        city: 'Albuquerque, NM',
        description: '建於 1793 年的土磚歷史教堂，位於阿布奎基舊城廣場北側。',
        x: -8.6,
        z: 8.6,
        rx: 2.8,
        rz: 2.6,
      },
      {
        id: 'nm-sandia',
        nameZh: '桑迪亞山與高空纜車',
        nameEn: 'Sandia Peak Foothills & Aerial Tram',
        city: 'Albuquerque, NM',
        description: '阿布奎基東側花崗岩山脈與景觀纜車路線，日落時山壁呈現淡紅色澤。',
        x: 13.8,
        z: -8.6,
        rx: 4.2,
        rz: 3.4,
      },
      {
        id: 'nm-balloons',
        nameZh: '阿布奎基熱氣球公園',
        nameEn: 'Balloon Fiesta Park',
        city: 'Albuquerque, NM',
        description: '每年秋季舉辦國際熱氣球節的大型活動場地，為當地重要觀光人潮來源。',
        x: 8.6,
        z: 8.6,
        rx: 3.0,
        rz: 3.0,
      },
    ],
  },

  Connecticut: {
    scope: 'Connecticut',
    cityLabelZh: '康乃狄克州 · 費爾菲爾德郡',
    skylineSummary: '史丹佛地標廣場、Trump Parc 塔、紅磚鐘樓與潘菲爾德礁燈塔',
    seedOffset: 404,
    storeSpec: {
      areaM2: getStoreById('Connecticut')?.areaM2 ?? 2000,
      footprintScale: computeLinearScaleFromArea(getStoreById('Connecticut')?.areaM2 ?? 2000),
      storeTypeLabel: '2,000 m²',
      storeBrief: '',
      archStyle: 'connecticut_colonial',
      plazaHalfSize: 3.55,
    },
    theme: {
      bgHex: '#DCE3DF',
      plinthHex: '#C4CFCB',
      deckHex: '#E3EAE7',
      roadHex: '#F3F5F2',
      buildingPalette: ['#C5BDB6', '#B8C1BE', '#CFC8C0', '#ADB8B5'],
      roofCapPalette: ['#9BA5A2', '#A89F98', '#8D9895', '#B5AEA6'],
      treePalette: ['#5D7F53', '#C48A47', '#738E58'],
      treeStyle: 'deciduous',
      heightMultiplier: 1.14,
      commercialRadius: 10.6,
    },
    landmarks: [
      {
        id: 'ct-landmarksq',
        nameZh: '史丹佛地標廣場大廈',
        nameEn: 'One Landmark Square',
        city: 'Stamford, Fairfield County, CT',
        description: '費爾菲爾德郡商業核心 21 層辦公大樓，周邊匯聚多家金融與企業總部。',
        x: -8.6,
        z: -8.6,
        rx: 2.6,
        rz: 2.6,
      },
      {
        id: 'ct-trumpparc',
        nameZh: 'Trump Parc Stamford 大樓',
        nameEn: 'Trump Parc Stamford Tower',
        city: 'Stamford, Fairfield County, CT',
        description: '史丹佛市中心 34 層高層住宅大樓，鄰近商業街與通勤車站。',
        x: 8.6,
        z: -8.6,
        rx: 2.5,
        rz: 2.5,
      },
      {
        id: 'ct-steeple',
        nameZh: '費爾菲爾德市政廳鐘樓',
        nameEn: 'Fairfield Historic Town Hall & Steeple',
        city: 'Fairfield County, CT',
        description: '新英格蘭傳統紅磚與白色尖頂鐘樓建築，位於費爾菲爾德鎮中心。',
        x: -8.6,
        z: 8.6,
        rx: 2.8,
        rz: 2.6,
      },
      {
        id: 'ct-lighthouse',
        nameZh: '潘菲爾德礁燈塔',
        nameEn: 'Penfield Reef Lighthouse & Harbor',
        city: 'Long Island Sound, CT',
        description: '位於長島海灣外海的八角形歷史燈塔與防波堤，為當地海岸代表景觀。',
        x: 13.8,
        z: 10.6,
        rx: 4.3,
        rz: 3.4,
      },
    ],
  },

  Iowa: {
    scope: 'Iowa',
    cityLabelZh: '愛荷華州 · 狄蒙因',
    skylineSummary: '801 Grand、愛荷華州議會大廈、Ruan 中心與雕塑公園',
    seedOffset: 505,
    storeSpec: {
      areaM2: getStoreById('Iowa')?.areaM2 ?? 2000,
      footprintScale: computeLinearScaleFromArea(getStoreById('Iowa')?.areaM2 ?? 2000),
      storeTypeLabel: '2,000 m²',
      storeBrief: '',
      archStyle: 'iowa_prairie',
      plazaHalfSize: 3.55,
    },
    theme: {
      bgHex: '#E0E7D7',
      plinthHex: '#CBD4C0',
      deckHex: '#E7EDE0',
      roadHex: '#F4F5EE',
      buildingPalette: ['#C9CEC1', '#BCC4B4', '#D4D6CA', '#B2BBA9'],
      roofCapPalette: ['#A5AE9C', '#B6BDB0', '#97A18F', '#C1C5B8'],
      treePalette: ['#6E9052', '#7EA05D', '#5D7F44'],
      treeStyle: 'deciduous',
      heightMultiplier: 1.02,
      commercialRadius: 9.4,
    },
    landmarks: [
      {
        id: 'ia-801grand',
        nameZh: '801 Grand 大樓',
        nameEn: '801 Grand (Principal Building)',
        city: 'Des Moines, IA',
        description: '愛荷華州最高建築（45 層），花崗岩八角塔身搭配銅綠色階梯尖頂。',
        x: -8.6,
        z: -8.6,
        rx: 2.6,
        rz: 2.6,
      },
      {
        id: 'ia-capitol',
        nameZh: '愛荷華州議會大廈',
        nameEn: 'Iowa State Capitol',
        city: 'Des Moines, IA',
        description: '全美少見的五圓頂州議會建築，中央 23K 金箔主圓頂位於市中心東側高地。',
        x: 8.6,
        z: -8.4,
        rx: 3.4,
        rz: 2.8,
      },
      {
        id: 'ia-ruan',
        nameZh: 'Ruan 中心',
        nameEn: 'Ruan Center ("Rusty")',
        city: 'Des Moines, IA',
        description: '狄蒙因市區 36 層耐候鋼商辦大樓，紅銅銹色立面與金融區天橋系統相連。',
        x: -8.6,
        z: 8.6,
        rx: 2.5,
        rz: 2.5,
      },
      {
        id: 'ia-sculpture',
        nameZh: '狄蒙因雕塑公園',
        nameEn: 'Pappajohn Sculpture Park',
        city: 'Des Moines, IA',
        description: '位於市中心西側的開放式綠地與大型戶外雕塑展區，鄰近主要商業街。',
        x: 8.6,
        z: 8.6,
        rx: 2.7,
        rz: 2.7,
      },
    ],
  },

  Kansas: {
    scope: 'Kansas',
    cityLabelZh: '堪薩斯州 · 強森郡',
    skylineSummary: 'Prairiefire 博物館、考夫曼表演中心、One Kansas City Place 與鐘塔園區',
    seedOffset: 606,
    storeSpec: {
      areaM2: getStoreById('Kansas')?.areaM2 ?? 2000,
      footprintScale: computeLinearScaleFromArea(getStoreById('Kansas')?.areaM2 ?? 2000),
      storeTypeLabel: '2,000 m²',
      storeBrief: '',
      archStyle: 'kansas_suburban',
      plazaHalfSize: 3.6,
    },
    theme: {
      bgHex: '#E4E6D6',
      plinthHex: '#CFD3BE',
      deckHex: '#EAECE0',
      roadHex: '#F6F6EE',
      buildingPalette: ['#CECBBF', '#C1C5B7', '#D8D6CB', '#B7BCAC'],
      roofCapPalette: ['#A8AE9E', '#B9B7AA', '#9BA190', '#C4C2B6'],
      treePalette: ['#769454', '#86A360', '#638045'],
      treeStyle: 'deciduous',
      heightMultiplier: 0.98,
      commercialRadius: 9.6,
    },
    landmarks: [
      {
        id: 'ks-prairiefire',
        nameZh: 'Prairiefire 博物館',
        nameEn: 'Museum at Prairiefire',
        city: 'Overland Park, Johnson County, KS',
        description: '位於強森郡歐弗蘭帕克的商業娛樂區，外牆採紅銅與琥珀色多面彩繪玻璃設計。',
        x: 8.6,
        z: 8.6,
        rx: 3.1,
        rz: 2.7,
      },
      {
        id: 'ks-kauffman',
        nameZh: '考夫曼表演藝術中心',
        nameEn: 'Kauffman Center for the Performing Arts',
        city: 'Greater Kansas City Metro',
        description: '大堪薩斯都會區代表藝文場館，由兩組銀白色弧形貝殼屋頂與玻璃大廳構成。',
        x: -8.6,
        z: 8.6,
        rx: 3.3,
        rz: 2.8,
      },
      {
        id: 'ks-onekc',
        nameZh: 'One Kansas City Place',
        nameEn: 'One Kansas City Place',
        city: 'Greater Kansas City Metro',
        description: '大堪薩斯城區最高商辦（42 層），頂部採三層退縮金字塔皇冠造型。',
        x: -8.6,
        z: -8.6,
        rx: 2.6,
        rz: 2.6,
      },
      {
        id: 'ks-campus',
        nameZh: '歐弗蘭帕克鐘塔園區',
        nameEn: 'Overland Park Corporate Clock Tower',
        city: 'Overland Park, KS',
        description: '強森郡大型企業辦公園區入口鐘塔，周邊為中高收入通勤住宅區。',
        x: 8.6,
        z: -8.6,
        rx: 2.6,
        rz: 2.6,
      },
    ],
  },

  'South Carolina': {
    scope: 'South Carolina',
    cityLabelZh: '南卡羅萊納州 · 格林維爾',
    skylineSummary: '自由吊橋與里迪河瀑布、地標金融大廈、Poinsett 飯店與和平中心',
    seedOffset: 707,
    storeSpec: {
      areaM2: getStoreById('South Carolina')?.areaM2 ?? 2000,
      footprintScale: computeLinearScaleFromArea(getStoreById('South Carolina')?.areaM2 ?? 2000),
      storeTypeLabel: '2,000 m²',
      storeBrief: '',
      archStyle: 'carolina_veranda',
      plazaHalfSize: 3.55,
    },
    theme: {
      bgHex: '#DAE5D7',
      plinthHex: '#C2D1BE',
      deckHex: '#E1EBDD',
      roadHex: '#F3F5EE',
      buildingPalette: ['#C8BCB4', '#B9C4B8', '#D3C9C0', '#ADBAA9'],
      roofCapPalette: ['#A39890', '#9EAA9C', '#8F9B8E', '#B7ADA5'],
      treePalette: ['#4E7A50', '#608D5E', '#E8D8DE'],
      treeStyle: 'magnolia',
      heightMultiplier: 1.0,
      commercialRadius: 9.4,
    },
    landmarks: [
      {
        id: 'sc-liberty',
        nameZh: '自由吊橋與里迪河瀑布公園',
        nameEn: 'Liberty Bridge at Falls Park on the Reedy',
        city: 'Greenville, SC',
        description: '格林維爾市區單斜塔弧形人行吊橋，橫跨里迪河瀑布與河岸公園。',
        x: 11.4,
        z: 8.6,
        rx: 4.5,
        rz: 3.2,
      },
      {
        id: 'sc-landmark',
        nameZh: '格林維爾地標大廈',
        nameEn: 'The Landmark Building',
        city: 'Greenville, SC',
        description: '格林維爾市中心最高商辦大樓（22 層），深灰鋁板與藍灰玻璃立面。',
        x: -8.6,
        z: -8.6,
        rx: 2.5,
        rz: 2.5,
      },
      {
        id: 'sc-poinsett',
        nameZh: 'Poinsett 歷史飯店',
        nameEn: 'The Westin Poinsett Historic Hotel',
        city: 'Greenville, SC',
        description: '1925 年落成的主街紅磚歷史飯店，鄰近市中心餐飲與零售商圈。',
        x: 8.6,
        z: -8.6,
        rx: 2.8,
        rz: 2.6,
      },
      {
        id: 'sc-peace',
        nameZh: '和平表演藝術中心',
        nameEn: 'Peace Center & Main Street Pavilion',
        city: 'Greenville, SC',
        description: '位於里迪河畔與主街交會處的演藝場館，帶動夜間與假日周邊消費人流。',
        x: -8.6,
        z: 8.6,
        rx: 2.8,
        rz: 2.6,
      },
    ],
  },
};

export function getStateCityProfile(scope: ScopeId): StateCityProfile {
  return PROFILES[scope] ?? PROFILES.all;
}
