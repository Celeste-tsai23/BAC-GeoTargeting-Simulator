import { useEffect, useState } from 'react';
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

export default function App() {
  const strategy = useStrategyState();

  const [centerViewMode, setCenterViewMode] = useState<CenterViewMode>('city3d');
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

  return (
    <div className="min-h-screen md:h-screen flex flex-col bg-[#EEF1EA] text-[#193D31] md:overflow-hidden">
      {/* Top Navigation Bar */}
      <TopBar
        scope={strategy.input.scope}
        onSelectScope={strategy.selectScope}
        onOpenStoreMap={() =>
          setCenterViewMode((prev) => (prev === 'usmap' ? 'city3d' : 'usmap'))
        }
        onReset={() => {
          strategy.resetAll();
          setCenterViewMode('city3d');
        }}
        onOpenDataSources={() => setDataSourcesOpen(true)}
      />

      {/* Three-Column Presentation Dashboard: Left Sliders | Center 3D City & Map | Right Financial Impact */}
      <main className="flex-1 min-h-0 p-2.5 xl:p-3 grid grid-cols-1 md:grid-cols-[228px_minmax(0,1fr)_228px] lg:grid-cols-[23%_minmax(0,1fr)_23%] gap-2.5 xl:gap-3">
        {/* Left: Configure — Strategy Controls */}
        <div className="min-h-0">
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

        {/* Center: Live Interactive 3D Isometric Miniature City & Embedded US Store Map */}
        <div className="min-h-[440px] md:min-h-0">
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

        {/* Right: Simulate — Real-Time Financial Impact */}
        <div className="min-h-0">
          <EstimatedImpactPanel
            input={strategy.input}
            output={strategy.output}
          />
        </div>
      </main>

      {/* Bottom Summary Strip */}
      <BottomSummaryBar
        output={strategy.output}
        baselineOutput={strategy.baselineOutput}
        onOpenComparison={() => setComparisonOpen(true)}
      />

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
