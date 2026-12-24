# dice 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔只記錄 `dice` 專案專屬的關鍵原則、決策與踩坑（壓縮後建議 ≤ 120 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- （目前無待裁決項目；R053、R037、R034、`history.mjs` 下載檔名與 R035/R038 不適用皆已於 `v015` 依專家授權定案實作，待 `v015` 提交發布）

## 🏛️ 第一層：憲法原則（不可動底線）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。

- 維持骰寶器材擬真操作：透明圓頂、金屬圓座、綠絨盤面、側面透視、實際搖動、直立停穩、放平俯視；停穩後轉動視角不得改變點數。
- 主畫面只呈現骰面圖案，不列數字、不加總、不判輸贏；保留讀屏逐顆報點。底部僅一行 44px 感應狀態列。
- 手機本身就是骰盅：固定底座於機身下緣，側放、倒置與瀏覽器轉向不觸發俯視；啟用感應時禁用點盅擲骰，無感應時點盅可擲骰並自動俯視。
- 碰撞音效不得影響骰子物理結果或耗用擲骰亂數；維持本機 Web Audio 合成與本機 `cannon.js` 零外部依賴。

## ⭐ 第二層：核心重點與現行決策（按重要度排序）

### 關鍵決策（為何這樣做）
- 2026-12-19｜幾何比例與物理｜`physics.js` 與 `render.js` 共用高寬 255:190（含圓頂與圓座）、120 Hz 固定步進、24 段直壁與 5 層圓頂切平面；感應停穩至少 180 ms 才放開自然落骰，結果鎖定後放平只改視角。
- 2026-12-19｜偏好與儲存鍵相容｜僅保存 `webDice.language`、`webDice.dice`、`webDice.sound`（v012 更名為 `dice` 後保留原鍵與舊版封存鍵 `archive:webDice:*` 以免遺失偏好）。
- 2026-12-19｜直向鎖定策略｜獲准感應後嘗試 `screen.orientation.lock('portrait-primary')` 不進全螢幕；失敗或無 API 時於收到有效資料後在原 44px 感應列短暫提示一次（4.2 秒），另以 CSS 反向補償旋轉。
- 2026-12-20｜更新與統計｜一般分頁自動查版（`browser` 快取）、獨立安裝版手動更新（`manual` 快取）；正式站限定 `/dice/` 使用 GoatCounter 固定路徑與標題，離線與預覽不計數。
- 2026-12-25｜R042 署名與清單白名單｜頂部版號後採 `.version-wrap`（`dir="ltr"`、`user-select: text`）顯示 `v014 by TaiOne`；`offline.html` 與 `history.mjs` 精準白名單放行單一 `#moreApps` 公開清單連結，其餘 `href`/`src` 維持嚴格阻擋。已向共通規範提案 `R054`（R042 署名容器選字與窄螢幕驗收）與 `R055`（更名後區分舊儲存鍵與新封存檔下載檔名）。
- 2026-12-25｜R037／R053／R034 與穩定性定案（v015）｜`sw.js`/`site.js` 支援 `?from=webApps` 強制走 `browser` 快取並清參數；分享鍵依純個人工具歸類置於「？」頂端（不加主頁鍵）；說明重點以純 DOM `setRichText()` 轉 `<strong>`（零 `innerHTML`）；`sound.js` `stop()` 防 `InvalidStateError`；Siri 捷徑（R035/R038）標記不適用。

### 踩坑與解法（防重踩）
- `main` 設 `user-select: none` 會連帶讓頂部版號與 `by TaiOne` 無法選取複製｜`.version-wrap` 須明確設 `user-select: text; -webkit-user-select: text;`。
- 範本 `tools/publish.mjs` 曾多往上一層找 `webapp-kit`｜`dice` 已修正為 `../../webapp-kit/tools/public-directory.mjs`，請勿覆蓋。
- 延遲回傳的 `orientation.lock()` 可能洩漏鎖定或解除新一輪鎖定｜以 `portraitRequest` 物件識別過期回覆。
- `offline.html` 納入 `#moreApps` 外部連結後，`verify.mjs` 與 `history.mjs` 原本的 `/(?:href|src)\s*=/` 會失敗｜改為僅移除單一完全吻合之 `#moreApps` 標籤後再檢查，絕不放寬其他外部引用。

## 📥 第三層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。
