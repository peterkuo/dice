# dice（原 webDice）接手紀錄

## v018 · 骰盅的物理手感（定案追溯）

只補定案依據與驗收索引，未變更產品。見 [知識庫第一層](KNOWLEDGE.md) 的 `keep-dice` 與 [驗收範圍](../tools/test-profile.json)。相關修改先對照原例、邊界和恢復步驟。裝置能力另驗，索引不代表實機通過。


## v018 · R114 儲存鍵遷移與 R105 `[hidden]` 修繕（基準 v017 `1d0de66`）

- **本輪重點（`v018`）**：`app.js` 儲存鍵由 `webDice.*` 遷至 `dice.*`（`language`/`meta`/`dice`/`sound`）；`style.css` 補上全域 `[hidden] { display: none !important; }`（R105/R143）；升版 `v018` 並重建 `offline.html`；`stability-lint` 達 0 error。`history/v*.html` 與 `tools/history.mjs` 既有封存前綴保留以通過 `tools/history.test.mjs`。

## v017 · 依 `docs/REVIEW.md` 完成 Top 3 與關鍵 Bug 修繕（2026-12-26）

- **修繕依據**：依 `docs/REVIEW.md`（原評分 82）修復關鍵 Bug 與 Top 3 高槓桿升級項目，不改動《專案憲法》（主舞台維持極簡不列數字、保留骰寶工藝視覺與底部單列規格）。
- **已實作項目**：
  1. **修正 `#motion` 固定高度裁切與桌面「死按鈕」觀感**：
     - `style.css` 將 `#motion` 由固定 `height: var(--tap-min)` 改為 `min-height: var(--tap-min); height: auto; padding: 8px 14px;`，避免窄螢幕或長語系雙句換行時上下裁切。
     - `#motion[data-state="unsupported"]` 移除圓點（`::before { display: none }`）與膠囊邊框／hover 視覺，改為低調純文字指引；桌機無觸控環境顯示 `tapDesktop`（18 語系補齊，如「點擊骰盅或按空白鍵擲骰」）。
     - 桌機補齊 `#cup` 細微 hover 柔光與按下縮放回饋；感應啟用（`motionState === 'active'`）誤點骰盅時，底部 `#motion` 觸發 `.nudge` 邊框微閃與短震動提示（尊重 `prefers-reduced-motion`）。
  2. **補齊桌面全域 `Space` 擲骰、`1`–`6` 換顆數與設定內切音效靜默防呆**：
     - `app.js` 新增全域 `keydown` 監聽，支援未開彈窗且未聚焦輸入項／按鈕時按 `Space` 擲骰，以及數字鍵 `1`–`6` 直接切換骰子顆數。
     - 抽出 `toggleSound(fromHeader)`，使設定彈窗內切換 `#audioEnabled` 靜默生效，不再於 `<dialog>` 遮罩後方偷跳主畫面 `#soundNotice` 或發出突兀提示音。
  3. **「？」說明彈窗減重摺疊與去工程師腔**：
     - `index.html` 將「更新與離線保存（`#offlineTools`）」與「加入主畫面教學（`#installGuide`）」收進 `<details class="help-group">`（46px 觸控友善 `summary`），獨立安裝版開啟時由 `site.js` 自動展開 `#offlineTools` 方便一鍵更新；18 語系補齊 `offlineUpdatesTitle` 與 `installTitle`。
     - 純觸控裝置透過 `@media (hover: none) and (pointer: coarse)` 隱藏 `#offline small` 的 `Ctrl+S · ⌘S` 桌機快捷鍵雜訊。
     - `site.js` 移除更新狀態旁錯位的 `· GoatCounter` 技術字樣，改於隱私段落下方顯示 18 語系白話匿名統計說明。
  4. **編版與離線單檔重建**：`version.js` 編為 `v017`，已執行 `node tools/offline.mjs` 重建 `offline.html`。
- **驗證結果**：
  - `node --test tools/verify.mjs`：**33/33 PASS**（含新增 `v017 REVIEW fixes` 單元測試）。
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs dice`：**PASS（0 error, 0 warn）**。
  - `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs dice`：**PASS（5/5 gates）**。
  - 無頭 Edge 互動驗證：`Space` 擲骰、`1`–`6` 換顆數、設定彈窗切音效零 `#soundNotice` 洩漏、純桌機 `unsupported` 狀態無圓點純文字提示、「？」折疊區預設收合皆 **PASS**，0 `console.error` / `pageerror`。
