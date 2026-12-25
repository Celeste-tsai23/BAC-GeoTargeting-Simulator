import { useEffect, useState } from 'react';
import { BookOpen, MapPin, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { geoData } from '../data';
import type { ScopeId } from '../data/types';

interface TopBarProps {
  scope: ScopeId;
  onSelectScope: (scope: ScopeId) => void;
  onOpenStoreMap: () => void;
  onReset: () => void;
  onOpenDataSources: () => void;
}

export function TopBar({
  scope,
  onSelectScope,
  onOpenStoreMap,
  onReset,
  onOpenDataSources,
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

  return (
    <header className="h-12 md:h-14 px-2.5 sm:px-4 md:px-5 bg-[#193D31] text-[#FCFCF8] flex items-center justify-between gap-2 sm:gap-3 shrink-0 border-b border-[#112B22]">
      {/* Brand Title */}
      <h1 className="font-display text-sm sm:text-base md:text-lg font-bold tracking-wide whitespace-nowrap shrink-0">
        BAC
        <span className="text-[#809B60] font-normal mx-1 sm:mx-1.5">|</span>
        <span className="sm:hidden">投放試算</span>
        <span className="hidden sm:inline">門市廣告效益試算</span>
      </h1>

      {/* Functional Toolbar Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        {/* Store Scope Dropdown + US Map Trigger */}
        <div className="flex items-center bg-[#244B3D] border border-white/15 rounded-lg overflow-hidden min-w-0">
          <label htmlFor="store-scope-select" className="sr-only">
            選擇試算門市
          </label>
          <select
            id="store-scope-select"
            value={scope}
            onChange={(e) => onSelectScope(e.target.value)}
            className="bg-transparent text-xs font-medium text-[#FCFCF8] pl-2 sm:pl-3 pr-1.5 sm:pr-2 py-1.5 max-w-[132px] sm:max-w-[200px] md:max-w-none truncate focus:outline-none cursor-pointer"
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
            className="inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 py-1.5 text-xs font-medium text-[#DCE6DF] hover:text-white hover:bg-white/10 border-l border-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="切換全美門市地圖"
            aria-label="切換全美門市地圖"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span className="hidden md:inline">全美地圖</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 text-xs font-medium text-[#FCFCF8] bg-[#244B3D] hover:bg-[#2E5B4B] border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="回復預設條件（全部 7 店・20 km）"
          aria-label="重設條件"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">重設</span>
        </button>

        <button
          type="button"
          onClick={onOpenDataSources}
          className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 text-xs font-medium text-[#FCFCF8] bg-[#244B3D] hover:bg-[#2E5B4B] border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="查看資料來源與試算假設"
          aria-label="資料與假設"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden md:inline">資料與假設</span>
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
          <span className="hidden lg:inline">{isFullscreen ? '結束全螢幕' : '全螢幕'}</span>
        </button>
      </div>
    </header>
  );
}
