import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Map as MapIcon, Pause, Play, RotateCcw } from 'lucide-react';
import { getStoreById } from '../../data';
import type { ScopeId } from '../../data/types';
import {
  evaluateCitizensRuntime,
  generateCityLayout,
  type CitizenStatus,
} from './cityGenerator';
import { CityScene3D } from './CityScene3D';
import { SceneInspectorCard } from './SceneInspectorCard';
import type { LandmarkFootprint } from './stateProfiles';
import { StoreMapView } from './StoreMapView';

export type CenterViewMode = 'city3d' | 'usmap';

export interface InspectorCommand {
  nonce: number;
  action: 'select_red_ta' | 'clear';
}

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
  inspectorCommand?: InspectorCommand | null;
  highlightLegend?: boolean;
  forcePaused?: boolean;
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
  inspectorCommand = null,
  highlightLegend = false,
  forcePaused = false,
}: LiveCityViewportProps) {
  const selectedStore = getStoreById(scope);
  const scopeSubtitle = selectedStore
    ? `${selectedStore.state} · ${selectedStore.county}`
    : '群一 7 店合計商圈';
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
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedCitizenIndex(null);
    setLiveInspectOverride(null);
    setStoreSelected(false);
    setSelectedLandmark(null);
  }, [scope]);

  const lastHandledNonceRef = useRef(0);

  useEffect(() => {
    if (!inspectorCommand || inspectorCommand.nonce === lastHandledNonceRef.current) return;
    lastHandledNonceRef.current = inspectorCommand.nonce;

    if (inspectorCommand.action === 'clear') {
      setSelectedCitizenIndex(null);
      setLiveInspectOverride(null);
      setStoreSelected(false);
      setSelectedLandmark(null);
      return;
    }
    if (inspectorCommand.action === 'select_red_ta') {
      const covered = citizensRuntime.filter((c) => c.status === 'covered');
      const preferred =
        covered.find((c) => c.distanceKm >= 7 && c.distanceKm <= 15) ?? covered[0];
      if (preferred) {
        setStoreSelected(false);
        setSelectedLandmark(null);
        setLiveInspectOverride(null);
        setSelectedCitizenIndex(preferred.index);
      }
    }
  }, [inspectorCommand, citizensRuntime]);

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
      className="relative flex flex-col w-full h-full min-h-[380px] bg-[#DFE6D7] rounded-xl border border-[#CBD4C3] overflow-hidden"
      aria-label="3D 商圈與全美門市分布"
    >
      {/* Solid Non-Overlapping Top Bar (Zero truncation on Phone, Tablet & Desktop) */}
      <div className="relative z-20 shrink-0 flex items-center justify-between px-3 sm:px-4 py-2 gap-2 bg-[#E8EEE3] border-b border-[#CBD4C3]">
        {/* Title & subtitle on Tablet/Desktop (Mobile shows full store selector right above in TopBar) */}
        <div className="hidden sm:block min-w-0 flex-1">
          <h2 className="font-display text-sm font-bold tracking-wide text-[#193D31] truncate">
            {viewMode === 'city3d' ? '3D 商圈檢視' : '全美門市分布'}
          </h2>
          <p className="text-[11px] font-medium text-[#375245] truncate">
            {viewMode === 'city3d' ? scopeSubtitle : '點選深綠色州別可切換門市'}
          </p>
        </div>

        <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-1.5 shrink-0">
          <div
            className="inline-flex items-center p-0.5 bg-[#FCFCF8] border border-[#C6D0BE] rounded-lg"
            role="group"
            aria-label="切換 3D 商圈與全美地圖"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('city3d')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'city3d'
                  ? 'bg-[#193D31] text-[#FCFCF8]'
                  : 'text-[#395347] hover:text-[#193D31]'
              }`}
            >
              <Box className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
              <span>3D 商圈</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('usmap')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'usmap'
                  ? 'bg-[#193D31] text-[#FCFCF8]'
                  : 'text-[#395347] hover:text-[#193D31]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
              <span>美國地圖</span>
            </button>
          </div>

          {viewMode === 'city3d' && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsCrowdMoving((m) => !m)}
                className="inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 py-1.5 text-[11px] font-medium text-[#193D31] bg-[#FCFCF8] hover:bg-[#F3F6EE] border border-[#C6D0BE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title={isCrowdMoving ? '暫停人流移動' : '繼續人流移動'}
                aria-label={isCrowdMoving ? '暫停人流移動' : '繼續人流移動'}
              >
                {isCrowdMoving ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span className="sm:hidden 2xl:inline">{isCrowdMoving ? '暫停' : '播放'}</span>
              </button>

              <button
                type="button"
                onClick={() => setCameraResetSignal((n) => n + 1)}
                className="inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 py-1.5 text-[11px] font-medium text-[#193D31] bg-[#FCFCF8] hover:bg-[#F3F6EE] border border-[#C6D0BE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="重設 3D 視角"
                aria-label="重設 3D 視角"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="sm:hidden 2xl:inline">視角</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Unobstructed Center Canvas / US Map */}
      <div className="relative flex-1 min-h-0 w-full">
        <div className={`w-full h-full ${viewMode === 'city3d' ? 'block' : 'hidden'}`}>
          {webglError ? (
            <div className="w-full h-full flex items-center justify-center p-6 bg-[#DFE6D7]">
              <div className="max-w-sm text-center bg-[#FCFCF8] border border-[#CBD4C3] rounded-xl p-5 space-y-2">
                <p className="text-sm font-bold text-[#193D31]">無法載入 3D 畫面</p>
                <p className="text-xs text-[#546A5F] leading-relaxed">{webglError}</p>
              </div>
            </div>
          ) : (
            <CityScene3D
              layout={layout}
              citizensRuntime={citizensRuntime}
              radiusKm={radiusKm}
              coverageRatio={coverageRatio}
              monthlyFrequency={monthlyFrequency}
              spend={spend}
              isCrowdMoving={isCrowdMoving}
              forcePaused={forcePaused}
              selectedCitizenIndex={selectedCitizenIndex}
              storeSelected={storeSelected}
              selectedLandmarkId={selectedLandmark?.id ?? null}
              cameraResetSignal={cameraResetSignal}
              onSelectCitizen={handleSelectCitizen}
              onSelectStore={handleSelectStore}
              onSelectLandmark={handleSelectLandmark}
              onClearSelection={handleClearSelection}
              onWebGLFallback={setWebglError}
            />
          )}

          {/* Inspector Card inside canvas bounds (never overlaps solid header or footer) */}
          <SceneInspectorCard
            selectedCitizen={selectedCitizen}
            storeSelected={storeSelected}
            selectedLandmark={selectedLandmark}
            scope={scope}
            radiusKm={radiusKm}
            monthlyFrequency={monthlyFrequency}
            onClose={handleClearSelection}
          />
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

      {/* Solid Non-Overlapping Footer Legend Bar in 3D Mode */}
      {viewMode === 'city3d' && (
        <div
          className={`shrink-0 border-t px-3 py-2 flex flex-col 2xl:flex-row 2xl:items-center 2xl:justify-between gap-1.5 transition-all duration-500 ${
            highlightLegend
              ? 'bg-[#FFFDF5] border-[#E53935] ring-2 ring-inset ring-[#E53935]/55'
              : 'bg-[#F7F9F4] border-[#CBD4C3]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between 2xl:justify-start gap-x-2 gap-y-1 text-[11px]">
            <span className="inline-flex items-center gap-1.5 bg-[#193D31] text-[#FCFCF8] px-2.5 py-0.5 rounded-md font-semibold whitespace-nowrap">
              <span className="font-mono-num">{radiusKm} km</span>
              <span>{scope === 'all' ? '商圈半徑' : scope}</span>
            </span>
            <span className="text-[#566C60]">點選門市、地標或人物查看資訊</span>
          </div>

          <div className="flex flex-wrap items-center justify-between 2xl:justify-end gap-x-2.5 gap-y-1 text-[11px] text-[#264236]">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
                <circle cx="6" cy="6" r="4.5" fill="#E53935" stroke="#8E1917" strokeWidth="1.2" />
              </svg>
              <span>圈內已投遞</span>
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
                <polygon points="6,1 11,6 6,11 1,6" fill="#B71C1C" />
              </svg>
              <span>圈內未投遞</span>
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true">
                <polygon
                  points="6,1 10.5,3.5 10.5,8.5 6,11 1.5,8.5 1.5,3.5"
                  fill="#FFD600"
                  stroke="#B47B00"
                  strokeWidth="1.2"
                />
              </svg>
              <span>圈外 TA</span>
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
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
