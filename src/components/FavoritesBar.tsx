import React from 'react';
import { Star, ChevronRight } from 'lucide-react';
import { FavoriteStation, Station, BoundType, BOUND_CONFIG } from '../types/gtfs';
import { HAKODATE_STATIONS } from '../data/hakodateStations';

interface FavoritesBarProps {
  favorites: FavoriteStation[];
  currentStation: Station;
  currentBound: BoundType;
  onSelectFavorite: (station: Station, bound: BoundType) => void;
  onOpenStationPicker: () => void;
}

export const FavoritesBar: React.FC<FavoritesBarProps> = ({
  favorites,
  currentStation,
  currentBound,
  onSelectFavorite,
  onOpenStationPicker
}) => {
  if (favorites.length === 0) {
    return (
      <div
        onClick={onOpenStationPicker}
        className="bg-amber-50/80 border border-amber-200/80 rounded-xl px-3 py-2 flex items-center justify-between cursor-pointer text-xs text-amber-900"
      >
        <div className="flex items-center gap-1.5 font-medium">
          <Star size={14} className="text-amber-500 fill-amber-500" />
          <span>よく使う「駅名＋行き先（谷地頭／どつく／湯の川）」をお気に入りに登録できます</span>
        </div>
        <ChevronRight size={14} className="text-amber-600" />
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
          <Star size={12} className="text-amber-500 fill-amber-500" />
          <span>お気に入り（駅・行き先）</span>
        </span>
        <button
          onClick={onOpenStationPicker}
          className="text-[10px] text-blue-600 font-medium hover:underline"
        >
          全停留場から選ぶ
        </button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        {favorites.map(fav => {
          const isActive =
            fav.stationId === currentStation.id && fav.bound === currentBound;
          const targetStation = HAKODATE_STATIONS.find(s => s.id === fav.stationId);
          const config = BOUND_CONFIG[fav.bound] || BOUND_CONFIG.yunokawa;

          return (
            <button
              key={fav.id}
              onClick={() => {
                if (targetStation) {
                  onSelectFavorite(targetStation, fav.bound);
                }
              }}
              className={`flex-shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm border ${
                isActive
                  ? `${config.bgColor} text-white border-transparent shadow-md ring-2 ring-amber-400/50`
                  : 'bg-white text-slate-700 border-slate-200/80 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <span className={`text-[10px] px-1 py-0.2 rounded font-mono ${
                isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {fav.stationCode}
              </span>
              <span>{fav.stationName}</span>
              <span className={`text-[10px] font-normal ${
                isActive ? 'text-white/90' : 'text-slate-400'
              }`}>
                ({config.shortName})
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