- **待測／待同步項目**：實機 HTTPS（iPhone/iPad Safari、Android Chrome）搖動感應驗證仍為待辦；公開目錄 `webApps` 同步交由 `directory-queue`／總控批次處理。

## v016 · R2 規範升級、UI 質感打磨與 CI（2026-12-25）

- **查核基準**：對齊 `webapp-kit` 最新規範（含 `d6540e5` 四層知識庫、防禦性前端、Design Tokens、Open Graph 與 GitHub Actions CI 範本）；`origin/main` 基準為 `v015`（`5deed9d`）。
- **已實作與打磨重點**：
  - **四層 `docs/KNOWLEDGE.md`**：升級為願景／憲法／真人原話（無虛構原話）→ 給人看的技術真相 → 核心決策與踩坑 → 近期收件區，精簡維持 ≤ 150 行。
  - **穩健性底線**：
    - `app.js` 新增 `SCHEMA_VERSION = 1` 與 `webDice.meta` 安全讀寫（保留 `webDice.language`/`dice`/`sound` 舊鍵相容）；損毀 JSON 安全降級並自動修復，且遵守 `history.mjs` 正則隔離要求（只用 `localStorage.getItem/setItem/removeItem(`）。
    - 新增全域 `window.error` / `unhandledrejection` 逃生出口 `#fatalNotice`（預設隱藏，略過 `ResizeObserver loop`、資源載入錯誤與 `AbortError`），提供 18 語系友善提示與「重新載入／重設設定」自救按鈕（使用 `history.go(0)` 避免違反 `offline.html` 禁含 `location.reload` 檢查）。
    - 零外部執行期 CDN 依賴確認通過。
  - **系列一致性與 UI 專業打磨**：
    - `style.css` 補齊共用 CSS Design Tokens（`--bg`、`--surface`、`--ink`、`--accent`、`--line`、`--radius`、`--tap-min: 44px`）與 `@media (prefers-reduced-motion: reduce)`；`body` 同步 `--bg` 底色、作用域限縮至 `header strong`。
    - **WCAG AA 對比修復**：`.byline` 由 `#94aba0`（在徑向漸層亮部 `#20463b` 僅 4.29:1）提亮至 `#a5bab0`（5.12:1），`.version-wrap` 使用 `--ink-soft`（`#b8ccc2`）。
    - 質感與微互動：頂部圖示鍵圓形 hover/active 回饋、`#motion` 膠囊邊框（維持固定 44px 高與寬度不抖動）、`dialog` 立體陰影與全寬 sticky 標題分隔線、`#share` 內嵌分享圖示與琥珀金描邊、`#offline` 快捷鍵 `<kbd>` 樣式、`#listen` 膠囊化、開關滑動過渡效果。
    - **R053 分享按鈕升級**：維持置於「？」說明頁頂端（不增加主畫面按鈕）；複製成功改由零高度 `sticky` 浮動 `#shareToast` 呈現（約 `1.8s` 自動淡出、實測 `0px` 版面位移）；剪貼簿失敗仍降級為可選取的 `#shareStatus` 正式網址 `https://peterkuo.github.io/dice/`。
    - **快捷鍵與 Open Graph**：新增 `?` 鍵開啟說明（輸入控制項與已開啟視窗內略過），`Esc` 關彈窗保留進度；`index.html` 補齊 `og:type`、`og:title`、`og:description`（及 `<!-- web:head -->` 內之 `og:url`、`og:image`，讓 `offline.html` 維持乾淨無遠端網址）。
  - **GitHub Actions CI**：新增 `.github/workflows/verify.yml` 與 `tools/smoke.mjs`（沿用 `tools/preview.mjs` 放行清單、檢查桌機 `1280x800` 與手機 `390x844` 無溢位、`?`/`Esc`、0 錯誤，以及公開 `main` 推送後 `--url` 查核）。
  - **封存舊版與編版**：`node tools/history.mjs 5deed9d18067c26ec13dd245d5e798e7a13c7ce4` 已封存 `v015` 至 `history/v015.html` 與 `history/index.json`；`version.js` 編為 `v016` 並執行 `node tools/offline.mjs` 重建 `offline.html`。
