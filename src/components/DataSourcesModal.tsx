import { useState } from 'react';
import { X } from 'lucide-react';
import { geoData } from '../data';
import { formatCurrency, formatInteger } from '../utils/formatters';

interface DataSourcesModalProps {
  open: boolean;
  onClose: () => void;
}

type ModalTab = 'limitations' | 'stores' | 'benchmarks';

export function DataSourcesModal({ open, onClose }: DataSourcesModalProps) {
  const [tab, setTab] = useState<ModalTab>('limitations');

  if (!open) return null;

  const externalBenchmarks = geoData.sourceRows['外部_廣告基準'] ?? [];
  const newCustomerBaseline = geoData.sourceRows['新客基準'] ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#193D31]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="資料來源、公式與模型限制"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[#FCFCF8] border border-[#CBD4C3] rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-[#193D31] text-[#FCFCF8] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold tracking-wide">
              模型假設、資料來源與分析限制
            </h3>
            <p className="text-[11px] text-[#C8D8CE] mt-0.5">
              {geoData.source.file} · {geoData.source.version}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#DCE6DF] hover:text-white rounded-md hover:bg-white/10 cursor-pointer"
            aria-label="關閉視窗"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Tab Bar */}
        <div className="px-5 pt-3 border-b border-[#E3EAE0] flex items-center gap-2 bg-[#F4F7F0]">
          {[
            { id: 'limitations' as ModalTab, label: '分析限制與方法說明' },
            { id: 'stores' as ModalTab, label: '門市與 11 郡人口清單' },
            { id: 'benchmarks' as ModalTab, label: '廣告基準與歷史指標' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === item.id
                  ? 'border-[#193D31] text-[#193D31]'
                  : 'border-transparent text-[#5D7267] hover:text-[#193D31]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto bac-scroll text-xs text-[#264236] space-y-4">
          {tab === 'limitations' && (
            <>
              <div className="bg-[#F3F6EE] border border-[#D8E1D2] rounded-lg p-3.5 space-y-1.5">
                <p className="font-bold text-[#193D31]">原始資料來源</p>
                <p>檔案名稱：{geoData.source.file}</p>
                <p>版本編號：{geoData.source.version}</p>
                <p className="font-mono-num text-[11px] text-[#5B7065] break-all">
                  SHA-256：{geoData.source.sha256}
                </p>
              </div>

              <div className="space-y-2.5 leading-relaxed">
                <h4 className="font-bold text-[#193D31] text-sm">重要假設與評估限制</h4>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>以郡中心作為門市代理點與人口口徑：</strong>
                    門市座標係以所屬郡中心點代理；半徑內人口按郡中心距離門檻（distanceKm ≤ radiusKm）計入整郡人口並依 FIPS 去重，非實際圓形商圈內之精確居住人口，故 5–25 km 人口維持不變，於 26、27、33 km 才會跳升。
                  </li>
                  <li>
                    <strong>潛在客群與等效觸及定義：</strong>
                    潛在客群占比（TA）為商業估算假設；預估觸及人數（reach）為固定曝光頻次下的等效受眾規模，並非廣告平台實際去重後之觸及數據。
                  </li>
                  <li>
                    <strong>固定成效假設與線性模型限制：</strong>
                    CPM、CTR、CVR、增量歸因比例與單客毛利皆直接引用原始 Excel 資料包，未另行查核外部文獻。此模型採固定比例線性試算，未納入廣告疲勞、競價成本上升或邊際報酬遞減。
                  </li>
                  <li>
                    <strong>財務貢獻計算口徑：</strong>
                    淨增量貢獻僅扣除媒體投放費用，尚未計入素材製作、代理商或營運管理成本；新客首年回購毛利亦可能跨年度認列。主指標分母一律固定為全美 20 店年化毛利（{formatCurrency(geoData.constants.usAnnualizedGrossProfit, 2)}），切換單店試算時分母維持不變。
                  </li>
                  <li>
                    <strong>互動規則與 3D 視覺化聲明：</strong>
                    滑桿上下限、預算約束與等效覆蓋皆為本試算儀表板之互動規則，非 Excel 實證結果。中央 3D 商圈、人物分布與廣告覆蓋動畫僅供策略視覺示意，不含任何真實顧客個資；所有試算數據均為預估值，非實際投放成效。
                  </li>
                </ul>
              </div>
            </>
          )}

          {tab === 'stores' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-[#193D31] mb-2">
                  商圈郡清單（共 {geoData.counties.length} 筆，計算時以字串 FIPS 去重）
                </h4>
                <div className="overflow-x-auto border border-[#D8E1D2] rounded-lg">
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-[#EEF2E9] text-[#244B3D]">
                      <tr>
                        <th className="px-3 py-2 text-left">對應門市</th>
                        <th className="px-3 py-2 text-left">郡 / 州</th>
                        <th className="px-3 py-2 text-left">FIPS</th>
                        <th className="px-3 py-2 text-right">距離 (km)</th>
                        <th className="px-3 py-2 text-right">郡人口</th>
                        <th className="px-3 py-2 text-left">資料來源列</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7ECE3]">
                      {geoData.counties.map((c) => (
                        <tr key={`${c.storeId}-${c.fips}`}>
                          <td className="px-3 py-1.5 font-medium">{c.storeId}</td>
                          <td className="px-3 py-1.5">
                            {c.county}, {c.state}
                          </td>
                          <td className="px-3 py-1.5 font-mono-num">{c.fips}</td>
                          <td className="px-3 py-1.5 text-right font-mono-num">
                            {c.distanceKm.toFixed(2)}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono-num">
                            {formatInteger(c.population)}
                          </td>
                          <td className="px-3 py-1.5 text-[11px] text-[#5B7065]">{c.source}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#193D31] mb-2">
                  費米三情境來源（{geoData.scenarios.base.source} 等）
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(['conservative', 'base', 'optimistic'] as const).map((k) => {
                    const s = geoData.scenarios[k];
                    const name = k === 'conservative' ? '保守' : k === 'base' ? '基準' : '樂觀';
                    return (
                      <div
                        key={k}
                        className="p-3 bg-[#F5F8F1] border border-[#DCE4D6] rounded-lg space-y-1 font-mono-num text-[11px]"
                      >
                        <p className="font-sans font-bold text-xs text-[#193D31]">
                          {name}情境 · {s.source}
                        </p>
                        <p>鎖定比例：{(s.targetRatio * 100).toFixed(1)}% · CPM：${s.cpm}</p>
                        <p>
                          CTR：{(s.ctr * 100).toFixed(2)}% · CVR：{(s.cvr * 100).toFixed(2)}%
                        </p>
                        <p>
                          增量比例：{(s.incrementality * 100).toFixed(0)}% · 每客毛利：${s.grossProfitPerCustomer}
                        </p>
                        <p>20km 基準預算：${s.budget.toFixed(2)}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'benchmarks' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-[#193D31] mb-2">新客基準（Excel 工作表：新客基準）</h4>
                <div className="overflow-x-auto border border-[#D8E1D2] rounded-lg">
                  <table className="w-full text-[11px] border-collapse">
                    <thead className="bg-[#EEF2E9] text-[#244B3D]">
                      <tr>
                        <th className="px-3 py-2 text-left">項目</th>
                        <th className="px-3 py-2 text-right">數值</th>
                        <th className="px-3 py-2 text-left">說明</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7ECE3]">
                      {newCustomerBaseline.slice(1).map((row, idx) => {
                        if (!row[0]) return null;
                        return (
                          <tr key={idx}>
                            <td className="px-3 py-1.5 font-medium">{String(row[0])}</td>
                            <td className="px-3 py-1.5 text-right font-mono-num">
                              {typeof row[1] === 'number'
                                ? row[2] === '%'
                                  ? `${(row[1] * 100).toFixed(2)}%`
                                  : row[2] === '$'
                                    ? formatCurrency(row[1], 2)
                                    : row[1].toLocaleString('en-US', { maximumFractionDigits: 2 })
                                : String(row[1] ?? '—')}
                            </td>
                            <td className="px-3 py-1.5 text-[#566C60]">{String(row[3] ?? '—')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#193D31] mb-2">
                  外部廣告基準（Excel 工作表：外部_廣告基準）
                </h4>
                <div className="overflow-x-auto border border-[#D8E1D2] rounded-lg">
                  <table className="w-full text-[11px] border-collapse">
                    <thead className="bg-[#EEF2E9] text-[#244B3D]">
                      <tr>
                        <th className="px-3 py-2 text-left">參數</th>
                        <th className="px-3 py-2 text-left">數值</th>
                        <th className="px-3 py-2 text-left">採用方式</th>
                        <th className="px-3 py-2 text-left">來源</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7ECE3]">
                      {externalBenchmarks.slice(1).map((row, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-1.5 font-medium">{String(row[0] ?? '')}</td>
                          <td className="px-3 py-1.5">{String(row[1] ?? '')}</td>
                          <td className="px-3 py-1.5 text-[#3F5C4A]">{String(row[2] ?? '')}</td>
                          <td className="px-3 py-1.5 text-[#566C60]">
                            {String(row[3] ?? '')} ({String(row[4] ?? '')})
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
