import { X } from 'lucide-react';
import { getStoreById } from '../data';
import type { StrategyInput, StrategyOutput } from '../data/types';
import {
  formatCurrency,
  formatDecimal,
  formatDeltaPercentagePoints,
  formatInteger,
  formatRatioPercent,
  formatSignedCurrency,
  formatSignedPercentPoints,
} from '../utils/formatters';

interface BaselineComparisonModalProps {
  open: boolean;
  currentInput: StrategyInput;
  currentOutput: StrategyOutput;
  baselineInput: StrategyInput;
  baselineOutput: StrategyOutput;
  onClose: () => void;
}

export function BaselineComparisonModal({
  open,
  currentInput,
  currentOutput,
  baselineInput,
  baselineOutput,
  onClose,
}: BaselineComparisonModalProps) {
  if (!open) return null;

  const store = getStoreById(currentInput.scope);
  const scopeLabel = store ? `${store.state}（${store.county}）` : '群一全部 7 店';

  const rows: Array<{
    label: string;
    baseline: string;
    current: string;
    delta: string;
    deltaClass?: string;
  }> = [
    {
      label: '投放半徑',
      baseline: `${baselineInput.radiusKm} km`,
      current: `${currentInput.radiusKm} km`,
      delta: `${currentInput.radiusKm - baselineInput.radiusKm >= 0 ? '+' : ''}${currentInput.radiusKm - baselineInput.radiusKm} km`,
    },
    {
      label: '商圈人口（排除重複郡）',
      baseline: formatInteger(baselineOutput.population),
      current: formatInteger(currentOutput.population),
      delta: `${currentOutput.population - baselineOutput.population >= 0 ? '+' : ''}${formatInteger(currentOutput.population - baselineOutput.population)}`,
    },
    {
      label: '潛在客群數',
      baseline: `${formatInteger(baselineOutput.potentialBuyers)} 人`,
      current: `${formatInteger(currentOutput.potentialBuyers)} 人`,
      delta: `${currentOutput.potentialBuyers - baselineOutput.potentialBuyers >= 0 ? '+' : ''}${formatInteger(currentOutput.potentialBuyers - baselineOutput.potentialBuyers)} 人`,
    },
    {
      label: '預估觸及人數',
      baseline: `${formatInteger(baselineOutput.reach)} 人`,
      current: `${formatInteger(currentOutput.reach)} 人`,
      delta: `${currentOutput.reach - baselineOutput.reach >= 0 ? '+' : ''}${formatInteger(currentOutput.reach - baselineOutput.reach)} 人`,
    },
    {
      label: '目標客群涵蓋率',
      baseline: formatRatioPercent(baselineOutput.coverageRatio, 1),
      current: formatRatioPercent(currentOutput.coverageRatio, 1),
      delta: formatDeltaPercentagePoints(
        (currentOutput.coverageRatio - baselineOutput.coverageRatio) * 100,
        1
      ),
    },
    {
      label: '年度總曝光',
      baseline: formatInteger(baselineOutput.impressions),
      current: formatInteger(currentOutput.impressions),
      delta: `${currentOutput.impressions - baselineOutput.impressions >= 0 ? '+' : ''}${formatInteger(currentOutput.impressions - baselineOutput.impressions)}`,
    },
    {
      label: '編列預算 / 實際媒體費',
      baseline: `${formatCurrency(baselineInput.budget)} / ${formatCurrency(baselineOutput.spend)}`,
      current: `${formatCurrency(currentInput.budget)} / ${formatCurrency(currentOutput.spend)}`,
      delta: formatSignedCurrency(currentOutput.spend - baselineOutput.spend),
    },
    {
      label: '淨增新客數',
      baseline: `${formatDecimal(baselineOutput.incrementalNewCustomers, 2)} 人`,
      current: `${formatDecimal(currentOutput.incrementalNewCustomers, 2)} 人`,
      delta: `${currentOutput.incrementalNewCustomers - baselineOutput.incrementalNewCustomers >= 0 ? '+' : ''}${formatDecimal(currentOutput.incrementalNewCustomers - baselineOutput.incrementalNewCustomers, 2)} 人`,
    },
    {
      label: '增量毛利',
      baseline: formatCurrency(baselineOutput.incrementalGrossProfit),
      current: formatCurrency(currentOutput.incrementalGrossProfit),
      delta: formatSignedCurrency(
        currentOutput.incrementalGrossProfit - baselineOutput.incrementalGrossProfit
      ),
    },
    {
      label: '淨增量貢獻（扣除媒體費）',
      baseline: formatCurrency(baselineOutput.netContribution),
      current: formatCurrency(currentOutput.netContribution),
      delta: formatSignedCurrency(
        currentOutput.netContribution - baselineOutput.netContribution
      ),
      deltaClass:
        currentOutput.netContribution - baselineOutput.netContribution < 0
          ? 'text-[#B85C50] font-bold'
          : 'text-[#244B3D] font-bold',
    },
    {
      label: '增量貢獻占全美20店年化毛利比例',
      baseline: formatSignedPercentPoints(baselineOutput.impactPercentage, 2),
      current: formatSignedPercentPoints(currentOutput.impactPercentage, 2),
      delta: formatDeltaPercentagePoints(
        currentOutput.impactPercentage - baselineOutput.impactPercentage,
        2
      ),
      deltaClass:
        currentOutput.impactPercentage - baselineOutput.impactPercentage < 0
          ? 'text-[#B85C50] font-bold'
          : 'text-[#244B3D] font-bold',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#193D31]/45 p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="方案效益比較"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[#FCFCF8] border border-[#CBD4C3] rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[90dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 bg-[#193D31] text-[#FCFCF8] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold tracking-wide truncate">
              方案效益比較：{scopeLabel}
            </h3>
            <p className="text-[11px] text-[#C8D8CE] mt-0.5">
              基準方案採相同門市範圍，套用「20 km・基準情境・足額預算」計算。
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

        <div className="p-3.5 sm:p-5 overflow-y-auto bac-scroll space-y-4">
          <div className="overflow-x-auto border border-[#D8E1D2] rounded-lg">
            <table className="w-full min-w-[460px] text-xs text-left border-collapse">
              <thead className="bg-[#EEF2E9] text-[#244B3D]">
                <tr>
                  <th className="px-3 sm:px-3.5 py-2.5 font-semibold">項目</th>
                  <th className="px-3 sm:px-3.5 py-2.5 font-semibold text-right">
                    基準方案（20 km）
                  </th>
                  <th className="px-3 sm:px-3.5 py-2.5 font-semibold text-right">目前方案</th>
                  <th className="px-3 sm:px-3.5 py-2.5 font-semibold text-right">增減差異</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7ECE3]">
                {rows.map((r) => (
                  <tr key={r.label} className="hover:bg-[#F5F8F1]">
                    <td className="px-3 sm:px-3.5 py-2.5 font-medium text-[#193D31]">{r.label}</td>
                    <td className="px-3 sm:px-3.5 py-2.5 text-right font-mono-num text-[#4A6156]">
                      {r.baseline}
                    </td>
                    <td className="px-3 sm:px-3.5 py-2.5 text-right font-mono-num font-semibold text-[#193D31]">
                      {r.current}
                    </td>
                    <td
                      className={`px-3 sm:px-3.5 py-2.5 text-right font-mono-num ${
                        r.deltaClass ?? 'text-[#3D574A]'
                      }`}
                    >
                      {r.delta}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] text-[#5B7065] bg-[#F1F5ED] border border-[#DCE4D6] rounded-lg px-3.5 py-2.5 leading-relaxed">
            註：比率項目差異以百分點（pp）表示。本試算採固定轉換率估算，未計入廣告疲勞、競價波動或邊際報酬遞減，實際投放仍須視通路成效滾動調整。
          </p>
        </div>
      </div>
    </div>
  );
}
