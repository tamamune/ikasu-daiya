import GtfsRealtimeBindings from 'gtfs-realtime-bindings';
import {
  TramRouteId,
  TramVehicleInfo,
  VehicleStopStatus,
  GtfsRtVehiclePosition,
  GtfsRtTripUpdate,
  GtfsRtFeedMessage,
  ApproachingTramItem
} from '../types/gtfs';
import { HAKODATE_STATIONS, ROUTE_2_STOPS, ROUTE_5_STOPS } from '../data/hakodateStations';

/**
 * 函館市電の主要な在籍車両データ（モック用）
 */
export const HAKODATE_FLEET: TramVehicleInfo[] = [
  { id: '9601', label: '9601号', isLowFloor: true, modelName: '9600形 らっくる号' },
  { id: '9602', label: '9602号', isLowFloor: true, modelName: '9600形 らっくる号' },
  { id: '9603', label: '9603号', isLowFloor: true, modelName: '9600形 らっくる号' },
  { id: '9604', label: '9604号', isLowFloor: true, modelName: '9600形 らっくる号' },
  { id: '8005', label: '8005号', isLowFloor: false, modelName: '8000形' },
  { id: '8007', label: '8007号', isLowFloor: false, modelName: '8000形' },
  { id: '8010', label: '8010号', isLowFloor: false, modelName: '8000形' },
  { id: '719',  label: '719号',  isLowFloor: false, modelName: '710形' },
  { id: '723',  label: '723号',  isLowFloor: false, modelName: '710形' },
  { id: '3002', label: '3002号', isLowFloor: false, modelName: '3000形 マリンブルー' },
  { id: '39',   label: '39号',   isLowFloor: false, modelName: '箱館ハイカラ號 (季節運行)' }
];

// 運行中車両の内部シミュレーション状態
interface SimulatedVehicle {
  tripId: string;
  routeId: TramRouteId;
  directionId: 0 | 1; // 0: 湯の川方面, 1: 谷地頭/函館どつく前方面
  stopsList: string[]; // 走行ルートのstop_id配列
  currentIndex: number; // 現在の駅インデックス
  progress: number; // 0.0〜1.0 (駅停車中〜次駅へ走行中)
  vehicle: TramVehicleInfo;
  delaySeconds: number; // 遅延秒数
}

/**
 * GTFS-RT シミュレーター & サービス管理クラス
 */
class GtfsRealtimeService {
  private vehicles: SimulatedVehicle[] = [];
  private isSimulationRunning: boolean = false;
  private timerId: any = null;
  private subscribers: Array<(feed: GtfsRtFeedMessage) => void> = [];

  // API連携設定
  public apiConfig = {
    useMock: true,
    odptApiKey: '',
    isLiveConnected: false,
    lastLiveFetchError: ''
  };

  private latestRealFeed: GtfsRtFeedMessage | null = null;

  constructor() {
    this.initSimulationVehicles();
  }

