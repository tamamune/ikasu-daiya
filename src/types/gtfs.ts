/**
 * GTFSおよびGTFS-Realtime (GTFS-RT) の型定義
 * 公共交通オープンデータ協議会 (ODPT) や Google Transit の標準仕様に準拠
 */

// 停留場（Station / Stop）
export interface Station {
  id: string; // 例: DY01, DY17, Y26, D23
  code: string; // 停留場ナンバリング
  name: string; // 漢字表記 (例: "函館駅前")
  nameKana: string; // ひらがな/カタカナ
  nameEn: string; // 英語表記
  lat: number; // 緯度
  lng: number; // 経度
  routes: ('2' | '5')[]; // 経由する系統
  transferInfo?: string; // 乗換情報 (例: "JR函館本線", "函館バス")
}

// 系統（Route）
export type TramRouteId = '2' | '5';

export interface TramRoute {
  id: TramRouteId;
  name: string; // 例: "2系統"
  origin: string; // "谷地頭" または "函館どつく前"
  destination: string; // "湯の川"
  color: string; // テーマカラー (赤/緑)
}

// 車両情報
export interface TramVehicleInfo {
  id: string; // 例: "8005", "9602"
  label: string; // 車両番号表記
  isLowFloor: boolean; // 超低床車（らっくる号など、バリアフリー対応）
  modelName: string; // 車両形式名 (例: "9600形 らっくる号", "8000形")
  capacity?: number;
}

// GTFS-Realtime: 車両走行状態 (CurrentStatus)
export enum VehicleStopStatus {
  INCOMING_AT = 0, // まもなく到着
  STOPPED_AT = 1,  // 停車中
  IN_TRANSIT_TO = 2 // 次の駅へ向けて走行中
}

// GTFS-Realtime: 車両位置情報 (VehiclePosition)
export interface GtfsRtVehiclePosition {
  trip: {
    tripId: string;
    routeId: TramRouteId;
    directionId: 0 | 1; // 0: 湯の川方面, 1: 谷地頭/函館どつく前方面
    startTime: string;
    startDate: string;
  };
  position: {
    latitude: number;
    longitude: number;
    bearing?: number;
    speed?: number;
  };
  currentStopSequence: number;
  currentStatus: VehicleStopStatus;
  timestamp: number;
  stopId: string;
  fromStopId?: string; // 直前の出発駅（停車中の場合は現在の停車駅）
  toStopId?: string; // 次に向かう駅（走行中の場合の到着予定駅）
  segmentProgress?: number; // 駅間の進行度合い（0.0〜1.0）
  vehicle: TramVehicleInfo;
}

// GTFS-Realtime: トリップ更新・遅延予測 (TripUpdate)
export interface GtfsRtStopTimeUpdate {
  stopSequence: number;
  stopId: string;
  arrival?: {
    delay: number; // 遅延秒数（負なら早着、正なら遅れ）
    time: number;  // 予測到着Unixタイムスタンプ (秒)
  };
  departure?: {
    delay: number; // 遅延秒数
    time: number;  // 予測出発Unixタイムスタンプ (秒)
  };
}

export interface GtfsRtTripUpdate {
  trip: {
    tripId: string;
    routeId: TramRouteId;
    directionId: 0 | 1;
    startTime: string;
    startDate: string;
  };
  stopTimeUpdates: GtfsRtStopTimeUpdate[];
  vehicle: TramVehicleInfo;
  timestamp: number;
  delay: number; // 全体の遅延秒数
}

// GTFS-Realtime フィード全体
export interface GtfsRtFeedMessage {
  header: {
    gtfsRealtimeVersion: string;
    incrementality: 'FULL_DATASET' | 'DIFFERENTIAL';
    timestamp: number;
  };
  entity: Array<{
    id: string;
    isDeleted?: boolean;
    tripUpdate?: GtfsRtTripUpdate;
    vehicle?: GtfsRtVehiclePosition;
  }>;
}

// アプリUI向けの接近表示アイテム
export interface ApproachingTramItem {
  tripId: string;
  routeId: TramRouteId;
  destination: string;
  vehicle: TramVehicleInfo;
  estimatedArrivalMinutes: number; // 到着までの予測分数
  estimatedArrivalFormatted: string; // 例: "14:58"
  delayMinutes: number; // 遅れ分数 (0なら定刻)
  currentStopName: string; // 現在どこにいるか (例: "松風町 停車中" または "新川町〜松風町 走行中")
  statusText: string; // 例: "まもなく到着", "あと3分", "2駅前"
  isApproaching: boolean; // まもなく来るか
}

// 方面・行き先区分（湯の川 / 谷地頭 / 函館どつく前）
export type BoundType = 'yunokawa' | 'yachigashira' | 'dokku';

export const BOUND_CONFIG: Record<BoundType, {
  name: string;
  shortName: string;
  routeId?: TramRouteId;
  color: string;
  bgColor: string;
  textColor: string;
  description: string;
}> = {
  yunokawa: {
    name: '湯の川 方面',
    shortName: '湯の川',
    color: '#005bac',
    bgColor: 'bg-blue-600',
    textColor: 'text-blue-600',
    description: '五稜郭公園前・競馬場前 経由 (2系・5系)'
  },
  yachigashira: {
    name: '谷地頭 方面',
    shortName: '谷地頭',
    routeId: '2',
    color: '#d92525',
    bgColor: 'bg-red-500',
    textColor: 'text-red-600',
    description: '宝来町・青柳町・谷地頭 行き (2系統)'
  },
  dokku: {
    name: '函館どつく前 方面',
    shortName: '函館どつく',
    routeId: '5',
    color: '#00843d',
    bgColor: 'bg-emerald-600',
    textColor: 'text-emerald-600',
    description: '末広町・大町・函館どつく前 行き (5系統)'
  }
};

// お気に入り停留所（駅名 × 行き先方面）
export interface FavoriteStation {
  id: string; // 例: "DY17_yachigashira"
  stationId: string;
  bound: BoundType;
  stationName: string;
  stationCode: string;
  boundTitle: string; // "湯の川方面", "谷地頭方面", "函館どつく前方面"
}

