# dice 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `dice` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- （目前無待裁決項目；Siri 捷徑 R035/R038 因屬手持物理搖動工具已標記不適用；R054／R055 共通規範提案待共通規範定案同步範本）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 定案索引 keep-dice

**骰盅的物理手感**　手機如實體骰盅，底座固定，骰子受搖動與碰撞。保留直立轉平放的觸發條件，不加總點數。

回測方式　平放不誤觸，直立再放平觸發一次。分驗觸控、真機傾斜與停穩。

依據為本層原有決議與交接。歷史對照 v013（777c1285820a5f3aad6889fa571b98bd83153c18），僅作相關行為參考。v018 核對。回測方式是驗證建議，不能推定真人核准整版。

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 讓手機與平板變成一個安穩擬真的 3D 透明圓頂骰盅，拿起來搖、立穩停下、慢慢放平就能看結果，同時支援無感應器的觸控與電腦瀏覽器，免裝 App、斷網也能隨時玩。

### 🏛️ 不可動憲法原則
- 維持骰寶器材擬真操作：透明圓頂、金屬圓座、綠絨盤面、側面透視、實際搖動、直立停穩、放平俯視；停穩後轉動視角不得改變點數。
- 主畫面只呈現骰面圖案，不列數字、不加總、不判輸贏；保留讀屏逐顆報點。底部僅一行 44px 感應狀態列。
- 手機本身就是骰盅：固定底座於機身下緣，側放、倒置與瀏覽器轉向不觸發俯視；啟用感應時禁用點盅擲骰，無感應時點盅可擲骰並自動俯視。
- 碰撞音效不得影響骰子物理結果或耗用擲骰亂數；維持本機 Web Audio 合成與本機 `cannon.js` 零外部依賴。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- （目前既有公開文件尚無逐字原話紀錄；上述憲法原則均自 `AGENTS.md` 與 `HANDOFF.md` 既有使用者指定需求整理。後續討論拍板時請依原話追加。）

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 專門用白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、技術取捨代價與未來升級選項，供使用者隨時據以下決定。

