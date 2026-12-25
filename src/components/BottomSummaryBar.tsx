import { Scale } from 'lucide-react';
import type { StrategyOutput } from '../data/types';
import {
  formatCurrency,
  formatDeltaPercentagePoints,
  formatRatioPercent,
} from '../utils/formatters';

interface BottomSummaryBarProps {
  output: StrategyOutput;
  baselineOutput: StrategyOutput;
  onOpenComparison: () => void;
}

export function BottomSummaryBar({
  output,
  baselineOutput,
  onOpenComparison,
}: BottomSummaryBarProps) {
  const impactDeltaPp = output.impactPercentage - baselineOutput.impactPercentage;
  const utilizationPct = Math.min(100, Math.max(0, output.budgetUtilization * 100));
  const coveragePct = Math.min(100, Math.max(0, output.coverageRatio * 100));

  return (
    <footer
      className="px-3.5 sm:px-4 py-2.5 bg-[#FCFCF8] md:border-t md:border-[#D4DDD0] shrink-0"
      aria-label="投放摘要與方案比較"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
        {/* 1. Budget Utilization */}
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="text-[#4A6156] font-medium">預算執行率</span>
            <span className="font-mono-num font-bold text-[#193D31]">
              {formatRatioPercent(output.budgetUtilization, 1)}
            </span>
          </div>
          <div className="h-1.5 w-full bg-[#E3EAE0] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#244B3D] transition-all duration-300"
              style={{ width: `${utilizationPct}%` }}
            />
          </div>
        </div>

        {/* 2. Unused Budget */}
        <div className="flex items-baseline justify-between gap-2 lg:px-4 lg:border-l lg:border-[#E4EAE0]">
          <span className="text-xs text-[#4A6156] font-medium">未動用預算</span>
          <span
            className={`font-mono-num text-base font-bold ${
              output.unusedBudget > 0.01 ? 'text-[#A0721F]' : 'text-[#193D31]'
            }`}
          >
            {formatCurrency(output.unusedBudget)}
          </span>
        </div>

        {/* 3. Audience Coverage Ratio */}
        <div className="flex flex-col gap-1 lg:px-4 lg:border-l lg:border-[#E4EAE0]">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="text-[#4A6156] font-medium">目標客群涵蓋率</span>
            <span
              className={`font-mono-num font-bold ${
                output.coverageRatio < 0.999 ? 'text-[#A0721F]' : 'text-[#193D31]'
              }`}
            >
              {formatRatioPercent(output.coverageRatio, 1)}
            </span>
          </div>
          <div className="h-1.5 w-full bg-[#E3EAE0] rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                output.coverageRatio < 0.999 ? 'bg-[#D3A044]' : 'bg-[#809B60]'
              }`}
              style={{ width: `${coveragePct}%` }}
            />
          </div>
        </div>

        {/* 4. Compare Baseline Action */}
        <div className="flex items-center justify-end lg:pl-4 lg:border-l lg:border-[#E4EAE0]">
          <button
            type="button"
            onClick={onOpenComparison}
            className="w-full lg:w-auto min-h-[42px] md:min-h-0 inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#FCFCF8] bg-[#193D31] hover:bg-[#244B3D] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>與基準方案比較</span>
            <span className="font-mono-num text-[11px] text-[#DCE6DF] border-l border-white/20 pl-2">
              {formatDeltaPercentagePoints(impactDeltaPp, 2)}
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}
