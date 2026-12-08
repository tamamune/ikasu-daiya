import React from 'react';
import { RefreshCw, Settings } from 'lucide-react';

interface HeaderProps {
  lastUpdated: Date;
  isLiveConnected: boolean;
  onRefresh: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  lastUpdated,
  isLiveConnected,
  onRefresh,
  onOpenSettings
}) => {
  const timeStr = lastUpdated.toLocaleTimeString('ja-JP', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-r from-blue-900 to-indigo-900 text-white shadow-md pt-[env(safe-area-inset-top)]">
      <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="bg-amber-400 text-blue-950 font-black text-xs px-2 py-0.5 rounded shadow-sm">
            市電
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight flex items-center gap-1.5">
              函館市電 リアルタイム
            </h1>
            <div className="flex items-center gap-1.5 text-xs text-blue-200">
              <span className="flex items-center gap-1">
                <span className="relative flex h-2 w-2">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isLiveConnected ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${isLiveConnected ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                </span>
                <span className="text-[10px] text-emerald-300 font-medium">GTFS-RT LIVE</span>
              </span>
              <span>•</span>
              <span className="text-[11px] text-blue-200">{timeStr} 更新</span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-1">
          <button
            onClick={onRefresh}
            title="最新情報に更新"
            className="p-2 rounded-full hover:bg-white/10 active:bg-white/20 transition-colors text-blue-100"
          >
            <RefreshCw size={18} className="hover:rotate-180 transition-transform duration-500" />
          </button>
          <button
            onClick={onOpenSettings}
            title="GTFS-RT設定"
            className="p-2 rounded-full hover:bg-white/10 active:bg-white/20 transition-colors text-blue-100 relative"
          >
            <Settings size={18} />
          </button>
        </div>
      </div>
    </header>
  );
};