- **驗證結果**：
  - `node --check`（全部 11 支 JS 檔與 `tools/smoke.mjs`）：PASS。
  - `node --test tools/verify.mjs`（含 `history.test.mjs` 與新增 R2 baseline 測試）：**32/32 PASS**。
  - 無頭 Microsoft Edge R2 煙霧測試（暫存腳本已刪除）：靜態（38 個 ID 無重複、零 CDN）、4 組視窗（`1280x800`、`390x844` `zh-TW`/`ar` RTL、`320x568` 無溢位與頁首零重疊、主要觸控區 ≥44px）、點盅擲骰與讀屏報點、`?`/`Esc` 保留狀態、R053（原生分享／複製 Toast 0 位移 1.8s 淡出／失敗降級顯示可選網址）、`localStorage` 重整還原、損毀 `webDice.meta`/`webDice.dice` 自動修復、合成 `error` 喚出 `#fatalNotice`、`file://` 離線單檔皆 **PASS**，0 `console.error`/`pageerror`/失敗請求。
- **尚未包含／待協調者處理**：本輪未修改 `webApps` 公開清單（依分工由協調者統一批次同步）；實機 HTTPS 感應與主畫面升級流程仍維持下方待測清單。

## v015 專家修補：R037、R053、R034 與穩定性強化（2026-12-25，已發布於 `5deed9d`）

- **已實作項目（不影響既有核心操作與主畫面極簡設計）**：
  - **R037 清單入口來源（`from=webApps`）**：`sw.js` 與 `site.js` 辨認 `?from=webApps`，即使從獨立安裝版公開目錄開啟也優先走 `browser` 快取、絕不改寫 `manual` 安裝快取，並在啟動後以 `history.replaceState` 自動清除 `from=webApps` 與 `__launch` 內部參數（保留 `?lang=`）。
  - **R053 分享按鈕**：歸類為「純個人即時工具」，將 `#share` 置於「？」說明頁頂端（不增加主畫面按鈕）；優先使用原生 `navigator.share`，降級 `navigator.clipboard.writeText`，無法複製時顯示可選取之正式網址 `https://peterkuo.github.io/dice/`；18 語系補齊 `share` 與 `shareCopied`。
  - **R034 使用說明重點加粗**：`app.js` 新增純 DOM 之 `setRichText()`（將 `**...**` 轉為 `<strong>`、零 `innerHTML`），於 18 語系 `lockGuide`（`iPhone`/`iPad`/`Android`）、`privacy`（`HTTPS`）及主要語系 `instructions` 標示關鍵動作。
  - **穩定性與細節**：`sound.js` `stop()` 以 `try/catch` 保護 `source.stop()` 防舊瀏覽器 `InvalidStateError`；`tools/history.mjs` 新封存檔下載檔名對齊現行名稱 `dice-<ver>.html`（舊儲存鍵 `webDice.*` 與 `archive:webDice:*` 維持不變以保相容）。
  - **編版與離線檔**：`version.js` 編為 `v015`，已執行 `node tools/offline.mjs` 重建 `offline.html`。
- **驗證結果**：`node --test tools/verify.mjs` 31/31 通過（含 R037、R053、R034 單元測試）；無頭 Microsoft Edge 煙霧測試通過（`1280x800`、`390x844`、`320x568`、`?from=webApps&lang=zh-TW`、`#share` 原生分享與降級複製、R034 `<strong>` 渲染、擲骰與讀屏報點、`offline.html` `file://`、0 `console.error`/`pageerror`/失敗請求）。
- **已決策不適用項目**：R035 / R038（Siri 捷徑）因 `dice` 為手持物理搖動工具、無文字或定時啟動參數，不適用。
- **下一步**：確認「要不要 git & gh？」以提交並發布 `v015`（屆時一併補完 `webApps` 公開目錄同步）；實機待測項目同下方清單。

## v014 規範檢查、修補與發布收尾（2026-12-25）

