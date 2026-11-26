import React from 'react';
import { BoundType, Station } from '../types/gtfs';

interface DirectionToggleProps {
  bound: BoundType;
  onChangeBound: (bound: BoundType) => void;
  station: Station;
}

export const DirectionToggle: React.FC<DirectionToggleProps> = ({
  bound,
  onChangeBound,
  station
}) => {
  // 当駅がその系統に対応しているか判定
  const hasRoute2 = station.routes.includes('2');
  const hasRoute5 = station.routes.includes('5');

  return (
    <div className="bg-slate-200/90 p-1 rounded-2xl flex gap-1 shadow-inner">
      {/* 1. 湯の川 方面 */}
      <button
        onClick={() => onChangeBound('yunokawa')}
        className={`flex-1 py-2 px-1.5 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center ${
          bound === 'yunokawa'
            ? 'bg-blue-600 text-white shadow-md'
            : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
        }`}
      >
        <div className="flex items-center gap-1">
          <span className="inline-block w-2 h-2 rounded-full bg-amber-400"></span>
          <span>湯の川 方面</span>
        </div>
        <span className={`text-[10px] mt-0.5 leading-tight ${bound === 'yunokawa' ? 'text-blue-100' : 'text-slate-400'}`}>
          五稜郭・競馬場
        </span>
      </button>

      {/* 2. 谷地頭 方面 (2系統) */}
      <button
        onClick={() => onChangeBound('yachigashira')}
        className={`flex-1 py-2 px-1.5 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center relative ${
          bound === 'yachigashira'
            ? 'bg-red-500 text-white shadow-md'
            : hasRoute2
            ? 'text-slate-700 hover:text-slate-900 hover:bg-white/50'
            : 'text-slate-400 opacity-60 hover:bg-white/30'
        }`}
      >
        <div className="flex items-center gap-1">
          <span className="inline-block w-2 h-2 rounded-full bg-white"></span>
          <span>谷地頭 方面</span>
        </div>
        <span className={`text-[10px] mt-0.5 leading-tight ${bound === 'yachigashira' ? 'text-red-100' : 'text-slate-400'}`}>
          2系統 {hasRoute2 ? '(宝来・青柳)' : '(当駅経由無)'}
        </span>
      </button>

      {/* 3. 函館どつく前 方面 (5系統) */}
      <button
        onClick={() => onChangeBound('dokku')}
        className={`flex-1 py-2 px-1.5 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center relative ${
          bound === 'dokku'
            ? 'bg-emerald-600 text-white shadow-md'
            : hasRoute5
            ? 'text-slate-700 hover:text-slate-900 hover:bg-white/50'
            : 'text-slate-400 opacity-60 hover:bg-white/30'
        }`}
      >
        <div className="flex items-center gap-1">
          <span className="inline-block w-2 h-2 rounded-full bg-amber-300"></span>
          <span>函館どつく前</span>
        </div>
        <span className={`text-[10px] mt-0.5 leading-tight ${bound === 'dokku' ? 'text-emerald-100' : 'text-slate-400'}`}>
          5系統 {hasRoute5 ? '(末広・大町)' : '(当駅経由無)'}
        </span>
      </button>
    </div>
  );
};
