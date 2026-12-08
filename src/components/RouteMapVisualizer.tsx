import React, { useState } from 'react';
import { GtfsRtVehiclePosition, Station, VehicleStopStatus } from '../types/gtfs';
import { HAKODATE_STATIONS } from '../data/hakodateStations';
import { Accessibility, TramFront, ArrowUp, ArrowDown, X } from 'lucide-react';

interface RouteMapVisualizerProps {
  currentStation: Station;
  onSelectStation: (station: Station) => void;
  vehicles: GtfsRtVehiclePosition[];
}

export const RouteMapVisualizer: React.FC<RouteMapVisualizerProps> = ({
  currentStation,
  onSelectStation,
  vehicles
}) => {
  // 選択中車両の詳細ポップアップ用
  const [selectedVehicle, setSelectedVehicle] = useState<GtfsRtVehiclePosition | null>(null);
  // 方向フィルター ('all' | 'up' | 'down')
  const [filterDirection, setFilterDirection] = useState<'all' | 'up' | 'down'>('all');

  // 共通区間、2系統区間、5系統区間に分類
  const commonStations = HAKODATE_STATIONS.slice(0, 20); // DY01 - DY20 (湯の川〜十字街)
  const route2Stations = HAKODATE_STATIONS.slice(20, 23); // Y24 - Y26 (宝来町〜谷地頭)
  const route5Stations = HAKODATE_STATIONS.slice(23, 26); // D21 - D23 (末広町〜函館どつく前)
  const jujigaiStation = commonStations[commonStations.length - 1]; // DY20 十字街

  // 方向フィルター適用ヘルパー
  const matchesDirectionFilter = (v: GtfsRtVehiclePosition) => {
    if (filterDirection === 'up' && v.trip.directionId !== 0) return false;
    if (filterDirection === 'down' && v.trip.directionId !== 1) return false;
    return true;
  };

  // 有効な駅間ペア（fromStopId と toStopId が異なり、両方存在する）を持つか判定
  const hasValidTransitSegment = (v: GtfsRtVehiclePosition) => {
    return (
      v.currentStatus !== VehicleStopStatus.STOPPED_AT &&
      Boolean(v.fromStopId) &&
      Boolean(v.toStopId) &&
      v.fromStopId !== v.toStopId
    );
  };

  // 停留場に停車中の車両を取得（有効な駅間ペアを持たないフォールバック車両も駅行に表示）
  const getStoppedVehiclesAtStation = (stopId: string) => {
    return vehicles.filter(v => {
      if (!matchesDirectionFilter(v)) return false;
      if (hasValidTransitSegment(v)) return false;
      return v.stopId === stopId;
    });
  };

  // 駅と駅の間を走行中の車両を取得
  const getTransitVehiclesBetween = (upperStopId: string, lowerStopId: string) => {
    return vehicles.filter(v => {
      if (!matchesDirectionFilter(v)) return false;
      if (!hasValidTransitSegment(v)) return false;
      return (
        (v.fromStopId === upperStopId && v.toStopId === lowerStopId) ||
        (v.fromStopId === lowerStopId && v.toStopId === upperStopId)
      );
    });
  };

  // 車両の行き先名と矢印情報を取得
  const getVehicleDirectionInfo = (v: GtfsRtVehiclePosition) => {
    const isUp = v.trip.directionId === 0; // 上り: 湯の川行き (画面上方向 ▲)
    if (isUp) {
      return {
        isUp: true,
        arrow: '▲',
        destName: '湯の川 行',
        badgeBg: 'bg-blue-600',
        badgeBorder: 'border-blue-400',
        transitBg: 'bg-blue-50/95',
        transitBorder: 'border-blue-300',
        transitText: 'text-blue-900',
        transitDot: 'bg-blue-600',
        directionLabel: '上り (湯の川方面)'
      };
    } else {
      // 下り: 谷地頭行き(2系統) または 函館どつく前行き(5系統) (画面下方向 ▼)
      const isRoute2 = v.trip.routeId === '2';
      return {
        isUp: false,
        arrow: '▼',
        destName: isRoute2 ? '谷地頭 行' : 'どつく 行',
        badgeBg: isRoute2 ? 'bg-red-500' : 'bg-emerald-600',
        badgeBorder: isRoute2 ? 'border-red-300' : 'border-emerald-300',
        transitBg: isRoute2 ? 'bg-red-50/95' : 'bg-emerald-50/95',
        transitBorder: isRoute2 ? 'border-red-300' : 'border-emerald-300',
        transitText: isRoute2 ? 'text-red-900' : 'text-emerald-900',
        transitDot: isRoute2 ? 'bg-red-500' : 'bg-emerald-600',
        directionLabel: isRoute2 ? '下り (谷地頭方面)' : '下り (函館どつく前方面)'
      };
    }
  };

  // 駅名取得ヘルパー
  const getStationName = (stopId?: string) => {
    if (!stopId) return '';
    return HAKODATE_STATIONS.find(s => s.id === stopId)?.name || stopId;
  };

  // 駅行（停車中車両を表示）
  const renderStationRow = (st: Station) => {
    const isCurrent = st.id === currentStation.id;
    const vAtStop = getStoppedVehiclesAtStation(st.id);
    const hasStoppedVehicle = vAtStop.length > 0;

    return (
      <div
        key={st.id}
        onClick={() => onSelectStation(st)}
        className={`relative flex items-center py-1.5 px-2.5 rounded-xl cursor-pointer transition-colors ${
          isCurrent ? 'bg-blue-100/90 font-bold ring-1 ring-blue-300' : 'hover:bg-slate-100/80'
        }`}
      >
        {/* 駅ラインの接続線 */}
        <div className="w-5 flex items-center justify-center relative flex-shrink-0 self-stretch">
          <div className="w-1 bg-slate-300 absolute top-0 bottom-0"></div>
          <div
            className={`w-3.5 h-3.5 rounded-full z-10 border-2 border-white shadow-sm transition-transform ${
              isCurrent
                ? 'bg-blue-600 scale-125 ring-2 ring-blue-300'
                : hasStoppedVehicle
                ? 'bg-amber-500 scale-110 ring-2 ring-amber-200'
                : 'bg-slate-400'
            }`}
          ></div>
        </div>

        {/* 駅名 & ナンバリング */}
        <div className="ml-2 flex-1 flex items-center justify-between min-w-0 gap-1">
          <div className="flex items-center gap-1.5 min-w-0 pr-1">
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold text-white flex-shrink-0 ${
                st.code.startsWith('Y')
                  ? 'bg-red-500'
                  : st.code.startsWith('D2')
                  ? 'bg-emerald-600'
                  : 'bg-blue-600'
              }`}
            >
              {st.code}
            </span>
            <span className={`text-xs sm:text-sm truncate ${isCurrent ? 'text-blue-900 font-bold' : 'text-slate-800'}`}>
              {st.name}
            </span>
            {isCurrent && (
              <span className="text-[9px] bg-blue-600 text-white px-1.5 py-0.2 rounded-full flex-shrink-0">
                選択中
              </span>
            )}
          </div>

          {/* 停車中車両バッジ */}
          {hasStoppedVehicle && (
            <div className="flex flex-col items-end gap-1 flex-shrink-0">
              {vAtStop.map(v => {
                const info = getVehicleDirectionInfo(v);

                return (
                  <button
                    key={v.trip.tripId}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedVehicle(v);
                    }}
                    className={`flex items-center gap-1 text-[10px] font-bold text-white px-2 py-0.5 rounded-full shadow-md border ${info.badgeBg} ${info.badgeBorder} active:scale-95 transition-all`}
                    title={`${info.directionLabel} ${v.trip.routeId}系統 ${v.vehicle.label} (停車中)`}
                  >
                    <span className="flex items-center justify-center bg-black/25 rounded-full w-3.5 h-3.5 text-[9px]">
                      {info.isUp ? <ArrowUp size={10} strokeWidth={3} /> : <ArrowDown size={10} strokeWidth={3} />}
                    </span>
                    <span className="bg-white text-slate-900 px-1 rounded text-[9px] font-black leading-tight">
                      停車
                    </span>
                    <span className="font-black tracking-tight">{info.destName}</span>
                    <span className="text-white/75">|</span>
                    <span>{v.trip.routeId}系 {v.vehicle.label}</span>
                    {v.vehicle.isLowFloor && <Accessibility size={10} className="text-amber-300" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  // 駅間スロット（走行中 / まもなく到着車両を表示）
  const renderBetweenStations = (upperStation: Station, lowerStation: Station, keyPrefix: string) => {
    const vInTransit = getTransitVehiclesBetween(upperStation.id, lowerStation.id);

    // 車両がいない駅間は極小の高さで線路のみ接続して間延びを防ぐ
    if (vInTransit.length === 0) {
      return (
        <div key={`${keyPrefix}_${upperStation.id}_${lowerStation.id}`} className="flex items-center px-2.5 h-2">
          <div className="w-5 flex justify-center self-stretch relative flex-shrink-0">
            <div className="w-1 bg-slate-300 h-full"></div>
          </div>
          <div className="ml-2 flex-1 border-b border-slate-100/80"></div>
        </div>
      );
    }

    return (
      <div
        key={`${keyPrefix}_${upperStation.id}_${lowerStation.id}`}
        className="flex items-stretch px-2.5 py-1 bg-slate-50/70 rounded-lg my-0.5"
      >
        {/* 左側の線路ライン＋走行中ドット */}
        <div className="w-5 flex items-center justify-center relative flex-shrink-0">
          <div className="w-1 bg-slate-300 absolute top-0 bottom-0"></div>
          <span className="relative flex h-2.5 w-2.5 z-10">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500 border border-white"></span>
          </span>
        </div>

        {/* 駅間走行中カード */}
        <div className="ml-2 flex-1 flex flex-col gap-1 min-w-0">
          {vInTransit.map(v => {
            const info = getVehicleDirectionInfo(v);
            const isIncoming = v.currentStatus === VehicleStopStatus.INCOMING_AT;
            const nextStopName = getStationName(v.toStopId);

            return (
              <button
                key={v.trip.tripId}
                onClick={() => setSelectedVehicle(v)}
                className={`w-full flex items-center justify-between gap-1.5 text-[10px] px-2 py-1 rounded-lg border border-dashed shadow-sm ${info.transitBg} ${info.transitBorder} ${info.transitText} active:scale-[0.99] transition-all text-left`}
                title={`${info.directionLabel} ${v.trip.routeId}系統 ${v.vehicle.label} (駅間走行中)`}
              >
                <div className="flex items-center gap-1 min-w-0">
                  <span className={`flex items-center justify-center rounded-full w-4 h-4 text-white flex-shrink-0 ${info.transitDot}`}>
                    {info.isUp ? <ArrowUp size={10} strokeWidth={3} /> : <ArrowDown size={10} strokeWidth={3} />}
                  </span>
                  <span
                    className={`px-1.5 py-0.2 rounded font-black text-[9px] flex-shrink-0 ${
                      isIncoming
                        ? 'bg-amber-400 text-slate-950 animate-pulse-subtle'
                        : 'bg-white/90 text-slate-800 border border-slate-300/80'
                    }`}
                  >
                    {isIncoming ? 'まもなく着' : '走行中'}
                  </span>
                  <span className="font-bold truncate">
                    → 次: {nextStopName}
                  </span>
                </div>

                <div className="flex items-center gap-1 flex-shrink-0 font-bold">
                  <span>{v.trip.routeId}系 {v.vehicle.label}</span>
                  {v.vehicle.isLowFloor && <Accessibility size={10} className="text-amber-600" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-200/80 space-y-3">
      {/* 画面ヘッダー */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 gap-2">
        <div>
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
            <TramFront size={16} className="text-blue-600" />
            <span>路線運行マップ</span>
          </h3>
          <p className="text-[10px] text-slate-400 mt-0.5">
            駅タップで選択切替 • 電車タップで詳細確認
          </p>
        </div>

        {/* 凡例バッジ */}
        <div className="flex flex-wrap items-center justify-end gap-1 text-[10px]">
          <span className="bg-blue-600 text-white px-1.5 py-0.5 rounded-full flex items-center gap-1 font-bold">
            <span className="bg-white text-slate-900 px-1 rounded text-[8px] font-black">停車</span>
            <span>駅停車中</span>
          </span>
          <span className="bg-slate-50 text-slate-700 px-1.5 py-0.5 rounded-lg border border-dashed border-slate-300 flex items-center gap-1 font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block"></span>
            <span>駅間走行中</span>
          </span>
        </div>
      </div>

      {/* 進行方向フィルター切り替えボタン */}
      <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold gap-1">
        <button
          onClick={() => setFilterDirection('all')}
          className={`flex-1 py-1.5 rounded-lg transition-all ${
            filterDirection === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          すべての電車 ({vehicles.length})
        </button>
        <button
          onClick={() => setFilterDirection('up')}
          className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1 transition-all ${
            filterDirection === 'up' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <ArrowUp size={12} strokeWidth={3} />
          <span>▲ 湯の川行き (上り)</span>
        </button>
        <button
          onClick={() => setFilterDirection('down')}
          className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1 transition-all ${
            filterDirection === 'down' ? 'bg-red-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <ArrowDown size={12} strokeWidth={3} />
          <span>▼ 谷地頭・どつく (下り)</span>
        </button>
      </div>

      {/* 路線図本体 */}
      <div className="space-y-4 pt-1">
        {/* 湯の川〜十字街 (共通区間) */}
        <div>
          <div className="text-[11px] font-bold text-blue-800 bg-blue-50/80 px-2.5 py-1 rounded-md mb-1.5 flex items-center justify-between">
            <span>共通区間 (DY01 湯の川 〜 DY20 十字街)</span>
            <span className="text-[10px] text-blue-600 font-normal">2系統・5系統</span>
          </div>
          <div>
            {commonStations.map((st, idx) => (
              <React.Fragment key={st.id}>
                {renderStationRow(st)}
                {idx < commonStations.length - 1 &&
                  renderBetweenStations(st, commonStations[idx + 1], 'common')}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* 十字街での分岐表示 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t-2 border-dashed border-slate-200">
          {/* 2系統: 谷地頭方面 */}
          <div className="bg-red-50/40 p-2 rounded-xl border border-red-100">
            <div className="text-xs font-bold text-red-700 mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block"></span>
                2系統: 宝来町〜谷地頭方面
              </span>
              <span className="text-[10px] text-red-500">▼ 終点: 谷地頭</span>
            </div>
            <div>
              {renderBetweenStations(jujigaiStation, route2Stations[0], 'branch2_head')}
              {route2Stations.map((st, idx) => (
                <React.Fragment key={st.id}>
                  {renderStationRow(st)}
                  {idx < route2Stations.length - 1 &&
                    renderBetweenStations(st, route2Stations[idx + 1], 'branch2')}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* 5系統: 函館どつく前方面 */}
          <div className="bg-emerald-50/40 p-2 rounded-xl border border-emerald-100">
            <div className="text-xs font-bold text-emerald-700 mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span>
                5系統: 末広町〜函館どつく前方面
              </span>
              <span className="text-[10px] text-emerald-600">▼ 終点: どつく前</span>
            </div>
            <div>
              {renderBetweenStations(jujigaiStation, route5Stations[0], 'branch5_head')}
              {route5Stations.map((st, idx) => (
                <React.Fragment key={st.id}>
                  {renderStationRow(st)}
                  {idx < route5Stations.length - 1 &&
                    renderBetweenStations(st, route5Stations[idx + 1], 'branch5')}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 車両タップ時の詳細モーダル */}
      {selectedVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-4 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between border-b border-slate-100 pb-2 mb-3">
              <div className="flex items-center gap-2">
                <div className={`p-2 rounded-xl text-white font-bold ${
                  selectedVehicle.trip.routeId === '2' ? 'bg-red-500' : 'bg-emerald-600'
                }`}>
                  <TramFront size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">
                    {selectedVehicle.trip.routeId}系統 {selectedVehicle.vehicle.label}
                  </h4>
                  <div className="text-xs text-slate-500">
                    {selectedVehicle.vehicle.modelName}
                    {selectedVehicle.vehicle.isLowFloor && ' (超低床車両)'}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedVehicle(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full"
              >
                <X size={18} />
              </button>
            </div>

            {/* 運行詳細 */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl">
                <span className="text-slate-500">進行方向 / 行き先</span>
                <span className="font-bold text-slate-900 flex items-center gap-1">
                  {selectedVehicle.trip.directionId === 0 ? (
                    <span className="text-blue-600 flex items-center gap-0.5">
                      <ArrowUp size={14} strokeWidth={3} /> ▲ 湯の川 行き (上り)
                    </span>
                  ) : (
                    <span className={selectedVehicle.trip.routeId === '2' ? 'text-red-600 flex items-center gap-0.5' : 'text-emerald-600 flex items-center gap-0.5'}>
                      <ArrowDown size={14} strokeWidth={3} /> ▼ {selectedVehicle.trip.routeId === '2' ? '谷地頭' : '函館どつく前'} 行き (下り)
                    </span>
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl">
                <span className="text-slate-500">現在位置</span>
                <span className="font-bold text-slate-800">
                  {selectedVehicle.currentStatus === VehicleStopStatus.STOPPED_AT
                    ? `${getStationName(selectedVehicle.stopId)} 停車中`
                    : selectedVehicle.fromStopId && selectedVehicle.toStopId
                    ? `${getStationName(selectedVehicle.fromStopId)} → ${getStationName(selectedVehicle.toStopId)} 間を走行中`
                    : `${getStationName(selectedVehicle.stopId)} 付近`}
                </span>
              </div>

              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl">
                <span className="text-slate-500">走行ステータス</span>
                <span className={`font-bold ${
                  selectedVehicle.currentStatus === VehicleStopStatus.STOPPED_AT
                    ? 'text-blue-600'
                    : selectedVehicle.currentStatus === VehicleStopStatus.INCOMING_AT
                    ? 'text-amber-600'
                    : 'text-emerald-600'
                }`}>
                  {selectedVehicle.currentStatus === VehicleStopStatus.STOPPED_AT
                    ? '停留場 停車中'
                    : selectedVehicle.currentStatus === VehicleStopStatus.INCOMING_AT
                    ? 'まもなく次駅に到着'
                    : '次駅へ向けて走行中'}
                </span>
              </div>
            </div>

            <button
              onClick={() => setSelectedVehicle(null)}
              className="mt-4 w-full py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-xs"
            >
              閉じる
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