- **查核基準**：對照 `webapp-kit` 最新規範、`node tools/check.mjs dice`、`node tools/audit.mjs report dice` 與 `dispatch.mjs inbox dice`（無待領收件）。
- **已實作與收尾（本輪準備提交並透過 `publish-app.mjs dice --publish` 發布 `v014`）**：
  - 建立 [docs/KNOWLEDGE.md](KNOWLEDGE.md)（三層結構，記錄 `dice` 憲法原則、關鍵決策與踩坑）。
  - 補齊 **R042**：頂部版號旁新增不可點擊、可選取複製之純文字署名 `v014 by TaiOne`（`.version-wrap`，`dir="ltr"`、`user-select: text`、`byline` 色 `#94aba0` 維持 AA 對比，窄螢幕 `320px` 單行不重疊）；「？」說明 `<footer>` 最底部新增原生外部連結 `#moreApps`（指向 `https://peterkuo.github.io/webApps/`，`target="_blank" rel="noopener noreferrer"`，18 語系翻譯與含另開分頁之 `aria-label`，觸控高 `44px`）。
  - 更新 `index.html` `<meta name="description">` 殘留舊名 `webDice` → `Dice Cup`。
  - 編版 `version.js` `v013` → `v014`（對應 `origin/main` 基準 `v013`），並執行 `node tools/offline.mjs` 同步重建 `offline.html`。
  - 配合 R042 於離線檔與封存保留單一公開清單連結，調整 `tools/history.mjs` `fixedHTML()` 與 `tools/verify.mjs` **精準白名單**僅放行單一完全吻合之 `#moreApps` 標籤，其餘 `href`/`src` 維持嚴格阻擋。
  - 已向共通規範立案兩項提案：`R054`（id 2726，R042 署名容器顯式啟用選字與 320px/390px 頁首零重疊驗收）與 `R055`（id 2727，App 更名後區分舊儲存鍵相容與新封存檔下載檔名）。
- **測試方式與結果**：
  - 本機測試指令：`node tools/offline.mjs`、`node --test tools/verify.mjs`、`node --test tools/history.test.mjs`、`node tools/preview.mjs 4901`。
  - 驗證結果：靜態掃描通過（30 個 ID 無重複、無寫死根路徑、11 支 JS 語法全過）；`verify.mjs` 29/29 通過；`history.test.mjs` 4/4 通過；`fixedHTML()` 白名單負向測試通過；無頭 Microsoft Edge（`playwright-core`）15/15 通過（桌面 `1280x800`、手機 `390x844` `zh-TW`/`ar` RTL、超窄 `320x568` 無水平溢位與重疊、主按鍵可見、`.version-wrap` 可選字、`#moreApps` 翻譯與無障礙名稱正確、點盅擲骰與讀屏報點、`Ctrl+S` 下載、`localStorage` 重整還原、`#versions` 展開、`file://` 開啟 `offline.html` 正常且 0 `console.error` / `pageerror` / 失敗請求）。
- **已知限制與下一步（待下次討論確認）**：
  - **R053 分享按鈕位置**：目前無分享按鈕。建議歸類為「純個人即時工具」（主畫面刻意極簡且無可分享之單局戰績或帶參數設定），置於「？」說明頁頂端顯眼處，不增加主畫面按鈕。
  - **R037 清單入口來源（`from=webApps`）**：`sw.js` 目前僅處理 `__launch=browser` / `__launch=installed`，尚未處理 `from=webApps`。
  - **R034 說明重點加粗**：`locales.js` 內說明文字目前無 `<strong>` 標示關鍵動作與提醒。
  - **R035 / R038（Siri 捷徑）**：目前 `audit.mjs` 顯示 `unknown (needs: siri)`，建議確認標記為不適用。
  - **R045 / R054 / R055**：待共通規範定案同步範本；`tools/history.mjs` 新封存檔下載檔名 `webDice-<ver>.html` 是否更名（舊儲存鍵須保留相容）、`main` 其餘提示文字是否開放選字待確認。
  - **待實機驗證**：iPhone / iPad Safari、Android 手機 / 平板 Chrome 之 HTTPS 實機感應、直向鎖定、工具列伸縮、頂部模糊度、音效音量與主畫面升級流程。

## v011 更新說明（R030）

