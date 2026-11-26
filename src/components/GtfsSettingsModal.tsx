import React, { useState } from 'react';
import { X, Code, Key, Sliders, Copy, Check, Play, Pause, Smartphone, Radio, AlertCircle } from 'lucide-react';
import { gtfsRealtimeService } from '../services/gtfsRealtimeService';
import { GtfsRtFeedMessage } from '../types/gtfs';

interface GtfsSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  feed: GtfsRtFeedMessage;
  isSimulating: boolean;
  onToggleSimulation: () => void;
  onRefreshData: () => void;
}

export const GtfsSettingsModal: React.FC<GtfsSettingsModalProps> = ({
  isOpen,
  onClose,
  feed,
  isSimulating,
  onToggleSimulation,
  onRefreshData
}) => {
  const [activeTab, setActiveTab] = useState<'settings' | 'json' | 'apk'>('settings');
  const [apiKey, setApiKey] = useState(gtfsRealtimeService.apiConfig.odptApiKey);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; isError: boolean } | null>(null);

  if (!isOpen) return null;

  const jsonString = JSON.stringify(feed, null, 2);

  const handleCopyJson = () => {
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 本物のODPTデータを取得
  const handleFetchRealOdpt = async () => {
    if (!apiKey.trim()) {
      setStatusMessage({ text: 'ODPTのAPIキー（アクセストークン）を入力してください', isError: true });
      return;
    }

    setLoading(true);
    setStatusMessage(null);
    gtfsRealtimeService.apiConfig.odptApiKey = apiKey.trim();

    const res = await gtfsRealtimeService.fetchOdptRealtimeFeed(apiKey.trim());
    setLoading(false);

    if (res.success) {
      setStatusMessage({ text: res.message, isError: false });
      onRefreshData();
    } else {
      setStatusMessage({ text: res.message, isError: true });
    }
  };

  // モックモードに戻す
  const handleSwitchToMock = () => {
    gtfsRealtimeService.apiConfig.useMock = true;
    gtfsRealtimeService.apiConfig.isLiveConnected = false;
    setStatusMessage({ text: 'モックシミュレーションモードに切り替えました', isError: false });
    onRefreshData();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3">
      <div className="bg-white w-full max-w-lg max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in duration-200">
        {/* モーダルヘッダー */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-2">
            <Sliders size={18} className="text-amber-400" />
            <h2 className="font-bold text-sm tracking-wide">GTFS-RT & データソース設定</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        {/* タブナビゲーション */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold">
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-2.5 px-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'settings'
                ? 'border-blue-600 text-blue-600 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Radio size={14} />
            <span>本番ODPT & モック設定</span>
          </button>
          <button
            onClick={() => setActiveTab('json')}
            className={`flex-1 py-2.5 px-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'json'
                ? 'border-blue-600 text-blue-600 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Code size={14} />
            <span>GTFS-RT 生データ</span>
          </button>
          <button
            onClick={() => setActiveTab('apk')}
            className={`flex-1 py-2.5 px-3 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeTab === 'apk'
                ? 'border-blue-600 text-blue-600 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Smartphone size={14} />
            <span>Android APK化</span>
          </button>
        </div>

        {/* タブコンテンツ */}
        <div className="p-4 overflow-y-auto flex-1 text-slate-700 text-xs">
          {activeTab === 'settings' && (
            <div className="space-y-4">
              {/* 現在のデータソース状態バッジ */}
              <div className="p-3 rounded-xl border flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${gtfsRealtimeService.apiConfig.isLiveConnected ? 'bg-emerald-500 animate-pulse' : 'bg-blue-500'}`}></span>
                  <div>
                    <div className="font-bold text-slate-900 text-xs">
                      現在のデータソース: {gtfsRealtimeService.apiConfig.isLiveConnected ? 'ODPT 本番リアルタイム取得中' : '内蔵モックシミュレーター'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {gtfsRealtimeService.apiConfig.isLiveConnected ? '実際の函館市電GTFS-RTフィードを表示中' : '函館市電の時刻表・路線に基づき疑似運行中'}
                    </div>
                  </div>
                </div>

                {gtfsRealtimeService.apiConfig.isLiveConnected && (
                  <button
                    onClick={handleSwitchToMock}
                    className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs font-bold"
                  >
                    モックに戻す
                  </button>
                )}
              </div>

              {/* 本番ODPT API設定 */}
              <div className="p-3 bg-blue-50/80 rounded-xl border border-blue-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-blue-900 text-sm flex items-center gap-1.5">
                    <Key size={16} className="text-blue-600" />
                    <span>本物の函館市電データを取り込む (ODPT)</span>
                  </div>
                  <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.5 rounded">
                    Protobuf対応
                  </span>
                </div>

                <p className="text-blue-900/80 text-[11px] leading-relaxed">
                  公共交通オープンデータセンター（ODPT）のアカウント（無料）をお持ちの場合、APIキー（acl:consumerKey）を入力してボタンを押すと、実際の函館市電GTFS-RT（VehiclePositions / TripUpdates）バイナリを直接デコードして取り込めます。
                </p>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    ODPT アクセストークン (acl:consumerKey)
                  </label>
                  <input
                    type="password"
                    placeholder="ODPTのAPIキーを貼り付け"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full bg-white px-3 py-2 text-xs rounded-lg border border-slate-300 font-mono focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={handleFetchRealOdpt}
                    disabled={loading}
                    className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                  >
                    {loading ? (
                      <span>取得中...</span>
                    ) : (
                      <>
                        <Radio size={14} />
                        <span>本番ODPTデータを取り込む</span>
                      </>
                    )}
                  </button>
                </div>

                {statusMessage && (
                  <div className={`p-2.5 rounded-lg text-xs flex items-center gap-1.5 ${
                    statusMessage.isError ? 'bg-red-50 text-red-800 border border-red-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}>
                    {statusMessage.isError ? <AlertCircle size={14} /> : <Check size={14} />}
                    <span>{statusMessage.text}</span>
                  </div>
                )}

                <div className="text-[10px] text-slate-500 pt-1">
                  ※ APIキーは <a href="https://developer.odpt.org/" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline font-medium">ODPT開発者サイト</a> から無料登録して発行できます。
                </div>
              </div>

              {/* モック運行制御 */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-900 text-sm mb-1">
                  モック運行シミュレーター制御
                </div>
                <p className="text-slate-500 mb-3 text-[11px]">
                  架空のリアルタイムGTFSフィードを数秒ごとに自動計算し、電車の移動や接近をモック再現します。
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={onToggleSimulation}
                    className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 text-xs text-white ${
                      isSimulating ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    {isSimulating ? (
                      <>
                        <Pause size={14} />
                        <span>一時停止</span>
                      </>
                    ) : (
                      <>
                        <Play size={14} />
                        <span>シミュレーション再開</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      gtfsRealtimeService.stepSimulation();
                      onRefreshData();
                    }}
                    className="px-3 py-1.5 rounded-lg font-bold bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs"
                  >
                    1ステップ進める
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'json' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  Google Transit GTFS-Realtime v2.0 準拠形式
                </span>
                <button
                  onClick={handleCopyJson}
                  className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-medium"
                >
                  {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                  <span>{copied ? 'コピー完了' : 'JSONコピー'}</span>
                </button>
              </div>
              <div className="bg-slate-900 text-emerald-400 p-3 rounded-xl font-mono text-[11px] overflow-x-auto max-h-[50vh] leading-relaxed">
                <pre>{jsonString}</pre>
              </div>
            </div>
          )}

          {activeTab === 'apk' && (
            <div className="space-y-3">
              <div className="font-bold text-slate-900 text-sm">
                Android APK化の手順（Capacitor構成）
              </div>
              <p className="text-slate-600 leading-relaxed text-[11px]">
                このWebアプリはレスポンシブおよびモバイルファースト（タッチ操作・Safe Area対応）で構築されているため、Capacitorを利用してそのままAndroid StudioのプロジェクトおよびAPKファイル（.apk）に変換可能です。
              </p>

              <div className="bg-slate-900 text-slate-100 p-3 rounded-xl font-mono text-[11px] space-y-1.5">
                <div className="text-slate-400"># 1. ビルドを実行してdistディレクトリを生成</div>
                <div className="text-amber-300">npm.cmd run build</div>
                <div className="text-slate-400 mt-2"># 2. Capacitor Androidプラットフォームを追加</div>
                <div className="text-amber-300">npx.cmd cap add android</div>
                <div className="text-slate-400 mt-2"># 3. WebアセットをAndroidプロジェクトへ同期</div>
                <div className="text-amber-300">npx.cmd cap sync</div>
                <div className="text-slate-400 mt-2"># 4. Android Studioで開いてビルド・APK出力</div>
                <div className="text-amber-300">npx.cmd cap open android</div>
              </div>

              <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                <strong>ヒント:</strong> capacitor.config.json の設定ファイルもあらかじめ用意しているため、Android SDKまたはAndroid Studioがインストールされている環境であれば、ワンクリックでAPKを生成できます。
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

