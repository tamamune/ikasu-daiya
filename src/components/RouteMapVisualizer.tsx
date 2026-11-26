import React, { useState } from 'react';
import { GtfsRtVehiclePosition, Station } from '../types/gtfs';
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

  // 停留場ごとに現在いる車両をマッピング
  const getVehiclesAtStation = (stopId: string) => {
    return vehicles.filter(v => {
      if (v.stopId !== stopId) return false;
      if (filterDirection === 'up' && v.trip.directionId !== 0) return false;
      if (filterDirection === 'down' && v.trip.directionId !== 1) return false;
      return true;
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
        directionLabel: isRoute2 ? '下り (谷地頭方面)' : '下り (函館どつく前方面)'
      };
    }
  };

  const renderStationRow = (st: Station) => {
    const isCurrent = st.id === currentStation.id;
    const vAtStop = getVehiclesAtStation(st.id);

    return (
      <div
        key={st.id}
        onClick={() => onSelectStation(st)}
        className={`relative flex items-center py-2 px-2.5 rounded-xl cursor-pointer transition-colors ${
          isCurrent ? 'bg-blue-100/90 font-bold ring-1 ring-blue-300' : 'hover:bg-slate-100/80'
        }`}
      >
        {/* 駅ラインの接続線 */}
        <div className="w-5 flex items-center justify-center relative flex-shrink-0">
          <div className="w-1 h-full bg-slate-300 absolute top-0 bottom-0"></div>
          <div className={`w-3.5 h-3.5 rounded-full z-10 border-2 border-white shadow-sm transition-transform ${
            isCurrent ? 'bg-blue-600 scale-125 ring-2 ring-blue-300' : 'bg-slate-400'
          }`}></div>
        </div>

        {/* 駅名 & ナンバリング */}
        <div className="ml-2 flex-1 flex items-center justify-between min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 pr-1">
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold text-white flex-shrink-0 ${
              st.code.startsWith('Y')
                ? 'bg-red-500'
                : st.code.startsWith('D2')
                ? 'bg-emerald-600'
                : 'bg-blue-600'
            }`}>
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

          {/* 車両アイコン・進行方向バッジ表示 */}
          {vAtStop.length > 0 && (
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
                    title={`${info.directionLabel} ${v.trip.routeId}系統 ${v.vehicle.label}`}
                  >
                    {/* 進行方向の矢印マーク */}
                    <span className="flex items-center justify-center bg-black/25 rounded-full w-4 h-4 text-[9px]">
                      {info.isUp ? <ArrowUp size={11} strokeWidth={3} /> : <ArrowDown size={11} strokeWidth={3} />}
                    </span>

                    {/* 行き先名 */}
                    <span className="font-black tracking-tight">{info.destName}</span>

                    <span className="text-white/80">|</span>

                    {/* 車番 */}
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

  return (
    <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-200/80 space-y-3">
      {/* 画面ヘッダー */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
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
        <div className="flex items-center gap-1 text-[10px]">
          <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200 flex items-center gap-0.5 font-bold">
            <ArrowUp size={10} strokeWidth={3} /> 湯の川行 (上り)
          </span>
          <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full border border-slate-200 flex items-center gap-0.5 font-bold">
            <ArrowDown size={10} strokeWidth={3} /> 谷地頭/どつく行 (下り)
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
          <div className="divide-y divide-slate-100/60">
            {commonStations.map(renderStationRow)}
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
            <div className="divide-y divide-red-100/60">
              {route2Stations.map(renderStationRow)}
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
            <div className="divide-y divide-emerald-100/60">
              {route5Stations.map(renderStationRow)}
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
                  {HAKODATE_STATIONS.find(s => s.id === selectedVehicle.stopId)?.name || '走行中'}
                </span>
              </div>

              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl">
                <span className="text-slate-500">走行ステータス</span>
                <span className="font-bold text-emerald-600">
                  {selectedVehicle.currentStatus === 1 ? '停留場 停車中' : '次駅へ向けて走行中'}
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