  /**
   * シミュレーション用運行車両の初期配置
   */
  private initSimulationVehicles() {
    // 2系統（湯の川〜谷地頭）と5系統（湯の川〜函館どつく前）に数台ずつ配置
    this.vehicles = [
      // 2系統: 谷地頭行き (directionId: 1)
      {
        tripId: 'TRIP_2_DN_01',
        routeId: '2',
        directionId: 1,
        stopsList: [...ROUTE_2_STOPS],
        currentIndex: 4, // 競馬場前付近
        progress: 0.3,
        vehicle: HAKODATE_FLEET[0], // 9601 らっくる号
        delaySeconds: 60
      },
      {
        tripId: 'TRIP_2_DN_02',
        routeId: '2',
        directionId: 1,
        stopsList: [...ROUTE_2_STOPS],
        currentIndex: 15, // 松風町付近
        progress: 0.7,
        vehicle: HAKODATE_FLEET[4], // 8005
        delaySeconds: 0
      },
      // 2系統: 湯の川行き (directionId: 0)
      {
        tripId: 'TRIP_2_UP_01',
        routeId: '2',
        directionId: 0,
        stopsList: [...ROUTE_2_STOPS].reverse(),
        currentIndex: 3, // 青柳町付近から湯の川へ
        progress: 0.2,
        vehicle: HAKODATE_FLEET[1], // 9602 らっくる号
        delaySeconds: 120
      },
      {
        tripId: 'TRIP_2_UP_02',
        routeId: '2',
        directionId: 0,
        stopsList: [...ROUTE_2_STOPS].reverse(),
        currentIndex: 12, // 千代台付近
        progress: 0.8,
        vehicle: HAKODATE_FLEET[5], // 8007
        delaySeconds: 0
      },

      // 5系統: 函館どつく前行き (directionId: 1)
      {
        tripId: 'TRIP_5_DN_01',
        routeId: '5',
        directionId: 1,
        stopsList: [...ROUTE_5_STOPS],
        currentIndex: 8, // 五稜郭公園前付近
        progress: 0.5,
        vehicle: HAKODATE_FLEET[2], // 9603 らっくる号
        delaySeconds: 0
      },
      {
        tripId: 'TRIP_5_DN_02',
        routeId: '5',
        directionId: 1,
        stopsList: [...ROUTE_5_STOPS],
        currentIndex: 18, // 魚市場通付近
        progress: 0.1,
        vehicle: HAKODATE_FLEET[7], // 719
        delaySeconds: 180
      },
      // 5系統: 湯の川行き (directionId: 0)
      {
        tripId: 'TRIP_5_UP_01',
        routeId: '5',
        directionId: 0,
        stopsList: [...ROUTE_5_STOPS].reverse(),
        currentIndex: 2, // 大町付近から湯の川へ
        progress: 0.6,
        vehicle: HAKODATE_FLEET[3], // 9604 らっくる号
        delaySeconds: 0
      },
      {
        tripId: 'TRIP_5_UP_02',
        routeId: '5',
        directionId: 0,
        stopsList: [...ROUTE_5_STOPS].reverse(),
        currentIndex: 14, // 昭和橋〜堀川町
        progress: 0.4,
        vehicle: HAKODATE_FLEET[6], // 8010
        delaySeconds: 60
      }
    ];
  }

  /**
   * シミュレーションの定期更新ループを開始 (デフォルト3秒ごと)
   */
  public startSimulation(intervalMs: number = 3000) {
    if (this.isSimulationRunning) return;
    this.isSimulationRunning = true;

    this.timerId = setInterval(() => {
      this.stepSimulation();
      const feed = this.generateGtfsRtFeed();
      this.notifySubscribers(feed);
    }, intervalMs);
  }

