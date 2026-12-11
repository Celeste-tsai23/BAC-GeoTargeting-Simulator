import { geoData, getSelectedStores } from '../data';
import type {
  BudgetStatus,
  CountyRecord,
  GeoTargetingData,
  ScopeId,
  StrategyInput,
  StrategyOutput,
} from '../data/types';

export const BUDGET_EXACT_TOLERANCE_USD = 0.01;

export interface InputValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateStrategyInput(input: StrategyInput): InputValidationResult {
  const errors: string[] = [];

  const numericFields: Array<[keyof StrategyInput, number]> = [
    ['radiusKm', input.radiusKm],
    ['budget', input.budget],
    ['targetRatio', input.targetRatio],
    ['monthlyFrequency', input.monthlyFrequency],
    ['months', input.months],
    ['cpm', input.cpm],
    ['ctr', input.ctr],
    ['cvr', input.cvr],
    ['incrementality', input.incrementality],
    ['firstPurchaseGrossProfit', input.firstPurchaseGrossProfit],
    ['followUpGrossProfit', input.followUpGrossProfit],
    ['grossProfitPerCustomer', input.grossProfitPerCustomer],
  ];

  for (const [key, val] of numericFields) {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      errors.push(`參數 ${key} 必須為有限數值`);
    }
  }

  if (input.cpm <= 0) errors.push('CPM 必須大於 0');
  if (input.budget < 0) errors.push('預算不可為負數');
  if (input.radiusKm < 0) errors.push('半徑不可為負數');
  if (input.targetRatio < 0 || input.targetRatio > 1) errors.push('潛在買家比例必須介於 0 與 1 之間');
  if (input.ctr < 0 || input.ctr > 1) errors.push('CTR 必須介於 0 與 1 之間');
  if (input.cvr < 0 || input.cvr > 1) errors.push('CVR 必須介於 0 與 1 之間');
  if (input.incrementality < 0 || input.incrementality > 1) errors.push('增量比例必須介於 0 與 1 之間');
  if (input.monthlyFrequency <= 0) errors.push('每月曝光頻率必須為正數');
  if (input.months <= 0) errors.push('投放月數必須為正數');

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function getMatchedCounties(
  scope: ScopeId,
  radiusKm: number,
  data: GeoTargetingData = geoData
): CountyRecord[] {
  const raw = data.counties.filter(
    (c) => (scope === 'all' || c.storeId === scope) && c.distanceKm <= radiusKm
  );
  // Deduplicate by FIPS (preserving leading zeros as string)
  const deduped = new Map<string, CountyRecord>();
  for (const county of raw) {
    if (!deduped.has(county.fips)) {
      deduped.set(county.fips, county);
    }
  }
  return Array.from(deduped.values());
}

export function computeRequiredBudget(
  scope: ScopeId,
  radiusKm: number,
  targetRatio: number,
  monthlyFrequency: number,
  months: number,
  cpm: number,
  data: GeoTargetingData = geoData
): number {
  const matched = getMatchedCounties(scope, radiusKm, data);
  const population = matched.reduce((acc, c) => acc + c.population, 0);
  const potentialBuyers = population * targetRatio;
  const requiredImpressions = potentialBuyers * monthlyFrequency * months;
  return (requiredImpressions * cpm) / 1000;
}

/**
 * Pure calculation engine strictly implementing SPEC v1.1 §5.
 * Retains full floating-point precision internally; rounding is only for UI display.
 */
