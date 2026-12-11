import validationRaw from './validation_tests.json';
import { geoData } from '../data';
import { calculateStrategy, computeRequiredBudget } from '../engine/calculator';
import type { ValidationSuite } from '../data/types';

const suite = validationRaw as ValidationSuite;
const EXPECTED_KEYS = [
  'population',
  'potentialBuyers',
  'requiredImpressions',
  'requiredBudget',
  'impressions',
  'spend',
  'unusedBudget',
  'reach',
  'coverageRatio',
  'clicks',
  'attributedNewCustomers',
  'incrementalNewCustomers',
  'incrementalGrossProfit',
  'netContribution',
  'impactPercentage',
] as const;

let passedCases = 0;
let failedCases = 0;
let totalFieldChecks = 0;
let maxAbsDiff = 0;
const failures: string[] = [];

for (const testCase of suite.cases) {
  const actual = calculateStrategy(testCase.input, geoData);
  let casePassed = true;

  for (const key of EXPECTED_KEYS) {
    totalFieldChecks += 1;
    const exp = testCase.expected[key];
    const act = actual[key];
    const diff = Math.abs(act - exp);
    if (diff > maxAbsDiff) maxAbsDiff = diff;

    if (diff > suite.absoluteTolerance) {
      casePassed = false;
      failures.push(
        `[FAIL] ${testCase.name}.${key}: expected=${exp}, actual=${act}, diff=${diff}`
      );
    }
  }

  if (casePassed) {
    passedCases += 1;
  } else {
    failedCases += 1;
  }
}

console.log('=== BAC Geo-Targeting Strategy Engine Validation ===');
console.log(
  `Cases: ${passedCases}/${suite.cases.length} passed (${failedCases} failed)`
);
console.log(
  `Field checks: ${totalFieldChecks}, tolerance: ${suite.absoluteTolerance}, maxAbsDiff: ${maxAbsDiff.toExponential(3)}`
);

// Data consistency checks
console.log('\n=== Data Consistency Checks ===');
const dataIssues: string[] = [];

// 1. Check store 20km and 35km population against county aggregation
for (const store of geoData.stores) {
  const base = geoData.scenarios.base;
  const out20 = calculateStrategy({ ...base, scope: store.id, radiusKm: 20 }, geoData);
  const out35 = calculateStrategy({ ...base, scope: store.id, radiusKm: 35 }, geoData);
  if (out20.population !== store.population20km) {
    dataIssues.push(
      `Store ${store.id} 20km pop mismatch: store=${store.population20km}, counties=${out20.population}`
    );
  }
  if (out35.population !== store.population35km) {
    dataIssues.push(
      `Store ${store.id} 35km pop mismatch: store=${store.population35km}, counties=${out35.population}`
    );
  }
}

// 2. Check group totals vs sum of 7 stores
const sumAnnualNewCustomers = geoData.stores.reduce((a, s) => a + s.annualNewCustomers, 0);
const sumAnnualizedGP = geoData.stores.reduce((a, s) => a + s.annualizedGrossProfit, 0);
if (Math.abs(sumAnnualNewCustomers - geoData.constants.groupAnnualNewCustomers) > 1e-6) {
  dataIssues.push(
    `groupAnnualNewCustomers mismatch: constant=${geoData.constants.groupAnnualNewCustomers}, sum(stores)=${sumAnnualNewCustomers}`
  );
}
if (Math.abs(sumAnnualizedGP - geoData.constants.groupAnnualizedGrossProfit) > 0.05) {
  dataIssues.push(
    `groupAnnualizedGrossProfit mismatch: constant=${geoData.constants.groupAnnualizedGrossProfit}, sum(stores)=${sumAnnualizedGP}`
  );
} else if (Math.abs(sumAnnualizedGP - geoData.constants.groupAnnualizedGrossProfit) > 1e-6) {
  console.log(
    `Note: constants.groupAnnualizedGrossProfit (${geoData.constants.groupAnnualizedGrossProfit}) vs sum(stores.annualizedGrossProfit) (${sumAnnualizedGP}), diff=${(sumAnnualizedGP - geoData.constants.groupAnnualizedGrossProfit).toFixed(6)}`
  );
}

// 3. Check scenarios budget vs computed requiredBudget at 20km all
for (const key of ['conservative', 'base', 'optimistic'] as const) {
  const sc = geoData.scenarios[key];
  const req = computeRequiredBudget('all', 20, sc.targetRatio, sc.monthlyFrequency, sc.months, sc.cpm, geoData);
  const diff = Math.abs(req - sc.budget);
  if (diff > 1e-6) {
    dataIssues.push(`Scenario ${key} budget mismatch: scenario=${sc.budget}, required=${req}, diff=${diff}`);
  }
  if (sc.firstPurchaseGrossProfit + sc.followUpGrossProfit !== sc.grossProfitPerCustomer) {
    dataIssues.push(
      `Scenario ${key} GP sum mismatch: ${sc.firstPurchaseGrossProfit}+${sc.followUpGrossProfit} != ${sc.grossProfitPerCustomer}`
    );
  }
  const out = calculateStrategy({ ...sc, scope: 'all', radiusKm: 20 }, geoData);
  console.log(
    `Scenario [${key}]: impact=${out.impactPercentage.toFixed(2)}% | imp=${Math.round(out.impressions).toLocaleString()} | incCust=${out.incrementalNewCustomers.toFixed(2)} | netContrib=$${Math.round(out.netContribution).toLocaleString()}`
  );
}

if (failures.length > 0) {
  console.error('\nFAILURES:');
  for (const f of failures) console.error(f);
  process.exit(1);
}

if (dataIssues.length > 0) {
  console.log('\nData consistency discrepancies found:');
  for (const issue of dataIssues) console.log(' - ' + issue);
} else {
  console.log('All store 20km/35km populations, scenario budgets, and gross profit sums are consistent.');
}