  public stopSimulation() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.isSimulationRunning = false;
  }

  /**
   * 公共交通オープンデータセンター (ODPT) から本物のGTFS-RTデータを取得
   */
  public async fetchOdptRealtimeFeed(token?: string): Promise<{ success: boolean; message: string }> {
    const key = token || this.apiConfig.odptApiKey;
    if (!key) {
      return { success: false, message: 'ODPTのAPIキー (acl:consumerKey) が未入力です' };
    }

    try {
      // プロキシ経由、または直接URL
      const isLocal = typeof window !== 'undefined' && window.location.hostname === 'localhost';
      const baseUrl = isLocal ? '/api-odpt' : 'https://api-public.odpt.org';
      
      const vehicleUrl = `${baseUrl}/api/v4/gtfs/realtime/odpt_HakodateCity_Alllines_vehicle?acl:consumerKey=${encodeURIComponent(key)}`;
      const tripUpdateUrl = `${baseUrl}/api/v4/gtfs/realtime/odpt_HakodateCity_Alllines_trip_update?acl:consumerKey=${encodeURIComponent(key)}`;

      const [resVehicles, resTrips] = await Promise.all([
        fetch(vehicleUrl),
        fetch(tripUpdateUrl)
      ]);

      if (!resVehicles.ok || !resTrips.ok) {
        throw new Error(`ODPT API エラー: HTTP ${resVehicles.status} / ${resTrips.status}`);
      }

      const [bufVehicles, bufTrips] = await Promise.all([
        resVehicles.arrayBuffer(),
        resTrips.arrayBuffer()
      ]);

      const decodedVehicles = GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(new Uint8Array(bufVehicles));
      const decodedTrips = GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(new Uint8Array(bufTrips));

      // デコード結果をパース
      const entities: GtfsRtFeedMessage['entity'] = [];

      if (decodedVehicles && decodedVehicles.entity) {
        decodedVehicles.entity.forEach((e: any) => {
          if (e.vehicle) {
            const vp = e.vehicle;
            const trip = vp.trip;
            const pos = vp.position;

            entities.push({
              id: e.id || `veh_${vp.vehicle?.id || Math.random()}`,
              vehicle: {
                trip: {
                  tripId: trip?.tripId || '',
                  routeId: (trip?.routeId === '2' ? '2' : '5') as TramRouteId,
                  directionId: (trip?.directionId === 1 ? 1 : 0) as 0 | 1,
                  startTime: trip?.startTime || '',
                  startDate: trip?.startDate || ''
                },
                position: {
                  latitude: pos?.latitude || 41.77,
                  longitude: pos?.longitude || 140.73,
                  bearing: pos?.bearing,
                  speed: pos?.speed
                },
                currentStopSequence: vp.currentStopSequence || 0,
                currentStatus: (vp.currentStatus ?? VehicleStopStatus.IN_TRANSIT_TO) as VehicleStopStatus,
                timestamp: Number(vp.timestamp || Date.now() / 1000),
                stopId: vp.stopId || '',
                vehicle: {
                  id: vp.vehicle?.id || '',
                  label: vp.vehicle?.label || `${vp.vehicle?.id || '車両'}号`,
                  isLowFloor: (vp.vehicle?.id || '').startsWith('96'),
                  modelName: (vp.vehicle?.id || '').startsWith('96') ? '9600形 らっくる号' : '函館市電車両'
                }
              }
            });
          }
        });
      }

      if (decodedTrips && decodedTrips.entity) {
        decodedTrips.entity.forEach((e: any) => {
          if (e.tripUpdate) {
            const tu = e.tripUpdate;
            const trip = tu.trip;

            const stopTimeUpdates = (tu.stopTimeUpdate || []).map((stu: any) => ({
              stopSequence: stu.stopSequence || 0,
              stopId: stu.stopId || '',
              arrival: stu.arrival ? {
                delay: stu.arrival.delay || 0,
                time: Number(stu.arrival.time || 0)
              } : undefined,
              departure: stu.departure ? {
                delay: stu.departure.delay || 0,
                time: Number(stu.departure.time || 0)
              } : undefined
            }));

            entities.push({
              id: e.id || `trip_${trip?.tripId || Math.random()}`,
              tripUpdate: {
                trip: {
                  tripId: trip?.tripId || '',
                  routeId: (trip?.routeId === '2' ? '2' : '5') as TramRouteId,
                  directionId: (trip?.directionId === 1 ? 1 : 0) as 0 | 1,
                  startTime: trip?.startTime || '',
                  startDate: trip?.startDate || ''
                },
                stopTimeUpdates,
                vehicle: {
                  id: tu.vehicle?.id || '',
                  label: tu.vehicle?.label || '',
                  isLowFloor: false,
                  modelName: '函館市電'
                },
                timestamp: Number(tu.timestamp || Date.now() / 1000),
                delay: tu.delay || 0
              }
            });
          }
        });
      }

      const realFeed: GtfsRtFeedMessage = {
        header: {
          gtfsRealtimeVersion: '2.0',
          incrementality: 'FULL_DATASET',
          timestamp: Math.floor(Date.now() / 1000)
        },
        entity: entities
      };

      this.latestRealFeed = realFeed;
      this.apiConfig.isLiveConnected = true;
      this.apiConfig.useMock = false;
      this.apiConfig.lastLiveFetchError = '';

      // 購読者に通知
      this.notifySubscribers(realFeed);

      return {
        success: true,
        message: `ODPTから本物のリアルタイムデータを取得しました (${entities.length}件の運行エンティティ)`
      };
    } catch (err: any) {
      console.error('ODPT fetch failed:', err);
      this.apiConfig.isLiveConnected = false;
      this.apiConfig.lastLiveFetchError = err.message || 'データ取得に失敗しました';
      return { success: false, message: `取得失敗: ${err.message}` };
    }
  }

  /**
   * シミュレーションを1ステップ進める（車両の進行と位置更新）
   */
  public stepSimulation() {
    this.vehicles.forEach(v => {
      // 進行度を少し進める
      v.progress += 0.08 + Math.random() * 0.04;

      // 1.0を超えたら次の停留場へ移動
      if (v.progress >= 1.0) {
        v.progress = 0;
        v.currentIndex++;

        // 終点に達したら折り返す
        if (v.currentIndex >= v.stopsList.length - 1) {
          v.currentIndex = 0;
          v.directionId = v.directionId === 0 ? 1 : 0;
          v.stopsList = v.stopsList.slice().reverse();
          // トリップID更新
          v.tripId = `TRIP_${v.routeId}_${v.directionId === 0 ? 'UP' : 'DN'}_${Date.now().toString().slice(-4)}`;
        }

        // ランダムな遅延変動（-30秒〜+60秒）
        const delayDelta = (Math.random() - 0.4) * 40;
        v.delaySeconds = Math.max(0, Math.min(600, Math.round(v.delaySeconds + delayDelta)));
      }
    });
  }

  /**
   * 現在の状態からGTFS-Realtime形式のFeedMessageオブジェクトを生成
   */
  public generateGtfsRtFeed(): GtfsRtFeedMessage {
    // 本番データモードかつデータがある場合は本番フィードを返却
    if (!this.apiConfig.useMock && this.latestRealFeed) {
      return this.latestRealFeed;
    }

    const nowUnix = Math.floor(Date.now() / 1000);
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const stationMap = new Map(HAKODATE_STATIONS.map(s => [s.id, s]));

    const entities: GtfsRtFeedMessage['entity'] = [];

    this.vehicles.forEach(v => {
      const currentStopId = v.stopsList[v.currentIndex];
      const nextStopId = v.stopsList[Math.min(v.currentIndex + 1, v.stopsList.length - 1)];

      const currentStop = stationMap.get(currentStopId);
      const nextStop = stationMap.get(nextStopId);

      // 車両位置の線形補間計算
      let lat = currentStop ? currentStop.lat : 41.77;
      let lng = currentStop ? currentStop.lng : 140.73;

      if (currentStop && nextStop && v.progress > 0) {
        lat = currentStop.lat + (nextStop.lat - currentStop.lat) * v.progress;
        lng = currentStop.lng + (nextStop.lng - currentStop.lng) * v.progress;
      }

      // 車両の走行状態判定
      let currentStatus = VehicleStopStatus.IN_TRANSIT_TO;
      if (v.progress < 0.2) {
        currentStatus = VehicleStopStatus.STOPPED_AT;
      } else if (v.progress > 0.85) {
        currentStatus = VehicleStopStatus.INCOMING_AT;
      }

      // 1. VehiclePosition エンティティ
      const vehiclePosition: GtfsRtVehiclePosition = {
        trip: {
          tripId: v.tripId,
          routeId: v.routeId,
          directionId: v.directionId,
          startTime: '08:00:00',
          startDate: dateStr
        },
        position: {
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
          bearing: 0,
          speed: currentStatus === VehicleStopStatus.STOPPED_AT ? 0 : 25
        },
        currentStopSequence: v.currentIndex + 1,
        currentStatus,
        timestamp: nowUnix,
        stopId: currentStopId,
        vehicle: v.vehicle
      };

      // 2. TripUpdate エンティティ
      // 以降の停留場における予測時刻を計算（標準1駅間約2分=120秒で試算）
      const stopTimeUpdates: GtfsRtTripUpdate['stopTimeUpdates'] = [];
      let accumulatedTime = nowUnix;

      // 現在駅の残存時間
      if (v.progress < 0.2) {
        accumulatedTime += 20; // 停車中残時間
      } else {
        accumulatedTime += Math.round((1.0 - v.progress) * 120);
      }

      for (let i = v.currentIndex + 1; i < v.stopsList.length; i++) {
        const sid = v.stopsList[i];
        stopTimeUpdates.push({
          stopSequence: i + 1,
          stopId: sid,
          arrival: {
            delay: v.delaySeconds,
            time: accumulatedTime + v.delaySeconds
          },
          departure: {
            delay: v.delaySeconds,
            time: accumulatedTime + v.delaySeconds + 20
          }
        });
        accumulatedTime += 120; // 1駅あたり約2分加算
      }

      const tripUpdate: GtfsRtTripUpdate = {
        trip: {
          tripId: v.tripId,
          routeId: v.routeId,
          directionId: v.directionId,
          startTime: '08:00:00',
          startDate: dateStr
        },
        stopTimeUpdates,
        vehicle: v.vehicle,
        timestamp: nowUnix,
        delay: v.delaySeconds
      };

      entities.push({
        id: `vehicle_${v.vehicle.id}`,
        vehicle: vehiclePosition
      });

      entities.push({
        id: `trip_${v.tripId}`,
        tripUpdate
      });
    });

    return {
      header: {
        gtfsRealtimeVersion: '2.0',
        incrementality: 'FULL_DATASET',
        timestamp: nowUnix
      },
      entity: entities
    };
  }

  /**
   * 指定した停留場に接近している電車の一覧を取得
   * @param stationId 停留場ID (例: 'DY17' 函館駅前)
   * @param bound 行き先方面 ('yunokawa' | 'yachigashira' | 'dokku')
   */
  public getApproachingTrams(stationId: string, bound: 'yunokawa' | 'yachigashira' | 'dokku'): ApproachingTramItem[] {
    const feed = this.generateGtfsRtFeed();
    const stationMap = new Map(HAKODATE_STATIONS.map(s => [s.id, s]));
    const nowUnix = Math.floor(Date.now() / 1000);

    const targetDirectionId = bound === 'yunokawa' ? 0 : 1;
    const targetRouteId = bound === 'yachigashira' ? '2' : bound === 'dokku' ? '5' : null;

    const results: ApproachingTramItem[] = [];

    // TripUpdate を走査して該当駅の予測時刻を探す
    feed.entity.forEach(ent => {
      const tu = ent.tripUpdate;
      if (!tu) return;
      if (tu.trip.directionId !== targetDirectionId) return;

      // 谷地頭指定なら2系統のみ、函館どつく前指定なら5系統のみにフィルタ
      if (targetRouteId && tu.trip.routeId !== targetRouteId) return;

      const stopUpdate = tu.stopTimeUpdates.find(s => s.stopId === stationId);
      if (!stopUpdate || !stopUpdate.arrival) return;

      const arrivalTime = stopUpdate.arrival.time;
      const diffSeconds = arrivalTime - nowUnix;
      const diffMinutes = Math.max(0, Math.ceil(diffSeconds / 60));

      // 行き先名
      let destination = '湯の川';
      if (tu.trip.directionId === 1) {
        destination = tu.trip.routeId === '2' ? '谷地頭' : '函館どつく前';
      }

      // 現在地の駅名表示
      const simVehicle = this.vehicles.find(v => v.tripId === tu.trip.tripId);
      let currentStopName = '走行中';
      let isApproaching = false;
      let statusText = '';

      if (simVehicle) {
        const curStop = stationMap.get(simVehicle.stopsList[simVehicle.currentIndex]);
        const stopIndexInList = simVehicle.stopsList.indexOf(stationId);
        const stopsAway = stopIndexInList >= 0 ? stopIndexInList - simVehicle.currentIndex : -1;

        if (stopsAway === 0) {
          currentStopName = `${curStop?.name || ''} 停車中`;
          statusText = 'まもなく到着 / 当駅停車中';
          isApproaching = true;
        } else if (stopsAway === 1) {
          currentStopName = `${curStop?.name || ''} 発車`;
          statusText = 'まもなく到着 (前駅出発)';
          isApproaching = true;
        } else if (stopsAway > 1) {
          currentStopName = `${curStop?.name || ''} 付近`;
          statusText = `あと約${diffMinutes}分 (${stopsAway}駅前)`;
        } else {
          statusText = `あと約${diffMinutes}分`;
        }
      }

      const arrivalDate = new Date(arrivalTime * 1000);
      const hours = arrivalDate.getHours().toString().padStart(2, '0');
      const minutes = arrivalDate.getMinutes().toString().padStart(2, '0');

      results.push({
        tripId: tu.trip.tripId,
        routeId: tu.trip.routeId,
        destination,
        vehicle: tu.vehicle,
        estimatedArrivalMinutes: diffMinutes,
        estimatedArrivalFormatted: `${hours}:${minutes}`,
        delayMinutes: Math.round((stopUpdate.arrival.delay || 0) / 60),
        currentStopName,
        statusText: statusText || `あと${diffMinutes}分`,
        isApproaching
      });
    });

    // 到着が早い順にソート
    results.sort((a, b) => a.estimatedArrivalMinutes - b.estimatedArrivalMinutes);
    return results;
  }

  /**
   * 現在走っている全車両のGTFS-RT位置情報を取得
   */
  public getAllVehicles(): GtfsRtVehiclePosition[] {
    const feed = this.generateGtfsRtFeed();
    const positions: GtfsRtVehiclePosition[] = [];
    feed.entity.forEach(ent => {
      if (ent.vehicle) {
        positions.push(ent.vehicle);
      }
    });
    return positions;
  }

  // 購読管理
  public subscribe(callback: (feed: GtfsRtFeedMessage) => void): () => void {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter(cb => cb !== callback);
    };
  }

  private notifySubscribers(feed: GtfsRtFeedMessage) {
    this.subscribers.forEach(cb => cb(feed));
  }
}

// シングルトンインスタンスをエクスポート
export const gtfsRealtimeService = new GtfsRealtimeService();
