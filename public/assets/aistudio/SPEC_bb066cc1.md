# BAC | Geo-Targeting Strategy Simulator — SPEC v1.1

## 1. 目標與範圍
開發可運行的單頁式 3D 策略儀表板，供 BAC 商業簡報後現場操作。僅包含 Configure（親自制定策略）與 Simulate（即時模擬效益）。不開發辦公室、第一人稱、手機廣告、購買流程、登入或真實廣告平台串接。開啟直接顯示儀表板，預設群一策略七店（不含 Alaska）、基準情境、20 km。

## 2. 資料契約（優先於任何圖片或舊版 SPEC）
- 將 `geo_targeting_data.json` 原樣納入網站 `src/data/`，以其 stores、counties、scenarios、constants、default 作為唯一商業數據來源；不可手抄、隨機生成、校正或硬編碼 KPI。sourceRows/sourceFormulas 為 Excel 追溯資料，不需在 runtime 執行 Excel 公式。
- `validation_tests.json` 是驗收資料，不得用作 UI 查表或替代運算。所有 cases 的 input 應送入同一計算函數並比對 expected 每一欄。
- 來源為《地理投放策略_資料包.xlsx》2026-12-09。原始口徑：美國20間實體店，2018–2019，群一策略七店。商圈人口、外部廣告基準、毛利假設直接沿用資料包。JSON 中 simulationRules 是新增互動規則，而非 Excel 的原始實證。
- 所有比例為小數（5%=0.05）；impactPercentage 是已乘100的百分比數值（1.76 即 1.76%）；金額 USD。內部保留完整精度，僅畫面格式化。

## 3. 版面及視覺
以 UI_Reference.png 為視覺參考，刪除 STEP 02/08 與底部向下跳頁按鈕。採桌面全螢幕 16:9，適配 1920×1080 與 1366×768，繁體中文、英文區塊標題。頂部深綠標題 BAC | CAMPAIGN SIMULATOR，右側門市選擇、重設、全螢幕、資料來源。左中右比例 23/54/23，狹窄螢幕可堆疊。
- 左：CAMPAIGN SETTINGS，滑桿、精確輸入、基準標記、情境切換、可收合進階設定。
- 中：LIVE 3D CITY，真實 WebGL 等角微縮城市、門市、道路、樹木、人物、商圈圓及距離標籤；可旋轉、縮放、點人、點門市、重設相機。
- 右：ESTIMATED IMPACT，優先突出潛在買家、預估可覆蓋受眾、年度曝光、增量新客、增量貢獻及主 KPI。其他細節可收合，避免投影字過小。
- 底部：預算使用率、剩餘預算、目標受眾覆蓋率、比較基準方案。無需跳頁。
- 色彩：#193D31 深森林綠、#244B3D KPI、#809B60 橄欖綠、#DFE6D7 城市底、#FCFCF8 米白、#D3A044 琥珀金、#A3A9A0 灰、#B85C50 負值警示。Inter/Noto Sans TC，數字等寬。霧面模型與柔和光影，200–500ms 過渡，不做科幻特效。

## 4. Configure 控制規則
四支主要滑桿：
| 控制 | 初始值 | 範圍與步進 |
|---|---|---|
| 年度預算 | scenarios.base.budget | 0–60,000 USD，100 步進；精確輸入及重設保留原始小數 |
| 半徑 | 20 km | 5–35 km，1 km |
| 潛在買家比例 | 5% | 1–10%，0.5 個百分點 |
| 每人每月曝光頻率 | 1 | 1–5，整數 |
投放期間固定 12 個月。選擇保守、基準、樂觀時整組載入 scenarios 對應參數，保留 scope/radiusKm，將預算重新設為當前設定的完整投放所需成本。手動調整後標示自訂（參考情境）。
門市下拉或美國地圖彈窗可選全部七店或單店；地圖標記使用 stores 的代理座標。切換 scope 保留半徑與其他策略參數，重新設定完整需求預算並明示；重設按鈕恢復全部七店基準20km。若完整需求超過60,000，滑桿上限應動態擴至能容納該值，不可靜默截斷。手動拉動預算則保持其他設定不變。
進階參數預設收合：CPM 2–10、CTR 0.30–0.80%、CVR 0.20–1.00%、增量比例20–70%、首單毛利500–1500、後續毛利0–1000。自訂範圍是敏感度設計，不是信賴區間。首單及後續毛利更改時，grossProfitPerCustomer 同步取兩者和。調整進階參數時保持預算固定。所有輸入驗證有限數值、CPM>0、預算非負、比例0–1、頻率與月份正數。

## 5. Calculation engine（純函數，唯一運算來源）
輸入對應 validation_tests.json 的 input：scope（all 或 storeId）、radiusKm、budget、targetRatio、monthlyFrequency、months、cpm、ctr、cvr、incrementality、firstPurchaseGrossProfit、followUpGrossProfit、grossProfitPerCustomer。輸出欄位與 expected 同名。

