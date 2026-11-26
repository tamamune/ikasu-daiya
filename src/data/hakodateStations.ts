import { Station } from '../types/gtfs';

/**
 * 函館市電の全停留場データ（26停留場）
 * ナンバリング、読み、座標、所属系統
 */
export const HAKODATE_STATIONS: Station[] = [
  // 共通区間: 湯の川 〜 十字街 (DY01 - DY20)
  {
    id: 'DY01',
    code: 'DY01',
    name: '湯の川',
    nameKana: 'ゆのかわ',
    nameEn: 'Yunokawa',
    lat: 41.78018,
    lng: 140.78772,
    routes: ['2', '5'],
    transferInfo: '函館空港方面連絡バス'
  },
  {
    id: 'DY02',
    code: 'DY02',
    name: '湯の川温泉',
    nameKana: 'ゆのかわおんせん',
    nameEn: 'Yunokawa-Onsen',
    lat: 41.78241,
    lng: 140.78302,
    routes: ['2', '5']
  },
  {
    id: 'DY03',
    code: 'DY03',
    name: '函館アリーナ前',
    nameKana: 'はこだてありーなまえ',
    nameEn: 'Hakodate-Arena-mae',
    lat: 41.78521,
    lng: 140.77978,
    routes: ['2', '5']
  },
  {
    id: 'DY04',
    code: 'DY04',
    name: '駒場車庫前',
    nameKana: 'こまばしゃこまえ',
    nameEn: 'Komaba-shako-mae',
    lat: 41.78726,
    lng: 140.77662,
    routes: ['2', '5'],
    transferInfo: '市電車庫・出入庫便あり'
  },
  {
    id: 'DY05',
    code: 'DY05',
    name: '競馬場前',
    nameKana: 'けいばじょうまえ',
    nameEn: 'Keibajo-mae',
    lat: 41.78912,
    lng: 140.77312,
    routes: ['2', '5']
  },
  {
    id: 'DY06',
    code: 'DY06',
    name: '深堀町',
    nameKana: 'ふかぼりちょう',
    nameEn: 'Fukaboricho',
    lat: 41.79155,
    lng: 140.76751,
    routes: ['2', '5']
  },
  {
    id: 'DY07',
    code: 'DY07',
    name: '柏木町',
    nameKana: 'かしわぎちょう',
    nameEn: 'Kashiwagicho',
    lat: 41.79251,
    lng: 140.76182,
    routes: ['2', '5']
  },
  {
    id: 'DY08',
    code: 'DY08',
    name: '杉並町',
    nameKana: 'すぎなみちょう',
    nameEn: 'Suginamicho',
    lat: 41.79298,
    lng: 140.75503,
    routes: ['2', '5']
  },
  {
    id: 'DY09',
    code: 'DY09',
    name: '五稜郭公園前',
    nameKana: 'ごりょうかくこうえんまえ',
    nameEn: 'Goryokaku-Koen-mae',
    lat: 41.79442,
    lng: 140.74955,
    routes: ['2', '5'],
    transferInfo: '五稜郭タワー・本町繁華街・各社バス'
  },
  {
    id: 'DY10',
    code: 'DY10',
    name: '中央病院前',
    nameKana: 'ちゅうおうびょういんまえ',
    nameEn: 'Chuo-Byoin-mae',
    lat: 41.79234,
    lng: 140.74712,
    routes: ['2', '5']
  },
  {
    id: 'DY11',
    code: 'DY11',
    name: '千代台',
    nameKana: 'ちよだい',
    nameEn: 'Chiyogadai',
    lat: 41.78912,
    lng: 140.74415,
    routes: ['2', '5'],
    transferInfo: '千代台公園野球場・陸上競技場'
  },
  {
    id: 'DY12',
    code: 'DY12',
    name: '堀川町',
    nameKana: 'ほりかわちょう',
    nameEn: 'Horikawacho',
    lat: 41.78521,
    lng: 140.74102,
    routes: ['2', '5']
  },
  {
    id: 'DY13',
    code: 'DY13',
    name: '昭和橋',
    nameKana: 'しょうわばし',
    nameEn: 'Showabashi',
    lat: 41.78184,
    lng: 140.73882,
    routes: ['2', '5']
  },
  {
    id: 'DY14',
    code: 'DY14',
    name: '千歳町',
    nameKana: 'ちとせちょう',
    nameEn: 'Chitosecho',
    lat: 41.77884,
    lng: 140.73691,
    routes: ['2', '5']
  },
  {
    id: 'DY15',
    code: 'DY15',
    name: '新川町',
    nameKana: 'しんかわちょう',
    nameEn: 'Shinkawacho',
    lat: 41.77582,
    lng: 140.73512,
    routes: ['2', '5']
  },
  {
    id: 'DY16',
    code: 'DY16',
    name: '松風町',
    nameKana: 'まつかぜちょう',
    nameEn: 'Matsukazecho',
    lat: 41.77254,
    lng: 140.73295,
    routes: ['2', '5'],
    transferInfo: '大門繁華街'
  },
  {
    id: 'DY17',
    code: 'DY17',
    name: '函館駅前',
    nameKana: 'はこだてえきまえ',
    nameEn: 'Hakodate-Ekimae',
    lat: 41.77351,
    lng: 140.72754,
    routes: ['2', '5'],
    transferInfo: 'JR函館駅・駅前バスターミナル'
  },
  {
    id: 'DY18',
    code: 'DY18',
    name: '市役所前',
    nameKana: 'しやくしょまえ',
    nameEn: 'Shiyakusho-mae',
    lat: 41.76991,
    lng: 140.72412,
    routes: ['2', '5']
  },
  {
    id: 'DY19',
    code: 'DY19',
    name: '魚市場通',
    nameKana: 'うおいちばどおり',
    nameEn: 'Uoichibadori',
    lat: 41.76712,
    lng: 140.72082,
    routes: ['2', '5']
  },
  {
    id: 'DY20',
    code: 'DY20',
    name: '十字街',
    nameKana: 'じゅうじがい',
    nameEn: 'Jujigai',
    lat: 41.76451,
    lng: 140.71802,
    routes: ['2', '5'],
    transferInfo: '2系統・5系統の分岐点'
  },

  // 2系統分岐区間: 宝来町 〜 谷地頭
  {
    id: 'Y24',
    code: 'Y24',
    name: '宝来町',
    nameKana: 'ほうらいちょう',
    nameEn: 'Horaicho',
    lat: 41.76082,
    lng: 140.71712,
    routes: ['2']
  },
  {
    id: 'Y25',
    code: 'Y25',
    name: '青柳町',
    nameKana: 'あおやぎちょう',
    nameEn: 'Aoyagicho',
    lat: 41.75691,
    lng: 140.71754,
    routes: ['2']
  },
  {
    id: 'Y26',
    code: 'Y26',
    name: '谷地頭',
    nameKana: 'やちがしら',
    nameEn: 'Yachigashira',
    lat: 41.75215,
    lng: 140.71842,
    routes: ['2'],
    transferInfo: '谷地頭温泉・立待岬方面'
  },

  // 5系統分岐区間: 末広町 〜 函館どつく前
  {
    id: 'D21',
    code: 'D21',
    name: '末広町',
    nameKana: 'すえひろちょう',
    nameEn: 'Suehirocho',
    lat: 41.76612,
    lng: 140.71402,
    routes: ['5'],
    transferInfo: '金森赤レンガ倉庫・元町ベイエリア'
  },
  {
    id: 'D22',
    code: 'D22',
    name: '大町',
    nameKana: 'おおまち',
    nameEn: 'Omachi',
    lat: 41.76784,
    lng: 140.70992,
    routes: ['5']
  },
  {
    id: 'D23',
    code: 'D23',
    name: '函館どつく前',
    nameKana: 'はこだてどっくまえ',
    nameEn: 'Hakodate-Dokku-mae',
    lat: 41.77012,
    lng: 140.70582,
    routes: ['5'],
    transferInfo: '函館どつく・外国人墓地方面'
  }
];

// 系統順の停留場リスト（上り・下りの経路定義）
export const ROUTE_2_STOPS = [
  'DY01', 'DY02', 'DY03', 'DY04', 'DY05', 'DY06', 'DY07', 'DY08', 'DY09', 'DY10',
  'DY11', 'DY12', 'DY13', 'DY14', 'DY15', 'DY16', 'DY17', 'DY18', 'DY19', 'DY20',
  'Y24', 'Y25', 'Y26'
];

export const ROUTE_5_STOPS = [
  'DY01', 'DY02', 'DY03', 'DY04', 'DY05', 'DY06', 'DY07', 'DY08', 'DY09', 'DY10',
  'DY11', 'DY12', 'DY13', 'DY14', 'DY15', 'DY16', 'DY17', 'DY18', 'DY19', 'DY20',
  'D21', 'D22', 'D23'
];
