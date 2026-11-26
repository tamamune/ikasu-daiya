import React, { useState } from 'react';
import { X, Search, MapPin, Check, Star } from 'lucide-react';
import { Station, FavoriteStation, BoundType, BOUND_CONFIG } from '../types/gtfs';
import { HAKODATE_STATIONS } from '../data/hakodateStations';

interface StationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedStation: Station;
  currentBound: BoundType;
  favorites: FavoriteStation[];
  onSelectStation: (station: Station, bound?: BoundType) => void;
  onToggleFavorite: (station: Station, bound: BoundType) => void;
}

export const StationPickerModal: React.FC<StationPickerModalProps> = ({
  isOpen,
  onClose,
  selectedStation,
  currentBound,
  favorites,
  onSelectStation,
  onToggleFavorite
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'favorites'>('all');

  if (!isOpen) return null;

  const filteredStations = HAKODATE_STATIONS.filter(s => {
    const q = searchQuery.toLowerCase().trim();
    return (
      s.name.includes(q) ||
      s.nameKana.includes(q) ||
      s.nameEn.toLowerCase().includes(q) ||
      s.code.toLowerCase().includes(q)
    );
  });

  // 主要駅クイック選択
  const popularStationCodes = ['DY17', 'DY09', 'DY01', 'DY20', 'Y26', 'D23'];
  const popularStations = HAKODATE_STATIONS.filter(s => popularStationCodes.includes(s.code));

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md max-h-[85vh] rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-200">
        {/* モーダルヘッダー */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="text-blue-600" size={20} />
            <h2 className="font-bold text-slate-800 text-base">停留場・行き先を選択</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        {/* タブ切り替え（すべての駅 / お気に入り） */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold px-4">
          <button
            onClick={() => setTab('all')}
            className={`py-2 px-3 border-b-2 transition-colors ${
              tab === 'all'
                ? 'border-blue-600 text-blue-600 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            すべての停留場 ({HAKODATE_STATIONS.length})
          </button>
          <button
            onClick={() => setTab('favorites')}
            className={`py-2 px-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              tab === 'favorites'
                ? 'border-amber-500 text-amber-600 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Star size={14} className="fill-amber-400 text-amber-400" />
            <span>お気に入り ({favorites.length})</span>
          </button>
        </div>

        {/* お気に入りタブ表示 */}
        {tab === 'favorites' && (
          <div className="p-3 overflow-y-auto flex-1 divide-y divide-slate-100">
            {favorites.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs leading-relaxed">
                お気に入りはまだ登録されていません。<br />
                各駅の「★」アイコンをタップすると、駅名と行き先（湯の川／谷地頭／函館どつく前）がセットで登録されます。
              </div>
            ) : (
              favorites.map(fav => {
                const targetStation = HAKODATE_STATIONS.find(s => s.id === fav.stationId);
                const isSelected =
                  fav.stationId === selectedStation.id && fav.bound === currentBound;
                const config = BOUND_CONFIG[fav.bound] || BOUND_CONFIG.yunokawa;

                return (
                  <div
                    key={fav.id}
                    className={`py-2.5 px-3 flex items-center justify-between rounded-xl transition-colors ${
                      isSelected ? 'bg-amber-50/80 border border-amber-200' : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      onClick={() => {
                        if (targetStation) {
                          onSelectStation(targetStation, fav.bound);
                          onClose();
                        }
                      }}
                      className="flex items-center gap-3 flex-1 text-left"
                    >
                      <div className="w-9 h-7 bg-blue-600 text-white rounded flex items-center justify-center font-bold text-xs shadow-sm">
                        {fav.stationCode}
                      </div>
                      <div>
                        <div className="font-bold text-slate-800 text-sm">
                          {fav.stationName}
                        </div>
                        <div className="text-xs font-bold flex items-center gap-1 mt-0.5">
                          <span className={config.textColor}>
                            {config.name}
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      {isSelected && <Check className="text-blue-600" size={18} />}
                      <button
                        onClick={() => {
                          if (targetStation) {
                            onToggleFavorite(targetStation, fav.bound);
                          }
                        }}
                        className="p-1.5 text-amber-500 hover:bg-amber-100 rounded-lg"
                        title="お気に入りから削除"
                      >
                        <Star size={16} className="fill-amber-400" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* すべての駅タブ表示 */}
        {tab === 'all' && (
          <>
            {/* 検索入力欄 */}
            <div className="p-3 border-b border-slate-100 bg-slate-50">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                <input
                  type="text"
                  placeholder="駅名・よみ・駅番号 (例: 函館駅前, 五稜郭, DY17)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              {/* クイック選択タグ */}
              {!searchQuery && (
                <div className="mt-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                  <span className="text-[11px] text-slate-500 whitespace-nowrap">主要駅:</span>
                  {popularStations.map(ps => (
                    <button
                      key={ps.id}
                      onClick={() => {
                        onSelectStation(ps);
                        onClose();
                      }}
                      className={`text-xs px-2.5 py-1 rounded-full whitespace-nowrap font-medium transition-colors ${
                        selectedStation.id === ps.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-blue-50'
                      }`}
                    >
                      {ps.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 駅一覧リスト */}
            <div className="overflow-y-auto flex-1 divide-y divide-slate-100 p-1">
              {filteredStations.map(station => {
                const isSelected = station.id === selectedStation.id;
                const hasRoute2 = station.routes.includes('2');
                const hasRoute5 = station.routes.includes('5');

                const isFavYunokawa = favorites.some(
                  f => f.stationId === station.id && f.bound === 'yunokawa'
                );
                const isFavYachi = favorites.some(
                  f => f.stationId === station.id && f.bound === 'yachigashira'
                );
                const isFavDokku = favorites.some(
                  f => f.stationId === station.id && f.bound === 'dokku'
                );

                return (
                  <div
                    key={station.id}
                    className={`w-full px-3 py-2 flex items-center justify-between transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      onClick={() => {
                        onSelectStation(station);
                        onClose();
                      }}
                      className="flex items-center gap-2.5 flex-1 text-left py-1"
                    >
                      <div className={`w-9 h-7 rounded flex items-center justify-center font-bold text-xs shadow-sm ${
                        station.code.startsWith('Y')
                          ? 'bg-red-500 text-white'
                          : station.code.startsWith('D2')
                          ? 'bg-emerald-600 text-white'
                          : 'bg-blue-600 text-white'
                      }`}>
                        {station.code}
                      </div>
                      <div>
                        <div className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                          {station.name}
                          {station.transferInfo && (
                            <span className="text-[10px] bg-amber-100 text-amber-800 px-1 py-0.2 rounded font-normal">
                              {station.transferInfo}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {station.nameKana}
                        </div>
                      </div>
                    </button>

                    {/* 行き先別のお気に入り登録クイックボタン（湯の川 / 谷地頭 / どつく前） */}
                    <div className="flex items-center gap-1 pl-1">
                      {/* 湯の川 */}
                      <button
                        onClick={() => onToggleFavorite(station, 'yunokawa')}
                        title={`${station.name} (湯の川方面) をお気に入り登録`}
                        className={`text-[10px] px-1.5 py-1 rounded border flex items-center gap-0.5 transition-colors ${
                          isFavYunokawa
                            ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        <Star size={10} className={isFavYunokawa ? 'fill-blue-600 text-blue-600' : ''} />
                        <span>湯の川</span>
                      </button>

                      {/* 谷地頭 (2系統経由駅のみ) */}
                      {hasRoute2 ? (
                        <button
                          onClick={() => onToggleFavorite(station, 'yachigashira')}
                          title={`${station.name} (谷地頭方面) をお気に入り登録`}
                          className={`text-[10px] px-1.5 py-1 rounded border flex items-center gap-0.5 transition-colors ${
                            isFavYachi
                              ? 'bg-red-50 border-red-300 text-red-700 font-bold'
                              : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          <Star size={10} className={isFavYachi ? 'fill-red-600 text-red-600' : ''} />
                          <span>谷地頭</span>
                        </button>
                      ) : (
                        <span className="text-[9px] text-slate-300 px-1">経由無</span>
                      )}

                      {/* 函館どつく前 (5系統経由駅のみ) */}
                      {hasRoute5 ? (
                        <button
                          onClick={() => onToggleFavorite(station, 'dokku')}
                          title={`${station.name} (函館どつく前方面) をお気に入り登録`}
                          className={`text-[10px] px-1.5 py-1 rounded border flex items-center gap-0.5 transition-colors ${
                            isFavDokku
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-700 font-bold'
                              : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          <Star size={10} className={isFavDokku ? 'fill-emerald-600 text-emerald-600' : ''} />
                          <span>どつく</span>
                        </button>
                      ) : (
                        <span className="text-[9px] text-slate-300 px-1">経由無</span>
                      )}

                      {isSelected && (
                        <Check className="text-blue-600 ml-0.5" size={16} />
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredStations.length === 0 && (
                <div className="text-center py-10 text-slate-400 text-sm">
                  該当する停留場が見つかりません
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
