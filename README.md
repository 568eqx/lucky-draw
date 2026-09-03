# 🎰 線上抽獎系統 (Lucky Draw System)

本專案為一套專為尾牙、年會、活動場合設計的 **多主題線上抽獎系統**。前端採用 **Vue 3 + Vite + Tailwind CSS** 打造高質感動態視覺效果，並部署於 **GitHub Pages**；後端與資料庫則整合 **Google Sheets + Google Apps Script (GAS)**，提供零託管成本、高效持久化與高資安防護的抽獎解決方案。

---

## 🌟 系統核心特色與多主題風格

### 1. 🎨 雙主題視覺與 4 種背景配色自由切換 (`Theme` & `BgPreset` 設定)
- **🔮 扭蛋機主題 (`gachapon`)**：
  - 精美 SVG/CSS 玻璃罩、彩色膠囊扭蛋球滾動跳動、扭轉手把動畫。
  - 開蛋揭曉效果：扭蛋掉落滑出、對半裂開爆發金光與彩帶煙火 (`canvas-confetti`)，展示中獎人姓名與獎項。
- **🌐 3D 旋轉球體大螢幕主題 (`3d_sphere`)**（⭐ 熱門尾牙大螢幕風格）：
  - 採用 3D 幾何投影演算法 (Fibonacci Sphere)，將所有參賽者姓名與頭像組成 3D 立體滾動球體。
  - 高速 3D 旋轉 ➔ 減速定格特寫 ➔ 中獎者名牌從 3D 球體中央**飛出放大展示**。
  - **自動排除已中獎者**：中獎後該人員自動從 3D 球體中滑出扣除，剩餘名單自動重新均勻分布。

#### 🌈 4 種一鍵切換全域背景配色 (`BgPreset`)
- `red_gold` (🧧 **喜慶紅金**)：紅金熱鬧漸層，尾牙年會首選氛圍。
- `cyber_neon` (🌌 **科技霓虹**)：深藍/深紫璀璨霓虹，極具前衛科技感。
- `warm_amber` (✨ **溫暖金黃**)：柔和高質感的琥珀金黃漸層。
- `classic_light` (☀️ **簡約明亮**)：清新明亮的白橘經典風格。

2. **⚙️ 雙向自動寫回 Google Sheets (`updateConfig`)**
   - 在前端網頁點擊右上角 **「⚙️ 設定」** 修改主題 (`Theme`) 或背景配色 (`BgPreset`) 時，系統會**自動發送 POST 請求寫回 Google Sheets 的 `Config` 表單**，實現 100% 雙向即時同步！

3. **🔒 極高資安防禦 (F12 防爆破解)**
   - **抽獎演算法與黑白名單 100% 收於 Google Apps Script 伺服器端執行**。
   - 前端 JavaScript 完全不包含敏感白名單/黑名單邏輯，瀏覽器開發者工具 (F12) 無法查看或竄改規則。

4. **🎭 遮蔽 / 揭曉真實獎項功能**
   - 支援「未揭曉前顯示遮蔽名稱（例如：`第6獎 OOOOO`）」，點擊卡片解鎖或開始抽獎時才卡片翻牌揭曉真實名稱（例如：`第6獎 - 現金 8,800 元`）。

5. **🎯 獎項獨立黑白名單（依姓名）**
   - 每個獎項可獨立指定 **白名單 (Whitelist)**（特定姓名優先抽中）與 **黑名單 (Blacklist)**（特定姓名絕對排除）。

6. **🔄 重複中獎靈活開關**
   - 跨獎項重複中獎控制：可設定獲得過其他獎項者是否參與當前獎項。
   - 同獎項重複中獎控制：可設定同一個獎項多個名額時，同一人是否允許重複中獎。

7. **🏆 中獎名冊與一鍵 CSV 匯出**
   - 自動即時將中獎紀錄寫入 Google Sheets 的 `Winners` 分頁，前端提供分組清單榜單與 CSV 下載。

---

## 🛠️ 技術架構

