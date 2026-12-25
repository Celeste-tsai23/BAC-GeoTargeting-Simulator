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

const CARD_POSITION_CLASS =
  'absolute z-20 bottom-2 left-2 right-2 sm:bottom-auto sm:left-auto sm:top-3 sm:right-3 sm:w-72 max-h-[62%] sm:max-h-[calc(100%-24px)] overflow-y-auto bac-scroll bg-[#FCFCF8]/98 border border-[#C8D3C0] rounded-xl shadow-lg p-3.5 text-[#193D31]';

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
      <div className={CARD_POSITION_CLASS} role="dialog" aria-label="周邊地標資訊">
        <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E4EAE0]">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5A6D62]">
              <Landmark className="w-3 h-3 text-[#739057] shrink-0" />
              <span className="truncate">{selectedLandmark.city}</span>
            </p>
            <h4 className="text-sm font-bold text-[#193D31] leading-snug mt-0.5">
              {selectedLandmark.nameZh}
            </h4>
            <p className="text-[11px] text-[#556B5E]">{selectedLandmark.nameEn}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] -mr-1.5 -mt-1.5 flex items-center justify-center text-[#5A6D62] hover:text-[#193D31] rounded-lg hover:bg-[#EDF2E7] transition-colors cursor-pointer shrink-0"
            aria-label="關閉地標資訊"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-2.5 text-xs text-[#2B463B] leading-relaxed">
          {selectedLandmark.description}
        </p>
      </div>
    );
  }

  if (storeSelected) {
    const singleStore = getStoreById(scope);
    const totalHistorical = geoData.stores.reduce((s, st) => s + st.historicalCustomers, 0);
    const totalArea = geoData.stores.reduce((s, st) => s + st.areaM2, 0);

    return (
      <div className={CARD_POSITION_CLASS} role="dialog" aria-label="門市基本資料">
        <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E4EAE0]">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#5A6D62]">
              {singleStore ? '單店試算門市' : '群一 7 店合計'}
            </p>
            <h4 className="text-sm font-bold text-[#193D31] leading-snug">
              {singleStore ? `${singleStore.state} · ${singleStore.county}` : '群一 7 家門市合計'}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] -mr-1.5 -mt-1.5 flex items-center justify-center text-[#5A6D62] hover:text-[#193D31] rounded-lg hover:bg-[#EDF2E7] transition-colors cursor-pointer shrink-0"
            aria-label="關閉門市資訊"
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
            <dt className="text-[#5A6D62]">定位座標（郡中心）</dt>
            <dd className="font-mono-num text-[11px] text-[#355246]">
              {singleStore
                ? `${singleStore.latitude.toFixed(3)}, ${singleStore.longitude.toFixed(3)}`
                : '7 店郡中心基準'}
            </dd>
          </div>
        </dl>

        <p className="mt-2.5 pt-2 border-t border-[#E4EAE0] text-[11px] text-[#64756B] leading-relaxed">
          {singleStore
            ? `資料來源：${singleStore.source.catchment}（以郡中心作為定位基準）`
            : '人口依各門市所屬郡距離門檻加總，並排除重複郡別。'}
        </p>
      </div>
    );
  }

  if (!selectedCitizen) return null;

  const statusMeta =
    selectedCitizen.status === 'covered'
      ? { label: '圈內 TA・已涵蓋投放（紅）', colorClass: 'text-[#C62828]' }
      : selectedCitizen.status === 'potential'
        ? { label: '圈內 TA・預算不足未投遞（深紅）', colorClass: 'text-[#991B1B]' }
        : selectedCitizen.status === 'outside_ta'
          ? { label: '圈外 TA・超出目前半徑（黃）', colorClass: 'text-[#B47B00]' }
          : { label: '一般居民・非目標客群（灰）', colorClass: 'text-[#5F6962]' };

  return (
    <div className={CARD_POSITION_CLASS} role="dialog" aria-label="抽樣客群資訊">
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E4EAE0]">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[#5A6D62]">
            抽樣編號 ·{' '}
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
          className="min-w-[36px] min-h-[36px] -mr-1.5 -mt-1.5 flex items-center justify-center text-[#5A6D62] hover:text-[#193D31] rounded-lg hover:bg-[#EDF2E7] transition-colors cursor-pointer shrink-0"
          aria-label="關閉客群資訊"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <dl className="mt-2.5 space-y-1.5 text-xs">
        <div className="flex justify-between gap-2">
          <dt className="text-[#5A6D62]">距門市約</dt>
          <dd className="font-mono-num font-semibold">
            {selectedCitizen.distanceKm.toFixed(1)} km（{selectedCitizen.neighborhoodZone}）
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[#5A6D62]">投放半徑（≤ {radiusKm} km）</dt>
          <dd className="font-semibold">
            {selectedCitizen.inRadius ? '半徑範圍內' : '超出目前半徑'}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[#5A6D62]">客群類別</dt>
          <dd className="font-semibold">
            {selectedCitizen.isPotentialBuyer ? '目標客群（TA）' : '一般居民'}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[#5A6D62]">投放狀態</dt>
          <dd className="font-semibold">
            {selectedCitizen.isCovered
              ? '已涵蓋投遞'
              : selectedCitizen.status === 'outside_ta'
                ? '圈外未投遞'
                : '預算不足未投遞'}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-[#5A6D62]">月均曝光</dt>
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
        僅為商圈抽樣示意，非真實顧客個資，用於呈現投放範圍與預算涵蓋變化。
      </p>
    </div>
  );
}
