import React, { useState } from 'react';
import { getCarImageUrl } from '../data/catalog';
import { BodyStyle, CarSpec } from '../types/game';

interface TopDownCarProps {
  colorHex: string;
  bodyStyle: BodyStyle;
  x?: number;
  y?: number;
  scale?: number;
  rotate?: number;
}

/**
 * Clean architectural top-down European car SVG for the 2D interactive workshop & showroom floor.
 * Oriented vertically (front facing top by default) within a 60x110 local box centered at (0,0).
 */
export const TopDownCarSVG: React.FC<TopDownCarProps> = ({
  colorHex,
  bodyStyle,
  x = 0,
  y = 0,
  scale = 1,
  rotate = 0,
}) => {
  const isLong = bodyStyle === 'wagon' || bodyStyle === 'sedan' || bodyStyle === 'suv';
  const bodyHeight = isLong ? 98 : 88;
  const halfH = bodyHeight / 2;
  const width = bodyStyle === 'suv' ? 48 : 44;
  const halfW = width / 2;

  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
      {/* Soft ground shadow */}
      <rect
        x={-halfW - 2}
        y={-halfH + 4}
        width={width + 4}
        height={bodyHeight}
        rx={12}
        fill="rgba(0,0,0,0.45)"
      />
      {/* Wheels */}
      <rect x={-halfW - 3} y={-halfH + 14} width={4} height={16} rx={1.5} fill="#0F131A" />
      <rect x={halfW - 1} y={-halfH + 14} width={4} height={16} rx={1.5} fill="#0F131A" />
      <rect x={-halfW - 3} y={halfH - 30} width={4} height={16} rx={1.5} fill="#0F131A" />
      <rect x={halfW - 1} y={halfH - 30} width={4} height={16} rx={1.5} fill="#0F131A" />

      {/* Side Mirrors */}
      <rect x={-halfW - 4} y={-halfH + 26} width={5} height={4} rx={1.5} fill={colorHex} />
      <rect x={halfW - 1} y={-halfH + 26} width={5} height={4} rx={1.5} fill={colorHex} />

      {/* Car Body Shell */}
      <rect
        x={-halfW}
        y={-halfH}
        width={width}
        height={bodyHeight}
        rx={bodyStyle === 'coupe' ? 14 : 10}
        fill={colorHex}
        stroke="#0F141C"
        strokeWidth="1.4"
      />

      {/* Hood crease highlight */}
      <path
        d={`M ${-halfW + 7} ${-halfH + 8} L ${-halfW + 9} ${-halfH + 26} M ${halfW - 7} ${-halfH + 8} L ${halfW - 9} ${-halfH + 26}`}
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1"
        fill="none"
      />

      {/* Front Windshield */}
      <path
        d={`M ${-halfW + 6} ${-halfH + 26} L ${halfW - 6} ${-halfH + 26} L ${halfW - 8} ${-halfH + 40} L ${-halfW + 8} ${-halfH + 40} Z`}
        fill="#1E293B"
        stroke="#0F172A"
        strokeWidth="0.9"
      />

      {/* Cabin Roof */}
      <rect
        x={-halfW + 7}
        y={-halfH + 40}
        width={width - 14}
        height={bodyStyle === 'wagon' || bodyStyle === 'suv' ? 32 : 24}
        rx={4}
        fill={colorHex}
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="0.9"
      />

      {/* Rear Window */}
      <path
        d={
          bodyStyle === 'wagon' || bodyStyle === 'suv'
            ? `M ${-halfW + 8} ${halfH - 18} L ${halfW - 8} ${halfH - 18} L ${halfW - 6} ${halfH - 8} L ${-halfW + 6} ${halfH - 8} Z`
            : `M ${-halfW + 8} ${halfH - 26} L ${halfW - 8} ${halfH - 26} L ${halfW - 6} ${halfH - 14} L ${-halfW + 6} ${halfH - 14} Z`
        }
        fill="#1E293B"
        stroke="#0F172A"
        strokeWidth="0.9"
      />

      {/* Headlights */}
      <rect x={-halfW + 4} y={-halfH + 1} width={9} height={3} rx={1} fill="#FEF3C7" />
      <rect x={halfW - 13} y={-halfH + 1} width={9} height={3} rx={1} fill="#FEF3C7" />

      {/* Taillights */}
      <rect x={-halfW + 4} y={halfH - 4} width={9} height={2.5} rx={1} fill="#EF4444" />
      <rect x={halfW - 13} y={halfH - 4} width={9} height={2.5} rx={1} fill="#EF4444" />
    </g>
  );
};

interface SideCarSwatchProps {
  colorHex: string;
  bodyStyle: BodyStyle;
  className?: string;
}

/**
 * Compact crisp side-profile car icon fallback.
 */
export const SideCarBadge: React.FC<SideCarSwatchProps> = ({
  colorHex,
  bodyStyle,
  className = 'w-14 h-7',
}) => {
  const roofPath =
    bodyStyle === 'suv'
      ? 'M18 14 L24 6 L54 6 L60 14 Z'
      : bodyStyle === 'wagon'
        ? 'M16 14 L24 7 L56 7 L61 14 Z'
        : bodyStyle === 'coupe'
          ? 'M18 14 L28 7 L46 7 L56 14 Z'
          : 'M17 14 L25 7 L49 7 L57 14 Z';

  return (
    <svg viewBox="0 0 76 34" className={className} aria-hidden="true">
      {/* Body */}
      <path
        d="M6 23 L8 15 L18 14 L57 14 L68 16 L70 23 L66 25 L10 25 Z"
        fill={colorHex}
        stroke="#111827"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Roof & Windows */}
      <path d={roofPath} fill="#1E293B" stroke="#111827" strokeWidth="1.2" strokeLinejoin="round" />
      {/* Headlight & Taillight */}
      <rect x="65" y="17" width="4" height="2.6" rx="1" fill="#FEF3C7" />
      <rect x="7" y="17" width="3.5" height="2.6" rx="1" fill="#EF4444" />
      {/* Wheels */}
      <circle cx="20" cy="25" r="5.5" fill="#181D26" stroke="#CBD5E1" strokeWidth="1.6" />
      <circle cx="20" cy="25" r="2" fill="#94A3B8" />
      <circle cx="55" cy="25" r="5.5" fill="#181D26" stroke="#CBD5E1" strokeWidth="1.6" />
      <circle cx="55" cy="25" r="2" fill="#94A3B8" />
    </svg>
  );
};

interface CarPhotoProps {
  car: CarSpec;
  className?: string;
  compact?: boolean;
}

/**
 * Displays the brand-and-model matched ligne-claire car illustration with a clean SVG fallback
 * for any legacy saved cars without an image asset.
 */
export const CarPhoto: React.FC<CarPhotoProps> = ({
  car,
  className = 'w-full h-40 rounded-lg',
  compact = false,
}) => {
  const [failed, setFailed] = useState(false);
  const src = getCarImageUrl(car);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1C2330] to-[#2B3548] border border-slate-200 overflow-hidden ${className}`}
        role="img"
        aria-label={`${car.brand} ${car.model}`}
      >
        <SideCarBadge
          colorHex={car.colorHex}
          bodyStyle={car.bodyStyle}
          className={compact ? 'w-14 h-7' : 'w-28 h-14'}
        />
        {!compact && (
          <span className="text-[11px] font-medium text-slate-300 mt-1">
            {car.brand} {car.model}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#181E29] ${className}`}>
      <img
        src={src}
        alt={`${car.brand} ${car.model} (${car.colorName})`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};
