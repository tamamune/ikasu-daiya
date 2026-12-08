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
 * GTFS-RT 本番リアルタイムデータ取得・管理サービス
 */
class GtfsRealtimeService {
  private isPollingRunning: boolean = false;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private subscribers: Array<(feed: GtfsRtFeedMessage) => void> = [];

  // ODPT API連携設定
  public apiConfig = {
    odptApiKey: 'z8la5qvqfl296yyed7zcvltd17uvrdasyutk9jg4hi3n32eqvzcu2xriowv8ip8m',
    isLiveConnected: false,
    lastLiveFetchError: ''
  };

  private latestRealFeed: GtfsRtFeedMessage | null = null;

  /**
   * リアルタイム自動取得ループを開始（デフォルト30秒ごと）
   */
  public startPolling(intervalMs: number = 30000) {
    if (this.isPollingRunning) return;
    this.isPollingRunning = true;

    // 初回即時フェッチを実行
    if (this.apiConfig.odptApiKey) {
      this.fetchOdptRealtimeFeed();
    }

    this.timerId = setInterval(() => {
      if (this.apiConfig.odptApiKey) {
        this.fetchOdptRealtimeFeed();
      }
    }, intervalMs);
  }

  public stopPolling() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.isPollingRunning = false;
  }

  /**
   * 最新のGTFS-Realtimeフィードを取得（未取得時は空フィードを返却）
   */
  public getLatestFeed(): GtfsRtFeedMessage {
    if (this.latestRealFeed) {
      return this.latestRealFeed;
    }
    return {
      header: {
        gtfsRealtimeVersion: '2.0',
        incrementality: 'FULL_DATASET',
        timestamp: Math.floor(Date.now() / 1000)
      },
      entity: []
    };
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
      // 開発サーバー時のみViteプロキシ経由、本番ビルド/Android APKではODPTへ直接アクセス
      const baseUrl = import.meta.env.DEV ? '/api-odpt' : 'https://api-public.odpt.org';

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

      const entities: GtfsRtFeedMessage['entity'] = [];
      const nowUnix = Math.floor(Date.now() / 1000);

      // 緯度・経度から最寄り駅および隣接区間を算出するヘルパー
      const stationMap = new Map(HAKODATE_STATIONS.map(s => [s.id, s]));
      const cosLat = Math.cos(41.77 * Math.PI / 180);
      const calcDistanceMeters = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
        const dy = (lat1 - lat2) * 111320;
        const dx = (lng1 - lng2) * 111320 * cosLat;
        return Math.sqrt(dx * dx + dy * dy);
      };

      const findNearestStopId = (lat: number, lng: number, routeId: TramRouteId): string => {
        const validStops = routeId === '2' ? ROUTE_2_STOPS : ROUTE_5_STOPS;
        let minDist = Infinity;
        let nearestId = validStops[0];
        for (const sid of validStops) {
          const st = stationMap.get(sid);
          if (!st) continue;
          const dist = calcDistanceMeters(lat, lng, st.lat, st.lng);
          if (dist < minDist) {
            minDist = dist;
            nearestId = st.id;
          }
        }
        return nearestId;
      };

      const resolveVehicleSegment = (
        lat: number,
        lng: number,
        routeId: TramRouteId,
        directionId: 0 | 1,
        rawStatus?: number,
        speed?: number
      ): {
        currentStatus: VehicleStopStatus;
        stopId: string;
        fromStopId: string;
        toStopId?: string;
        segmentProgress: number;
      } => {
        const validStops = routeId === '2' ? ROUTE_2_STOPS : ROUTE_5_STOPS;
        let minStationDist = Infinity;
        let nearestStopId = validStops[0];
        for (const sid of validStops) {
          const st = stationMap.get(sid);
          if (!st) continue;
          const dist = calcDistanceMeters(lat, lng, st.lat, st.lng);
          if (dist < minStationDist) {
            minStationDist = dist;
            nearestStopId = st.id;
          }
        }

        // 停車中判定: 明示的にSTOPPED_AT、または駅45m以内かつ低速/速度未設定
        const isStoppedSpeed = speed === undefined || speed === null || speed <= 1.5;
        if (rawStatus === VehicleStopStatus.STOPPED_AT || (minStationDist <= 45 && isStoppedSpeed)) {
          return {
            currentStatus: VehicleStopStatus.STOPPED_AT,
            stopId: nearestStopId,
            fromStopId: nearestStopId,
            toStopId: undefined,
            segmentProgress: 0
          };
        }

        // 隣接区間への線分射影で最も近い駅間を特定
        let bestSegmentDist = Infinity;
        let bestA = validStops[0];
        let bestB = validStops[1];
        let bestT = 0;

        for (let i = 0; i < validStops.length - 1; i++) {
          const stA = stationMap.get(validStops[i]);
          const stB = stationMap.get(validStops[i + 1]);
          if (!stA || !stB) continue;

          const ax = stA.lng * 111320 * cosLat;
          const ay = stA.lat * 111320;
          const bx = stB.lng * 111320 * cosLat;
          const by = stB.lat * 111320;
          const px = lng * 111320 * cosLat;
          const py = lat * 111320;

          const abx = bx - ax;
          const aby = by - ay;
          const abLenSq = abx * abx + aby * aby;
          let t = 0;
          if (abLenSq > 0) {
            t = ((px - ax) * abx + (py - ay) * aby) / abLenSq;
            t = Math.max(0, Math.min(1, t));
          }

          const projX = ax + t * abx;
          const projY = ay + t * aby;
          const dist = Math.sqrt((px - projX) * (px - projX) + (py - projY) * (py - projY));

          if (dist < bestSegmentDist) {
            bestSegmentDist = dist;
            bestA = stA.id;
            bestB = stB.id;
            bestT = t;
          }
        }

        // 進行方向に応じて fromStopId と toStopId を決定
        const fromStopId = directionId === 1 ? bestA : bestB;
        const toStopId = directionId === 1 ? bestB : bestA;
        const segmentProgress = directionId === 1 ? bestT : 1 - bestT;
        const currentStatus =
          segmentProgress >= 0.85 ? VehicleStopStatus.INCOMING_AT : VehicleStopStatus.IN_TRANSIT_TO;

        return {
          currentStatus,
          stopId: fromStopId,
          fromStopId,
          toStopId,
          segmentProgress: Number(segmentProgress.toFixed(2))
        };
      };

      // TripUpdate から tripId ごとの遅延秒数をマップ化
      const tripDelayMap = new Map<string, number>();
      if (decodedTrips && decodedTrips.entity) {
        decodedTrips.entity.forEach((e: any) => {
          const tu = e.tripUpdate;
          if (tu?.trip?.tripId) {
            const firstStu = tu.stopTimeUpdate?.[0];
            const delay = firstStu?.arrival?.delay ?? firstStu?.departure?.delay ?? 0;
            tripDelayMap.set(tu.trip.tripId, delay);
          }
        });
      }

      if (decodedVehicles && decodedVehicles.entity) {
        decodedVehicles.entity.forEach((e: any) => {
          if (e.vehicle) {
            const vp = e.vehicle;
            const trip = vp.trip;
            const pos = vp.position;
            const tripId: string = trip?.tripId || '';

            // routeId の判定 (例: "平日_10時54分_系統2-1-1" -> '2')
            let routeId: TramRouteId = '5';
            if (trip?.routeId === '2' || tripId.includes('系統2')) {
              routeId = '2';
            } else if (trip?.routeId === '5' || tripId.includes('系統5')) {
              routeId = '5';
            }

            const hasPosition = pos?.latitude !== undefined && pos?.longitude !== undefined;
            const lat = pos?.latitude || 41.77;
            const lng = pos?.longitude || 140.73;
            const initialStopId =
              vp.stopId ||
              (hasPosition
                ? findNearestStopId(lat, lng, routeId)
                : routeId === '2'
                ? ROUTE_2_STOPS[0]
                : ROUTE_5_STOPS[0]);

            // directionId の判定 (0: 湯の川行き, 1: 谷地頭/どつく前行き)
            const stopsList = routeId === '2' ? ROUTE_2_STOPS : ROUTE_5_STOPS;
            const stopIdx = stopsList.indexOf(initialStopId);
            const seq = vp.currentStopSequence || 0;
            let directionId: 0 | 1 = 0;
            if (tripId.endsWith('-1')) {
              directionId = 1;
            } else if (tripId.endsWith('-3') || tripId.endsWith('-5')) {
              directionId = 0;
            } else if (trip?.directionId === 0 || trip?.directionId === 1) {
              directionId = trip.directionId as 0 | 1;
            } else if (stopIdx >= 0 && seq > 0) {
              const distDown = Math.abs((stopIdx + 1) - seq);
              const distUp = Math.abs((stopsList.length - stopIdx) - seq);
              directionId = distDown <= distUp ? 1 : 0;
            }

            // 座標がある場合は駅間・停車中を精密判定、欠損時は既存のstopIdとcurrentStatusをフォールバック使用
            const resolved = hasPosition
              ? resolveVehicleSegment(lat, lng, routeId, directionId, vp.currentStatus, pos?.speed)
              : {
                  currentStatus: (vp.currentStatus ?? VehicleStopStatus.IN_TRANSIT_TO) as VehicleStopStatus,
                  stopId: initialStopId,
                  fromStopId: initialStopId,
                  toStopId: undefined,
                  segmentProgress: 0
                };
            const stopId = resolved.stopId;

            const vehicleId = vp.vehicle?.id || '';
            const vehicleInfo: TramVehicleInfo = {
              id: vehicleId,
              label: vehicleId ? `${vehicleId}号` : (vp.vehicle?.label || '車両'),
              isLowFloor: vehicleId.startsWith('96'),
              modelName: vehicleId.startsWith('96') ? '9600形 らっくる号' : '函館市電車両'
            };

            entities.push({
              id: e.id || `veh_${vehicleId || Math.random()}`,
              vehicle: {
                trip: {
                  tripId,
                  routeId,
                  directionId,
                  startTime: trip?.startTime || '',
                  startDate: trip?.startDate || ''
                },
                position: {
                  latitude: lat,
                  longitude: lng,
                  bearing: pos?.bearing,
                  speed: pos?.speed
                },
                currentStopSequence: seq,
                currentStatus: resolved.currentStatus,
                timestamp: Number(vp.timestamp || nowUnix),
                stopId,
                fromStopId: resolved.fromStopId,
                toStopId: resolved.toStopId,
                segmentProgress: resolved.segmentProgress,
                vehicle: vehicleInfo
              }
            });

            // 現在位置から進行方向の各駅への到着予測 (TripUpdate) を生成
            if (stopIdx >= 0) {
              const delaySec = tripDelayMap.get(tripId) || 0;
              const stopTimeUpdates: GtfsRtTripUpdate['stopTimeUpdates'] = [];
              const step = directionId === 1 ? 1 : -1;
              let hops = 0;

              for (let i = stopIdx; i >= 0 && i < stopsList.length; i += step) {
                const estArrival = nowUnix + hops * 120 + delaySec;
                stopTimeUpdates.push({
                  stopSequence: hops + 1,
                  stopId: stopsList[i],
                  arrival: {
                    delay: delaySec,
                    time: estArrival
                  },
                  departure: {
                    delay: delaySec,
                    time: estArrival + 15
                  }
                });
                hops++;
              }

              entities.push({
                id: `trip_${tripId}`,
                tripUpdate: {
                  trip: {
                    tripId,
                    routeId,
                    directionId,
                    startTime: trip?.startTime || '',
                    startDate: trip?.startDate || ''
                  },
                  vehicle: vehicleInfo,
                  stopTimeUpdates,
                  timestamp: nowUnix,
                  delay: delaySec
                }
              });
            }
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
      this.apiConfig.lastLiveFetchError = '';

      // 購読者に通知
      this.notifySubscribers(realFeed);

      return {
        success: true,
        message: `ODPTからリアルタイムデータを取得しました (${entities.length}件の運行エンティティ)`
      };
    } catch (err: any) {
      console.error('ODPT fetch failed:', err);
      this.apiConfig.isLiveConnected = false;
      this.apiConfig.lastLiveFetchError = err.message || 'データ取得に失敗しました';
      return { success: false, message: `取得失敗: ${err.message}` };
    }
  }

  /**
   * 指定した停留場に接近している電車の一覧を取得
   * @param stationId 停留場ID (例: 'DY17' 函館駅前)
   * @param bound 行き先方面 ('yunokawa' | 'yachigashira' | 'dokku')
   */
  public getApproachingTrams(stationId: string, bound: 'yunokawa' | 'yachigashira' | 'dokku'): ApproachingTramItem[] {
    const feed = this.getLatestFeed();
    const stationMap = new Map(HAKODATE_STATIONS.map(s => [s.id, s]));
    const nowUnix = Math.floor(Date.now() / 1000);

    const targetDirectionId = bound === 'yunokawa' ? 0 : 1;
    const targetRouteId = bound === 'yachigashira' ? '2' : bound === 'dokku' ? '5' : null;

    // tripId -> VehiclePosition のマップを作成
    const vehicleByTrip = new Map<string, GtfsRtVehiclePosition>();
    feed.entity.forEach(ent => {
      if (ent.vehicle?.trip?.tripId) {
        vehicleByTrip.set(ent.vehicle.trip.tripId, ent.vehicle);
      }
    });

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

      // 車両位置情報から現在地・接近ステータスを算出
      const vp = vehicleByTrip.get(tu.trip.tripId);
      let currentStopName = '走行中';
      let isApproaching = false;
      let statusText = `あと約${diffMinutes}分`;

      if (vp) {
        const baseStops = tu.trip.routeId === '2' ? ROUTE_2_STOPS : ROUTE_5_STOPS;
        const orderedStops = tu.trip.directionId === 1 ? baseStops : [...baseStops].reverse();
        const curStopId = vp.fromStopId || vp.stopId;
        const curStop = stationMap.get(curStopId);
        const curIdx = orderedStops.indexOf(curStopId);
        const targetIdx = orderedStops.indexOf(stationId);
        const stopsAway = curIdx >= 0 && targetIdx >= 0 ? targetIdx - curIdx : -1;

        if (stopsAway === 0) {
          currentStopName = `${curStop?.name || ''} 停車中`;
          statusText = 'まもなく到着 / 当駅停車中';
          isApproaching = true;
        } else if (stopsAway === 1) {
          if (vp.currentStatus === VehicleStopStatus.STOPPED_AT) {
            currentStopName = `${curStop?.name || ''} 停車中`;
            statusText = 'まもなく到着 (1駅前)';
          } else {
            const nextName = vp.toStopId ? stationMap.get(vp.toStopId)?.name : '';
            currentStopName = nextName ? `${curStop?.name || ''} → ${nextName}` : `${curStop?.name || ''} 発車`;
            statusText = 'まもなく到着 (前駅出発)';
          }
          isApproaching = true;
        } else if (stopsAway > 1) {
          currentStopName = `${curStop?.name || ''} 付近`;
          statusText = `あと約${diffMinutes}分 (${stopsAway}駅前)`;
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
        statusText,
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
    const feed = this.getLatestFeed();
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
