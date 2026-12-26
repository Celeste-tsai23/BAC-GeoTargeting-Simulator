import { useCallback, useMemo, useState } from 'react';
import { geoData } from '../data';
import type { ScenarioKey, ScopeId, StrategyInput, StrategyOutput } from '../data/types';
import {
  buildBaselineInputForScope,
  calculateStrategy,
  computeRequiredBudget,
} from '../engine/calculator';

export interface StrategyStateSnapshot {
  input: StrategyInput;
  referenceScenario: ScenarioKey;
  isCustom: boolean;
  budgetNotice: string | null;
}

function buildInitialState(): StrategyStateSnapshot {
  const defaultScenario = geoData.default.scenario;
  const sc = geoData.scenarios[defaultScenario];
  return {
    input: {
      scope: geoData.default.scope,
      radiusKm: geoData.default.radiusKm,
      budget: sc.budget,
      targetRatio: sc.targetRatio,
      monthlyFrequency: sc.monthlyFrequency,
      months: sc.months,
      cpm: sc.cpm,
      ctr: sc.ctr,
      cvr: sc.cvr,
      incrementality: sc.incrementality,
      firstPurchaseGrossProfit: sc.firstPurchaseGrossProfit,
      followUpGrossProfit: sc.followUpGrossProfit,
      grossProfitPerCustomer: sc.grossProfitPerCustomer,
    },
    referenceScenario: defaultScenario,
    isCustom: false,
    budgetNotice: null,
  };
}