```ts
// data 為 geo_targeting_data.json
const matched = data.counties.filter(c =>
  (x.scope === 'all' || c.storeId === x.scope) && c.distanceKm <= x.radiusKm);
const population = [...new Map(matched.map(c => [c.fips, c.population])).values()].reduce((a,b)=>a+b,0);
const potentialBuyers = population * x.targetRatio;
const requiredImpressions = potentialBuyers * x.monthlyFrequency * x.months;
const requiredBudget = requiredImpressions * x.cpm / 1000;
const impressions = Math.min(requiredImpressions, x.budget / x.cpm * 1000);
const spend = impressions * x.cpm / 1000;
const unusedBudget = Math.max(0, x.budget - spend);
const reach = impressions / (x.monthlyFrequency * x.months);
const coverageRatio = potentialBuyers > 0 ? reach / potentialBuyers : 0;
const clicks = impressions * x.ctr;
const attributedNewCustomers = clicks * x.cvr;
const incrementalNewCustomers = attributedNewCustomers * x.incrementality;
const incrementalGrossProfit = incrementalNewCustomers * x.grossProfitPerCustomer;
const netContribution = incrementalGrossProfit - spend;
const impactPercentage = netContribution / data.constants.usAnnualizedGrossProfit * 100;
```
輸出上述17個變數（含 population）。另外 UI 可衍生 budgetUtilization = budget>0 ? spend/budget : 0；新客增幅 = incrementalNewCustomers / 所選 stores 年化新客合計；增量新客成本與每美元回收毛利在分母為零時顯示 N/A。

人口採資料包郡中心門檻，去重 FIPS（保留字串前導零）。5–25km人口不變，26、27、33km跳階；動畫可平滑，數據不得插值。預算不足只降低固定頻率下的等效覆蓋人數；超額預算不自動產生收益。提高頻率不自動提高 CTR/CVR；不得四捨五入新客後才計算毛利；負值不得截斷。主 KPI 分母固定全美20店平均年化毛利，單店模式也不變。KPI 名稱「增量貢獻占全美20店年化毛利比例」，不得稱作企業淨利率、毛利率或 ROI。

## 6. Simulate：即時輸出及預算提示
所有輸出在每次控制變更後即時計算。顯示人口、潛在買家、預估可覆蓋受眾及覆蓋率、年曝光、點擊、歸因新客、增量新客、完整需求預算、預估支出、增量毛利、增量貢獻及主 KPI。金額及人數顯示整數或約數，百分比兩位小數，完整精度可在詳情查看。
- budget < requiredBudget：顯示缺口、覆蓋率與「預算不足以按設定頻率覆蓋全部潛在買家」。
- 約等於需求（0.01 USD 容差）：顯示完整覆蓋。
- budget > requiredBudget：顯示未使用預算，說明已達設定曝光需求。
- 零預算：曝光、覆蓋、新客、貢獻為零，潛在買家保留。
基準比較：依目前 scope 建立20km、base參數、完整需求預算的獨立基準，以同一計算函數得出，顯示原始/自訂/差異（百分比差異為百分點）。不宣稱最高估算利潤為實務最適策略。

## 7. 3D 視覺與互動
使用 Three.js / React Three Fiber、Drei OrbitControls、OrthographicCamera。中央場景是等角霧面微縮城市，門市深綠、住宅與商業建築低飽和、道路及樹木。地面半透明圓與虛線邊界按 radiusKm 統一比例縮放，不能每次重建場景。全區模式標示「7店合計策略｜代表性城市示意」，單店標示 state/county，城市不冒充真實地理。
人物約150–300個輕量化 instance，以固定種子安排位置及受眾排序，依半徑及 targetRatio、coverageRatio 更新狀態：商圈外/一般居民灰色，潛在買家橄欖綠，預算覆蓋受眾金色。受眾是視覺抽樣，不是每個人等於一位真實居民。零預算不顯示金色，不強制顯示成功轉換者。廣告訊號柔和脈衝表示資源配置，頻率提高可加快示意脈衝，不表示必然收到廣告。用圖例及形狀區分狀態，不僅靠顏色。
點人顯示模擬 ID、示意距離、地理資格、模擬TA、是否分配預算、每月頻率、虛構電子產品興趣。明示「模擬受眾，非真實個人資料」。點門市顯示 stores 中歷史顧客數、年化新客、面積及代理位置。全程不得使用真實顧客姓名、生日或位置。

## 8. 資料限制（必須可查看）
門市座標是郡中心代理；人口是半徑內郡中心對應的整郡人口，不是實際圓形商圈居民數。潛在買家比例為假設；reach 是等效覆蓋而非去重實測。CPM/CTR/CVR 與毛利估計沿用 Excel，未在本次獨立驗證外部來源；固定成效模型不包含廣告疲勞、競價變化、邊際報酬遞減。貢獻僅扣媒體費，未扣素材及其他營運費；新客12個月毛利可能跨年認列。人物、城市與廣告訊號都是示意。所有數字為預估而非實際投放成果。資料來源面板引用 JSON source、sourceRows 與各筆 source。

## 9. 技術與交付
React + TypeScript + Vite + CSS/Tailwind + Three.js/R3F/Drei，前端本地運算，無後端、無付費API、無 Gemini API Key。分離 data、engine、state、components、tests；共用單一策略 state。使用 InstancedMesh、穩定材質與模型、避免拖曳時重建 WebGL。提供 WebGL 不可用時的簡化備援圖與完整控制/計算。鍵盤可操作、全螢幕、可重設、數字清晰；錯誤明示不可用假值填補。

## 10. 驗收
將 validation_tests.json 的29組 cases 全部跑過同一純函數，每個 expected 欄位以絕對誤差1e-6（或更嚴格）比對；不得將期望值寫入運算。基準/保守/樂觀 UI 應顯示 +1.76%/+0.83%/+3.10%；基準年度曝光 3,772,171、增量新客約55、增量貢獻 $68,042。確認各門市20/35km人口一致、半徑跳階、零預算、超額預算、雙倍頻率的覆蓋取捨。操作每個控制、人物點擊、相機、切換情境與門市、比較基準、重設、低效能備援。完成實際可運行網站，不只提供設計描述。
優先順序：資料正確性 → 計算引擎 → 控制連動 → 3D → 視覺精修。發現資料或公式差異必須回報，不得為了符合預期而修改原始數據。
