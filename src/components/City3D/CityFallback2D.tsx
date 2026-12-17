import { useEffect, useState } from 'react';
import {
  CITY_HALF_EXTENT,
  WORLD_UNITS_PER_KM,
  computeCitizenLivePos,
  resolveLiveCitizenStatus,
  type CitizenRuntimeInfo,
  type CitizenStatus,
  type GeneratedCityLayout,
} from './cityGenerator';
import { getStateCityProfile, type LandmarkFootprint } from './stateProfiles';

interface CityFallback2DProps {
  layout: GeneratedCityLayout;
  citizensRuntime: CitizenRuntimeInfo[];
  radiusKm: number;
  coverageRatio: number;
  spend: number;
  isCrowdMoving: boolean;
  selectedCitizenIndex: number | null;
  storeSelected: boolean;
  fallbackReason?: string | null;
  onSelectCitizen: (index: number, liveStatus?: CitizenStatus, liveDistKm?: number) => void;
  onSelectStore: () => void;
  onSelectLandmark?: (landmark: LandmarkFootprint) => void;
  onClearSelection: () => void;
}

/**
 * Interactive 2D Isometric SVG fallback reflecting each state's area-scaled store,
 * state palette, real-world landmark markers, and live Red <-> Yellow walking citizens.
 */
