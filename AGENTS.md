# webDice 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 先查 README.md、docs/HANDOFF.md、docs/RIGHTS.md 和 Git 工作區。保留既有修改。新偏好依共用流程維護，不在多個專案重複改寫。
- 計數器、加號圖示只是起點。依使用者需求替換核心功能、補齊各語系文字和實測，更新交接與授權文件。不要直接發布示範內容。
- 修改後執行 `node tools/offline.mjs`、`node --test tools/verify.mjs` 及產品測試，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。按階段本機存檔。
- 收到明確「存檔並發布」才依共用流程發布。確認該 App 的 GitHub 目的地、隱私、授權與 Pages 設定，乾淨的 main 使用 `node tools/publish.mjs`，不可跳過版本更新。另行等待 Pages 部署並核對線上版號及離線檔。

## 新 App 必備

- 網站、主畫面首次成功快取後，不自動查版。只能在問號按「檢查更新並安裝」。更新失敗保留原版，下載的 HTML 固定版本。
- 頂部重要文字與控制項保留安全區外的額外間距。實測 Safari、主畫面、直橫向與工具列伸縮。保留對應測試，修改排版時一併驗證。
- 發布前填妥 `tools/directory-names.json` 的 18 個名稱，並在 README 放入已核對的公開目錄連結。正式發布自動登錄相鄰 webApps。目錄同步未完成時分開回報，修復後重跑原發布指令。

## 本專案特有需求

由接手 AI 依需求填入。
