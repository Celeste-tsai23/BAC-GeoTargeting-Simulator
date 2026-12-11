export type ScenarioKey = 'conservative' | 'base' | 'optimistic';
export type ScopeId = 'all' | string;

export interface StoreRecord {
  id: string;
  state: string;
  group: number;
  county: string;
  fips: string;
  latitude: number;
  longitude: number;
  population20km: number;
  population35km: number;
  areaM2: number;
  historicalCustomers: number;
  annualNewCustomers: number;
  annualizedGrossProfit: number;
  revenue2018_2019: number;
  grossProfit2018_2019: number;
  source: {
    catchment: string;
    metrics: string;
  };
}

export interface CountyRecord {
  storeId: string;
  county: string;
  state: string;
  fips: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  population: number;
  source: string;
}

export interface ScenarioConfig {
  targetRatio: number;
  monthlyFrequency: number;
  months: number;
  cpm: number;
  ctr: number;
  cvr: number;
  incrementality: number;
  firstPurchaseGrossProfit: number;
  followUpGrossProfit: number;
  grossProfitPerCustomer: number;
  budget: number;
  source: string;
}

export interface SimulationRules {
  budgetMin: number;
  budgetMax: number;
  radiusMin: number;
  radiusMax: number;
  targetRatioMin: number;
  targetRatioMax: number;
  frequencyMin: number;
  frequencyMax: number;
  populationMethod: string;
  budgetConstraint: string;
  reachMethod: string;
}

export interface GeoTargetingData {
  schemaVersion: string;
  source: {
    file: string;
    version: string;
    sha256: string;
  };
  constants: {
    usAnnualizedGrossProfit: number;
    us2019GrossProfit: number;
    groupAnnualizedGrossProfit: number;
    groupAnnualNewCustomers: number;
  };
  stores: StoreRecord[];
  counties: CountyRecord[];
  scenarios: Record<ScenarioKey, ScenarioConfig>;
  default: {
    scope: ScopeId;
    radiusKm: number;
    scenario: ScenarioKey;
  };
  simulationRules: SimulationRules;
  sourceRows: Record<string, Array<Array<string | number | null>>>;
  sourceFormulas: Record<string, string>;
}

export interface StrategyInput {
  scope: ScopeId;
  radiusKm: number;
  budget: number;
  targetRatio: number;
  monthlyFrequency: number;
  months: number;
  cpm: number;
  ctr: number;
  cvr: number;
  incrementality: number;
  firstPurchaseGrossProfit: number;
  followUpGrossProfit: number;
  grossProfitPerCustomer: number;
}

export type BudgetStatus = 'zero' | 'under' | 'exact' | 'excess';

export interface StrategyOutput {
  // Core 15 fields matching validation_tests.json expected schema
  population: number;
  potentialBuyers: number;
  requiredImpressions: number;
  requiredBudget: number;
  impressions: number;
  spend: number;
  unusedBudget: number;
  reach: number;
  coverageRatio: number;
  clicks: number;
  attributedNewCustomers: number;
  incrementalNewCustomers: number;
  incrementalGrossProfit: number;
  netContribution: number;
  impactPercentage: number;

  // Derived operational metrics (purely derived from core outputs & data)
  matchedCounties: CountyRecord[];
  budgetUtilization: number;
  budgetShortfall: number;
  budgetStatus: BudgetStatus;
  selectedAnnualNewCustomers: number;
  newCustomerLiftRatio: number | null;
  costPerIncrementalCustomer: number | null;
  grossProfitPerDollar: number | null;
  groupImpactPercentage: number;
  us2019ImpactPercentage: number;
}

export interface ValidationCase {
  name: string;
  input: StrategyInput;
  expected: {
    population: number;
    potentialBuyers: number;
    requiredImpressions: number;
    requiredBudget: number;
    impressions: number;
    spend: number;
    unusedBudget: number;
    reach: number;
    coverageRatio: number;
    clicks: number;
    attributedNewCustomers: number;
    incrementalNewCustomers: number;
    incrementalGrossProfit: number;
    netContribution: number;
    impactPercentage: number;
  };
}

export interface ValidationSuite {
  units: {
    impactPercentage: string;
    coverageRatio: string;
  };
  absoluteTolerance: number;
  cases: ValidationCase[];
}
