import rawData from './geo_targeting_data.json';
import type { GeoTargetingData, StoreRecord, ScopeId } from './types';

export const geoData: GeoTargetingData = rawData as GeoTargetingData;

export function getStoreById(storeId: ScopeId): StoreRecord | undefined {
  if (storeId === 'all') return undefined;
  return geoData.stores.find((s) => s.id === storeId);
}

export function getSelectedStores(scope: ScopeId): StoreRecord[] {
  if (scope === 'all') return geoData.stores;
  const store = getStoreById(scope);
  return store ? [store] : [];
}

export function getRadiusStepThresholds(scope: ScopeId): Array<{ distanceKm: number; county: string; state: string; population: number }> {
  return geoData.counties
    .filter((c) => (scope === 'all' || c.storeId === scope) && c.distanceKm > 0)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .map((c) => ({
      distanceKm: c.distanceKm,
      county: c.county,
      state: c.state,
      population: c.population,
    }));
}
