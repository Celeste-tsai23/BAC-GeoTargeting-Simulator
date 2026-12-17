import { useEffect, useMemo, useState } from 'react';
import { Box, Layers, Map as MapIcon, Pause, Play, RotateCcw } from 'lucide-react';
import { getStoreById } from '../../data';
import type { ScopeId } from '../../data/types';
import {
  evaluateCitizensRuntime,
  generateCityLayout,
  type CitizenStatus,
} from './cityGenerator';
import { CityFallback2D } from './CityFallback2D';
import { CityScene3D } from './CityScene3D';
import { SceneInspectorCard } from './SceneInspectorCard';
import type { LandmarkFootprint } from './stateProfiles';
import { StoreMapView } from './StoreMapView';

export type CenterViewMode = 'city3d' | 'usmap';

interface LiveCityViewportProps {
  scope: ScopeId;
  radiusKm: number;
  targetRatio: number;
  coverageRatio: number;
  monthlyFrequency: number;
  spend: number;
  viewMode: CenterViewMode;
  onChangeViewMode: (mode: CenterViewMode) => void;
  onSelectScope: (scope: ScopeId) => void;
}

export function LiveCityViewport({
  scope,
  radiusKm,
  targetRatio,
  coverageRatio,
  monthlyFrequency,
  spend,
  viewMode,
  onChangeViewMode,
  onSelectScope,
}: LiveCityViewportProps) {
  const selectedStore = getStoreById(scope);
  const scopeSubtitle = selectedStore
    ? `${selectedStore.state} · ${selectedStore.county}`
    : '7 店合計策略｜商圈模擬示意';
  const layout = useMemo(() => generateCityLayout(scope), [scope]);

  const citizensRuntime = useMemo(
    () =>
      evaluateCitizensRuntime(
        layout.citizens,
        radiusKm,
        targetRatio,
        coverageRatio,
        spend
      ),
    [layout.citizens, radiusKm, targetRatio, coverageRatio, spend]
  );

  const [selectedCitizenIndex, setSelectedCitizenIndex] = useState<number | null>(null);
  const [liveInspectOverride, setLiveInspectOverride] = useState<{
    status?: CitizenStatus;
    distKm?: number;
  } | null>(null);
  const [storeSelected, setStoreSelected] = useState(false);
  const [selectedLandmark, setSelectedLandmark] = useState<LandmarkFootprint | null>(null);
  const [cameraResetSignal, setCameraResetSignal] = useState(0);
  const [isCrowdMoving, setIsCrowdMoving] = useState(true);
  const [use2DFallback, setUse2DFallback] = useState(false);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);

  // Clear stale selection whenever the user switches store scope
  useEffect(() => {
    setSelectedCitizenIndex(null);
    setLiveInspectOverride(null);
    setStoreSelected(false);
    setSelectedLandmark(null);
  }, [scope]);

  const selectedCitizen = useMemo(() => {
    if (selectedCitizenIndex === null) return null;
    const base = citizensRuntime[selectedCitizenIndex];
    if (!base) return null;
    if (!liveInspectOverride) return base;
    const liveStatus = liveInspectOverride.status ?? base.status;
    const liveDistKm = liveInspectOverride.distKm ?? base.distanceKm;
    return {
      ...base,
      distanceKm: liveDistKm,
      inRadius: liveDistKm <= radiusKm,
      isCovered: liveStatus === 'covered',
      status: liveStatus,
    };
  }, [selectedCitizenIndex, citizensRuntime, liveInspectOverride, radiusKm]);

  const handleSelectCitizen = (idx: number, liveStatus?: CitizenStatus, liveDistKm?: number) => {
    setStoreSelected(false);
    setSelectedLandmark(null);
    setSelectedCitizenIndex(idx);
    setLiveInspectOverride(
      liveStatus !== undefined || liveDistKm !== undefined
        ? { status: liveStatus, distKm: liveDistKm }
        : null
    );
  };

  const handleSelectStore = () => {
    setSelectedCitizenIndex(null);
    setLiveInspectOverride(null);
    setSelectedLandmark(null);
    setStoreSelected(true);
  };

  const handleSelectLandmark = (landmark: LandmarkFootprint) => {
    setSelectedCitizenIndex(null);
    setLiveInspectOverride(null);
    setStoreSelected(false);
    setSelectedLandmark(landmark);
  };

  const handleClearSelection = () => {
    setSelectedCitizenIndex(null);
    setLiveInspectOverride(null);
    setStoreSelected(false);
    setSelectedLandmark(null);
  };

  const handleWebGLFallback = (reason: string) => {
    setFallbackReason(reason);
    setUse2DFallback(true);
  };

  const handleSelectStoreAndEnter3D = (nextScope: ScopeId) => {
    onSelectScope(nextScope);
    setSelectedCitizenIndex(null);
    setLiveInspectOverride(null);
    setStoreSelected(false);
    setSelectedLandmark(null);
    onChangeViewMode('city3d');
  };

  return (
    <section
      className="relative flex flex-col w-full h-full min-h-[420px] bg-[#DFE6D7] rounded-xl border border-[#CBD4C3] overflow-hidden"
      aria-label="中央 3D 等角微縮城市與門市地圖"
    >
      {/* Top Overlay Header inside Center Stage */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 z-10 flex items-start justify-between px-4 pt-3 gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-bold tracking-wide text-[#193D31] truncate">
            {viewMode === 'city3d' ? 'LIVE 3D CITY' : 'US STORE MAP'}
          </h2>
          <p className="text-[11px] font-medium text-[#2F4B3E] mt-0.5 truncate">
            {viewMode === 'city3d' ? scopeSubtitle : '美國 50 州策略門市分布圖'}
          </p>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <div
            className="inline-flex items-center p-0.5 bg-[#FCFCF8] border border-[#C6D0BE] rounded-md"
            role="group"
            aria-label="切換中央檢視模式"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('city3d')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'city3d'
                  ? 'bg-[#193D31] text-[#FCFCF8]'
                  : 'text-[#395347] hover:text-[#193D31]'
              }`}
            >
              <Box className="w-3 h-3" />
              <span>3D 商圈</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('usmap')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'usmap'
                  ? 'bg-[#193D31] text-[#FCFCF8]'
                  : 'text-[#395347] hover:text-[#193D31]'
              }`}
            >
              <MapIcon className="w-3 h-3" />
              <span>美國地圖</span>
            </button>
          </div>

          {viewMode === 'city3d' && (
            <button
              type="button"
              onClick={() => setIsCrowdMoving((m) => !m)}
              className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium text-[#193D31] bg-[#FCFCF8] hover:bg-[#F3F6EE] border border-[#C6D0BE] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={isCrowdMoving ? '暫停客群步行' : '啟動客群步行'}
            >
              {isCrowdMoving ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span className="hidden xl:inline">{isCrowdMoving ? '暫停動態' : '啟動動態'}</span>
            </button>
          )}

          {viewMode === 'city3d' && !use2DFallback && (
            <button
              type="button"
              onClick={() => setCameraResetSignal((n) => n + 1)}
              className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium text-[#193D31] bg-[#FCFCF8] hover:bg-[#F3F6EE] border border-[#C6D0BE] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="回到預設等角視角"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden xl:inline">回預設視角</span>
            </button>
          )}

          {viewMode === 'city3d' && (
            <button
              type="button"
              onClick={() => {
                setFallbackReason(null);
                setUse2DFallback((prev) => !prev);
              }}
              className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium text-[#193D31] bg-[#FCFCF8] hover:bg-[#F3F6EE] border border-[#C6D0BE] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={use2DFallback ? '切換回 3D 場景' : '切換為 2D 平面圖'}
            >
              <Layers className="w-3 h-3" />
              <span className="hidden xl:inline">{use2DFallback ? '切換 3D' : '2D 平面圖'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Inspector Card (Store, Real-World Landmark, or Walking Citizen) */}
      {viewMode === 'city3d' && (
        <SceneInspectorCard
          selectedCitizen={selectedCitizen}
          storeSelected={storeSelected}
          selectedLandmark={selectedLandmark}
          scope={scope}
          radiusKm={radiusKm}
          monthlyFrequency={monthlyFrequency}
          onClose={handleClearSelection}
        />
      )}

      {/* Main Center Stage Content */}
      <div className="relative flex-1 w-full h-full">
        <div className={`w-full h-full ${viewMode === 'city3d' ? 'block' : 'hidden'}`}>
          {use2DFallback ? (
            <CityFallback2D
              layout={layout}
              citizensRuntime={citizensRuntime}
              radiusKm={radiusKm}
              coverageRatio={coverageRatio}
              spend={spend}
              isCrowdMoving={isCrowdMoving}
              selectedCitizenIndex={selectedCitizenIndex}
              storeSelected={storeSelected}
              fallbackReason={fallbackReason}
              onSelectCitizen={handleSelectCitizen}
              onSelectStore={handleSelectStore}
              onSelectLandmark={handleSelectLandmark}
              onClearSelection={handleClearSelection}
            />
          ) : (
            <CityScene3D
              layout={layout}
              citizensRuntime={citizensRuntime}
              radiusKm={radiusKm}
              coverageRatio={coverageRatio}
              monthlyFrequency={monthlyFrequency}
              spend={spend}
              isCrowdMoving={isCrowdMoving}
              selectedCitizenIndex={selectedCitizenIndex}
              storeSelected={storeSelected}
              selectedLandmarkId={selectedLandmark?.id ?? null}
              cameraResetSignal={cameraResetSignal}
              onSelectCitizen={handleSelectCitizen}
              onSelectStore={handleSelectStore}
              onSelectLandmark={handleSelectLandmark}
              onClearSelection={handleClearSelection}
              onWebGLFallback={handleWebGLFallback}
            />
          )}
        </div>

        {viewMode === 'usmap' && (
          <div className="absolute inset-0">
            <StoreMapView
              currentScope={scope}
              radiusKm={radiusKm}
              onSelectStoreAndEnter3D={handleSelectStoreAndEnter3D}
              onSelectAllStores={() => handleSelectStoreAndEnter3D('all')}
              onSwitchTo3D={() => onChangeViewMode('city3d')}
            />
          </div>
        )}
      </div>

      {/* Bottom Radius Anchor & High-Visibility Red / Yellow Accessible Legend */}
      {viewMode === 'city3d' && (
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 flex flex-col items-center pb-3 px-3 gap-1.5">
          <div className="inline-flex items-center gap-2 bg-[#193D31] text-[#FCFCF8] px-4 py-1.5 rounded-lg shadow-sm">
            <span className="font-mono-num text-sm font-semibold">{radiusKm} km</span>
            <span className="text-xs font-medium tracking-wide">
              {scope === 'all' ? '商圈範圍' : `${scope} 商圈`}
            </span>
            <span className="text-[11px] text-[#CBE0D3] border-l border-[#376354] pl-2">
              點選門市、地標或人物檢視詳情
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[#264236] bg-[#FCFCF8]/95 border border-[#CAD4C3] px-3 py-1 rounded-md">
            <span className="inline-flex items-center gap-1.5">
              <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
                <circle cx="6" cy="6" r="4.5" fill="#E53935" stroke="#8E1917" strokeWidth="1.2" />
              </svg>
              <span>圈內 TA（已覆蓋・紅）</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
                <polygon points="6,1 11,6 6,11 1,6" fill="#B71C1C" />
              </svg>
              <span>圈內 TA（未覆蓋・深紅）</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
                <polygon
                  points="6,1 10.5,3.5 10.5,8.5 6,11 1.5,8.5 1.5,3.5"
                  fill="#FFD600"
                  stroke="#B47B00"
                  strokeWidth="1.2"
                />
              </svg>
              <span>圈外 TA（超出半徑・黃）</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <rect x="1.5" y="1.5" width="7" height="7" rx="1" fill="#97A299" />
              </svg>
              <span>一般居民</span>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
