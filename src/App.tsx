import { useCallback, useEffect, useRef, useState } from 'react';
import { BarChart3, Box, SlidersHorizontal } from 'lucide-react';
import { BaselineComparisonModal } from './components/BaselineComparisonModal';
import { BottomSummaryBar } from './components/BottomSummaryBar';
import { CampaignSettingsPanel } from './components/CampaignSettingsPanel';
import {
  LiveCityViewport,
  type CenterViewMode,
  type InspectorCommand,
} from './components/City3D/LiveCityViewport';
import { DataSourcesModal } from './components/DataSourcesModal';
import {
  EstimatedImpactPanel,
  type ImpactHighlightTarget,
} from './components/EstimatedImpactPanel';
import { TopBar } from './components/TopBar';
import { useStrategyState } from './state/useStrategyState';
import {
  formatCurrency,
  formatRatioPercent,
  formatSignedPercentPoints,
} from './utils/formatters';

type MobileTab = 'city' | 'settings' | 'impact';

const TOTAL_PRESENTATION_STEPS = 12;

export default function App() {
  const strategy = useStrategyState();

  const [centerViewMode, setCenterViewMode] = useState<CenterViewMode>('city3d');
  const [mobileTab, setMobileTab] = useState<MobileTab>('city');
  const [settingsTab, setSettingsTab] = useState<'core' | 'advanced'>('core');
  const [impactTab, setImpactTab] = useState<'summary' | 'funnel'>('summary');
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [dataSourcesOpen, setDataSourcesOpen] = useState(false);
  const [inspectorCommand, setInspectorCommand] = useState<InspectorCommand | null>(null);

  // 0 = free interactive mode; 1..12 = presenter clicker / arrow-key guided flow
  const [presentationStep, setPresentationStep] = useState(0);
  const stepRef = useRef(0);
  stepRef.current = presentationStep;

  const commandNonceRef = useRef(0);
  const issueInspectorCommand = useCallback((action: 'select_red_ta' | 'clear') => {
    commandNonceRef.current += 1;
    setInspectorCommand({ nonce: commandNonceRef.current, action });
  }, []);

  const applyPresentationStep = useCallback(
    (nextStep: number) => {
      // Wrap back to clean free mode after step 12 or below step 1
      if (nextStep <= 0 || nextStep > TOTAL_PRESENTATION_STEPS) {
        setPresentationStep(0);
        setComparisonOpen(false);
        setSettingsTab('core');
        setImpactTab('summary');
        issueInspectorCommand('clear');
        return;
      }

      setPresentationStep(nextStep);
      setDataSourcesOpen(false);

      switch (nextStep) {
        // 1~3: 依序放大由左到右介紹三個欄位
        case 1:
          strategy.applyScenarioPreset({
            scope: 'all',
            scenario: 'base',
            radiusKm: 20,
            useFullRequiredBudget: true,
          });
          setCenterViewMode('city3d');
          setSettingsTab('core');
          setImpactTab('summary');
          setComparisonOpen(false);
          issueInspectorCommand('clear');
          setMobileTab('settings');
          break;

        case 2:
          strategy.applyScenarioPreset({
            scope: 'all',
            scenario: 'base',
            radiusKm: 20,
            useFullRequiredBudget: true,
          });
          setCenterViewMode('city3d');
          setSettingsTab('core');
          setImpactTab('summary');
          setComparisonOpen(false);
          issueInspectorCommand('clear');
          setMobileTab('city');
          break;

        case 3:
          strategy.applyScenarioPreset({
            scope: 'all',
            scenario: 'base',
            radiusKm: 20,
            useFullRequiredBudget: true,
          });
          setCenterViewMode('city3d');
          setSettingsTab('core');
          setImpactTab('summary');
          setComparisonOpen(false);
          issueInspectorCommand('clear');
          setMobileTab('impact');
          break;

        // 4: 聚焦 3D 商圈紅、黃色小人與圖例
        case 4:
          strategy.applyScenarioPreset({
            scope: 'all',
            scenario: 'base',
            radiusKm: 20,
            useFullRequiredBudget: true,
          });
          setCenterViewMode('city3d');
          setSettingsTab('core');
          setImpactTab('summary');
          setComparisonOpen(false);
          issueInspectorCommand('clear');
          setMobileTab('city');
          break;

        // 5: 自動點開一個圈內紅色小人（看距離、狀態與對應商品）
        case 5:
          strategy.applyScenarioPreset({
            scope: 'all',
            scenario: 'base',
            radiusKm: 20,
            useFullRequiredBudget: true,
          });
          setCenterViewMode('city3d');
          setSettingsTab('core');
          setImpactTab('summary');
          setComparisonOpen(false);
          issueInspectorCommand('select_red_ta');
          setMobileTab('city');
          break;

        // 6: 關閉紅色小人卡片，聚焦右側 +1.76% 年度淨貢獻占比
        case 6:
          strategy.applyScenarioPreset({
            scope: 'all',
            scenario: 'base',
            radiusKm: 20,
            useFullRequiredBudget: true,
          });
          setCenterViewMode('city3d');
          setSettingsTab('core');
          setImpactTab('summary');
          setComparisonOpen(false);
          issueInspectorCommand('clear');
          setMobileTab('impact');
          break;

        // 7: 半徑拉到 35 km（維持原預算），聚焦深紅色未覆蓋小人與右側紅色預算缺口警示
        case 7:
          strategy.applyScenarioPreset({
            scope: 'all',
            scenario: 'base',
            radiusKm: 35,
            useFullRequiredBudget: false,
          });
          setCenterViewMode('city3d');
          setSettingsTab('core');
          setImpactTab('summary');
          setComparisonOpen(false);
          issueInspectorCommand('clear');
          setMobileTab('city');
          break;

        // 8: 一鍵「帶入足額預算」，圈內小人全轉亮紅、右側效益同步重算
        case 8:
          strategy.applyScenarioPreset({
            scope: 'all',
            scenario: 'base',
            radiusKm: 35,
            useFullRequiredBudget: true,
          });
          setCenterViewMode('city3d');
          setSettingsTab('core');
          setImpactTab('summary');
          setComparisonOpen(false);
          issueInspectorCommand('clear');
          setMobileTab('impact');
          break;

        // 9: 點開底部「與基準方案比較」
        case 9:
          strategy.applyScenarioPreset({
            scope: 'all',
            scenario: 'base',
            radiusKm: 35,
            useFullRequiredBudget: true,
          });
          setCenterViewMode('city3d');
          setSettingsTab('core');
          setImpactTab('summary');
          issueInspectorCommand('clear');
          setComparisonOpen(true);
          break;

        // 10: 關閉比較、重設回預設條件並切換至「美國地圖」
        case 10:
          strategy.applyScenarioPreset({
            scope: 'all',
            scenario: 'base',
            radiusKm: 20,
            useFullRequiredBudget: true,
          });
          setComparisonOpen(false);
          setSettingsTab('core');
          setImpactTab('summary');
          issueInspectorCommand('clear');
          setCenterViewMode('usmap');
          setMobileTab('city');
          break;

        // 11: 選擇 Nevada 進入拉斯維加斯 3D 門市商圈
        case 11:
          strategy.applyScenarioPreset({
            scope: 'Nevada',
            scenario: 'base',
            radiusKm: 20,
            useFullRequiredBudget: true,
          });
          setComparisonOpen(false);
          setSettingsTab('core');
          setImpactTab('summary');
          issueInspectorCommand('clear');
          setCenterViewMode('city3d');
          setMobileTab('city');
          break;

        // 12: 同時展示並聚焦左側「進階參數」與右側「行銷漏斗 / 漏斗明細」
        case 12:
          strategy.applyScenarioPreset({
            scope: 'Nevada',
            scenario: 'base',
            radiusKm: 20,
            useFullRequiredBudget: true,
          });
          setComparisonOpen(false);
          issueInspectorCommand('clear');
          setCenterViewMode('city3d');
          setSettingsTab('advanced');
          setImpactTab('summary');
          setMobileTab('impact');
          break;
      }
    },
    [strategy, issueInspectorCommand]
  );

  // Clicker (PageDown / PageUp / ArrowRight / ArrowLeft) & Keyboard (ArrowDown / ArrowUp / Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape') {
        setComparisonOpen(false);
        setDataSourcesOpen(false);
        if (stepRef.current > 0) {
          applyPresentationStep(0);
        }
        return;
      }

      // Let normal users interact with inputs, sliders, dropdowns, and data sources modal freely
      if (dataSourcesOpen) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'SELECT' ||
        tag === 'TEXTAREA' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        applyPresentationStep(stepRef.current + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'ArrowLeft') {
        if (stepRef.current > 0) {
          e.preventDefault();
          applyPresentationStep(stepRef.current - 1);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyPresentationStep, dataSourcesOpen]);

  const handleOpenStoreMap = () => {
    setMobileTab('city');
    setCenterViewMode((prev) => (prev === 'usmap' ? 'city3d' : 'usmap'));
  };

  // Visual spotlight choreography for Desktop/Tablet presentation steps
  const leftFocused = presentationStep === 1 || presentationStep === 12;
  const centerFocused =
    presentationStep === 2 || presentationStep === 4 || presentationStep === 5;
  const rightFocused =
    presentationStep === 3 ||
    presentationStep === 6 ||
    presentationStep === 8 ||
    presentationStep === 12;

  const leftDimmed =
    presentationStep === 2 ||
    presentationStep === 3 ||
    presentationStep === 6;
  const centerDimmed =
    presentationStep === 1 ||
    presentationStep === 3 ||
    presentationStep === 6 ||
    presentationStep === 12;
  const rightDimmed =
    presentationStep === 1 ||
    presentationStep === 2;

  const impactHighlightTarget: ImpactHighlightTarget =
    presentationStep === 6
      ? 'hero_kpi'
      : presentationStep === 7
        ? 'budget_alert'
        : presentationStep === 8
          ? 'budget_exact'
          : presentationStep === 12
            ? 'funnel'
            : null;

  const panelFocusClass = (
    focused: boolean,
    dimmed: boolean,
    origin: 'left' | 'center' | 'right'
  ) => {
    const originClass =
      origin === 'left'
        ? 'lg:origin-left'
        : origin === 'right'
          ? 'lg:origin-right'
          : 'lg:origin-center';
    return `transition-all duration-500 ease-out rounded-xl ${originClass} ${
      focused
        ? 'relative z-30 lg:scale-[1.02] shadow-[0_18px_40px_rgba(25,61,49,0.22)] ring-2 ring-[#809B60]'
        : dimmed
          ? 'opacity-40 lg:scale-[0.985]'
          : 'opacity-100 scale-100'
    }`;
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
          setSettingsTab('core');
          setImpactTab('summary');
          setPresentationStep(0);
          issueInspectorCommand('clear');
        }}
        onOpenDataSources={() => setDataSourcesOpen(true)}
        presentationStep={presentationStep}
        totalPresentationSteps={TOTAL_PRESENTATION_STEPS}
        onStartPresentation={() => applyPresentationStep(1)}
        onPrevPresentationStep={() => applyPresentationStep(presentationStep - 1)}
        onNextPresentationStep={() => applyPresentationStep(presentationStep + 1)}
        onExitPresentation={() => applyPresentationStep(0)}
      />

      {/* Responsive Workspace: Mobile Tabs | Tablet Top Stage + 2-Col | Desktop 3-Col (compact center 3D map, wider right funnel+KPI panel) */}
      <main className="flex-1 min-h-0 p-2 sm:p-2.5 xl:p-3 flex flex-col md:grid md:grid-cols-2 lg:grid-cols-[236px_minmax(0,1fr)_356px] xl:grid-cols-[21fr_36fr_43fr] gap-2.5 xl:gap-3 overflow-hidden md:overflow-visible">
        {/* Left on Desktop / Bottom-Left on Tablet / Tab 2 on Mobile: Strategy Settings */}
        <div
          className={`${
            mobileTab === 'settings' ? 'flex flex-col flex-1 min-h-0 gap-2' : 'hidden'
          } md:block md:order-2 lg:order-1 md:h-[620px] lg:h-auto lg:min-h-0 ${panelFocusClass(
            leftFocused,
            leftDimmed,
            'left'
          )}`}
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
              activeTab={settingsTab}
              onTabChange={setSettingsTab}
              highlightBudgetMatch={presentationStep === 7}
            />
          </div>
        </div>

        {/* Center on Desktop / Full-Width Top Stage on Tablet / Tab 1 on Mobile: 3D City & US Map */}
        <div
          className={`${
            mobileTab === 'city' ? 'flex flex-1 min-h-0' : 'hidden'
          } md:flex md:order-1 md:col-span-2 md:h-[440px] lg:order-2 lg:col-span-1 lg:h-auto lg:min-h-0 ${panelFocusClass(
            centerFocused,
            centerDimmed,
            'center'
          )}`}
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
            inspectorCommand={inspectorCommand}
            highlightLegend={presentationStep === 4}
            forcePaused={presentationStep > 0 && (centerDimmed || comparisonOpen)}
          />
        </div>

        {/* Right on Desktop / Bottom-Right on Tablet / Tab 3 on Mobile: Financial Impact & Live Funnel */}
        <div
          className={`${
            mobileTab === 'impact'
              ? 'flex flex-col flex-1 min-h-0 gap-2 overflow-y-auto bac-scroll'
              : 'hidden'
          } md:block md:order-3 md:h-[620px] lg:h-auto lg:min-h-0 lg:overflow-visible ${panelFocusClass(
            rightFocused,
            rightDimmed,
            'right'
          )}`}
        >
          <div className="md:h-full">
            <EstimatedImpactPanel
              input={strategy.input}
              output={strategy.output}
              activeTab={impactTab}
              onTabChange={setImpactTab}
              highlightTarget={impactHighlightTarget}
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