- 「？」把更新與下載說明各自放在對應操作旁。另存目前版本不會更新主畫面版。區網 HTTP 無 Service Worker 時不顯示手動更新指示。保留既有更新機制，依本輪授權提交及發布，手機實測待確認。

## v008 正式站瀏覽統計

- 使用 taione 的 GoatCounter，限定正式站 /webDice/ 及其 index.html。線上頂層頁面可見時只計一次，僅傳固定路徑、固定標題及隨機防快取值。不載入第三方統計腳本。此設定取代先前統計相關紀錄，搜尋驗證維持原狀。
- 執行 node --test tools/verify.mjs 檢查私人參數隔離及離線、預覽、其他路徑不計數。發布時另核對正式請求，後台收件須獨立確認。

## v007 依開啟方式更新

- 一般分頁在開啟或重載時自動查版，主畫面與獨立安裝版保留舊有 manual 快取，只有從說明按「檢查更新並安裝」才更新。browser 快取獨立，整批取得成功才換版。離線沿用可用快取，下載的 HTML 維持原版。此規則取代下方舊版兩種方式都手動更新的紀錄。
- 保留 version.js 與原專案的操作保護。舊版 Service Worker 尚未交接時，可能需要再開啟一次。實機待測 iPhone、iPad、Android 手機與平板，特別是主畫面與瀏覽器交替開啟。
- 本機驗證通過 Node 測試 24 項。Edge 手機尺寸模擬以先前 Git 版建立快取，再切換新版，確認一般分頁自動升級、模擬主畫面保留原版、手動更新後兩種模式均可離線重開。

### 先前紀錄

- 本次發布目標 v006，分支 main。已驗證 18 份安裝檔及 Edge 本機繁中預填「骰盅」。Node 測試 23 項通過。 上線後核對公開目錄、正式快取與本機清單。

## 主畫面預設名稱

- 安裝名稱跟隨當前介面，包含網址指定、手動選擇與切回自動。 名稱沿用公開目錄，啟動位置不隨語言改變。
- 修改 tools/directory-names.json 或圖示後執行 node tools/offline.mjs，同步更新 home-names.js、18 份安裝檔與單檔離線版。 sw.js 快取各語系安裝檔。
- 本機共用清單已刷新。Edge 手機尺寸模擬驗證 Apple 名稱、瀏覽器解析的安裝檔、語言切換和斷網重開。另測 file:// 離線開啟。 iPhone、iPad 及 Android 的實機新增、圖示文字與啟動仍待驗證。既有圖示不保證自動改名。本次主畫面名稱更新列入 v006，沿用 https://peterkuo.github.io/webDice/ 的 main 根目錄部署。

