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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#193D31]/45 p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="資料來源與試算假設"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[#FCFCF8] border border-[#CBD4C3] rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[88dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 bg-[#193D31] text-[#FCFCF8] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold tracking-wide truncate">
              資料來源與試算假設
            </h3>
            <p className="text-[11px] text-[#C8D8CE] mt-0.5 truncate">
              {geoData.source.file} · {geoData.source.version}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#DCE6DF] hover:text-white rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
            aria-label="關閉視窗"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Tab Bar */}
        <div className="px-3 sm:px-5 pt-2.5 border-b border-[#E3EAE0] flex items-center gap-1 sm:gap-2 bg-[#F4F7F0] overflow-x-auto shrink-0">
          {[
            { id: 'limitations' as ModalTab, label: '假設與限制' },
            { id: 'stores' as ModalTab, label: '門市與郡人口' },
            { id: 'benchmarks' as ModalTab, label: '基準參數表' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'border-[#193D31] text-[#193D31]'
                  : 'border-transparent text-[#5D7267] hover:text-[#193D31]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-3.5 sm:p-5 overflow-y-auto bac-scroll text-xs text-[#264236] space-y-4">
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
                <h4 className="font-bold text-[#193D31] text-sm">主要試算假設與評估限制</h4>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>門市定位與人口計算口徑：</strong>
                    各店座標以所屬郡中心作為定位基準；半徑內人口依郡中心距離門檻（distanceKm ≤ radiusKm）整郡計入並依 FIPS 排除重複，並非精確圓形半徑內的實住人口，因此 5–25 km 人口維持不變，半徑擴大至 26、27、33 km 時才會併入鄰近郡人口。
                  </li>
                  <li>
                    <strong>目標客群與觸及人數口徑：</strong>
                    目標客群占比（TA）為商業估算值；預估觸及人數是依固定月曝光次數推算的等效規模，與廣告平台實際去重觸及數可能略有落差。
                  </li>
                  <li>
                    <strong>固定轉換率與線性估算限制：</strong>
                    CPM、CTR、CVR、淨增歸因比例與單客毛利皆直接引用原始試算資料。本試算採固定比率推估，未計入廣告疲勞、競價成本波動或邊際報酬遞減。
                  </li>
                  <li>
                    <strong>財務貢獻計算基準：</strong>
                    淨增量貢獻僅扣除媒體投放費用，未計入素材製作、代理商服務費或營運管理成本；首年回購毛利亦可能跨年度認列。主指標分母一律固定為全美 20 店年化毛利（{formatCurrency(geoData.constants.usAnnualizedGrossProfit, 2)}），切換單店時分母不變。
                  </li>
                  <li>
                    <strong>互動調整與 3D 畫面說明：</strong>
                    各項拉桿上下限與足額預算規則供提案試算與情境比較用。3D 商圈建築、人流動態與顏色標記為策略示意畫面，不含任何真實顧客個資；所有試算數字皆為預估值，非實際投放結案績效。
                  </li>
                </ul>
              </div>
            </>
          )}

          {tab === 'stores' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-[#193D31] mb-2">
                  商圈郡人口清單（共 {geoData.counties.length} 筆，依 FIPS 排除重複計算）
                </h4>
                <div className="overflow-x-auto border border-[#D8E1D2] rounded-lg">
                  <table className="w-full min-w-[520px] text-xs border-collapse">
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
                  三情境基準參數（{geoData.scenarios.base.source} 等）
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
                        <p>目標占比：{(s.targetRatio * 100).toFixed(1)}% · CPM：${s.cpm}</p>
                        <p>
                          CTR：{(s.ctr * 100).toFixed(2)}% · CVR：{(s.cvr * 100).toFixed(2)}%
                        </p>
                        <p>
                          淨增比例：{(s.incrementality * 100).toFixed(0)}% · 單客毛利：${s.grossProfitPerCustomer}
                        </p>
                        <p>20 km 基準預算：${s.budget.toFixed(2)}</p>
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
                <h4 className="font-bold text-[#193D31] mb-2">新客基準（工作表：新客基準）</h4>
                <div className="overflow-x-auto border border-[#D8E1D2] rounded-lg">
                  <table className="w-full min-w-[460px] text-[11px] border-collapse">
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
                  外部廣告基準（工作表：外部_廣告基準）
                </h4>
                <div className="overflow-x-auto border border-[#D8E1D2] rounded-lg">
                  <table className="w-full min-w-[480px] text-[11px] border-collapse">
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
