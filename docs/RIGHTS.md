# webDice 來源與授權

2026-12-19 核對。TaiOne 為個人筆名，沿用共用庫既有查核紀錄。

| 內容與來源 | 權利人與授權 | 使用、修改與散布 |
| --- | --- | --- |
| 本機 webapp-kit、專案程式、說明、翻譯 | TaiOne，MIT | 延用範本與既有聲明。商用、修改及再散布時保留 LICENSE 和著作權聲明。 |
| 直向鎖定與提示 | 參考同作者 webDrinks，TaiOne，MIT | 依 webDice 的感應狀態與單行資訊列實作，保留原有 MIT 聲明。使用瀏覽器內建 Screen Orientation API，不新增外部依賴。 |
| 透明圓頂、金屬底座、骰子、紋理、控制圖示、主畫面圖示 | 專案自製，MIT | Canvas、內嵌 SVG、tools/icons.mjs 繪製。使用系統字型，不附字型檔。 |
| [cannon-es 0.20.0](https://github.com/pmndrs/cannon-es/tree/v0.20.0)，[原始 MIT 授權](https://github.com/pmndrs/cannon-es/blob/v0.20.0/LICENSE) | 2015 cannon.js Authors，MIT | npm 同版 dist/cannon-es.js 改成單檔閉包，只匯出需要的六項，附 Node 測試入口。保留授權於 cannon.js、THIRD_PARTY.txt 及離線檔。可商用、修改、再散布，須保留原文。 |
| 骰子、透明罩與絨面音效 | 專案自製，MIT | sound.js 用 Web Audio 在本機合成短脈衝與共振。未取用錄音、音源庫或第三方音效。試聽錄音僅供本機驗收，不打包。 |
| playwright-core 1.56.1、Microsoft Edge | 僅本機開發驗收，依各自條款 | 不隨網站、Git 或離線檔散布。 |

動作資料僅即時在裝置處理，無遊戲後端或遠端素材。僅保存語言、顆數與音效開關。瀏覽器快取使用同源資源。若新增其他公開服務，另查條款、告知需求及實際傳輸。

公開名稱初查找到 [SourceForge 的 WebDice](https://sourceforge.net/projects/webdice/)，為另一個 Java 骰子專案，無使用其程式、標誌或素材。名稱沿用使用者指定的 webDice。發布前以名稱及商標關鍵字查詢，未確認專屬權利狀態。同名有搜尋混淆可能，網站標題與 GitHub About 以「3D dice cup」區別用途，不宣稱與其他專案相關。此為初查，非完整商標檢索。


圓頂與圓座的形制參考 [TCSJOHNHUXLEY 骰寶設備](https://tcsjohnhuxley.com/wp-content/uploads/2023/07/Dice-Shaker-CIS.pdf) 和 [Abbiati 設備型錄](https://www.abbiati.com/wp-content/uploads/2020/04/ABBIATI-Online.pdf)。加高後的外觀比例採 [D-i-Shaker 技術規格第 2 頁](https://tcsjohnhuxley.com/wp-content/uploads/2023/07/D-i-Shaker-CIS.pdf#page=2) 的桌面以上高寬 255 × 190 mm 作為設計參考。僅參考通用構造，自行繪製，不使用廠商照片、商標或產品圖稿。

## 瀏覽統計（2026-12-20）

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽。未散布第三方統計程式。固定路徑和標題，排除網址參數、操作與輸入。服務會處理 IP 與瀏覽器資訊以辨識工作階段。見[隱私說明](https://www.goatcounter.com/help/privacy)和[使用條款](https://www.goatcounter.com/help/terms)。公開說明見 README，下載版不啟用。