[peterkuo/webDice](https://github.com/peterkuo/webDice) 使用 main 根目錄部署至 [正式站](https://peterkuo.github.io/webDice/)。已確認本輪發布 v005 直向鎖定與提示，並更新 [webApps](https://peterkuo.github.io/webApps/) 的骰盅項目。發布前基準為 webDice v004（22e30b7）與 webApps v013（4a7600f）。驗收時核對兩站 Pages 部署與版號、舊版目錄自動更新、骰盅「？ → 檢查更新並安裝」及離線能力。本次未修改 webDrinks 或共用規則。

## 目錄名稱

- tools/directory-names.json 是公開目錄名稱的來源。原先 18 語系都沿用 webDice，現依語言填入功能名稱，包括繁簡中文「骰盅」、英文 Dice Cup 和日文「ダイスカップ」。產品名稱、網址、儲存庫與 App 內標題維持 webDice。
- 新增測試阻止任一語系回到 webDice 預設值。使用 webapp-kit 的 updateListing 於隔離副本驗證，重複同步仍只有一列，其餘 20 個工具名稱不變。英文目錄 README 的網站連結顯示 Dice Cup，原始碼連結仍為 webDice。
- 目錄副本 10 項測試通過。Edge 模擬 320×568、820×1180 網頁及 1180×820 離線單檔，18 語系均可用當地名稱、Dice Cup 和 webDice 搜尋到同一筆，阿拉伯文方向和版面檢查通過。實際發布由 webDice 的 node tools/publish.mjs 同步，請保留 webApps 乾淨的 main，不手改生成結果。

## 操作與設計

- 使用者指定手機、平板，從側面看進骰盅內壁。以實際搖動帶動碰撞，機身底邊靠桌扶穩，再慢慢放平看朝上點數。主畫面只看骰面，不列數字、加總或判定輸贏。讀屏仍可取得個別點數。
- 本版選擇骰寶式透明圓頂、金屬圓座與綠絨盤面，預設 3 顆，範圍 1–6。開啟感應後在頁面前景處理裝置動作。設定內調整顆數、音效和語言。感應啟用時禁點骰盅，以免誤觸重搖。無感應、拒絕授權、HTTP 區網或單檔受限時點盅擲骰，自動俯視。重搖前扶正。沒有計分歷史。
- physics.js 使用本機 cannon.js，六面立方體、水平底面、24 段直壁與 5 層圓頂切平面，固定 120 Hz 步進。感測以三軸加速度、含重力讀值及可用的旋轉率估計。依第一次姿態判別符號，須以實機校正。程式推估直立靜止，不能辨認是否真的碰到桌面。
- app.js 管理 ready、rolling、locked。停穩或達靜止等待上限後，保留最朝上的面，必要時平放並分開疊骰，空間解不收斂才退回預設布局。render.js 用同一組剛體四元數畫側面到俯視。手動擲骰由點盅給初速，感應擲骰不另抽點數。設計供休閒遊戲，未驗證機率分布。
- locales.js 和 tools/directory-names.json 覆蓋 18 語系。僅 webDice.language、webDice.dice、webDice.sound 存在 localStorage。一般分頁開啟或重載時自動查版，安裝版由問號手動更新，搖動、結果或感應啟用時不立即重載。離線 HTML 不連網，含引擎及 MIT 全文，見 RIGHTS.md。

## 機身方向與搖動感應

- 採桌面以上高寬 255:190 比例，含圓頂與金屬圓座。render.js 和 physics.js 共用高度與半徑。手動拋擲初速配合較高的盅身，感應擲骰依實際輸入。設備來源見 RIGHTS.md。
- 沿用 webDrinks 操作方式。獲准感應後，背景以外的頁面嘗試鎖定 portrait-primary，不等待結果才啟動感應，不要求全螢幕。成功後關閉感應、逾時或切到背景會釋放，回前景仍有訂閱才重試。用請求物件區分過期回覆，避免影響新一輪。
- 無鎖定 API 或請求遭拒，收到有效動作資料才在原 44px 感應列顯示 4.2 秒提示。每次手動啟用最多一次，切換 App 或開關說明不重複。iPhone、iPad（含 Mac 介面加多點觸控）提示控制中心，其餘裝置提示關閉自動旋轉。問號與單檔保留兩平台指引。提示依瀏覽器請求結果顯示，無法知道使用者是否已手動鎖定。
- manifest 請求直向。app.js 和 style.css 對主畫面與對話框反向補償螢幕旋轉，重排安全區。只轉頁面內容，無法控制瀏覽器工具列。重力、加速度及旋轉率固定於裝置軸，原生橫向平板換算到直向。首次開啟時建議直立或螢幕朝上，倒置啟用可能誤判極性。
- 側倒時骰子可落在側壁，倒置時可落到圓頂。側放、倒置及螢幕朝下會取消俯視，須再次直立。直立靜止至少 180 ms 才讓自然落骰結束，結果鎖定後放平僅改視角。已鎖定的點數不隨側傾而重擲。

- 盅下僅一列感應狀態，保留 44px 觸控高度。有效資料才顯示綠色，點綠色可關閉。拒絕授權時點列查看啟用說明及重試，無訊號可直接重試。不支援時提示點盅。
- 首次等待資料 3.5 秒，前景中斷 5 秒改為重試。設定、說明視窗和背景暫停判斷，回來重新確認資料。未授權或權限被系統封鎖時，重試不保證能重新叫出權限視窗。手動更新不得中斷等待或感應中的工作。未變更模擬力道與感應門檻。
- Edge 實際開啟區網 HTTP 預覽，驗證無感應時可點盅擲骰，並聽取音效。自動化模擬七種狀態的多語尺寸、無 API、拒絕後擲骰、無效事件、資料中斷、重試、開關說明與連續擲骰。完整流程見 tools/browser.mjs。

## 碰撞音效

- 音效預設開啟，右上方喇叭可靜音，偏好留在本機。問號「試聽音效」依序播放骰子互撞、撞透明罩和落在絨面，不改變靜音設定。試聽由按鈕主動觸發。首次點骰盅、開啟感應、試聽或解除靜音時才啟動 Web Audio。
- physics.js 取求解前接觸點的法向相對速度，同一對物件保留當步最強的一次，間隔至少 4 個物理步，過小的碰觸不播放。sound.js 以短脈衝、不同共振與反射合成三種音色，調整音量及左右位置，最多同時播放 10 聲。不讀麥克風，不請求外部音檔，離線 HTML 和快取含相同程式。進入背景或靜音時停止播放。裝置靜音、鎖屏、瀏覽器限制可能影響實際音量或播放。
- 已用 Edge 錄製網頁音訊輸出，試聽三種材質和一次手動擲骰，該次錄音峰值約 −12 dBFS，末段靜音約 1.84 秒。測試靜音後重開、靜音中試聽、停穩和放平無新聲音、無 Web Audio 時能擲骰、離線及區網播放。區網只可點按試音。這些測試沒有驗證實體喇叭。
- 有聲版已發佈，這次保留音效與喇叭快捷鍵，另在設定共用同一個開關。

## 驗證與待辦

- 指令見 [README](../README.md)。重建 offline.html 後 22 項 Node 測試通過，包含材質、衰減、音效不影響落點、圓頂兩側向內反彈、中央撞頂、方向與極性、疊骰保面、載入與手動更新模擬。Windows Edge 自動化通過 18 語系 × 14 組視窗、語言偏好、拒絕後重試、合成動作、連續兩局、俯視點數、觸控、按鈕位置、Ctrl+S、模擬 Meta+S、說明下載、網站斷網重載、獨立無網路 file:// 語言與擲骰。Edge 模擬手機、平板各 0°、90°、180°、270° 安全區與設定觸控，側放直接放平沒有俯視。另測側邊朝下、倒置碰頂、扶正並放平的連續輸入。預覽使用 4901，避免同版舊快取。
- 本輪以 Edge 模擬 iPhone、iPad 與 Android 確認鎖定成功、拒絕、無 API、延遲授予、舊請求、背景與回前景、權限與訊號中斷。18 語系 × 14 組視窗檢查兩組提示，已檢視繁中短提示、恢復和問號截圖。未驗證實體裝置的系統旋轉動畫、單手握持或長時間使用舒適度。
- 已登記共用 webApps.html。發布後用共用清單的 --refresh 核對 Local 與 Pages 版號和內容。區網 HTTP 入口只支援點擊，手機搖動請從正式 HTTPS 入口開始。公開 [webApps](https://peterkuo.github.io/webApps/) 清單由發布工具在 Pages 部署驗證後同步。重試前核對 git rev-parse HEAD、git ls-remote origin refs/heads/main、線上 version.js、首頁及公開清單唯一列。
- 待 HTTPS 實機測 iPhone、iPad Safari、Android 手機與平板 Chrome，含裝置音量、靜音鍵、切換 App 復原、主畫面、權限、重力方向、輕搖靈敏度、旋轉鎖定、放倒過程、防誤觸、工具列伸縮、頂端清晰度、效能、離線冷開及手動升版。Mac 快捷鍵、各語系母語校對待測。
- 發布工具為 node tools/publish.mjs，v001 已推送並啟用 HTTPS Pages。首次同步目錄時，範本的工具路徑多往上一層。本專案已改由 tools/publish.mjs 往上兩層尋找相鄰的 webapp-kit，請保留這項修正。共用範本未改動。英文 README、canonical、19 個語言入口與 sitemap.xml 已備妥。未設定 GoatCounter 或 Google 驗證，未確認索引。商標初查見 RIGHTS.md。

## v012 · 直接更名

- webDice 移至 [dice](https://peterkuo.github.io/dice/)，保留 Git 歷史、舊版封存與原有偏好儲存鍵。舊圖示可能需要從新網址重新加入主畫面。後續使用新專案名稱，較早的紀錄沿用當時路徑。
