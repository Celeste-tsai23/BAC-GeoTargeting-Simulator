import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { geoData, getRadiusStepThresholds } from '../data';
import type { ScenarioKey, StrategyInput, StrategyOutput } from '../data/types';
import { BUDGET_EXACT_TOLERANCE_USD } from '../engine/calculator';
import { formatCurrency } from '../utils/formatters';

interface CampaignSettingsPanelProps {
  input: StrategyInput;
  output: StrategyOutput;
  baselineBudget: number;
  referenceScenario: ScenarioKey;
  isCustom: boolean;
  budgetSliderMax: number;
  budgetNotice: string | null;
  onSelectScenario: (key: ScenarioKey) => void;
  onUpdateBudget: (val: number) => void;
  onMatchRequiredBudget: () => void;
  onUpdateRadiusKm: (val: number) => void;
  onUpdateTargetRatio: (val: number) => void;
  onUpdateMonthlyFrequency: (val: number) => void;
  onUpdateAdvancedParam: (
    field:
      | 'cpm'
      | 'ctr'
      | 'cvr'
      | 'incrementality'
      | 'firstPurchaseGrossProfit'
      | 'followUpGrossProfit',
    val: number
  ) => void;
  onResetAdvancedParams: () => void;
  onDismissBudgetNotice: () => void;
  activeTab?: 'core' | 'advanced';
  onTabChange?: (tab: 'core' | 'advanced') => void;
  highlightBudgetMatch?: boolean;
}

const SCENARIO_LABELS: Record<ScenarioKey, string> = {
  conservative: '保守',
  base: '基準',
  optimistic: '樂觀',
};

function sliderTrackStyle(value: number, min: number, max: number) {
  const pct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;
  return {
    background: `linear-gradient(to right, #809B60 0%, #809B60 ${pct}%, #DDE3D7 ${pct}%, #DDE3D7 100%)`,
  };
}

