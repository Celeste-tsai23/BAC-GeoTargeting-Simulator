import { Landmark, X } from 'lucide-react';
import { geoData, getStoreById } from '../../data';
import type { ScopeId } from '../../data/types';
import { formatCurrency, formatInteger } from '../../utils/formatters';
import type { CitizenRuntimeInfo } from './cityGenerator';
import type { LandmarkFootprint } from './stateProfiles';

interface SceneInspectorCardProps {
  selectedCitizen: CitizenRuntimeInfo | null;
  storeSelected: boolean;
  selectedLandmark: LandmarkFootprint | null;
  scope: ScopeId;
  radiusKm: number;
  monthlyFrequency: number;
  onClose: () => void;
}

export function SceneInspectorCard({
  selectedCitizen,
  storeSelected,
  selectedLandmark,
  scope,
  radiusKm,
  monthlyFrequency,
  onClose,
}: SceneInspectorCardProps) {
  if (!selectedCitizen && !storeSelected && !selectedLandmark) return null;

  if (selectedLandmark) {
    return (
      <div
        className="absolute top-14 right-3 z-20 w-72 bg-[#FCFCF8] border border-[#C8D3C0] rounded-lg shadow-md p-3.5 text-[#193D31]"
        role="dialog"
        aria-label="城市指標地標詳情"
      >
        <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E4EAE0]">
          <div>
            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5A6D62]">
              <Landmark className="w-3 h-3 text-[#739057]" />
              <span>真實城市地標復刻 · {selectedLandmark.city}</span>
            </p>
            <h4 className="text-sm font-bold text-[#193D31] leading-snug mt-0.5">
              {selectedLandmark.nameZh}
            </h4>
            <p className="text-[11px] text-[#556B5E]">{selectedLandmark.nameEn}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#5A6D62] hover:text-[#193D31] rounded transition-colors cursor-pointer"
            aria-label="關閉地標詳情"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-2.5 text-xs text-[#2B463B] leading-relaxed">
          {selectedLandmark.description}
        </p>

        <p className="mt-2.5 pt-2 border-t border-[#E4EAE0] text-[11px] text-[#64756B]">
          此 3D 建築模型依當地指標地標等比微縮打造，協助簡報時直觀辨識門市所在城市商圈風貌。
        </p>
      </div>
    );
  }

  if (storeSelected) {
    const singleStore = getStoreById(scope);
    const totalHistorical = geoData.stores.reduce((s, st) => s + st.historicalCustomers, 0);
    const totalArea = geoData.stores.reduce((s, st) => s + st.areaM2, 0);

    return (
      <div
        className="absolute top-14 right-3 z-20 w-72 bg-[#FCFCF8] border border-[#C8D3C0] rounded-lg shadow-md p-3.5 text-[#193D31]"
        role="dialog"
        aria-label="門市歷史營運資料"
      >
        <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E4EAE0]">
          <div>
            <p className="text-[11px] font-medium text-[#5A6D62]">
              {singleStore ? '單店策略門市' : '群一 7 家門市合計'}
            </p>
            <h4 className="text-sm font-bold text-[#193D31] leading-snug">
              {singleStore ? `${singleStore.state} · ${singleStore.county}` : 'BAC 群一 7 店合計'}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#5A6D62] hover:text-[#193D31] rounded transition-colors cursor-pointer"
            aria-label="關閉門市詳情"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <dl className="mt-2.5 space-y-1.5 text-xs">
          <div className="flex justify-between gap-2">
            <dt className="text-[#5A6D62]">賣場面積</dt>
            <dd className="font-mono-num font-semibold">
              {singleStore
                ? `${formatInteger(singleStore.areaM2)} m²`
                : `合計 ${formatInteger(totalArea)} m²`}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#5A6D62]">歷史來客數（2018–19）</dt>
            <dd className="font-mono-num font-semibold">
              {formatInteger(singleStore ? singleStore.historicalCustomers : totalHistorical)} 人
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#5A6D62]">年均新客數</dt>
            <dd className="font-mono-num font-semibold">
              {singleStore
                ? `${singleStore.annualNewCustomers} 人/年`
                : `${geoData.constants.groupAnnualNewCustomers} 人/年`}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#5A6D62]">年化毛利</dt>
            <dd className="font-mono-num font-semibold">
              {formatCurrency(
                singleStore
                  ? singleStore.annualizedGrossProfit
                  : geoData.constants.groupAnnualizedGrossProfit
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#5A6D62]">郡中心代理座標</dt>
            <dd className="font-mono-num text-[11px] text-[#355246]">
              {singleStore
                ? `${singleStore.latitude.toFixed(3)}, ${singleStore.longitude.toFixed(3)}`
                : '7 店郡中心代理'}
            </dd>
          </div>
        </dl>

        <p className="mt-2.5 pt-2 border-t border-[#E4EAE0] text-[11px] text-[#64756B] leading-relaxed">
          {singleStore
            ? `來源：${singleStore.source.catchment}（以所屬郡中心作為代理點位）`
            : '中央場景為商圈模擬模型，實際人口依資料包各店郡中心門檻加總並去除重複郡別。'}
        </p>
      </div>
    );
  }

  if (!selectedCitizen) return null;

  const statusMeta =
    selectedCitizen.status === 'covered'
      ? { label: '圈內 TA・已納入預算投放（紅色）', colorClass: 'text-[#C62828]' }
      : selectedCitizen.status === 'potential'
        ? { label: '圈內 TA・預算不足未覆蓋（深紅）', colorClass: 'text-[#991B1B]' }
        : selectedCitizen.status === 'outside_ta'
          ? { label: '圈外 TA・超出投放半徑（黃色）', colorClass: 'text-[#B47B00]' }
          : { label: '一般居民・非目標客群（灰色）', colorClass: 'text-[#5F6962]' };

  return (
    <div
      className="absolute top-14 right-3 z-20 w-72 bg-[#FCFCF8] border border-[#C8D3C0] rounded-lg shadow-md p-3.5 text-[#193D31]"
      role="dialog"
      aria-label="模擬客群檢視"
    >
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E4EAE0]">
        <div>
          <p className="text-[11px] font-medium text-[#5A6D62]">
            模擬編號 ·{' '}
            <span className="font-mono-num font-semibold text-[#193D31]">
              {selectedCitizen.simId}
            </span>
          </p>
          <p className={`text-xs font-semibold mt-0.5 ${statusMeta.colorClass}`}>
            {statusMeta.label}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-[#5A6D62] hover:text-[#193D31] rounded transition-colors cursor-pointer"
          aria-label="關閉客群詳情"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <dl className="mt-2.5 space-y-1.5 text-xs">
        <div className="flex justify-between gap-2">
          <dt className="text-[#5A6D62]">距離門市</dt>
          <dd className="font-mono-num font-semibold">
            約 {selectedCitizen.distanceKm.toFixed(1)} km（{selectedCitizen.neighborhoodZone}）
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[#5A6D62]">投放範圍（≤ {radiusKm} km）</dt>
          <dd className="font-semibold">
            {selectedCitizen.inRadius ? '位於商圈範圍內' : '超出目前設定半徑'}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[#5A6D62]">客群屬性</dt>
          <dd className="font-semibold">
            {selectedCitizen.isPotentialBuyer ? '目標潛在客群（TA）' : '一般居民'}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[#5A6D62]">廣告預算配置</dt>
          <dd className="font-semibold">
            {selectedCitizen.isCovered
              ? '已涵蓋投放'
              : selectedCitizen.status === 'outside_ta'
                ? '圈外未投放'
                : '未分配預算'}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[#5A6D62]">預估月曝光頻次</dt>
          <dd className="font-mono-num font-semibold">
            {selectedCitizen.isCovered ? `${monthlyFrequency} 次 / 月` : '0 次 / 月'}
          </dd>
        </div>
        <div className="flex justify-between gap-2 pt-0.5">
          <dt className="text-[#5A6D62] shrink-0">偏好品類（示意）</dt>
          <dd className="text-right font-medium text-[#244B3D]">{selectedCitizen.interest}</dd>
        </div>
      </dl>

      <p className="mt-2.5 pt-2 border-t border-[#E4EAE0] text-[11px] text-[#64756B] leading-relaxed">
        模擬受眾，非真實個人資料。本角色為商圈抽樣示意，用於呈現投放範圍與預算覆蓋變化。
      </p>
    </div>
  );
}