- **前端框架**：Vue 3 (Composition API `<script setup>`) + TypeScript
- **建置工具**：Vite 8
- **UI & 樣式**：Tailwind CSS v4
- **特效庫**：Canvas Confetti (彩帶煙火)
- **後端 API & 資料庫**：Google Apps Script (GAS) + Google Sheets (Google 試算表)
- **託管平台**：GitHub Pages (免費靜態頁面託管)

---

## 📋 Google 試算表與 GAS 腳本部署步驟 (Step-by-Step Guide)

您不需要寫任何程式碼，只需跟著以下 5 個步驟即可完成後端與資料庫建立：

### 步驟 1：建立 Google 試算表 (Google Sheets)
1. 前往 [Google Sheets](https://sheets.google.com) 建立一份新的「空白試算表」。
2. 將試算表命名為：`線上抽獎資料庫`（或任意您喜歡的名稱）。

### 步驟 2：開啟 Google Apps Script (GAS) 編輯器
1. 在試算表上方功能表點擊 **「擴充功能 (Extensions)」** ➔ **「Apps Script」**。
2. 將編輯器中預設的程式碼清除。
3. 開啟本 GitHub 專案中的 [`gas/Code.gs`](gas/Code.gs) 檔案，**複製全部內容**，並**貼上**至 Apps Script 編輯器中。
4. 點擊上方儲存圖示 💾（或按 `Ctrl + S`）。

### 步驟 3：一鍵初始化資料表結構 (Run setupSheets)
1. 在 Apps Script 編輯器頂部函式下拉選單中，選擇 **`setupSheets`**。
2. 點擊 **「執行 (Run)」**。
3. 執行完成後，回到您的 Google 試算表，您會發現系統已自動建立好 `Config`、`Participants`、`Prizes` 與 `Winners` 4 個分頁與範本資料！

### 步驟 4：發佈部署為 Web 應用程式 (Deploy Web App)
1. 在 Apps Script 編輯器右上角點擊 **「部署 (Deploy)」** ➔ **「新增部署 (New deployment)」**。
2. 齒輪圖示 ⚙️ 選擇 **「Web 應用程式 (Web app)」**。
3. 設定參數：
   - **說明 (Description)**：`Lucky Draw API`
   - **執行身份 (Execute as)**：`我 (Me / 您的 Google 帳號)`
   - **誰有存取權限 (Who has access)**：`任何人 (Anyone)` ⚠️ *注意：請務必選擇「任何人」，否則前端無法呼叫！*
4. 點擊 **「部署 (Deploy)」**。
5. 第一次部署時 Google 會彈出授權驗證視窗，請參考下方 [🔒 Google 安全授權操作說明](#-google-未經認證警告與安全授權說明)。
6. 部署成功後，**複製「Web 應用程式網址 (Web App URL)」**（網址格式如：`https://script.google.com/macros/s/AKfycb.../exec`）。

### 步驟 5：於前端填入 API 網址
1. 開啟線上抽獎系統網頁。
2. 點擊右上角 **「⚙️ 設定」** 圖示開啟管理後台。
3. 將剛剛複製的 **Web App URL** 貼入「Google Apps Script Web App 網址」欄位。
4. 取消勾選「使用本機測試 (Mock Mode)」。
5. 點擊 **「儲存並寫回 Google Sheets」** 即可完成連線與設定寫回！

---

## 🔒 Google 未經認證警告與安全授權說明

首次執行 Apps Script 或進行部署時，Google 會出現 **"Google hasn't verified this app (Google 尚未驗證這個應用程式)"** 的警告視窗。

**這是完全正常的！** 因為這是您自己在自己的 Google 帳號下建立的私有腳本，未向 Google 支付商業級驗證審核，因此 Google 會給予安全提示。

### 點擊授權 3 步驟（安全無虞）：
1. 視窗出現時，點擊左下角的 **「Advanced (進階)」**。
2. 展開說明後，點擊最下方的 **「Go to 線上抽獎邏輯 (unsafe) / 前往線上抽獎邏輯 (不安全)」**。
3. 進入權限審核頁面，點擊右下角的 **「Continue (繼續)」** 或 **「Allow (允許)」** 即可完成授權！

---

## 📊 Google Sheets 資料表結構與設定說明

### 1. `Config`（系統全局設定）
| 欄位 (Key) | 說明 / 設定範例 |
| :--- | :--- |
| `EventName` | 活動名稱 (如: `2026 創辦年會抽獎大會`) |
| `Theme` | 主題風格 (`gachapon`: 扭蛋機, `3d_sphere`: 3D 旋轉球體) |
| `BgPreset` | 背景配色 (`red_gold`: 喜慶紅金, `cyber_neon`: 科技霓虹, `warm_amber`: 溫暖金黃, `classic_light`: 簡約明亮) |
| `AdminPassword` | 後台管理密碼 Token (預設 `admin888`) |
| `GlobalRepeat` | 全局是否允許跨獎項重複中獎 (`TRUE` / `FALSE`) |

### 2. `Participants`（抽獎參與者名單）
| 姓名 (Name) | 部門 (Department) | 權重 (Weight) | 是否參與 (IsActive) | 頭像網址 (AvatarURL) |
| :--- | :--- | :--- | :--- | :--- |
| 張小明 | 研發部 | 1 | TRUE | https://example.com/avatar1.png |
| 李美麗 | 行銷部 | 1 | TRUE | (可留空，系統自動生字首頭像) |
| 王大明 | 管理部 | 1 | FALSE | |

* 姓名 (Name) 為主要辨識與黑白名單比對依據。
* `AvatarURL` 為選填欄位，若留空系統會自動生成個人姓名第一個字的色彩頭像。

### 3. `Prizes`（獎項與獨立規則設定）
| 欄位 | 型別 / 範例 | 說明 |
| :--- | :--- | :--- |
| `PrizeID` | `PRZ001` | 獎項唯一編號 |
| `Order` | `1` | 抽獎順序排序 |
| `MaskedName` | `特獎 神秘大禮` | 未揭曉時前端顯示的遮蔽名稱 |
| `RealName` | `特獎 - iPhone 16 Pro Max` | 揭曉後顯示的真實獎項名稱 |
| `Quantity` | `1` | 該獎項總抽獎名額 |
| `DrawnCount` | `0` | 已抽出數量 (系統自動維護) |
| `IsRevealed` | `FALSE` / `TRUE` | 是否已揭曉真實名稱 |
| `AllowRepeatAcrossPrizes` | `FALSE` | 是否允許在其他獎項中過的人抽此獎 |
| `AllowRepeatSamePrize` | `FALSE` | 同獎項有多個名額時，是否允許同一人重複獲得 |
| `Whitelist` | `張小明,李美麗` | **姓名白名單** (逗號分隔，若符合條件則優先抽中) |
| `Blacklist` | `王大明` | **姓名黑名單** (逗號分隔，100% 排除此獎項資格) |

### 4. `Winners`（中獎歷程紀錄）
- 由系統在每次抽獎成功時自動記錄：`DrawID`、`DrawTime`、`PrizeID`、`PrizeName`、`WinnerName`、`Department`、`AvatarURL`。

---

## 🚀 部署至 GitHub Pages 教學

1. 將本專案推載至您的 GitHub 儲存庫：
   ```bash
   git add .
   git commit -m "feat: 新增背景配色切換與 Google Sheets Config 雙向寫回"
   git push origin main
   ```
2. GitHub Actions 將自動為您建置並部署至 GitHub Pages，線上網址即可免費在各裝置大螢幕開啟存取！

---

## 💻 本機開發說明 (Local Development)

若您欲在本機開發或調整介面樣式：

```bash
# 1. 安裝依賴套件
npm install

# 2. 啟動本機開發伺服器 (包含 Mock 測試模式)
npm run dev

# 3. 執行 TypeScript 與 Vite 構建檢查
npm run build
```

---

## 📜 授權條款 (License)

MIT License &copy; 2026.
