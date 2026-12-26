import { useMemo, useState } from 'react';
import { geoAlbersUsa, geoPath } from 'd3-geo';
import { ArrowRight, MapPin } from 'lucide-react';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import usStatesAtlas from 'us-atlas/states-10m.json';
import { geoData, getStoreById } from '../../data';
import type { ScopeId } from '../../data/types';
import { formatCurrency, formatInteger } from '../../utils/formatters';

interface StoreMapViewProps {
  currentScope: ScopeId;
  radiusKm: number;
  onSelectStoreAndEnter3D: (scope: ScopeId) => void;
  onSelectAllStores: () => void;
  onSwitchTo3D: () => void;
}

interface StateFeatureProps {
  name: string;
}

const ACTIVE_STORE_STATES = new Set(geoData.stores.map((s) => s.state));

// Fine-tuned label offsets matching the editorial reference map
const INLINE_LABEL_OFFSETS: Record<string, { dx: number; dy: number; lines?: string[] }> = {
  Oregon: { dx: -2, dy: 4 },
  Nevada: { dx: 0, dy: 0 },
  'New Mexico': { dx: 0, dy: -2, lines: ['New', 'Mexico'] },
  Kansas: { dx: 2, dy: 4 },
  Iowa: { dx: -2, dy: 4 },
};

const CALLOUT_LABELS: Record<
  string,
  { anchorDx: number; anchorDy: number; labelDx: number; labelDy: number; textAnchor: 'start' | 'middle' | 'end' }
> = {
  Connecticut: {
    anchorDx: 2,
    anchorDy: 0,
    labelDx: -72,
    labelDy: -78,
    textAnchor: 'middle',
  },
  'South Carolina': {
    anchorDx: 6,
    anchorDy: 4,
    labelDx: 52,
    labelDy: 56,
    textAnchor: 'middle',
  },
};

