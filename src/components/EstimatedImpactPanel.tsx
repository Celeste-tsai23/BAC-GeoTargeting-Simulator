import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, Info } from 'lucide-react';
import { geoData } from '../data';
import type { StrategyInput, StrategyOutput } from '../data/types';
import {
  formatCurrency,
  formatDecimal,
  formatFullPrecision,
  formatInteger,
  formatRatioPercent,
  formatSignedPercentPoints,
} from '../utils/formatters';
import { MarketingFunnelChart } from './MarketingFunnelChart';

export type ImpactHighlightTarget =
  | 'hero_kpi'
  | 'budget_alert'
  | 'budget_exact'
  | 'funnel'
  | null;

interface EstimatedImpactPanelProps {
  input: StrategyInput;
  output: StrategyOutput;
  activeTab?: 'summary' | 'funnel';
  onTabChange?: (tab: 'summary' | 'funnel') => void;
  highlightTarget?: ImpactHighlightTarget;
}

export function EstimatedImpactPanel({
  input,
  output,
  activeTab,
  onTabChange,
  highlightTarget = null,
}: EstimatedImpactPanelProps) {
  const [internalTab, setInternalTab] = useState<'summary' | 'funnel'>('summary');
  const impactTab = activeTab ?? internalTab;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const funnelCardRef = useRef<HTMLDivElement | null>(null);
  const heroKpiRef = useRef<HTMLDivElement | null>(null);
  const statusNoticeRef = useRef<HTMLDivElement | null>(null);

  const isNegativeContribution = output.netContribution < 0;
  const kpiBlockBg = isNegativeContribution ? 'bg-[#B85C50]' : 'bg-[#244B3D]';

  const switchTab = (next: 'summary' | 'funnel') => {
    setInternalTab(next);
    onTabChange?.(next);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  };

  useEffect(() => {
    if (impactTab !== 'summary') return;
    if (highlightTarget === 'funnel') {
      funnelCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else if (highlightTarget === 'hero_kpi') {
      heroKpiRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else if (highlightTarget === 'budget_alert' || highlightTarget === 'budget_exact') {
      statusNoticeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [highlightTarget, impactTab]);

  return (
    <aside
      className="flex flex-col md:h-full bg-[#FCFCF8] rounded-xl border border-[#D4DDD0] overflow-hidden"
      aria-label="預估效益試算"
    >
      {/* Header + Instant View Switcher */}
      <div className="px-3.5 xl:px-4 pt-2.5 pb-2 border-b border-[#E7ECE3] shrink-0">
        <div className="flex items-baseline justify-between gap-1.5">
          <h2 className="font-display text-xs xl:text-sm font-bold tracking-wide text-[#193D31] truncate">
            預估效益試算
          </h2>
          <span className="text-[11px] text-[#5B7065] shrink-0">年度估算</span>
        </div>

        <div className="mt-1.5 grid grid-cols-2 gap-1 p-0.5 bg-[#EAEFE6] rounded-lg">
          <button
            type="button"
            onClick={() => switchTab('summary')}
            className={`py-1.5 md:py-1 text-xs md:text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
              impactTab === 'summary'
                ? 'bg-[#193D31] text-[#FCFCF8]'
                : 'text-[#395347] hover:text-[#193D31]'
            }`}
          >
            效益總覽
          </button>
          <button
            type="button"
            onClick={() => switchTab('funnel')}
            className={`py-1.5 md:py-1 text-xs md:text-[11px] font-semibold rounded-md transition-all cursor-pointer ${
              impactTab === 'funnel'
                ? 'bg-[#193D31] text-[#FCFCF8]'
                : highlightTarget === 'funnel'
                  ? 'bg-[#FFFDF5] text-[#193D31] ring-2 ring-[#809B60]'
                  : 'text-[#395347] hover:text-[#193D31]'
            }`}
          >
            漏斗明細
          </button>
        </div>
      </div>

      {/* Main Scrollable Content */}
      <div
        ref={scrollRef}
        className="flex-1 md:overflow-y-auto bac-scroll px-3 xl:px-3.5 py-2.5 flex flex-col justify-between gap-2.5"
      >
        {impactTab === 'summary' ? (
          <>
            {/* 1. Live Visual Marketing Funnel (Always visible alongside 3D map & KPIs) */}
            <div ref={funnelCardRef}>
              <MarketingFunnelChart
                input={input}
                output={output}
                highlighted={highlightTarget === 'funnel'}
              />
            </div>

            {/* 2. Financial Summary Mini-Grid */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-[#E3EAE0] bg-[#F6F9F3] px-2.5 py-2">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-[11px] font-medium text-[#4A6156]">淨增量貢獻</span>
                  <span className="text-[10px] font-mono-num text-[#667A6F] truncate">
                    毛利 {formatCurrency(output.incrementalGrossProfit)}
                  </span>
                </div>
                <p
                  className={`mt-0.5 font-mono-num text-lg xl:text-xl font-bold leading-tight ${
                    isNegativeContribution ? 'text-[#B85C50]' : 'text-[#193D31]'
                  }`}
                >
                  {formatCurrency(output.netContribution)}
                </p>
              </div>

              <div className="rounded-lg border border-[#E3EAE0] bg-[#F6F9F3] px-2.5 py-2">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-[11px] font-medium text-[#4A6156]">實際媒體費</span>
                  <span className="text-[10px] font-mono-num font-semibold text-[#3C5B44] shrink-0">
                    {output.grossProfitPerDollar !== null
                      ? `投報 ${output.grossProfitPerDollar.toFixed(2)}x`
                      : 'N/A'}
                  </span>
                </div>
                <div className="mt-0.5 flex items-baseline justify-between gap-1">
                  <p className="font-mono-num text-lg xl:text-xl font-bold text-[#193D31] leading-tight">
                    {formatCurrency(output.spend)}
                  </p>
                  <span className="text-[10px] font-mono-num text-[#667A6F] shrink-0">
                    {output.newCustomerLiftRatio !== null
                      ? `新客 +${formatDecimal(output.newCustomerLiftRatio * 100, 1)}%`
                      : ''}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. Hero KPI Block (Mandatory label preserved verbatim) */}
            <div
              ref={heroKpiRef}
              className={`${kpiBlockBg} text-[#FCFCF8] rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3 transition-all duration-500 ${
                highlightTarget === 'hero_kpi' || highlightTarget === 'budget_exact'
                  ? 'scale-[1.02] ring-4 ring-[#809B60]/75 shadow-lg'
                  : ''
              }`}
            >
              <div className="min-w-0">
                <p className="text-[11px] xl:text-xs font-medium text-[#DCE6DF] leading-snug">
                  增量貢獻占全美20店年化毛利比例
                </p>
                <p className="mt-0.5 text-[10px] text-[#C5D5CA] leading-snug">
                  分母：全美 20 店年化毛利 {formatCurrency(geoData.constants.usAnnualizedGrossProfit)}
                </p>
              </div>
              <p className="font-mono-num text-3xl xl:text-[34px] font-bold tracking-tight leading-none shrink-0">
                {formatSignedPercentPoints(output.impactPercentage, 2)}
              </p>
            </div>

            {/* 4. Budget Coverage Status Notice */}
            <div ref={statusNoticeRef}>
              {output.budgetStatus === 'zero' && (
                <div className="flex items-start gap-2 text-[11px] text-[#5B4D35] bg-[#F7F3E8] border border-[#E2D6B8] rounded-lg px-2.5 py-2 leading-snug">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#A57A2A]" />
                  <p>
                    <strong className="text-[#193D31]">尚未編列廣告預算：</strong>
                    曝光、觸及與貢獻皆為 0，商圈潛在客群數維持不變。
                  </p>
                </div>
              )}

              {output.budgetStatus === 'under' && (
                <div
                  className={`flex items-start gap-2 text-[11px] text-[#7A3A32] bg-[#FAF0EE] border rounded-lg px-2.5 py-2 leading-snug transition-all duration-500 ${
                    highlightTarget === 'budget_alert'
                      ? 'border-[#C62828] ring-2 ring-[#E53935]/70 scale-[1.015] shadow-md'
                      : 'border-[#E5C5BF]'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B85C50]" />
                  <p>
                    <strong>預算低於足額門檻：</strong>
                    尚差 <span className="font-mono-num font-semibold">{formatCurrency(output.budgetShortfall)}</span>（目前涵蓋率 {formatRatioPercent(output.coverageRatio, 1)}）。
                  </p>
                </div>
              )}

              {output.budgetStatus === 'exact' && (
                <div
                  className={`flex items-start gap-2 text-[11px] text-[#244B3D] bg-[#EEF4E8] border rounded-lg px-2.5 py-2 leading-snug transition-all duration-500 ${
                    highlightTarget === 'budget_exact'
                      ? 'border-[#527439] ring-2 ring-[#809B60]/80 scale-[1.015] shadow-sm'
                      : 'border-[#CEDCC3]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#668448]" />
                  <p>
                    <strong>已達足額投放門檻：</strong>
                    剛好滿足完整涵蓋所需預算 {formatCurrency(output.requiredBudget, 2)}。
                  </p>
                </div>
              )}

              {output.budgetStatus === 'excess' && (
                <div className="flex items-start gap-2 text-[11px] text-[#5B4D35] bg-[#F8F4E7] border border-[#E3D5AF] rounded-lg px-2.5 py-2 leading-snug">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B8882C]" />
                  <p>
                    <strong className="text-[#193D31]">
                      尚有 {formatCurrency(output.unusedBudget)} 預算未動用：
                    </strong>
                    已達設定曝光上限，多餘預算不會額外計入業績。
                  </p>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Funnel & Exact Precision View */
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-[#E6ECE1]">
              <button
                type="button"
                onClick={() => switchTab('summary')}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#244B3D] hover:text-[#193D31] cursor-pointer py-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>回效益總覽</span>
              </button>
              <span className="font-mono-num text-[11px] font-bold text-[#193D31]">
                {formatSignedPercentPoints(output.impactPercentage, 2)}
              </span>
            </div>

            {/* Conversion Funnel Breakdown */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-[#193D31]">轉換漏斗拆解</p>
              <dl className="space-y-1.5 text-[11px] bg-[#F4F7F0] border border-[#DEE6D8] rounded-lg p-2.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">1. 商圈總人口</dt>
                  <dd className="font-mono-num font-semibold">{formatInteger(output.population)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">2. 目標客群（{(input.targetRatio * 100).toFixed(1)}%）</dt>
                  <dd className="font-mono-num font-semibold">{formatFullPrecision(output.potentialBuyers, 2)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">3. 預估觸及人數</dt>
                  <dd className="font-mono-num font-semibold">{formatFullPrecision(output.reach, 2)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">4. 年度總曝光</dt>
                  <dd className="font-mono-num font-semibold">{formatFullPrecision(output.impressions, 2)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">5. 廣告點擊數（CTR {(input.ctr * 100).toFixed(2)}%）</dt>
                  <dd className="font-mono-num font-semibold">{formatFullPrecision(output.clicks, 2)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">6. 帶動新客數（CVR {(input.cvr * 100).toFixed(2)}%）</dt>
                  <dd className="font-mono-num font-semibold">{formatFullPrecision(output.attributedNewCustomers, 3)}</dd>
                </div>
                <div className="flex justify-between gap-2 pt-1 border-t border-[#DCE4D6]">
                  <dt className="text-[#193D31] font-semibold">7. 淨增新客數（{(input.incrementality * 100).toFixed(0)}%）</dt>
                  <dd className="font-mono-num font-bold text-[#193D31]">{formatFullPrecision(output.incrementalNewCustomers, 4)}</dd>
                </div>
              </dl>
            </div>

            {/* Budget & Unit Economics */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-[#193D31]">預算執行與投報指標</p>
              <dl className="space-y-1.5 text-[11px] bg-[#F4F7F0] border border-[#DEE6D8] rounded-lg p-2.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">足額投放門檻</dt>
                  <dd className="font-mono-num">${formatFullPrecision(output.requiredBudget, 4)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">實際媒體費</dt>
                  <dd className="font-mono-num">${formatFullPrecision(output.spend, 4)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">未動用預算</dt>
                  <dd className="font-mono-num">${formatFullPrecision(output.unusedBudget, 4)}</dd>
                </div>
                <div className="flex justify-between gap-2 pt-1 border-t border-[#DCE4D6]">
                  <dt className="text-[#566C60]">增量毛利</dt>
                  <dd className="font-mono-num">${formatFullPrecision(output.incrementalGrossProfit, 2)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">淨增量貢獻</dt>
                  <dd className={`font-mono-num font-bold ${isNegativeContribution ? 'text-[#B85C50]' : 'text-[#193D31]'}`}>
                    {formatCurrency(output.netContribution, 2)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">淨增新客取得成本（CAC）</dt>
                  <dd className="font-mono-num">
                    {output.costPerIncrementalCustomer !== null
                      ? formatCurrency(output.costPerIncrementalCustomer, 2)
                      : 'N/A'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">每投入 $1 創造毛利</dt>
                  <dd className="font-mono-num">
                    {output.grossProfitPerDollar !== null
                      ? `${output.grossProfitPerDollar.toFixed(2)}x`
                      : 'N/A'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">占群一 7 店年化毛利</dt>
                  <dd className="font-mono-num">
                    {formatSignedPercentPoints(output.groupImpactPercentage, 2)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#566C60]">參考：占全美 2019 年毛利</dt>
                  <dd className="font-mono-num">
                    {formatSignedPercentPoints(output.us2019ImpactPercentage, 2)}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Matched Counties List */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-[#193D31]">
                計入商圈郡別（排除重複，共 {output.matchedCounties.length} 郡）
              </p>
              <div className="bg-[#F4F7F0] border border-[#DEE6D8] rounded-lg p-2.5 space-y-1 text-[10px]">
                {output.matchedCounties.map((c) => (
                  <div key={c.fips} className="flex justify-between gap-2">
                    <span className="truncate text-[#395347]">
                      {c.county}, {c.state} ({c.fips})
                    </span>
                    <span className="font-mono-num font-semibold text-[#193D31] shrink-0">
                      {c.population.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
