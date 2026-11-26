import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { DirectionToggle } from './components/DirectionToggle';
import { FavoritesBar } from './components/FavoritesBar';
import { ApproachingBoard } from './components/ApproachingBoard';
import { RouteMapVisualizer } from './components/RouteMapVisualizer';
import { StationPickerModal } from './components/StationPickerModal';
import { GtfsSettingsModal } from './components/GtfsSettingsModal';
import { HAKODATE_STATIONS } from './data/hakodateStations';
import { Station, ApproachingTramItem, GtfsRtFeedMessage, GtfsRtVehiclePosition, BoundType, BOUND_CONFIG } from './types/gtfs';
import { gtfsRealtimeService } from './services/gtfsRealtimeService';
import { useFavorites } from './hooks/useFavorites';
import { Clock, Map, Sliders, Calendar } from 'lucide-react';

export const App: React.FC = () => {
  // お気に入りフック
  const { favorites, isFavorite, toggleFavorite } = useFavorites();

  // 初期選択停留場: 函館駅前 (DY17)
  const [selectedStation, setSelectedStation] = useState<Station>(
    HAKODATE_STATIONS.find(s => s.code === 'DY17') || HAKODATE_STATIONS[16]
  );
  // 行き先方面: 'yunokawa' (湯の川) | 'yachigashira' (谷地頭) | 'dokku' (函館どつく前)
  const [bound, setBound] = useState<BoundType>('yunokawa');

  // 接近情報リスト
  const [approachingTrams, setApproachingTrams] = useState<ApproachingTramItem[]>([]);
  // 全車両位置
  const [vehicles, setVehicles] = useState<GtfsRtVehiclePosition[]>([]);
  // 現在のGTFSフィード
  const [feed, setFeed] = useState<GtfsRtFeedMessage>(gtfsRealtimeService.generateGtfsRtFeed());

  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isSimulating, setIsSimulating] = useState<boolean>(true);

  // モーダル表示状態
  const [isStationPickerOpen, setIsStationPickerOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // アクティブタブ ('board' | 'map' | 'schedule')
  const [activeTab, setActiveTab] = useState<'board' | 'map' | 'schedule'>('board');

  // データ更新関数
  const refreshData = () => {
    const nextFeed = gtfsRealtimeService.generateGtfsRtFeed();
    setFeed(nextFeed);
    setApproachingTrams(gtfsRealtimeService.getApproachingTrams(selectedStation.id, bound));
    setVehicles(gtfsRealtimeService.getAllVehicles());
    setLastUpdated(new Date());
  };

  // お気に入りから選択時（駅＋行き先を同時反映）
  const handleSelectFavorite = (station: Station, selectedBound: BoundType) => {
    setSelectedStation(station);
    setBound(selectedBound);
  };

  // 初期化とリアルタイム購読
  useEffect(() => {
    gtfsRealtimeService.startSimulation(3000);
    refreshData();

    const unsubscribe = gtfsRealtimeService.subscribe((newFeed) => {
      setFeed(newFeed);
      setApproachingTrams(gtfsRealtimeService.getApproachingTrams(selectedStation.id, bound));
      setVehicles(gtfsRealtimeService.getAllVehicles());
      setLastUpdated(new Date());
    });

    return () => {
      unsubscribe();
      gtfsRealtimeService.stopSimulation();
    };
  }, [selectedStation.id, bound]);

  // シミュレーションの一時停止/再開
  const handleToggleSimulation = () => {
    if (isSimulating) {
      gtfsRealtimeService.stopSimulation();
      setIsSimulating(false);
    } else {
      gtfsRealtimeService.startSimulation(3000);
      setIsSimulating(true);
    }
  };

  const boundConfig = BOUND_CONFIG[bound] || BOUND_CONFIG.yunokawa;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between max-w-md mx-auto shadow-2xl overflow-hidden pb-20">
      {/* アプリヘッダー */}
      <Header
        lastUpdated={lastUpdated}
        isSimulating={isSimulating}
        onRefresh={refreshData}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* メインコンテンツ */}
      <main className="flex-1 p-3 space-y-2.5 overflow-y-auto">
        {/* 3方面切り替えバー（湯の川 / 谷地頭 / 函館どつく前） */}
        <DirectionToggle
          bound={bound}
          onChangeBound={setBound}
          station={selectedStation}
        />

        {/* お気に入り（駅名×行き先）バー */}
        <FavoritesBar
          favorites={favorites}
          currentStation={selectedStation}
          currentBound={bound}
          onSelectFavorite={handleSelectFavorite}
          onOpenStationPicker={() => setIsStationPickerOpen(true)}
        />

        {/* タブに応じたコンテンツ表示 */}
        {activeTab === 'board' && (
          <ApproachingBoard
            currentStation={selectedStation}
            bound={bound}
            trams={approachingTrams}
            isFavorite={isFavorite(selectedStation.id, bound)}
            onToggleFavorite={() => toggleFavorite(selectedStation, bound)}
            onOpenStationPicker={() => setIsStationPickerOpen(true)}
          />
        )}

        {activeTab === 'map' && (
          <RouteMapVisualizer
            currentStation={selectedStation}
            onSelectStation={(st) => {
              setSelectedStation(st);
              setActiveTab('board');
            }}
            vehicles={vehicles}
          />
        )}

        {activeTab === 'schedule' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/80">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Calendar size={16} className="text-blue-600" />
                <span>{selectedStation.name} 予定時刻表</span>
              </h3>
              <span className={`text-xs font-bold ${boundConfig.textColor}`}>
                {boundConfig.name}
              </span>
            </div>

            <div className="text-xs text-slate-500 mb-3 bg-slate-50 p-2.5 rounded-lg">
              {bound === 'yunokawa'
                ? '湯の川方面へは2系統・5系統あわせて約6〜7分間隔の高頻度運行です。'
                : bound === 'yachigashira'
                ? '谷地頭方面（2系統）は約12〜14分間隔で運行されています。'
                : '函館どつく前方面（5系統）は約12〜14分間隔で運行されています。'}
            </div>

            {/* サンプル時刻表グリッド */}
            <div className="divide-y divide-slate-100 text-xs">
              {[8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map(hour => {
                const minutesList =
                  bound === 'yunokawa'
                    ? ['02', '09', '16', '23', '30', '37', '44', '51', '58']
                    : bound === 'yachigashira'
                    ? ['02', '16', '30', '44', '58']
                    : ['09', '23', '37', '51'];

                return (
                  <div key={hour} className="py-2 flex items-start">
                    <div className="w-10 font-bold text-blue-900 text-sm font-mono">{hour}時</div>
                    <div className="flex-1 flex flex-wrap gap-2 text-slate-700">
                      {minutesList.map((min) => (
                        <span
                          key={min}
                          className={`px-1.5 py-0.5 rounded font-mono font-medium ${
                            bound === 'yunokawa'
                              ? 'bg-blue-50 text-blue-700'
                              : bound === 'yachigashira'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {min}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* モバイルボトムナビゲーション */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/95 backdrop-blur border-t border-slate-200 flex items-center justify-around py-2 z-40 pb-env(safe-area-inset-bottom)">
        <button
          onClick={() => setActiveTab('board')}
          className={`flex flex-col items-center gap-0.5 text-xs font-bold transition-colors ${
            activeTab === 'board' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Clock size={20} />
          <span>接近・発車標</span>
        </button>

        <button
          onClick={() => setActiveTab('map')}
          className={`flex flex-col items-center gap-0.5 text-xs font-bold transition-colors ${
            activeTab === 'map' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Map size={20} />
          <span>路線運行マップ</span>
        </button>

        <button
          onClick={() => setActiveTab('schedule')}
          className={`flex flex-col items-center gap-0.5 text-xs font-bold transition-colors ${
            activeTab === 'schedule' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Calendar size={20} />
          <span>時刻表</span>
        </button>

        <button
          onClick={() => setIsSettingsOpen(true)}
          className="flex flex-col items-center gap-0.5 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors"
        >
          <Sliders size={20} />
          <span>GTFS-RT</span>
        </button>
      </nav>

      {/* 停留場選択モーダル */}
      <StationPickerModal
        isOpen={isStationPickerOpen}
        onClose={() => setIsStationPickerOpen(false)}
        selectedStation={selectedStation}
        currentBound={bound}
        favorites={favorites}
        onSelectStation={(st, b) => {
          setSelectedStation(st);
          if (b) {
            setBound(b);
          }
          refreshData();
        }}
        onToggleFavorite={toggleFavorite}
      />

      {/* GTFS設定 & 生データモーダル */}
      <GtfsSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        feed={feed}
        isSimulating={isSimulating}
        onToggleSimulation={handleToggleSimulation}
        onRefreshData={refreshData}
      />
    </div>
  );
};

export default App;