export function CampaignSettingsPanel({
  input,
  output,
  baselineBudget,
  referenceScenario,
  isCustom,
  budgetSliderMax,
  budgetNotice,
  onSelectScenario,
  onUpdateBudget,
  onMatchRequiredBudget,
  onUpdateRadiusKm,
  onUpdateTargetRatio,
  onUpdateMonthlyFrequency,
  onUpdateAdvancedParam,
  onResetAdvancedParams,
  onDismissBudgetNotice,
  activeTab,
  onTabChange,
  highlightBudgetMatch = false,
}: CampaignSettingsPanelProps) {
  const [internalTab, setInternalTab] = useState<'core' | 'advanced'>('core');
  const settingsTab = activeTab ?? internalTab;
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const stepThresholds = useMemo(
    () => getRadiusStepThresholds(input.scope),
    [input.scope]
  );

  const refSc = geoData.scenarios[referenceScenario];
  const isAdvancedModified =
    Math.abs(input.cpm - refSc.cpm) > 1e-6 ||
    Math.abs(input.ctr - refSc.ctr) > 1e-6 ||
    Math.abs(input.cvr - refSc.cvr) > 1e-6 ||
    Math.abs(input.incrementality - refSc.incrementality) > 1e-6 ||
    input.firstPurchaseGrossProfit !== refSc.firstPurchaseGrossProfit ||
    input.followUpGrossProfit !== refSc.followUpGrossProfit;

  const budgetDiffFromRequired = Math.abs(input.budget - output.requiredBudget);
  const needsMatchButton = budgetDiffFromRequired > BUDGET_EXACT_TOLERANCE_USD;

  const baselineBudgetPct = Math.min(
    100,
    Math.max(0, (baselineBudget / budgetSliderMax) * 100)
  );
  const requiredBudgetPct = Math.min(
    100,
    Math.max(0, (output.requiredBudget / budgetSliderMax) * 100)
  );
  const baselineRadiusPct = ((20 - 5) / (35 - 5)) * 100;
  const baselineRatioPct = ((0.05 - 0.01) / (0.1 - 0.01)) * 100;
  const baselineFreqPct = ((1 - 1) / (5 - 1)) * 100;

  const switchTab = (next: 'core' | 'advanced') => {
    setInternalTab(next);
    onTabChange?.(next);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  };

  const commitBudgetEdit = () => {
    const parsed = Number(budgetDraft.replace(/,/g, '').trim());
    if (Number.isFinite(parsed) && parsed >= 0) {
      onUpdateBudget(parsed);
    }
    setEditingBudget(false);
  };

  return (
    <aside
      className="flex flex-col h-full bg-[#FCFCF8] rounded-xl border border-[#D4DDD0] overflow-hidden"
      aria-label="投放條件設定"
    >
      {/* Panel Header */}
      <div className="px-3.5 xl:px-4 pt-3 pb-2.5 border-b border-[#E7ECE3] shrink-0">
        <div className="flex items-baseline justify-between gap-1.5">
          <h2 className="font-display text-xs xl:text-sm font-bold tracking-wide text-[#193D31] truncate">
            投放條件設定
          </h2>
          <span className="text-[11px] font-medium text-[#546A5F] truncate shrink-0">
            {isCustom
              ? `自訂條件（參考：${SCENARIO_LABELS[referenceScenario]}）`
              : `${SCENARIO_LABELS[referenceScenario]}情境`}
          </span>
        </div>

        {/* 3-Way Scenario Segmented Control */}
        <div
          className="mt-2 grid grid-cols-3 gap-1 p-1 bg-[#EAEFE6] rounded-lg"
          role="group"
          aria-label="情境切換"
        >
          {(['conservative', 'base', 'optimistic'] as ScenarioKey[]).map((key) => {
            const active = !isCustom && referenceScenario === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectScenario(key)}
                className={`py-2 md:py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#193D31] text-[#FCFCF8] shadow-xs'
                    : 'text-[#395347] hover:text-[#193D31] hover:bg-[#FCFCF8]/70'
                }`}
              >
                {SCENARIO_LABELS[key]}
              </button>
            );
          })}
        </div>

        {/* Instant View Switcher: Core Strategy | Advanced Sensitivity */}
        <div className="mt-2 grid grid-cols-2 gap-1 border-t border-[#E8EEE4] pt-2">
          <button
            type="button"
            onClick={() => switchTab('core')}
            className={`py-1.5 md:py-1 text-xs md:text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
              settingsTab === 'core'
                ? 'bg-[#DCE6D6] text-[#193D31]'
                : 'text-[#556B60] hover:text-[#193D31] hover:bg-[#F2F6EE]'
            }`}
          >
            主要設定
          </button>
          <button
            type="button"
            onClick={() => switchTab('advanced')}
            className={`inline-flex items-center justify-center gap-1 py-1.5 md:py-1 text-xs md:text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
              settingsTab === 'advanced'
                ? 'bg-[#DCE6D6] text-[#193D31]'
                : 'text-[#556B60] hover:text-[#193D31] hover:bg-[#F2F6EE]'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>進階參數{isAdvancedModified ? ' *' : ''}</span>
          </button>
        </div>

        {budgetNotice && (
          <div className="mt-2 flex items-start justify-between gap-2 text-[11px] text-[#244B3D] bg-[#EDF2E7] border border-[#CFD9C7] rounded-md px-2.5 py-1.5 leading-snug">
            <span>{budgetNotice}</span>
            <button
              type="button"
              onClick={onDismissBudgetNotice}
              className="text-[#566C60] hover:text-[#193D31] shrink-0 font-semibold cursor-pointer px-1"
              aria-label="關閉提示"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Body */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto bac-scroll px-3.5 xl:px-4 py-3">
        {settingsTab === 'core' ? (
          <div className="space-y-4">
            {/* 1. Annual Budget */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="slider-budget" className="text-xs font-medium text-[#4A6156]">
                  年度廣告預算（美元）
                </label>
                {needsMatchButton && (
                  <button
                    type="button"
                    onClick={onMatchRequiredBudget}
                    className={`text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-all ${
                      highlightBudgetMatch
                        ? 'px-2 py-0.5 rounded bg-[#193D31] text-[#FCFCF8] ring-2 ring-[#809B60] shadow-sm'
                        : 'text-[#244B3D] underline underline-offset-2 hover:text-[#193D31]'
                    }`}
                  >
                    帶入足額預算
                  </button>
                )}
              </div>

              <div className="mt-1 flex items-center justify-between gap-2">
                {editingBudget ? (
                  <input
                    type="number"
                    min={0}
                    step="any"
                    autoFocus
                    value={budgetDraft}
                    onChange={(e) => setBudgetDraft(e.target.value)}
                    onBlur={commitBudgetEdit}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitBudgetEdit();
                      if (e.key === 'Escape') setEditingBudget(false);
                    }}
                    aria-label="直接輸入年度預算金額"
                    className="w-full font-mono-num text-xl font-bold text-[#193D31] bg-white border border-[#809B60] rounded px-2 py-0.5 focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setBudgetDraft(String(Number(input.budget.toFixed(3))));
                      setEditingBudget(true);
                    }}
                    title="點擊可直接輸入金額"
                    className="font-mono-num text-xl xl:text-2xl font-bold text-[#193D31] tracking-tight hover:text-[#244B3D] text-left cursor-text"
                  >
                    {formatCurrency(input.budget)}
                  </button>
                )}
                <span className="text-[11px] font-mono-num text-[#62766B] shrink-0">
                  足額 {formatCurrency(output.requiredBudget)}
                </span>
              </div>

              <div className="relative mt-2 pt-1.5 pb-1.5">
                <input
                  id="slider-budget"
                  type="range"
                  min={0}
                  max={budgetSliderMax}
                  step={100}
                  value={Math.min(budgetSliderMax, input.budget)}
                  onChange={(e) => onUpdateBudget(Number(e.target.value))}
                  style={sliderTrackStyle(input.budget, 0, budgetSliderMax)}
                  className="bac-slider relative z-10"
                />
                <div
                  className="pointer-events-none absolute top-0.5 w-0.5 h-4 bg-[#193D31]/45"
                  style={{ left: `${baselineBudgetPct}%` }}
                  title={`20 km 基準預算 ${formatCurrency(baselineBudget)}`}
                />
                {needsMatchButton && (
                  <div
                    className="pointer-events-none absolute top-0.5 w-0.5 h-4 bg-[#D3A044]"
                    style={{ left: `${requiredBudgetPct}%` }}
                    title={`目前條件足額預算 ${formatCurrency(output.requiredBudget)}`}
                  />
                )}
              </div>
              <div className="flex justify-between text-[10px] font-mono-num text-[#6A7D72]">
                <span>$0</span>
                <span>基準 {formatCurrency(baselineBudget)}</span>
                <span>{formatCurrency(budgetSliderMax)}</span>
              </div>
            </div>

            {/* 2. Target Radius */}
            <div className="pt-2.5 border-t border-[#EDF1E9]">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="slider-radius" className="text-xs font-medium text-[#4A6156]">
                  投放半徑
                </label>
                <span className="text-[11px] text-[#62766B]">
                  涵蓋 {output.matchedCounties.length} 個郡
                </span>
              </div>

              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="font-mono-num text-xl xl:text-2xl font-bold text-[#193D31]">
                  {input.radiusKm} <span className="text-sm xl:text-base font-semibold">km</span>
                </span>
                <input
                  type="number"
                  min={geoData.simulationRules.radiusMin}
                  max={geoData.simulationRules.radiusMax}
                  step={1}
                  value={input.radiusKm}
                  onChange={(e) => onUpdateRadiusKm(Number(e.target.value))}
                  aria-label="直接輸入投放半徑"
                  className="w-16 font-mono-num text-xs text-right text-[#193D31] bg-[#F4F7F0] border border-[#D4DDD0] rounded px-2 py-1 focus:outline-none focus:border-[#809B60]"
                />
              </div>

              <div className="relative mt-2 pt-1.5 pb-1.5">
                <input
                  id="slider-radius"
                  type="range"
                  min={geoData.simulationRules.radiusMin}
                  max={geoData.simulationRules.radiusMax}
                  step={1}
                  value={input.radiusKm}
                  onChange={(e) => onUpdateRadiusKm(Number(e.target.value))}
                  style={sliderTrackStyle(input.radiusKm, 5, 35)}
                  className="bac-slider relative z-10"
                />
                <div
                  className="pointer-events-none absolute top-0.5 w-0.5 h-4 bg-[#193D31]/45"
                  style={{ left: `${baselineRadiusPct}%` }}
                  title="基準半徑 20 km"
                />
                {stepThresholds.map((th) => {
                  const pct = ((Math.ceil(th.distanceKm) - 5) / 30) * 100;
                  return (
                    <div
                      key={`${th.county}-${th.distanceKm}`}
                      className="pointer-events-none absolute top-1 w-1 h-3 rounded-full bg-[#D3A044]/85"
                      style={{ left: `${Math.min(99, Math.max(1, pct))}%` }}
                      title={`併入 ${th.county} (${th.distanceKm} km, +${th.population.toLocaleString()} 人)`}
                    />
                  );
                })}
              </div>
              <div className="flex justify-between text-[10px] font-mono-num text-[#6A7D72]">
                <span>5 km</span>
                <span>基準 20 km</span>
                <span>35 km</span>
              </div>
              {stepThresholds.length > 0 && (
                <p className="mt-1 text-[10px] text-[#64776C] leading-snug">
                  半徑達 {stepThresholds.map((t) => `${Math.ceil(t.distanceKm)} km`).join('、')} 時將併入鄰近郡人口
                </p>
              )}
            </div>

            {/* 3. Target Buyer Ratio */}
            <div className="pt-2.5 border-t border-[#EDF1E9]">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="slider-ratio" className="text-xs font-medium text-[#4A6156]">
                  目標客群占比（TA）
                </label>
                <span className="text-[11px] text-[#62766B]">客群預估</span>
              </div>

              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="font-mono-num text-xl xl:text-2xl font-bold text-[#193D31]">
                  {(input.targetRatio * 100).toFixed(1)}%
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={10}
                    step={0.5}
                    value={Number((input.targetRatio * 100).toFixed(1))}
                    onChange={(e) => onUpdateTargetRatio(Number(e.target.value) / 100)}
                    aria-label="直接輸入目標客群占比"
                    className="w-16 font-mono-num text-xs text-right text-[#193D31] bg-[#F4F7F0] border border-[#D4DDD0] rounded px-2 py-1 focus:outline-none focus:border-[#809B60]"
                  />
                  <span className="text-xs text-[#5B7065]">%</span>
                </div>
              </div>

              <div className="relative mt-2 pt-1.5 pb-1.5">
                <input
                  id="slider-ratio"
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={Number((input.targetRatio * 100).toFixed(1))}
                  onChange={(e) => onUpdateTargetRatio(Number(e.target.value) / 100)}
                  style={sliderTrackStyle(input.targetRatio * 100, 1, 10)}
                  className="bac-slider relative z-10"
                />
                <div
                  className="pointer-events-none absolute top-0.5 w-0.5 h-4 bg-[#193D31]/45"
                  style={{ left: `${baselineRatioPct}%` }}
                  title="基準 5%"
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono-num text-[#6A7D72]">
                <span>1%</span>
                <span>基準 5%</span>
                <span>10%</span>
              </div>
            </div>

            {/* 4. Monthly Frequency */}
            <div className="pt-2.5 border-t border-[#EDF1E9]">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="slider-freq" className="text-xs font-medium text-[#4A6156]">
                  月均曝光次數
                </label>
                <span className="text-[11px] text-[#62766B]">全年 12 個月</span>
              </div>

              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="font-mono-num text-xl xl:text-2xl font-bold text-[#193D31]">
                  {input.monthlyFrequency}{' '}
                  <span className="text-xs xl:text-sm font-semibold">次 / 月</span>
                </span>
                <span className="text-[11px] font-mono-num text-[#62766B]">
                  全年 {input.monthlyFrequency * input.months} 次 / 人
                </span>
              </div>

              <div className="relative mt-2 pt-1.5 pb-1.5">
                <input
                  id="slider-freq"
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={input.monthlyFrequency}
                  onChange={(e) => onUpdateMonthlyFrequency(Number(e.target.value))}
                  style={sliderTrackStyle(input.monthlyFrequency, 1, 5)}
                  className="bac-slider relative z-10"
                />
                <div
                  className="pointer-events-none absolute top-0.5 w-0.5 h-4 bg-[#193D31]/45"
                  style={{ left: `${baselineFreqPct}%` }}
                  title="基準 1 次/月"
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono-num text-[#6A7D72]">
                <span>1 次</span>
                <span>2</span>
                <span>3</span>
                <span>4</span>
                <span>5 次</span>
              </div>
            </div>

            {/* Direct CTA to open Advanced Sensitivity view immediately */}
            <button
              type="button"
              onClick={() => switchTab('advanced')}
              className="w-full min-h-[42px] md:min-h-0 flex items-center justify-between px-3 py-2 text-xs font-semibold text-[#193D31] bg-[#EDF2E7] hover:bg-[#E1EAD8] border border-[#CFD9C7] rounded-lg transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#526E44]" />
                <span>調整轉換率與毛利參數</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          /* Advanced Sensitivity View */
          <div className="space-y-3.5 text-xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E6ECE1]">
              <button
                type="button"
                onClick={() => switchTab('core')}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#244B3D] hover:text-[#193D31] cursor-pointer py-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>回主要設定</span>
              </button>
              {isAdvancedModified && (
                <button
                  type="button"
                  onClick={onResetAdvancedParams}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5A6E63] hover:text-[#193D31] cursor-pointer py-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>回復{SCENARIO_LABELS[referenceScenario]}參數</span>
                </button>
              )}
            </div>

            <p className="text-[11px] text-[#5B6F64] bg-[#F1F5ED] border border-[#DCE4D6] rounded-md px-2.5 py-2 leading-relaxed">
              此處供敏感度試算使用；調整各項參數時年度預算維持不變，預估效益會即時重算。
            </p>

            {/* CPM */}
            <div>
              <div className="flex justify-between">
                <label htmlFor="adv-cpm" className="text-[#4A6156] font-medium">千次曝光成本（CPM）</label>
                <span className="font-mono-num font-bold text-[#193D31]">${input.cpm.toFixed(2)}</span>
              </div>
              <input
                id="adv-cpm"
                type="range"
                min={2}
                max={10}
                step={0.1}
                value={input.cpm}
                onChange={(e) => onUpdateAdvancedParam('cpm', Number(e.target.value))}
                style={sliderTrackStyle(input.cpm, 2, 10)}
                className="bac-slider mt-2"
              />
              <div className="flex justify-between text-[10px] font-mono-num text-[#6A7D72] mt-0.5">
                <span>$2</span>
                <span>$10</span>
              </div>
            </div>

            {/* CTR */}
            <div>
              <div className="flex justify-between">
                <label htmlFor="adv-ctr" className="text-[#4A6156] font-medium">點擊率（CTR）</label>
                <span className="font-mono-num font-bold text-[#193D31]">{(input.ctr * 100).toFixed(2)}%</span>
              </div>
              <input
                id="adv-ctr"
                type="range"
                min={0.3}
                max={0.8}
                step={0.01}
                value={Number((input.ctr * 100).toFixed(2))}
                onChange={(e) => onUpdateAdvancedParam('ctr', Number(e.target.value) / 100)}
                style={sliderTrackStyle(input.ctr * 100, 0.3, 0.8)}
                className="bac-slider mt-2"
              />
              <div className="flex justify-between text-[10px] font-mono-num text-[#6A7D72] mt-0.5">
                <span>0.30%</span>
                <span>0.80%</span>
              </div>
            </div>

            {/* CVR */}
            <div>
              <div className="flex justify-between">
                <label htmlFor="adv-cvr" className="text-[#4A6156] font-medium">成交轉換率（CVR）</label>
                <span className="font-mono-num font-bold text-[#193D31]">{(input.cvr * 100).toFixed(2)}%</span>
              </div>
              <input
                id="adv-cvr"
                type="range"
                min={0.2}
                max={1.0}
                step={0.01}
                value={Number((input.cvr * 100).toFixed(2))}
                onChange={(e) => onUpdateAdvancedParam('cvr', Number(e.target.value) / 100)}
                style={sliderTrackStyle(input.cvr * 100, 0.2, 1.0)}
                className="bac-slider mt-2"
              />
              <div className="flex justify-between text-[10px] font-mono-num text-[#6A7D72] mt-0.5">
                <span>0.20%</span>
                <span>1.00%</span>
              </div>
            </div>

            {/* Incrementality */}
            <div>
              <div className="flex justify-between">
                <label htmlFor="adv-inc" className="text-[#4A6156] font-medium">淨增歸因比例</label>
                <span className="font-mono-num font-bold text-[#193D31]">{(input.incrementality * 100).toFixed(0)}%</span>
              </div>
              <input
                id="adv-inc"
                type="range"
                min={20}
                max={70}
                step={1}
                value={Math.round(input.incrementality * 100)}
                onChange={(e) =>
                  onUpdateAdvancedParam('incrementality', Number(e.target.value) / 100)
                }
                style={sliderTrackStyle(input.incrementality * 100, 20, 70)}
                className="bac-slider mt-2"
              />
              <div className="flex justify-between text-[10px] font-mono-num text-[#6A7D72] mt-0.5">
                <span>20%</span>
                <span>70%</span>
              </div>
            </div>

            {/* First purchase GP */}
            <div>
              <div className="flex justify-between">
                <label htmlFor="adv-gp1" className="text-[#4A6156] font-medium">首購單筆毛利</label>
                <span className="font-mono-num font-bold text-[#193D31]">
                  {formatCurrency(input.firstPurchaseGrossProfit)}
                </span>
              </div>
              <input
                id="adv-gp1"
                type="range"
                min={500}
                max={1500}
                step={1}
                value={input.firstPurchaseGrossProfit}
                onChange={(e) =>
                  onUpdateAdvancedParam('firstPurchaseGrossProfit', Number(e.target.value))
                }
                style={sliderTrackStyle(input.firstPurchaseGrossProfit, 500, 1500)}
                className="bac-slider mt-2"
              />
              <div className="flex justify-between text-[10px] font-mono-num text-[#6A7D72] mt-0.5">
                <span>$500</span>
                <span>$1,500</span>
              </div>
            </div>

            {/* Follow-up GP */}
            <div>
              <div className="flex justify-between">
                <label htmlFor="adv-gp2" className="text-[#4A6156] font-medium">首年回購毛利</label>
                <span className="font-mono-num font-bold text-[#193D31]">
                  {formatCurrency(input.followUpGrossProfit)}
                </span>
              </div>
              <input
                id="adv-gp2"
                type="range"
                min={0}
                max={1000}
                step={1}
                value={input.followUpGrossProfit}
                onChange={(e) =>
                  onUpdateAdvancedParam('followUpGrossProfit', Number(e.target.value))
                }
                style={sliderTrackStyle(input.followUpGrossProfit, 0, 1000)}
                className="bac-slider mt-2"
              />
              <div className="flex justify-between text-[10px] font-mono-num text-[#6A7D72] mt-0.5">
                <span>$0</span>
                <span>$1,000</span>
              </div>
            </div>

            <div className="flex justify-between items-center p-2.5 bg-[#EDF2E7] border border-[#CFD9C7] rounded-lg text-xs">
              <span className="text-[#395347] font-medium">單客首年貢獻毛利</span>
              <span className="font-mono-num text-sm font-bold text-[#193D31]">
                {formatCurrency(input.grossProfitPerCustomer)}
              </span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
