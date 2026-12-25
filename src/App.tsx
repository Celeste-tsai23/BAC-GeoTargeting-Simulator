import { useEffect, useState } from 'react';
import { BarChart3, Box, SlidersHorizontal } from 'lucide-react';
import { BaselineComparisonModal } from './components/BaselineComparisonModal';
import { BottomSummaryBar } from './components/BottomSummaryBar';
import { CampaignSettingsPanel } from './components/CampaignSettingsPanel';
import {
  LiveCityViewport,
  type CenterViewMode,
} from './components/City3D/LiveCityViewport';
import { DataSourcesModal } from './components/DataSourcesModal';
import { EstimatedImpactPanel } from './components/EstimatedImpactPanel';
import { TopBar } from './components/TopBar';
import { useStrategyState } from './state/useStrategyState';
import {
  formatCurrency,
  formatRatioPercent,
  formatSignedPercentPoints,
} from './utils/formatters';

type MobileTab = 'city' | 'settings' | 'impact';

export default function App() {
  const strategy = useStrategyState();

  const [centerViewMode, setCenterViewMode] = useState<CenterViewMode>('city3d');
  const [mobileTab, setMobileTab] = useState<MobileTab>('city');
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [dataSourcesOpen, setDataSourcesOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setComparisonOpen(false);
        setDataSourcesOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleOpenStoreMap = () => {
    setMobileTab('city');
    setCenterViewMode((prev) => (prev === 'usmap' ? 'city3d' : 'usmap'));
  };

  return (
    <div className="h-[100dvh] md:h-auto md:min-h-screen lg:h-screen flex flex-col bg-[#EEF1EA] text-[#193D31] overflow-hidden md:overflow-visible lg:overflow-hidden">
      {/* Top Navigation Bar */}
      <TopBar
        scope={strategy.input.scope}
        onSelectScope={strategy.selectScope}
        onOpenStoreMap={handleOpenStoreMap}
        onReset={() => {
          strategy.resetAll();
          setCenterViewMode('city3d');
        }}
        onOpenDataSources={() => setDataSourcesOpen(true)}
      />

      {/* Responsive Workspace: Mobile Tabs | Tablet Top Stage + 2-Col | Desktop 3-Col */}
      <main className="flex-1 min-h-0 p-2 sm:p-2.5 xl:p-3 flex flex-col md:grid md:grid-cols-2 lg:grid-cols-[260px_minmax(0,1fr)_260px] xl:grid-cols-[23%_minmax(0,1fr)_23%] gap-2.5 xl:gap-3 overflow-hidden md:overflow-visible lg:overflow-hidden">
        {/* Left on Desktop / Bottom-Left on Tablet / Tab 2 on Mobile: Strategy Settings */}
        <div
          className={`${
            mobileTab === 'settings' ? 'flex flex-col flex-1 min-h-0 gap-2' : 'hidden'
          } md:block md:order-2 lg:order-1 md:h-[580px] lg:h-auto lg:min-h-0`}
        >
          {/* Mobile-only live KPI strip so slider adjustments show instant results */}
          <div className="md:hidden shrink-0 bg-[#193D31] text-[#FCFCF8] rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="text-[10px] text-[#C5D5CA] leading-tight">
                增量貢獻占全美20店年化毛利比例
              </p>
              <p className="font-mono-num text-lg font-bold leading-tight mt-0.5">
                {formatSignedPercentPoints(strategy.output.impactPercentage, 2)}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono-num font-bold text-sm leading-tight">
                {formatCurrency(strategy.output.netContribution)}
              </p>
              <p className="text-[10px] text-[#C5D5CA] font-mono-num">
                涵蓋 {formatRatioPercent(strategy.output.coverageRatio, 1)} ·{' '}
                {strategy.input.radiusKm} km
              </p>
            </div>
          </div>

          <div className="flex-1 min-h-0 md:h-full">
            <CampaignSettingsPanel
              input={strategy.input}
              output={strategy.output}
              baselineBudget={strategy.baselineInput.budget}
              referenceScenario={strategy.referenceScenario}
              isCustom={strategy.isCustom}
              budgetSliderMax={strategy.budgetSliderMax}
              budgetNotice={strategy.budgetNotice}
              onSelectScenario={strategy.selectScenario}
              onUpdateBudget={strategy.updateBudget}
              onMatchRequiredBudget={strategy.matchRequiredBudget}
              onUpdateRadiusKm={strategy.updateRadiusKm}
              onUpdateTargetRatio={strategy.updateTargetRatio}
              onUpdateMonthlyFrequency={strategy.updateMonthlyFrequency}
              onUpdateAdvancedParam={strategy.updateAdvancedParam}
              onResetAdvancedParams={strategy.resetAdvancedParams}
              onDismissBudgetNotice={strategy.dismissBudgetNotice}
            />
          </div>
        </div>

        {/* Center on Desktop / Full-Width Top Stage on Tablet / Tab 1 on Mobile: 3D City & US Map */}
        <div
          className={`${
            mobileTab === 'city' ? 'flex flex-1 min-h-0' : 'hidden'
          } md:flex md:order-1 md:col-span-2 md:h-[460px] lg:order-2 lg:col-span-1 lg:h-auto lg:min-h-0`}
        >
          <LiveCityViewport
            scope={strategy.input.scope}
            radiusKm={strategy.input.radiusKm}
            targetRatio={strategy.input.targetRatio}
            coverageRatio={strategy.output.coverageRatio}
            monthlyFrequency={strategy.input.monthlyFrequency}
            spend={strategy.output.spend}
            viewMode={centerViewMode}
            onChangeViewMode={setCenterViewMode}
            onSelectScope={strategy.selectScope}
          />
        </div>

        {/* Right on Desktop / Bottom-Right on Tablet / Tab 3 on Mobile: Financial Impact */}
        <div
          className={`${
            mobileTab === 'impact'
              ? 'flex flex-col flex-1 min-h-0 gap-2 overflow-y-auto bac-scroll'
              : 'hidden'
          } md:block md:order-3 md:h-[580px] lg:h-auto lg:min-h-0 lg:overflow-visible`}
        >
          <div className="md:h-full">
            <EstimatedImpactPanel
              input={strategy.input}
              output={strategy.output}
            />
          </div>
          <div className="md:hidden shrink-0 rounded-xl overflow-hidden border border-[#D4DDD0]">
            <BottomSummaryBar
              output={strategy.output}
              baselineOutput={strategy.baselineOutput}
              onOpenComparison={() => setComparisonOpen(true)}
            />
          </div>
        </div>
      </main>

      {/* Bottom Summary Strip (Tablet & Desktop) */}
      <div className="hidden md:block shrink-0">
        <BottomSummaryBar
          output={strategy.output}
          baselineOutput={strategy.baselineOutput}
          onOpenComparison={() => setComparisonOpen(true)}
        />
      </div>

      {/* Mobile Bottom Navigation Bar (Thumb-zone 44px+ hit targets, compact height) */}
      <nav
        className="md:hidden shrink-0 bg-[#FCFCF8] border-t border-[#CBD4C3] pb-safe"
        aria-label="行動版功能切換"
      >
        <div className="grid grid-cols-3 h-14">
          {[
            { id: 'city' as MobileTab, label: '3D 商圈', icon: Box },
            { id: 'settings' as MobileTab, label: '投放設定', icon: SlidersHorizontal },
            { id: 'impact' as MobileTab, label: '效益試算', icon: BarChart3 },
          ].map((item) => {
            const Icon = item.icon;
            const active = mobileTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMobileTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#193D31] font-bold bg-[#EDF2E7]/80'
                    : 'text-[#5A7065] font-medium hover:text-[#193D31]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                <span className="text-[11px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Interactive Modals */}
      <BaselineComparisonModal
        open={comparisonOpen}
        currentInput={strategy.input}
        currentOutput={strategy.output}
        baselineInput={strategy.baselineInput}
        baselineOutput={strategy.baselineOutput}
        onClose={() => setComparisonOpen(false)}
      />

      <DataSourcesModal
        open={dataSourcesOpen}
        onClose={() => setDataSourcesOpen(false)}
      />
    </div>
  );
}