export function calculateStrategy(
  x: StrategyInput,
  data: GeoTargetingData = geoData
): StrategyOutput {
  const validation = validateStrategyInput(x);
  if (!validation.valid) {
    throw new Error(`策略輸入無效：${validation.errors.join('；')}`);
  }

  const matched = data.counties.filter(
    (c) => (x.scope === 'all' || c.storeId === x.scope) && c.distanceKm <= x.radiusKm
  );
  const uniqueByFips = new Map<string, CountyRecord>();
  for (const c of matched) {
    if (!uniqueByFips.has(c.fips)) {
      uniqueByFips.set(c.fips, c);
    }
  }
  const matchedCounties = Array.from(uniqueByFips.values());

  const population = [...new Map(matched.map((c) => [c.fips, c.population])).values()].reduce(
    (a, b) => a + b,
    0
  );
  const potentialBuyers = population * x.targetRatio;
  const requiredImpressions = potentialBuyers * x.monthlyFrequency * x.months;
  const requiredBudget = (requiredImpressions * x.cpm) / 1000;
  const impressions = Math.min(requiredImpressions, (x.budget / x.cpm) * 1000);
  const spend = (impressions * x.cpm) / 1000;
  const unusedBudget = Math.max(0, x.budget - spend);
  const reach = impressions / (x.monthlyFrequency * x.months);
  const coverageRatio = potentialBuyers > 0 ? reach / potentialBuyers : 0;
  const clicks = impressions * x.ctr;
  const attributedNewCustomers = clicks * x.cvr;
  const incrementalNewCustomers = attributedNewCustomers * x.incrementality;
  const incrementalGrossProfit = incrementalNewCustomers * x.grossProfitPerCustomer;
  const netContribution = incrementalGrossProfit - spend;
  const impactPercentage = (netContribution / data.constants.usAnnualizedGrossProfit) * 100;

  // Derived UI metrics
  const budgetUtilization = x.budget > 0 ? spend / x.budget : 0;
  const budgetShortfall = Math.max(0, requiredBudget - x.budget);

  let budgetStatus: BudgetStatus;
  if (x.budget === 0) {
    budgetStatus = 'zero';
  } else if (Math.abs(x.budget - requiredBudget) <= BUDGET_EXACT_TOLERANCE_USD) {
    budgetStatus = 'exact';
  } else if (x.budget < requiredBudget) {
    budgetStatus = 'under';
  } else {
    budgetStatus = 'excess';
  }

  const selectedStores = getSelectedStores(x.scope);
  const selectedAnnualNewCustomers = selectedStores.reduce(
    (sum, s) => sum + s.annualNewCustomers,
    0
  );
  const newCustomerLiftRatio =
    selectedAnnualNewCustomers > 0
      ? incrementalNewCustomers / selectedAnnualNewCustomers
      : null;

  const costPerIncrementalCustomer =
    incrementalNewCustomers > 0 ? spend / incrementalNewCustomers : null;
  const grossProfitPerDollar =
    spend > 0 ? incrementalGrossProfit / spend : null;

  const groupImpactPercentage =
    (netContribution / data.constants.groupAnnualizedGrossProfit) * 100;
  const us2019ImpactPercentage =
    (netContribution / data.constants.us2019GrossProfit) * 100;

  return {
    population,
    potentialBuyers,
    requiredImpressions,
    requiredBudget,
    impressions,
    spend,
    unusedBudget,
    reach,
    coverageRatio,
    clicks,
    attributedNewCustomers,
    incrementalNewCustomers,
    incrementalGrossProfit,
    netContribution,
    impactPercentage,
    matchedCounties,
    budgetUtilization,
    budgetShortfall,
    budgetStatus,
    selectedAnnualNewCustomers,
    newCustomerLiftRatio,
    costPerIncrementalCustomer,
    grossProfitPerDollar,
    groupImpactPercentage,
    us2019ImpactPercentage,
  };
}

/**
 * Builds the scope-matched baseline (20 km, base scenario parameters, full required budget)
 * using the exact same calculation engine for fair comparison (SPEC §6).
 */
export function buildBaselineInputForScope(
  scope: ScopeId,
  data: GeoTargetingData = geoData
): StrategyInput {
  const base = data.scenarios.base;
  const radiusKm = data.default.radiusKm; // 20 km
  const requiredBudget = computeRequiredBudget(
    scope,
    radiusKm,
    base.targetRatio,
    base.monthlyFrequency,
    base.months,
    base.cpm,
    data
  );

  return {
    scope,
    radiusKm,
    budget: scope === 'all' ? base.budget : requiredBudget,
    targetRatio: base.targetRatio,
    monthlyFrequency: base.monthlyFrequency,
    months: base.months,
    cpm: base.cpm,
    ctr: base.ctr,
    cvr: base.cvr,
    incrementality: base.incrementality,
    firstPurchaseGrossProfit: base.firstPurchaseGrossProfit,
    followUpGrossProfit: base.followUpGrossProfit,
    grossProfitPerCustomer: base.grossProfitPerCustomer,
  };
}