export function CityFallback2D({
  layout,
  citizensRuntime,
  radiusKm,
  coverageRatio,
  spend,
  isCrowdMoving,
  selectedCitizenIndex,
  storeSelected,
  fallbackReason,
  onSelectCitizen,
  onSelectStore,
  onSelectLandmark,
  onClearSelection,
}: CityFallback2DProps) {
  const [simSec, setSimSec] = useState(0);
  const profile = getStateCityProfile(layout.scope);

  useEffect(() => {
    if (!isCrowdMoving) return;
    let rafId = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      setSimSec((prev) => prev + dt);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isCrowdMoving]);

  const project = (x: number, z: number) => {
    const scale = 12.2;
    const sx = 320 + (x - z) * scale * 0.866;
    const sy = 225 + (x + z) * scale * 0.48;
    return { sx, sy };
  };

  const radiusWorld = radiusKm * WORLD_UNITS_PER_KM;
  const rx = radiusWorld * 12.2 * 1.22;
  const ry = radiusWorld * 12.2 * 0.68;

  const corners = [
    project(-CITY_HALF_EXTENT, -CITY_HALF_EXTENT),
    project(CITY_HALF_EXTENT, -CITY_HALF_EXTENT),
    project(CITY_HALF_EXTENT, CITY_HALF_EXTENT),
    project(-CITY_HALF_EXTENT, CITY_HALF_EXTENT),
  ];
  const boardPoints = corners.map((p) => `${p.sx},${p.sy}`).join(' ');
  const scratch = { x: 0, z: 0, liveDistKm: 0, headingYaw: 0, stridePhase: 0, speedNorm: 0 };
  const storeScale = profile.storeSpec.footprintScale;

  return (
    <div
      className="relative w-full h-full flex items-center justify-center select-none overflow-hidden"
      style={{ backgroundColor: profile.theme.bgHex }}
      onClick={onClearSelection}
    >
      {fallbackReason && (
        <div className="absolute top-12 left-4 z-10 text-xs text-[#244B3D] bg-[#FCFCF8]/95 border border-[#C8D2C0] px-2.5 py-1 rounded-md">
          {fallbackReason}
        </div>
      )}

      <svg
        viewBox="0 0 640 460"
        className="w-full h-full max-w-[780px] max-h-[560px]"
        role="img"
        aria-label="2D 等角微縮城市平面圖"
      >
        <polygon
          points={boardPoints}
          fill={profile.theme.deckHex}
          stroke={profile.theme.plinthHex}
          strokeWidth="2"
        />

        {[-11.6, -5.6, 0, 5.6, 11.6].map((r) => {
          const p1 = project(-CITY_HALF_EXTENT, r);
          const p2 = project(CITY_HALF_EXTENT, r);
          const q1 = project(r, -CITY_HALF_EXTENT);
          const q2 = project(r, CITY_HALF_EXTENT);
          return (
            <g key={r} stroke={profile.theme.roadHex} strokeWidth={r === 0 ? 11 : 7}>
              <line x1={p1.sx} y1={p1.sy} x2={p2.sx} y2={p2.sy} />
              <line x1={q1.sx} y1={q1.sy} x2={q2.sx} y2={q2.sy} />
            </g>
          );
        })}

        {layout.buildings.map((b) => {
          const p = project(b.x, b.z);
          const w = b.width * 6.5;
          const h = b.height * 6.5;
          const fill = profile.theme.buildingPalette[b.toneIndex % profile.theme.buildingPalette.length];
          return (
            <g key={b.id} opacity={0.88}>
              <rect
                x={p.sx - w / 2}
                y={p.sy - h}
                width={w}
                height={h}
                rx={1.5}
                fill={fill}
                stroke={profile.theme.plinthHex}
                strokeWidth={0.8}
              />
            </g>
          );
        })}

        {/* Clickable Real-World State Landmarks in 2D */}
        {profile.landmarks.map((lm) => {
          const p = project(lm.x, lm.z);
          return (
            <g
              key={lm.id}
              transform={`translate(${p.sx}, ${p.sy})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onSelectLandmark?.(lm);
              }}
            >
              <polygon points="0,-24 14,-16 0,-8 -14,-16" fill="#D3A044" />
              <polygon points="-14,-16 0,-8 0,6 -14,-2" fill="#2F4E5C" />
              <polygon points="14,-16 0,-8 0,6 14,-2" fill="#466978" />
              <text
                x={0}
                y={16}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="#193D31"
              >
                {lm.nameZh.slice(0, 7)}
              </text>
            </g>
          );
        })}

        <ellipse
          cx={320}
          cy={225}
          rx={rx}
          ry={ry}
          fill="#E53935"
          fillOpacity={0.09}
          stroke="#193D31"
          strokeWidth={2}
          strokeDasharray="6 5"
        />

        <g
          transform={`translate(320, 225) scale(${storeScale}) translate(-320, -225)`}
          className="cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            onSelectStore();
          }}
        >
          {storeSelected && (
            <ellipse
              cx={320}
              cy={226}
              rx={30}
              ry={18}
              fill="none"
              stroke="#193D31"
              strokeWidth={2.5}
            />
          )}
          <polygon points="320,192 346,206 320,220 294,206" fill="#739057" />
          <polygon points="294,206 320,220 320,242 294,228" fill="#193D31" />
          <polygon points="346,206 320,220 320,242 346,228" fill="#244B3D" />
          <rect x={327} y={222} width={9} height={13} fill="#FCFCF8" transform="skewY(-26)" />
        </g>

        {citizensRuntime.map((c) => {
          computeCitizenLivePos(c, simSec, scratch);
          const liveStatus = resolveLiveCitizenStatus(
            c.isPotentialBuyer,
            c.reachRank,
            scratch.liveDistKm,
            radiusKm,
            coverageRatio,
            spend
          );
          const p = project(scratch.x, scratch.z);
          const isSel = selectedCitizenIndex === c.index;

          const shirtColor =
            liveStatus === 'covered'
              ? '#E53935'
              : liveStatus === 'potential'
                ? '#B71C1C'
                : liveStatus === 'outside_ta'
                  ? '#FFD600'
                  : '#97A299';

          const isTA = liveStatus !== 'general';
          const scale = isTA ? 1.18 : 0.78;
          const stride = Math.sin(scratch.stridePhase) * 1.1;

          return (
            <g
              key={c.simId}
              transform={`translate(${p.sx}, ${p.sy}) scale(${scale})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onSelectCitizen(c.index, liveStatus, scratch.liveDistKm);
              }}
            >
              {isSel && (
                <circle cx={0} cy={-3} r={9} fill="none" stroke="#193D31" strokeWidth={1.8} />
              )}
              {liveStatus === 'covered' && (
                <ellipse
                  cx={0}
                  cy={1.8}
                  rx={5.5}
                  ry={3}
                  fill="none"
                  stroke="#E53935"
                  strokeWidth={1.5}
                />
              )}
              {liveStatus === 'outside_ta' && (
                <ellipse
                  cx={0}
                  cy={1.8}
                  rx={5.2}
                  ry={2.8}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={1.5}
                  strokeDasharray="2 1.5"
                />
              )}
              <circle cx={0} cy={-8} r={2.3} fill="#FCEEE2" stroke="#362F2B" strokeWidth={0.5} />
              <path
                d="M -2.8,-5 C -2.8,-5.8 2.8,-5.8 2.8,-5 L 2.2,-1 L -2.2,-1 Z"
                fill={shirtColor}
                stroke="#2E2A2B"
                strokeWidth={0.45}
              />
              <line
                x1={-1.1}
                y1={-1}
                x2={-1.1 - stride}
                y2={2.1}
                stroke="#2E2A2B"
                strokeWidth={1.1}
                strokeLinecap="round"
              />
              <line
                x1={1.1}
                y1={-1}
                x2={1.1 + stride}
                y2={2.1}
                stroke="#2E2A2B"
                strokeWidth={1.1}
                strokeLinecap="round"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
