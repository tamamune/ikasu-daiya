# 函館市電 リアルタイム運行情報・時刻表 (GTFS-RT モック & Web/Android)

函館市企業局交通部（函館市電）のリアルタイム運行情報を可視化するWebアプリケーション＆Androidハイブリッドアプリです。  
GTFS-Realtime（GTFS-RT）の標準仕様に準拠したモックシミュレーターを内蔵しており、電車の走行や到着予測・遅延状況をリアルタイムに体験できます。

---

## 主な機能

1. **リアルタイム接近情報・発車標**
   - 選択した停留場における「次発」「次々発」の到着予測（「まもなく到着」「あと3分」など）
   - 系統バッジ（2系統：赤、5系統：緑）と行き先（湯の川 / 谷地頭 / 函館どつく前）
   - 超低床バリアフリー車両（9600形「らっくる号」等）の識別アイコン
   - 遅延表示（定刻 / +○分遅れ）

2. **全26停留場対応 & クイック切り替え**
   - 共通区間（DY01 湯の川 〜 DY20 十字街）
   - 2系統分岐区間（Y24 宝来町 〜 Y26 谷地頭）
   - 5系統分岐区間（D21 末広町 〜 D23 函館どつく前）
   - 駅ナンバリング、読み仮名、主要駅クイック選択

3. **路線運行マップ（ビジュアライザー）**
   - 路線図上で走行中の車両がリアルタイムに動くアニメーション
   - 駅タップによる即時切り替え

4. **GTFS-RT モック & 本番ODPT API設定**
   - Google Transit GTFS-Realtime（VehiclePositions / TripUpdates）形式の生JSONを常時確認・クリップボードコピー可能
   - シミュレーターの自動更新（一時停止・手動ステップ進行）
   - 公共交通オープンデータセンター（ODPT）のAPIキー設定欄を完備

5. **モバイル最適化 & Android APK対応（Capacitor）**
   - スマートフォンのタッチ操作、セーフエリア（ノッチ・ボトムバー）に完全対応

---

## 起動方法 (Web)

```bash
# 開発サーバー起動
npm run dev

# ブラウザで http://localhost:3000 または表示されたURLを開きます
```

---

## Android APK の作成手順 (Capacitor)

本プロジェクトは Capacitor を使って直接 Android Studio プロジェクト化し、APKを出力できるよう設計されています。

### 1. Webアセットのビルド
```bash
npm run build
```

### 2. Capacitor のインストール（未導入の場合）
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android --save
```

### 3. Android プラットフォームの追加
```bash
npx cap add android
```

### 4. アセットの同期
```bash
npx cap sync
```

### 5. Android Studio で開いて APK ビルド
```bash
npx cap open android
```
Android Studio が起動したら、メニューの `Build` → `Build Bundle(s) / APK(s)` → `Build APK(s)` を選択すると、デバッグ用 APK が出力されます。