export function useStrategyState() {
  const [state, setState] = useState<StrategyStateSnapshot>(buildInitialState);

  const output: StrategyOutput = useMemo(
    () => calculateStrategy(state.input, geoData),
    [state.input]
  );

  // Scope-matched baseline (20 km, base scenario parameters, full required budget)
  const baselineInput: StrategyInput = useMemo(
    () => buildBaselineInputForScope(state.input.scope, geoData),
    [state.input.scope]
  );

  const baselineOutput: StrategyOutput = useMemo(
    () => calculateStrategy(baselineInput, geoData),
    [baselineInput]
  );

  // Dynamic budget slider max (SPEC §4: never silently truncate if requiredBudget > 60,000)
  const budgetSliderMax = useMemo(() => {
    const baseMax = geoData.simulationRules.budgetMax; // 60000
    const highest = Math.max(baseMax, output.requiredBudget, state.input.budget);
    if (highest <= baseMax) return baseMax;
    return Math.ceil(highest / 5000) * 5000;
  }, [output.requiredBudget, state.input.budget]);

  // Switch scenario: load all scenario params, retain scope & radiusKm, set budget to full required cost
  const selectScenario = useCallback((scenarioKey: ScenarioKey) => {
    const sc = geoData.scenarios[scenarioKey];
    setState((prev) => {
      const scope = prev.input.scope;
      const radiusKm = prev.input.radiusKm;
      const isDefaultAll20 = scope === 'all' && radiusKm === 20;
      const requiredBudget = isDefaultAll20
        ? sc.budget
        : computeRequiredBudget(
            scope,
            radiusKm,
            sc.targetRatio,
            sc.monthlyFrequency,
            sc.months,
            sc.cpm,
            geoData
          );

      return {
        input: {
          scope,
          radiusKm,
          budget: requiredBudget,
          targetRatio: sc.targetRatio,
          monthlyFrequency: sc.monthlyFrequency,
          months: sc.months,
          cpm: sc.cpm,
          ctr: sc.ctr,
          cvr: sc.cvr,
          incrementality: sc.incrementality,
          firstPurchaseGrossProfit: sc.firstPurchaseGrossProfit,
          followUpGrossProfit: sc.followUpGrossProfit,
          grossProfitPerCustomer: sc.grossProfitPerCustomer,
        },
        referenceScenario: scenarioKey,
        isCustom: false,
        budgetNotice: null,
      };
    });
  }, []);

  // Switch scope: retain radius & other params, reset budget to full required budget and notify user
  const selectScope = useCallback((newScope: ScopeId) => {
    setState((prev) => {
      if (prev.input.scope === newScope) return prev;
      const isBaseAll20 =
        newScope === 'all' &&
        prev.input.radiusKm === 20 &&
        !prev.isCustom;
      const nextBudget = isBaseAll20
        ? geoData.scenarios[prev.referenceScenario].budget
        : computeRequiredBudget(
            newScope,
            prev.input.radiusKm,
            prev.input.targetRatio,
            prev.input.monthlyFrequency,
            prev.input.months,
            prev.input.cpm,
            geoData
          );
      const label = newScope === 'all' ? '全部 7 店' : `${newScope} 門市`;
      return {
        ...prev,
        input: {
          ...prev.input,
          scope: newScope,
          budget: nextBudget,
        },
        budgetNotice: `已切換至「${label}」，預算已自動帶入足額門檻 $${Math.round(nextBudget).toLocaleString('en-US')}`,
      };
    });
  }, []);

  const updateBudget = useCallback((budget: number) => {
    if (!Number.isFinite(budget) || budget < 0) return;
    setState((prev) => ({
      ...prev,
      input: { ...prev.input, budget },
      isCustom: true,
      budgetNotice: null,
    }));
  }, []);

  const matchRequiredBudget = useCallback(() => {
    setState((prev) => {
      const req = computeRequiredBudget(
        prev.input.scope,
        prev.input.radiusKm,
        prev.input.targetRatio,
        prev.input.monthlyFrequency,
        prev.input.months,
        prev.input.cpm,
        geoData
      );
      return {
        ...prev,
        input: { ...prev.input, budget: req },
        isCustom: true,
        budgetNotice: null,
      };
    });
  }, []);

  const updateRadiusKm = useCallback((radiusKm: number) => {
    if (!Number.isFinite(radiusKm)) return;
    const clamped = Math.min(
      geoData.simulationRules.radiusMax,
      Math.max(geoData.simulationRules.radiusMin, Math.round(radiusKm))
    );
    setState((prev) => ({
      ...prev,
      input: { ...prev.input, radiusKm: clamped },
      isCustom: true,
      budgetNotice: null,
    }));
  }, []);

  const updateTargetRatio = useCallback((targetRatio: number) => {
    if (!Number.isFinite(targetRatio)) return;
    const clamped = Math.min(
      geoData.simulationRules.targetRatioMax,
      Math.max(geoData.simulationRules.targetRatioMin, targetRatio)
    );
    setState((prev) => ({
      ...prev,
      input: { ...prev.input, targetRatio: Number(clamped.toFixed(4)) },
      isCustom: true,
      budgetNotice: null,
    }));
  }, []);

  const updateMonthlyFrequency = useCallback((monthlyFrequency: number) => {
    if (!Number.isFinite(monthlyFrequency)) return;
    const clamped = Math.min(
      geoData.simulationRules.frequencyMax,
      Math.max(geoData.simulationRules.frequencyMin, Math.round(monthlyFrequency))
    );
    setState((prev) => ({
      ...prev,
      input: { ...prev.input, monthlyFrequency: clamped },
      isCustom: true,
      budgetNotice: null,
    }));
  }, []);

  const updateAdvancedParam = useCallback(
    (
      field:
        | 'cpm'
        | 'ctr'
        | 'cvr'
        | 'incrementality'
        | 'firstPurchaseGrossProfit'
        | 'followUpGrossProfit',
      value: number
    ) => {
      if (!Number.isFinite(value)) return;
      setState((prev) => {
        const nextInput = { ...prev.input };
        if (field === 'cpm') {
          if (value <= 0) return prev;
          nextInput.cpm = value;
        } else if (field === 'ctr' || field === 'cvr' || field === 'incrementality') {
          if (value < 0 || value > 1) return prev;
          nextInput[field] = value;
        } else if (field === 'firstPurchaseGrossProfit') {
          nextInput.firstPurchaseGrossProfit = value;
          nextInput.grossProfitPerCustomer = value + nextInput.followUpGrossProfit;
        } else if (field === 'followUpGrossProfit') {
          nextInput.followUpGrossProfit = value;
          nextInput.grossProfitPerCustomer = nextInput.firstPurchaseGrossProfit + value;
        }
        return {
          ...prev,
          input: nextInput,
          isCustom: true,
          budgetNotice: null,
        };
      });
    },
    []
  );

  const resetAdvancedParams = useCallback(() => {
    setState((prev) => {
      const sc = geoData.scenarios[prev.referenceScenario];
      return {
        ...prev,
        input: {
          ...prev.input,
          cpm: sc.cpm,
          ctr: sc.ctr,
          cvr: sc.cvr,
          incrementality: sc.incrementality,
          firstPurchaseGrossProfit: sc.firstPurchaseGrossProfit,
          followUpGrossProfit: sc.followUpGrossProfit,
          grossProfitPerCustomer: sc.grossProfitPerCustomer,
        },
        budgetNotice: null,
      };
    });
  }, []);

  const applyScenarioPreset = useCallback(
    (opts: {
      scope: ScopeId;
      scenario: ScenarioKey;
      radiusKm: number;
      useFullRequiredBudget: boolean;
    }) => {
      const sc = geoData.scenarios[opts.scenario];
      const isBaseAll20 = opts.scope === 'all' && opts.radiusKm === 20;
      const budget = opts.useFullRequiredBudget
        ? isBaseAll20
          ? sc.budget
          : computeRequiredBudget(
              opts.scope,
              opts.radiusKm,
              sc.targetRatio,
              sc.monthlyFrequency,
              sc.months,
              sc.cpm,
              geoData
            )
        : sc.budget;

      setState({
        input: {
          scope: opts.scope,
          radiusKm: opts.radiusKm,
          budget,
          targetRatio: sc.targetRatio,
          monthlyFrequency: sc.monthlyFrequency,
          months: sc.months,
          cpm: sc.cpm,
          ctr: sc.ctr,
          cvr: sc.cvr,
          incrementality: sc.incrementality,
          firstPurchaseGrossProfit: sc.firstPurchaseGrossProfit,
          followUpGrossProfit: sc.followUpGrossProfit,
          grossProfitPerCustomer: sc.grossProfitPerCustomer,
        },
        referenceScenario: opts.scenario,
        isCustom: !isBaseAll20 || !opts.useFullRequiredBudget,
        budgetNotice: null,
      });
    },
    []
  );

  const resetAll = useCallback(() => {
    setState(buildInitialState());
  }, []);

  const dismissBudgetNotice = useCallback(() => {
    setState((prev) => ({ ...prev, budgetNotice: null }));
  }, []);

  return {
    input: state.input,
    output,
    baselineInput,
    baselineOutput,
    referenceScenario: state.referenceScenario,
    isCustom: state.isCustom,
    budgetNotice: state.budgetNotice,
    budgetSliderMax,
    selectScenario,
    selectScope,
    updateBudget,
    matchRequiredBudget,
    updateRadiusKm,
    updateTargetRatio,
    updateMonthlyFrequency,
    updateAdvancedParam,
    resetAdvancedParams,
    applyScenarioPreset,
    resetAll,
    dismissBudgetNotice,
  };
}
