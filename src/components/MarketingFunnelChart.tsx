import type { StrategyInput, StrategyOutput } from '../data/types';
import { formatCurrency, formatInteger } from '../utils/formatters';

interface MarketingFunnelChartProps {
  input: StrategyInput;
  output: StrategyOutput;
  highlighted?: boolean;
}

interface FunnelStage {
  key: string;
  label: string;
  value: number;
  displayValue: string;
  topRatio: number;
  bottomRatio: number;
  fill: string;
  metric1Label?: string;
  metric1Value?: string;
  metric2Label?: string;
  metric2Value?: string;
}

function logWidthRatio(value: number, maxLog: number): number {
  if (value <= 0) return 0.22;
  const ratio = Math.log10(Math.max(1, value)) / Math.max(1, maxLog);
  return Math.max(0.22, Math.min(1, ratio));
}

export function MarketingFunnelChart({
  input,
  output,
  highlighted = false,
}: MarketingFunnelChartProps) {
  const maxLog = Math.log10(Math.max(10, output.population));

  const wPop = 1.0;
  const wBuyers = logWidthRatio(output.potentialBuyers, maxLog);
  const wReach = logWidthRatio(output.reach, maxLog);
  const wClicks = logWidthRatio(output.clicks, maxLog);
  const wAttributed = logWidthRatio(output.attributedNewCustomers, maxLog);
  const wIncremental = logWidthRatio(output.incrementalNewCustomers, maxLog);
  const wBase = Math.max(0.18, wIncremental * 0.86);

  const coverageDisplay =
    output.coverageRatio >= 0.9995
      ? '100%'
      : output.coverageRatio <= 0
        ? '0%'
        : `${(output.coverageRatio * 100).toFixed(1)}%`;

  const cpc = output.clicks > 0 ? output.spend / output.clicks : null;
  const cpa =
    output.attributedNewCustomers > 0
      ? output.spend / output.attributedNewCustomers
      : null;

  const isZeroFlow = output.spend <= 0;
  const activeGreen = '#1D6E4A';
  const mutedGreen = '#6E8C7D';
  const finalGreen = isZeroFlow ? '#4D665B' : '#133428';

  const stages: FunnelStage[] = [
    {
      key: 'population',
      label: '商圈人口',
      value: output.population,
      displayValue: formatInteger(output.population),
      topRatio: wPop,
      bottomRatio: wBuyers,
      fill: activeGreen,
    },
    {
      key: 'buyers',
      label: '目標客群',
      value: output.potentialBuyers,
      displayValue: formatInteger(output.potentialBuyers),
      topRatio: wBuyers,
      bottomRatio: Math.min(wBuyers, wReach),
      fill: activeGreen,
      metric1Label: '占比',
      metric1Value: `${(input.targetRatio * 100).toFixed(1)}%`,
    },
    {
      key: 'reach',
      label: '廣告觸及',
      value: output.reach,
      displayValue: formatInteger(output.reach),
      topRatio: Math.min(wBuyers, wReach),
      bottomRatio: Math.min(wReach, wClicks),
      fill: isZeroFlow ? mutedGreen : activeGreen,
      metric1Label: '涵蓋',
      metric1Value: coverageDisplay,
      metric2Label: 'CPM',
      metric2Value: `$${input.cpm.toFixed(2)}`,
    },
    {
      key: 'clicks',
      label: '廣告點擊',
      value: output.clicks,
      displayValue: formatInteger(output.clicks),
      topRatio: Math.min(wReach, wClicks),
      bottomRatio: Math.min(wClicks, wAttributed),
      fill: isZeroFlow ? mutedGreen : activeGreen,
      metric1Label: 'CTR',
      metric1Value: `${(input.ctr * 100).toFixed(2)}%`,
      metric2Label: 'CPC',
      metric2Value: cpc !== null ? formatCurrency(cpc, 2) : 'N/A',
    },
    {
      key: 'attributed',
      label: '帶動新客',
      value: output.attributedNewCustomers,
      displayValue: formatInteger(output.attributedNewCustomers),
      topRatio: Math.min(wClicks, wAttributed),
      bottomRatio: Math.min(wAttributed, wIncremental),
      fill: isZeroFlow ? mutedGreen : activeGreen,
      metric1Label: 'CVR',
      metric1Value: `${(input.cvr * 100).toFixed(2)}%`,
      metric2Label: 'CPA',
      metric2Value: cpa !== null ? formatCurrency(cpa, 0) : 'N/A',
    },
    {
      key: 'incremental',
      label: '淨增新客',
      value: output.incrementalNewCustomers,
      displayValue: formatInteger(output.incrementalNewCustomers),
      topRatio: Math.min(wAttributed, wIncremental),
      bottomRatio: wBase,
      fill: finalGreen,
      metric1Label: '增量',
      metric1Value: `${(input.incrementality * 100).toFixed(0)}%`,
      metric2Label: 'CAC',
      metric2Value:
        output.costPerIncrementalCustomer !== null
          ? formatCurrency(output.costPerIncrementalCustomer, 0)
          : 'N/A',
    },
  ];

  return (
    <div
      className={`rounded-xl border bg-[#FFFFFF] px-3 py-2.5 transition-all duration-500 ${
        highlighted
          ? 'border-[#809B60] ring-2 ring-[#809B60]/75 shadow-md'
          : 'border-[#DCE4D7]'
      }`}
      aria-label="行銷漏斗"
    >
      {/* Funnel Header */}
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <h3 className="text-xs xl:text-[13px] font-bold text-[#193D31] tracking-wide">
          行銷漏斗
        </h3>
        <span className="text-[11px] text-[#5B7065] font-mono-num whitespace-nowrap">
          年度曝光 {formatInteger(output.impressions)} 次
        </span>
      </div>

      {/* 6 Stacked Logarithmic Trapezoid Rows */}
      <div className="space-y-[2.5px]">
        {stages.map((stage) => {
          const halfTop = (stage.topRatio * 100) / 2;
          const halfBot = (stage.bottomRatio * 100) / 2;
          const x1 = (50 - halfTop).toFixed(2);
          const x2 = (50 + halfTop).toFixed(2);
          const x3 = (50 + halfBot).toFixed(2);
          const x4 = (50 - halfBot).toFixed(2);
          const points = `${x1},0 ${x2},0 ${x3},100 ${x4},100`;

          return (
            <div
              key={stage.key}
              className="grid grid-cols-[54px_minmax(96px,1fr)_minmax(112px,auto)] sm:grid-cols-[58px_minmax(110px,1fr)_138px] lg:grid-cols-[54px_minmax(92px,1fr)_128px] xl:grid-cols-[58px_minmax(126px,1fr)_144px] items-center gap-x-2"
            >
              {/* Left Stage Name */}
              <span className="text-[11px] xl:text-xs font-medium text-[#2F463B] leading-none whitespace-nowrap">
                {stage.label}
              </span>

              {/* Center Trapezoid Shape + Centered White Number */}
              <div className="relative h-[30px] xl:h-[34px] w-full flex items-center justify-center">
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full overflow-visible"
                  aria-hidden="true"
                >
                  <polygon
                    points={points}
                    fill={stage.fill}
                    className="transition-all duration-300 ease-out"
                  />
                </svg>
                <span className="relative z-10 font-mono-num text-[11px] xl:text-xs font-bold text-[#FFFFFF] tracking-tight leading-none select-text">
                  {stage.displayValue}
                </span>
              </div>

              {/* Right Rate & Unit Cost Metrics */}
              <div className="grid grid-cols-[1fr_1fr] items-baseline gap-x-1.5 text-[10px] xl:text-[11px] leading-none">
                {stage.metric1Label ? (
                  <div className="flex items-baseline justify-between gap-1 whitespace-nowrap">
                    <span className="text-[#72847A]">{stage.metric1Label}</span>
                    <span className="font-mono-num font-semibold text-[#1E3B2F]">
                      {stage.metric1Value}
                    </span>
                  </div>
                ) : (
                  <span />
                )}

                {stage.metric2Label ? (
                  <div className="flex items-baseline justify-between gap-1 whitespace-nowrap">
                    <span className="text-[#72847A]">{stage.metric2Label}</span>
                    <span className="font-mono-num font-semibold text-[#1E3B2F]">
                      {stage.metric2Value}
                    </span>
                  </div>
                ) : (
                  <span />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Log-Scale Caption aligned under Funnel Column */}
      <div className="mt-1.5 grid grid-cols-[54px_minmax(96px,1fr)_minmax(112px,auto)] sm:grid-cols-[58px_minmax(110px,1fr)_138px] lg:grid-cols-[54px_minmax(92px,1fr)_128px] xl:grid-cols-[58px_minmax(126px,1fr)_144px] gap-x-2">
        <span />
        <p className="text-center text-[10px] text-[#687B71] leading-none">
          寬度為對數比例
        </p>
        <span />
      </div>
    </div>
  );
}
