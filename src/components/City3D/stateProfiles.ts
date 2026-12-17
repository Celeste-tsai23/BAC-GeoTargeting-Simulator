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
    cityLabelZh: '內華達州 · 拉斯維加斯大道風貌',
    skylineSummary: '復刻 The STRAT 塔、盧克索金字塔、百樂宮噴泉、巴黎鐵塔與豪客摩天輪',
    seedOffset: 101,
    storeSpec: {
      areaM2: getStoreById('Nevada')?.areaM2 ?? 2000,
      footprintScale: computeLinearScaleFromArea(getStoreById('Nevada')?.areaM2 ?? 2000),
      storeTypeLabel: '2,000 m² 都會大道玻璃旗艦店',
      storeBrief: '高人流觀光都會標準 2,000 m² 大面積雙層玻璃中庭與迎賓雨遮店型',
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
        description: '拉斯維加斯最高觀景塔（350 m），三柱弧形基座支撐圓盤觀景層與塔尖天線。',
        x: -7.8,
        z: -8.2,
        rx: 2.3,
        rz: 2.3,
      },
      {
        id: 'nv-luxor',
        nameZh: '盧克索黑曜石金字塔',
        nameEn: 'Luxor Hotel & Sky Beam',
        city: 'Las Vegas, NV',
        description: '拉斯維加斯大道南端地標，30 層黑色玻璃金字塔與直衝天際的標誌光束及方尖碑。',
        x: 8.6,
        z: 8.6,
        rx: 3.1,
        rz: 3.1,
      },
      {
        id: 'nv-bellagio',
        nameZh: '百樂宮飯店與音樂噴泉湖',
        nameEn: 'Bellagio Resort & Fountains',
        city: 'Las Vegas, NV',
        description: '義大利托斯卡尼風格展翼主塔搭配前側碧藍人工湖與經典拱形水舞噴泉。',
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
        description: '位於拉斯維加斯大道核心的半比例艾菲爾鐵塔金屬桁架觀景地標。',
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
        description: '高 167 公尺的巨型觀景摩天輪，搭配 A 字型支撐架與環形透明座艙。',
        x: 14.3,
        z: -2.8,
        rx: 2.6,
        rz: 2.6,
      },
      {
        id: 'nv-mandalay',
        nameZh: '曼德勒海灣金色雙翼塔',
        nameEn: 'Mandalay Bay Gold Tower',
        city: 'Las Vegas, NV',
        description: '標誌性金色玻璃帷幕 Y 字型大型度假摩天大樓。',
        x: -14.2,
        z: -2.8,
        rx: 2.6,
        rz: 2.4,
      },
    ],
  },

  Oregon: {
    scope: 'Oregon',
    cityLabelZh: '奧勒岡州 · 波特蘭河岸森林都市',
    skylineSummary: '復刻富國銀行大廈、粉紅大廈 Big Pink、聖約翰斯哥德懸索橋與 KOIN 藍頂塔',
    seedOffset: 202,
    storeSpec: {
      areaM2: getStoreById('Oregon')?.areaM2 ?? 2000,
      footprintScale: computeLinearScaleFromArea(getStoreById('Oregon')?.areaM2 ?? 2000),
      storeTypeLabel: '2,000 m² 太平洋西北木構綠建築店',
      storeBrief: '呼應波特蘭永續都市美學之 2,000 m² 雪松木懸挑屋頂與屋頂植生展售館',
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
        nameZh: '富國銀行中心大廈',
        nameEn: 'Wells Fargo Center Portland',
        city: 'Portland, OR',
        description: '奧勒岡州最高摩天樓（40 層），白色石英垂直肋條立面配斜切玻璃裙樓。',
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
        description: '波特蘭最具代表性的 42 層玫瑰粉紅花崗岩與玻璃階梯式平行四邊形摩天樓。',
        x: 8.6,
        z: -8.6,
        rx: 2.6,
        rz: 2.6,
      },
      {
        id: 'or-koin',
        nameZh: 'KOIN 藍金字塔頂大廈',
        nameEn: 'KOIN Center',
        city: 'Portland, OR',
        description: '波特蘭天際線經典紅磚階梯退縮塔身，頂部冠以亮藍色金字塔屋頂與白色尖塔。',
        x: -8.6,
        z: 8.6,
        rx: 2.5,
        rz: 2.5,
      },
      {
        id: 'or-stjohns',
        nameZh: '聖約翰斯哥德懸索橋與威拉米特河',
        nameEn: 'St. Johns Bridge & Willamette River',
        city: 'Portland, OR',
        description: '波特蘭標誌性灰綠色哥德尖拱鋼塔懸索橋，橫跨威拉米特河藍灰河道。',
        x: 13.8,
        z: 8.6,
        rx: 4.5,
        rz: 3.1,
      },
    ],
  },

  'New Mexico': {
    scope: 'New Mexico',
    cityLabelZh: '新墨西哥州 · 阿布奎基沙漠熱氣球城',
    skylineSummary: '1,645 m² 精巧店型搭配阿布奎基廣場塔、普韋布洛土磚教堂、桑迪亞纜車與熱氣球節',
    seedOffset: 303,
    storeSpec: {
      areaM2: getStoreById('New Mexico')?.areaM2 ?? 1645,
      footprintScale: computeLinearScaleFromArea(getStoreById('New Mexico')?.areaM2 ?? 1645),
      storeTypeLabel: '1,645 m² 精巧高坪效土磚現代店',
      storeBrief: '群一唯一 1,645 m² 精巧面積店型（較 2,000 m² 標準店精簡約 18%），坪效最高',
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
        description: '新墨西哥州最高建築（22 層），西南後現代階梯退縮赭石外牆配青綠玻璃金字塔頂。',
        x: -8.6,
        z: -8.6,
        rx: 2.6,
        rz: 2.6,
      },
      {
        id: 'nm-sanfelipe',
        nameZh: '舊城區聖費利佩雙塔土磚教堂',
        nameEn: 'San Felipe de Neri Church (Old Town)',
        city: 'Albuquerque, NM',
        description: '始建於 1793 年的經典普韋布洛土磚建築，具對稱白色雙鐘塔與木樑牆面。',
        x: -8.6,
        z: 8.6,
        rx: 2.8,
        rz: 2.6,
      },
      {
        id: 'nm-sandia',
        nameZh: '桑迪亞山脊與高空纜車塔',
        nameEn: 'Sandia Peak Foothills & Aerial Tram',
        city: 'Albuquerque, NM',
        description: '阿布奎基東側標誌性玫瑰色花崗岩山麓與世界著名高空景觀纜車鋼塔。',
        x: 13.8,
        z: -8.6,
        rx: 4.2,
        rz: 3.4,
      },
      {
        id: 'nm-balloons',
        nameZh: '阿布奎基國際熱氣球公園',
        nameEn: 'Balloon Fiesta Park',
        city: 'Albuquerque, NM',
        description: '全球最大熱氣球嘉年華所在地，五彩條紋熱氣球群隨微風緩緩浮升於城市上空。',
        x: 8.6,
        z: 8.6,
        rx: 3.0,
        rz: 3.0,
      },
    ],
  },

  Connecticut: {
    scope: 'Connecticut',
    cityLabelZh: '康乃狄克州 · 費爾菲爾德新英格蘭港城',
    skylineSummary: '復刻史丹佛 Landmark Square 摩天樓、新英格蘭鐘樓市政廳與長島海灣燈塔',
    seedOffset: 404,
    storeSpec: {
      areaM2: getStoreById('Connecticut')?.areaM2 ?? 2000,
      footprintScale: computeLinearScaleFromArea(getStoreById('Connecticut')?.areaM2 ?? 2000),
      storeTypeLabel: '2,000 m² 東岸紅磚挑高旗艦店',
      storeBrief: '融合新英格蘭紅磚立面與現代挑高採光天窗的 2,000 m² 東岸都會店型',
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
        description: '費爾菲爾德郡金融中心地標，21 層現代主義淺色格柵混凝土與深色玻璃辦公高塔。',
        x: -8.6,
        z: -8.6,
        rx: 2.6,
        rz: 2.6,
      },
      {
        id: 'ct-trumpparc',
        nameZh: '費爾菲爾德海灣摩天住宅塔',
        nameEn: 'Trump Parc Stamford Tower',
        city: 'Stamford, Fairfield County, CT',
        description: '34 層階梯頂現代藍綠玻璃帷幕與石灰岩高層地標建築。',
        x: 8.6,
        z: -8.6,
        rx: 2.5,
        rz: 2.5,
      },
      {
        id: 'ct-steeple',
        nameZh: '新英格蘭紅磚鐘樓市政廳',
        nameEn: 'Fairfield Historic Town Hall & Steeple',
        city: 'Fairfield County, CT',
        description: '經典殖民時期紅磚建築搭配多層白色木構尖頂鐘塔與石柱門廊。',
        x: -8.6,
        z: 8.6,
        rx: 2.8,
        rz: 2.6,
      },
      {
        id: 'ct-lighthouse',
        nameZh: '長島海灣潘菲爾德礁燈塔',
        nameEn: 'Penfield Reef Lighthouse & Harbor',
        city: 'Long Island Sound, CT',
        description: '費爾菲爾德海岸線標誌性紅白八角形燈塔與石砌防波堤港灣。',
        x: 13.8,
        z: 10.6,
        rx: 4.3,
        rz: 3.4,
      },
    ],
  },

  Iowa: {
    scope: 'Iowa',
    cityLabelZh: '愛荷華州 · 狄蒙因金頂州府天際線',
    skylineSummary: '復刻 801 Grand 綠頂摩天樓、愛荷華州議會五金頂大廈與 Ruan 銹鋼塔',
    seedOffset: 505,
    storeSpec: {
      areaM2: getStoreById('Iowa')?.areaM2 ?? 2000,
      footprintScale: computeLinearScaleFromArea(getStoreById('Iowa')?.areaM2 ?? 2000),
      storeTypeLabel: '2,000 m² 中西部草原水平簷店型',
      storeBrief: '取法美國中西部草原學派深出簷與石灰岩基座之 2,000 m² 方正旗艦店',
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
        nameZh: '801 Grand（愛荷華最高摩天樓）',
        nameEn: '801 Grand (Principal Building)',
        city: 'Des Moines, IA',
        description: '愛荷華州最高建築（45 層），花崗岩八角塔身冠以經典銅綠色階梯金字塔尖頂。',
        x: -8.6,
        z: -8.6,
        rx: 2.6,
        rz: 2.6,
      },
      {
        id: 'ia-capitol',
        nameZh: '愛荷華州議會五金頂大廈',
        nameEn: 'Iowa State Capitol',
        city: 'Des Moines, IA',
        description: '全美唯一五圓頂州議會大廈，23K 金箔主圓頂環繞四座角樓小穹頂與古典柱廊。',
        x: 8.6,
        z: -8.4,
        rx: 3.4,
        rz: 2.8,
      },
      {
        id: 'ia-ruan',
        nameZh: 'Ruan 中心耐候銹鋼摩天樓',
        nameEn: 'Ruan Center ("Rusty")',
        city: 'Des Moines, IA',
        description: '狄蒙因經典 36 層耐候鋼紅銅銹色立面摩天大樓，垂直結構肋條鮮明。',
        x: -8.6,
        z: 8.6,
        rx: 2.5,
        rz: 2.5,
      },
      {
        id: 'ia-sculpture',
        nameZh: '狄蒙因雕塑藝術公園',
        nameEn: 'Pappajohn Sculpture Park',
        city: 'Des Moines, IA',
        description: '市中心綠地廣場與現代幾何拱門雕塑地標，串聯狄蒙因商業核心。',
        x: 8.6,
        z: 8.6,
        rx: 2.7,
        rz: 2.7,
      },
    ],
  },

  Kansas: {
    scope: 'Kansas',
    cityLabelZh: '堪薩斯州 · 強森郡與堪薩斯都會風貌',
    skylineSummary: '復刻 Prairiefire 炫彩稜鏡博物館、考夫曼雙帆劇院、One KC 裝飾藝術塔與園區鐘塔',
    seedOffset: 606,
    storeSpec: {
      areaM2: getStoreById('Kansas')?.areaM2 ?? 2000,
      footprintScale: computeLinearScaleFromArea(getStoreById('Kansas')?.areaM2 ?? 2000),
      storeTypeLabel: '2,000 m² 郊區寬幅量販中心',
      storeBrief: '契合強森郡高開車族群之 2,000 m² 寬幅面寬與挑高山牆門樓量販店型',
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
        nameZh: 'Prairiefire 草原之火稜鏡博物館',
        nameEn: 'Museum at Prairiefire',
        city: 'Overland Park, Johnson County, KS',
        description: '歐弗蘭帕克世界級建築地標，以炫彩紅銅琥珀色不規則多面體玻璃重現草原火光。',
        x: 8.6,
        z: 8.6,
        rx: 3.1,
        rz: 2.7,
      },
      {
        id: 'ks-kauffman',
        nameZh: '考夫曼表演藝術中心雙貝殼館',
        nameEn: 'Kauffman Center for the Performing Arts',
        city: 'Greater Kansas City Metro',
        description: '由薩夫迪設計的雙組銀白弧形懸臂貝殼屋頂與張力鋼索玻璃帷幕大廳。',
        x: -8.6,
        z: 8.6,
        rx: 3.3,
        rz: 2.8,
      },
      {
        id: 'ks-onekc',
        nameZh: 'One Kansas City Place 裝飾藝術高塔',
        nameEn: 'One Kansas City Place',
        city: 'Greater Kansas City Metro',
        description: '大堪薩斯城區天際線霸主（42 層），三層退縮金字塔皇冠頂部搭配夜光線條。',
        x: -8.6,
        z: -8.6,
        rx: 2.6,
        rz: 2.6,
      },
      {
        id: 'ks-campus',
        nameZh: '強森郡企業總部鐘塔園區',
        nameEn: 'Overland Park Corporate Clock Tower',
        city: 'Overland Park, KS',
        description: '歐弗蘭帕克標誌性石灰岩四面鐘塔與紅磚弧形商業園區入口。',
        x: 8.6,
        z: -8.6,
        rx: 2.6,
        rz: 2.6,
      },
    ],
  },

  'South Carolina': {
    scope: 'South Carolina',
    cityLabelZh: '南卡羅萊納州 · 格林維爾瀑布公園城',
    skylineSummary: '復刻自由斜拉懸索吊橋、里迪河瀑布公園、Landmark 金融塔與歷史 Poinsett 紅磚飯店',
    seedOffset: 707,
    storeSpec: {
      areaM2: getStoreById('South Carolina')?.areaM2 ?? 2000,
      footprintScale: computeLinearScaleFromArea(getStoreById('South Carolina')?.areaM2 ?? 2000),
      storeTypeLabel: '2,000 m² 南方雙翼庭園體驗店',
      storeBrief: '結合南方紅磚迴廊與 L 型玻璃溫室展區的 2,000 m² 都會庭園旗艦店型',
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
        nameZh: '自由懸索吊橋與里迪河瀑布公園',
        nameEn: 'Liberty Bridge at Falls Park on the Reedy',
        city: 'Greenville, SC',
        description: '格林維爾最具代表性的單斜塔弧形懸索步橋，優雅橫跨里迪河階梯石瀑與綠谷。',
        x: 11.4,
        z: 8.6,
        rx: 4.5,
        rz: 3.2,
      },
      {
        id: 'sc-landmark',
        nameZh: '格林維爾地標金融大廈',
        nameEn: 'The Landmark Building',
        city: 'Greenville, SC',
        description: '格林維爾市中心最高摩天樓（22 層），深灰鋁板垂直翼片與藍灰玻璃現代立面。',
        x: -8.6,
        z: -8.6,
        rx: 2.5,
        rz: 2.5,
      },
      {
        id: 'sc-poinsett',
        nameZh: 'Poinsett 歷史紅磚大飯店',
        nameEn: 'The Westin Poinsett Historic Hotel',
        city: 'Greenville, SC',
        description: '1925 年落成的主街地標，紅磚與奶油石雕飾拱廊配經典屋頂女兒牆欄杆。',
        x: 8.6,
        z: -8.6,
        rx: 2.8,
        rz: 2.6,
      },
      {
        id: 'sc-peace',
        nameZh: '和平表演藝術中心與主街廣場',
        nameEn: 'Peace Center & Main Street Pavilion',
        city: 'Greenville, SC',
        description: '臨河紅磚與玻璃圓弧大廳演藝館，象徵格林維爾文藝繁榮的市中心軸線。',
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
