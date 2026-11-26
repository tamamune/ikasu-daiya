import React from 'react';
import { TramFront, Clock, AlertTriangle, CheckCircle2, Accessibility, ChevronRight, Star, Info } from 'lucide-react';
import { ApproachingTramItem, Station, BoundType, BOUND_CONFIG } from '../types/gtfs';

interface ApproachingBoardProps {
  currentStation: Station;
  bound: BoundType;
  trams: ApproachingTramItem[];
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onOpenStationPicker: () => void;
}

export const ApproachingBoard: React.FC<ApproachingBoardProps> = ({
  currentStation,
  bound,
  trams,
  isFavorite,
  onToggleFavorite,
  onOpenStationPicker
}) => {
  const boundConfig = BOUND_CONFIG[bound] || BOUND_CONFIG.yunokawa;

  // 停留所がその系統をサポートしているかチェック
  const isBranch2Station = currentStation.code.startsWith('Y'); // 宝来町〜谷地頭 (2系統のみ)
  const isBranch5Station = currentStation.code.startsWith('D2'); // 末広町〜函館どつく前 (5系統のみ)

  const isInvalidRoute =
    (bound === 'dokku' && isBranch2Station) ||
    (bound === 'yachigashira' && isBranch5Station);

  return (
    <div className="space-y-3">
      {/* 停留場ヘッダーカード */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/80 flex items-center justify-between">
        <div
          onClick={onOpenStationPicker}
          className="flex items-center gap-3 flex-1 cursor-pointer"
        >
          <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center font-black text-white shadow-md ${
            currentStation.code.startsWith('Y')
              ? 'bg-gradient-to-br from-red-500 to-rose-600'
              : currentStation.code.startsWith('D2')
              ? 'bg-gradient-to-br from-emerald-500 to-teal-600'
              : 'bg-gradient-to-br from-blue-600 to-indigo-700'
          }`}>
            <span className="text-[10px] leading-none opacity-80">STATION</span>
            <span className="text-sm tracking-tighter leading-tight">{currentStation.code}</span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black text-slate-800 tracking-tight">
                {currentStation.name}
              </span>
              <span className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">
                変更
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <span>{currentStation.nameKana}</span>
              <span>•</span>
              <span className={`font-bold ${boundConfig.textColor}`}>
                {boundConfig.name}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* お気に入り追加/解除ボタン */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            title={isFavorite ? 'お気に入りから削除' : 'この駅と行き先をお気に入りに追加'}
            className={`p-2.5 rounded-xl border transition-all flex items-center gap-1 text-xs font-bold ${
              isFavorite
                ? 'bg-amber-50 text-amber-600 border-amber-300 shadow-sm'
                : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-amber-500 hover:bg-amber-50/50'
            }`}
          >
            <Star
              size={18}
              className={isFavorite ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}
            />
          </button>

          <button
            onClick={onOpenStationPicker}
            className="p-1.5 text-slate-400 hover:text-slate-600"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* 分岐先で異なる系統を選んだ場合の警告 */}
      {isInvalidRoute && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-900">
          <Info size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">路線案内：</span>
            {isBranch2Station && bound === 'dokku' && (
              <span>「{currentStation.name}」は2系統（谷地頭方面）専用の区間です。5系統（函館どつく前行き）をご利用の場合は、十字街停留場でお乗り換えください。</span>
            )}
            {isBranch5Station && bound === 'yachigashira' && (
              <span>「{currentStation.name}」は5系統（函館どつく前方面）専用の区間です。2系統（谷地頭行き）をご利用の場合は、十字街停留場でお乗り換えください。</span>
            )}
          </div>
        </div>
      )}

      {/* 接近情報（発車標風デザイン） */}
      <div className="bg-slate-900 rounded-2xl p-4 text-white shadow-lg border border-slate-800">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-3">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
            </span>
            <span className="font-bold text-xs tracking-wider text-amber-400 uppercase">
              {boundConfig.shortName}方面 接近案内
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            {trams.length > 0 ? `${trams.length}便を捕捉` : '接近情報取得中'}
          </span>
        </div>

        {trams.length === 0 ? (
          <div className="py-8 text-center text-slate-400">
            <TramFront className="mx-auto mb-2 opacity-30 animate-pulse" size={32} />
            <p className="text-sm font-medium">
              現在、この方面へ接近中の電車はありません
            </p>
            <p className="text-xs text-slate-500 mt-1">
              通常5〜7分間隔（各系統10〜14分間隔）で運行されています
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {trams.slice(0, 3).map((tram, index) => {
              const isFirst = index === 0;
              const routeColor = tram.routeId === '2' ? 'bg-red-500' : 'bg-emerald-600';

              return (
                <div
                  key={tram.tripId}
                  className={`rounded-xl p-3 transition-all ${
                    isFirst
                      ? 'bg-slate-800/90 border-2 border-amber-400/80 shadow-md ring-2 ring-amber-400/20'
                      : 'bg-slate-800/40 border border-slate-700/60'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    {/* 左側: 系統バッジ & 行き先 */}
                    <div className="flex items-center gap-2.5">
                      <div className={`px-2 py-1 rounded-md text-white font-black text-xs shadow-sm ${routeColor}`}>
                        {tram.routeId}系統
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-base tracking-tight text-white">
                            {tram.destination} 行
                          </span>
                          {tram.vehicle.isLowFloor && (
                            <span className="flex items-center gap-0.5 bg-blue-500/20 text-blue-300 text-[10px] px-1.5 py-0.5 rounded font-medium border border-blue-400/30" title="超低床バリアフリー車両">
                              <Accessibility size={12} />
                              低床
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                          <span>{tram.vehicle.label}</span>
                          <span>({tram.vehicle.modelName})</span>
                        </div>
                      </div>
                    </div>

                    {/* 右側: 到着予測分数 */}
                    <div className="text-right">
                      {tram.isApproaching ? (
                        <div className="inline-flex items-center gap-1 bg-amber-400 text-slate-950 px-2.5 py-1 rounded-lg font-black text-xs animate-pulse-subtle shadow-sm">
                          <TramFront size={14} />
                          まもなく到着
                        </div>
                      ) : (
                        <div>
                          <div className="text-xs text-slate-400">到着予測</div>
                          <div className="text-lg font-black tracking-tight text-amber-300 flex items-baseline justify-end gap-1">
                            <span className="text-2xl">{tram.estimatedArrivalMinutes}</span>
                            <span className="text-xs font-normal text-slate-300">分後</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ステータスバー（現在位置 & 遅延情報） */}
                  <div className="mt-2.5 pt-2 border-t border-slate-700/60 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1 text-slate-300">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                      <span className="text-[11px]">{tram.currentStopName}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400">
                        {tram.estimatedArrivalFormatted} 着予定
                      </span>
                      {tram.delayMinutes > 0 ? (
                        <span className="text-[10px] bg-red-900/60 text-red-300 px-1.5 py-0.2 rounded border border-red-500/30 flex items-center gap-0.5">
                          <AlertTriangle size={10} />
                          +{tram.delayMinutes}分遅れ
                        </span>
                      ) : (
                        <span className="text-[10px] bg-emerald-900/60 text-emerald-300 px-1.5 py-0.2 rounded border border-emerald-500/30 flex items-center gap-0.5">
                          <CheckCircle2 size={10} />
                          定刻
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ICASカード・乗車案内豆知識 */}
      <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-3 flex items-start gap-2.5 text-xs text-blue-900">
        <div className="bg-blue-600 text-white p-1 rounded-md mt-0.5">
          <Clock size={14} />
        </div>
        <div className="leading-relaxed">
          <span className="font-bold">市電の乗り方：</span> 後ろのドアから乗車（全国交通系ICカードまたは整理券）、降りるときは前のドアで精算です。
        </div>
      </div>
    </div>
  );
};