export function StoreMapView({
  currentScope,
  radiusKm,
  onSelectStoreAndEnter3D,
  onSelectAllStores,
  onSwitchTo3D,
}: StoreMapViewProps) {
  const [hoveredState, setHoveredState] = useState<string | null>(null);

  const mapData = useMemo(() => {
    const topo = usStatesAtlas as unknown as Topology<{
      states: GeometryCollection<StateFeatureProps>;
    }>;
    const statesFc = feature(topo, topo.objects.states);

    // Filter out non-50-state territories (Puerto Rico, Guam, etc. FIPS > 56)
    const filteredFeatures = statesFc.features.filter((f) => {
      const idNum = Number(f.id);
      return Number.isFinite(idNum) && idNum <= 56 && idNum !== 11;
    });
    const cleanCollection = {
      type: 'FeatureCollection' as const,
      features: filteredFeatures,
    };

    const projection = geoAlbersUsa().fitExtent(
      [
        [24, 18],
        [876, 536],
      ],
      cleanCollection
    );
    const pathGen = geoPath(projection);

    const renderedStates = filteredFeatures.map((f) => {
      const name = String(f.properties?.name ?? '');
      const d = pathGen(f) ?? '';
      const centroid = pathGen.centroid(f);
      const isStoreState = ACTIVE_STORE_STATES.has(name);
      return {
        id: String(f.id ?? name),
        name,
        d,
        cx: Number.isFinite(centroid[0]) ? centroid[0] : 0,
        cy: Number.isFinite(centroid[1]) ? centroid[1] : 0,
        isStoreState,
      };
    });

    const storePins = geoData.stores.map((store) => {
      const projected = projection([store.longitude, store.latitude]);
      return {
        store,
        x: projected ? projected[0] : 0,
        y: projected ? projected[1] : 0,
      };
    });

    return { renderedStates, storePins };
  }, []);

  const hoveredStore = hoveredState ? getStoreById(hoveredState) : null;

  return (
    <div className="w-full h-full flex flex-col py-2.5 sm:py-3 px-2.5 sm:px-3.5 overflow-y-auto bac-scroll bg-[#DFE6D7]">
      {/* US 50-State Choropleth Map */}
      <div className="flex-1 min-h-[250px] flex flex-col items-center justify-between bg-[#ECEAD9] border border-[#C6D0BE] rounded-lg px-3 py-2.5 relative">
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#193D31]">
            點擊深綠色目標州，直接進入該門市 3D 商圈
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSelectAllStores}
              className={`px-2.5 py-1.5 sm:py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                currentScope === 'all'
                  ? 'bg-[#193D31] text-[#FCFCF8]'
                  : 'bg-[#FCFCF8] text-[#193D31] border border-[#C6D0BE] hover:bg-[#F1F5EC]'
              }`}
            >
              全部 7 店
            </button>
            <button
              type="button"
              onClick={onSwitchTo3D}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-1 text-[11px] font-semibold text-[#193D31] bg-[#FCFCF8] hover:bg-[#F1F5EC] border border-[#C6D0BE] rounded-md transition-colors cursor-pointer"
            >
              <span>回 3D 商圈</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Fixed-height single-line info bar — ZERO layout shift when moving cursor between states */}
        <div className="w-full min-h-[24px] shrink-0 flex items-center text-[11px] mt-1 overflow-hidden">
          {hoveredStore ? (
            <p className="text-[#193D31] font-medium truncate whitespace-nowrap">
              <strong>{hoveredStore.state}</strong>（{hoveredStore.county}）· 20 km 人口{' '}
              <span className="font-mono-num font-semibold">
                {formatInteger(hoveredStore.population20km)}
              </span>{' '}
              · 毛利{' '}
              <span className="font-mono-num font-semibold">
                {formatCurrency(hoveredStore.annualizedGrossProfit)}
              </span>
            </p>
          ) : (
            <p className="text-[#546458] truncate whitespace-nowrap">
              深綠色為群一 7 家門市所在州（半徑 {radiusKm} km）
            </p>
          )}
        </div>

        <div className="w-full flex-1 min-h-0 flex items-center justify-center overflow-hidden">
          <svg
            viewBox="0 0 900 555"
            className="w-full h-full max-h-[360px] select-none"
            role="img"
            aria-label="美國 50 州策略門市分布圖"
            onMouseLeave={() => setHoveredState(null)}
          >
            {/* All 50 States Polygons */}
            <g>
              {mapData.renderedStates.map((st) => {
                const isSelected = currentScope === st.name;
                const isHovered = hoveredState === st.name;
                const clickable = st.isStoreState;

                let fill = '#F3F3F0';
                if (st.isStoreState) {
                  if (isSelected) {
                    fill = '#1E4A3A';
                  } else if (isHovered) {
                    fill = '#3B5E49';
                  } else {
                    fill = '#5B6752';
                  }
                }

                return (
                  <path
                    key={st.id}
                    d={st.d}
                    fill={fill}
                    stroke={isSelected ? '#102920' : '#262A26'}
                    strokeWidth={isSelected ? 1.8 : 1.05}
                    strokeLinejoin="round"
                    className={clickable ? 'cursor-pointer' : undefined}
                    onMouseEnter={() => setHoveredState(clickable ? st.name : null)}
                    onClick={() => {
                      if (st.isStoreState) {
                        onSelectStoreAndEnter3D(st.name);
                      }
                    }}
                  />
                );
              })}
            </g>

          {/* Subtle Store Location Dots inside active states */}
          <g className="pointer-events-none">
            {mapData.storePins.map(({ store, x, y }) => {
              const isSelected = currentScope === store.id;
              return (
                <g key={store.id}>
                  {isSelected && (
                    <circle
                      cx={x}
                      cy={y}
                      r={10}
                      fill="#E53935"
                      fillOpacity={0.22}
                      stroke="#E53935"
                      strokeWidth={1.3}
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 4.2 : 2.8}
                    fill={isSelected ? '#E53935' : '#FFD600'}
                    stroke="#1A261F"
                    strokeWidth={1}
                  />
                </g>
              );
            })}
          </g>

          {/* Inline White State Labels (matching reference map) */}
          <g className="pointer-events-none">
            {mapData.renderedStates.map((st) => {
              const cfg = INLINE_LABEL_OFFSETS[st.name];
              if (!cfg) return null;
              const lx = st.cx + cfg.dx;
              const ly = st.cy + cfg.dy;

              if (cfg.lines) {
                return (
                  <text
                    key={`lbl-${st.name}`}
                    x={lx}
                    y={ly - 7}
                    textAnchor="middle"
                    fontSize="16.5"
                    fontWeight="700"
                    fill="#FFFFFF"
                    stroke="#283125"
                    strokeWidth="3.2"
                    paintOrder="stroke"
                    style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                  >
                    {cfg.lines.map((line, i) => (
                      <tspan key={line} x={lx} dy={i === 0 ? 0 : 19}>
                        {line}
                      </tspan>
                    ))}
                  </text>
                );
              }

              return (
                <text
                  key={`lbl-${st.name}`}
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  fontSize="16.5"
                  fontWeight="700"
                  fill="#FFFFFF"
                  stroke="#283125"
                  strokeWidth="3.2"
                  paintOrder="stroke"
                  style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                >
                  {st.name}
                </text>
              );
            })}
          </g>

          {/* Callout Leader Lines & External Labels for Connecticut & South Carolina (matching reference) */}
          <g>
            {mapData.renderedStates.map((st) => {
              const callout = CALLOUT_LABELS[st.name];
              if (!callout) return null;
              const x1 = st.cx + callout.anchorDx;
              const y1 = st.cy + callout.anchorDy;
              const x2 = x1 + callout.labelDx;
              const y2 = y1 + callout.labelDy;
              const isSelected = currentScope === st.name;

              return (
                <g
                  key={`callout-${st.name}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredState(st.name)}
                  onClick={() => onSelectStoreAndEnter3D(st.name)}
                >
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2 + (callout.labelDy < 0 ? 12 : -14)}
                    stroke="#1D221E"
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                  <text
                    x={x2}
                    y={y2}
                    textAnchor={callout.textAnchor}
                    fontSize="17"
                    fontWeight="700"
                    fill={isSelected ? '#193D31' : '#141916'}
                    style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                  >
                    {st.name}
                  </text>
                </g>
              );
            })}
          </g>
          </svg>
        </div>
      </div>

      {/* Compact 7-Store Quick Jump Cards — clicking jumps straight into that store's 3D city */}
      <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-3 gap-1.5 shrink-0">
        {geoData.stores.map((s) => {
          const active = currentScope === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectStoreAndEnter3D(s.id)}
              className={`text-left px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#193D31] text-[#FCFCF8] border-[#193D31]'
                  : 'bg-[#FCFCF8] text-[#193D31] border-[#CBD4C3] hover:bg-[#F3F6EE]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-xs font-bold truncate">
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin
                    className={`w-3 h-3 shrink-0 ${
                      active ? 'text-[#FFD600]' : 'text-[#5B6752]'
                    }`}
                  />
                  <span className="truncate">{s.state}</span>
                </span>
                <ArrowRight
                  className={`w-3 h-3 shrink-0 ${
                    active ? 'text-[#DCE6DF]' : 'text-[#7A8D81]'
                  }`}
                />
              </div>
              <p
                className={`text-[10px] truncate mt-0.5 ${
                  active ? 'text-[#C8D8CE]' : 'text-[#5A6E63]'
                }`}
              >
                {s.county}
              </p>
              <p
                className={`font-mono-num text-[10px] mt-0.5 ${
                  active ? 'text-[#E3EFE7]' : 'text-[#395447]'
                }`}
              >
                20km {formatInteger(s.population20km)}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
