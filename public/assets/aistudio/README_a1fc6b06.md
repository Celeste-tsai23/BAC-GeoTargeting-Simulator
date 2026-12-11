# Google AI Studio 使用說明

解壓縮後，將 SPEC.md、geo_targeting_data.json、validation_tests.json、UI_Reference.png 提供給 Google AI Studio 的 Build / 開發對話。若介面無法附加某種副檔名，將該文字檔內容貼入對話或建立對應專案檔案，不必轉成 Excel。不要上傳含顧客個資的原始交易資料。

## 可直接貼上的開發指令
請閱讀我提供的 SPEC.md，直接建立可運行的 BAC 3D 互動地理投放策略儀表板。UI_Reference.png 為視覺參考，僅做 Configure 和 Simulate 兩部分。將 geo_targeting_data.json 原樣納入專案並作為唯一商業數據來源，使用同一計算引擎即時連動滑桿、城市與結果。禁止自行生成商業數據或硬編碼 KPI。先用 validation_tests.json 驗證所有29組案例，再實作及檢查 UI。請回報測試結果與任何不一致，不得以修改原始數據強行通過測試。完成後應能在瀏覽器直接操作。

## 檔案說明
- SPEC.md：最新版開發規格，取代先前聊天版本。
- geo_targeting_data.json：直接提取自 2026-12-09 Excel 的7店、11郡、3情境與歷史基準，以及來源列與原始費米公式；simulationRules 為新增的網站互動規則。
- validation_tests.json：29組輸入與期望輸出，三情境核心9個輸出已與 Excel 快取值逐項核對，7店20/35km人口也已逐項核對。其餘為依同一模型生成的功能測試，尚未在 AI Studio 實作環境執行。
- UI_Reference.png：使用者選定的參考畫面，舊進度標籤依 SPEC 移除。

本次驗證以策略資料包為準，未重新逐筆核算原始交易檔或查核外部人口及廣告文獻。網站尚未實作，無法聲稱前端測試已通過。
