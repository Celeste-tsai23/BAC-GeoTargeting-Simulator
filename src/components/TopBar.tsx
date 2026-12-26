import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Maximize2,
  Minimize2,
  Presentation,
  RotateCcw,
  X,
} from 'lucide-react';
import { geoData } from '../data';
import type { ScopeId } from '../data/types';

interface TopBarProps {
  scope: ScopeId;
  onSelectScope: (scope: ScopeId) => void;
  onOpenStoreMap: () => void;
  onReset: () => void;
  onOpenDataSources: () => void;
  presentationStep: number;
  totalPresentationSteps: number;
  onStartPresentation: () => void;
  onPrevPresentationStep: () => void;
  onNextPresentationStep: () => void;
  onExitPresentation: () => void;
}

export function TopBar({
  scope,
  onSelectScope,
  onOpenStoreMap,
  onReset,
  onOpenDataSources,
  presentationStep,
  totalPresentationSteps,
  onStartPresentation,
  onPrevPresentationStep,
  onNextPresentationStep,
  onExitPresentation,
}: TopBarProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked inside embedded preview iframes
    }
  };

  const isPresenting = presentationStep > 0;

  return (
    <header className="px-3 sm:px-4 md:px-5 py-2 sm:py-0 sm:h-14 bg-[#193D31] text-[#FCFCF8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 shrink-0 border-b border-[#112B22]">
      {/* Row 1 on Mobile / Left on Desktop: Brand Title + Mobile Quick Actions */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <h1 className="font-display text-sm sm:text-base md:text-lg font-bold tracking-wide whitespace-nowrap">
          BAC
          <span className="text-[#809B60] font-normal mx-1.5">|</span>
          <span>門市廣告效益試算</span>
        </h1>

        {/* Mobile-only compact utility actions on Row 1 */}
        <div className="flex sm:hidden items-center gap-1.5 shrink-0">
          {isPresenting ? (
            <div className="inline-flex items-center bg-[#2E5B4B] border border-[#809B60]/70 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={onPrevPresentationStep}
                className="p-1.5 text-[#FCFCF8] active:bg-white/10 cursor-pointer"
                aria-label="上一步"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-1 font-mono-num text-[11px] font-semibold">
                {presentationStep}/{totalPresentationSteps}
              </span>
              <button
                type="button"
                onClick={onNextPresentationStep}
                className="p-1.5 text-[#FCFCF8] active:bg-white/10 cursor-pointer"
                aria-label="下一步"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onExitPresentation}
                className="p-1.5 text-[#DCE6DF] border-l border-white/15 active:bg-white/10 cursor-pointer"
                aria-label="結束簡報"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#FCFCF8] bg-[#244B3D] active:bg-[#2E5B4B] border border-white/15 rounded-lg whitespace-nowrap cursor-pointer"
                title="回復預設條件（全部 7 店・20 km）"
                aria-label="重設條件"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重設</span>
              </button>
              <button
                type="button"
                onClick={onOpenDataSources}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#FCFCF8] bg-[#244B3D] active:bg-[#2E5B4B] border border-white/15 rounded-lg whitespace-nowrap cursor-pointer"
                title="查看資料來源與試算假設"
                aria-label="資料與假設"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>假設</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Row 2 on Mobile (full-width selector, zero truncation) / Right Toolbar on Tablet & Desktop */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex items-center flex-1 sm:flex-initial bg-[#244B3D] border border-white/15 rounded-lg overflow-hidden min-w-0">
          <label htmlFor="store-scope-select" className="sr-only">
            選擇試算門市
          </label>
          <select
            id="store-scope-select"
            value={scope}
            onChange={(e) => onSelectScope(e.target.value)}
            className="flex-1 sm:flex-initial bg-transparent text-xs font-medium text-[#FCFCF8] pl-3 pr-2 py-2 sm:py-1.5 min-w-0 sm:max-w-[190px] lg:max-w-none focus:outline-none cursor-pointer"
          >
            <option value="all" className="text-[#193D31] bg-[#FCFCF8]">
              全部 7 店合計（群一）
            </option>
            {geoData.stores.map((s) => (
              <option key={s.id} value={s.id} className="text-[#193D31] bg-[#FCFCF8]">
                {s.state} · {s.county}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onOpenStoreMap}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 sm:py-1.5 text-xs font-medium text-[#DCE6DF] hover:text-white hover:bg-white/10 border-l border-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="切換全美門市地圖"
            aria-label="切換全美門市地圖"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span className="sm:hidden lg:inline">地圖</span>
          </button>
        </div>

        {/* Discreet Presenter Mode Stepper (Clicker / Down Arrow ready) */}
        {isPresenting ? (
          <div
            className="hidden sm:inline-flex items-center bg-[#2E5B4B] border border-[#809B60]/80 rounded-lg overflow-hidden shrink-0"
            title="可用簡報筆或方向鍵 ↓/↑ 切換步驟，按 Esc 結束"
          >
            <button
              type="button"
              onClick={onPrevPresentationStep}
              className="px-2 py-1.5 text-[#DCE6DF] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="上一步（↑ / PageUp）"
              aria-label="簡報上一步"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 font-mono-num text-xs font-semibold text-[#FCFCF8] whitespace-nowrap">
              簡報 {presentationStep}/{totalPresentationSteps}
            </span>
            <button
              type="button"
              onClick={onNextPresentationStep}
              className="px-2 py-1.5 text-[#DCE6DF] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="下一步（↓ / PageDown）"
              aria-label="簡報下一步"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onExitPresentation}
              className="px-2 py-1.5 text-[#DCE6DF] hover:text-white hover:bg-white/10 border-l border-white/15 transition-colors cursor-pointer"
              title="結束簡報模式（Esc）"
              aria-label="結束簡報模式"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onStartPresentation}
            className="hidden sm:inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#FCFCF8] bg-[#244B3D] hover:bg-[#2E5B4B] border border-[#809B60]/55 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="啟動簡報導覽（亦可直接按簡報筆或鍵盤 ↓ 鍵開始）"
          >
            <Presentation className="w-3.5 h-3.5 text-[#9BB87A]" />
            <span className="hidden md:inline">簡報模式</span>
          </button>
        )}

        {/* Tablet & Desktop Utility Actions */}
        <button
          type="button"
          onClick={onReset}
          className="hidden sm:inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#FCFCF8] bg-[#244B3D] hover:bg-[#2E5B4B] border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="回復預設條件（全部 7 店・20 km）"
          aria-label="重設條件"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">重設</span>
        </button>

        <button
          type="button"
          onClick={onOpenDataSources}
          className="hidden sm:inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#FCFCF8] bg-[#244B3D] hover:bg-[#2E5B4B] border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="查看資料來源與試算假設"
          aria-label="資料與假設"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">資料與假設</span>
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="hidden sm:inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#DCE6DF] hover:text-white hover:bg-white/10 border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title={isFullscreen ? '結束全螢幕' : '切換全螢幕'}
          aria-label={isFullscreen ? '結束全螢幕' : '切換全螢幕'}
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
          <span className="hidden xl:inline">{isFullscreen ? '結束全螢幕' : '全螢幕'}</span>
        </button>
      </div>
    </header>
  );
}