- 2026-12-19｜動作感應與 HTTPS 限制｜手機動作感應只在 HTTPS（正式站）或支援的安全環境開放；區網 HTTP 預覽與部分 `file://` 單檔環境只能點盅擲骰，無法測搖動。
- 2026-12-19｜直向鎖定並非 100% 可強制｜iOS Safari 不支援免全螢幕的螢幕方向鎖定；Android 若拒絕鎖定，只能靠 CSS 反向旋轉補償頁面，無法鎖住瀏覽器工具列，因此收到有效感應資料後會在原 44px 列短暫提示一次使用者手動開直向鎖定。
- 2026-12-19｜物理近似非賭場級隨機｜`cannon.js` 以 24 段直壁＋5 層圓頂近似骰盅，感應重力符號依首次姿態推定；供休閒同樂，未驗證機率分布，亦無法偵測手機是否真的碰到桌面。
- 2026-12-20｜雙快取與更新代價｜一般分頁（`browser` 快取）自動查版升級，獨立安裝版（`manual` 快取）僅在問號手動按更新才換版；代價是舊版 Service Worker 交接期可能需重開一次。
- 2026-12-20｜正式站瀏覽統計取捨｜使用 GoatCounter 固定路徑 `/dice/` 無 Cookie 計數，僅傳固定標題與隨機防快取值（排除參數與操作），代價是無法細看語言或功能使用比例，但守住隱私且離線／預覽不計數。
- 2026-12-21｜舊儲存鍵刻意不更名｜專案由 `webDice` 更名為 `dice`（v012），但保留 `webDice.language`、`webDice.dice`、`webDice.sound`、`webDice.meta` 與 `archive:webDice:*`，避免舊使用者偏好遺失。
- 2026-12-25｜封存檔 `localStorage` 隔離正則限制｜`tools/history.mjs` 透過正則改寫 `localStorage.getItem/setItem/removeItem(` 並拒絕裸字 `localStorage`，因此 `app.js` 內（含註解）皆不可出現其他形式的 `localStorage` 存取，以免封存檢查阻斷。
- 2026-12-25｜離線單檔重載防護｜`tools/verify.mjs` 禁止 `offline.html` 出現 `location.reload` 字樣以免誤植自動更新邏輯；全域錯誤自救按鈕改用標準 `history.go(0)` 重新載入，兼顧單檔純淨與自救能力。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- 2026-12-19｜幾何比例與物理｜`physics.js` 與 `render.js` 共用高寬 255:190（含圓頂與圓座）、120 Hz 固定步進；感應停穩至少 180 ms 才放開自然落骰，鎖定後放平只改視角。
- 2026-12-25｜R042 署名與清單白名單｜頂部版號後採 `.version-wrap`（`dir="ltr"`、`user-select: text`）顯示 `vXXX by TaiOne`；`offline.html` 與 `history.mjs` 精準白名單放行單一 `#moreApps` 公開清單連結，其餘 `href`/`src` 維持嚴格阻擋。
- 2026-12-25｜R037／R053／R034（v015）｜`sw.js`/`site.js` 支援 `?from=webApps` 強制走 `browser` 快取並清內部參數；分享鍵依純個人工具歸類置於「？」頂端（不加主頁鍵）；說明重點以純 DOM `setRichText()` 轉 `<strong>`（零 `innerHTML`）；`sound.js` `stop()` 防 `InvalidStateError`。
- 2026-12-25｜R2 規範升級、防禦性前端與 CI（v016）｜補齊 Open Graph（`og:type`/`title`/`description`/`url`/`image`，線上與離線分流）、CSS Design Tokens（`--bg`/`--surface`/`--ink`/`--accent`/`--line`/`--radius`/`--tap-min: 44px`）與 `prefers-reduced-motion`；`.byline` 提亮至 `#a5bab0` 確保亮漸層上達 WCAG AA（5.12:1）；`webDice.meta` 帶 `schemaVersion: 1` 損毀自動修復；新增全域 `error`/`unhandledrejection` 逃生出口 `#fatalNotice`（18 語系）；`#shareToast` 改為零高度 sticky 浮動 Toast，1.8s 自動淡出不擠動版面；補 `?` 開說明快捷鍵、`tools/smoke.mjs` 與 `.github/workflows/verify.yml`；封存 `v015` 至歷史版本。

### 踩坑與解法（防重踩）
- `main` 設 `user-select: none` 會讓頂部版號與 `by TaiOne` 無法選取｜`.version-wrap` 須顯式設 `user-select: text`。
- 範本 `tools/publish.mjs` 曾多往上一層找 `webapp-kit`｜`dice` 已修正為 `../../webapp-kit/tools/public-directory.mjs`，勿覆蓋。
- 延遲回傳的 `orientation.lock()` 可能洩漏鎖定或解除新一輪鎖定｜以 `portraitRequest` 物件識別過期回覆。
- `app.js` 頂部錯誤處理器若參考後方 `let labels` 會觸發 TDZ `ReferenceError`｜`let labels;` 須宣告在 `showFatal()` 之前。
- `style.css` 內 `--t:env(safe-area-inset-*,0px)` 緊湊空白被 `verify.mjs` 精準字串比對檢查｜保留原有緊湊寫法勿插入空格。
- `.byline` `#94aba0` 在徑向漸層亮部 `#20463b` 對比度僅 4.29:1｜改 `#a5bab0` 升至 5.12:1。
- 跨專案執行 `node --test` 時，`verify.mjs` 以相對 CWD 讀檔｜須先切到 `C:\projects\webApp\dice` 目錄執行。

## 📥 第四層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題、收尾或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。


## 領域與參考關係

```knowledge-links
{"app":"dice","domain":"實體骰盅","families":[],"links":[]}
```
