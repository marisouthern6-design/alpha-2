import { useId } from 'react';
import { CARD_SLEEVES } from '../data/titleCatalog';
import { loadCanonicalCharacter } from '../systems/canonicalCharacter';

interface CardBackArtworkProps {
  className?: string;
  sgbMono?: boolean;
  sheen?: boolean;
  sleeveId?: string;
}

/**
 * Face-down Yu-Gi-Oh!-inspired card back artwork supporting unlockable & equippable
 * Duelist Unbound card sleeves (defaults to canonical character's equipped sleeve or Classic Walnut).
 * Built as crisp vector SVG at exact 59:86 trading-card proportions.
 */
export function CardBackArtwork({
  className = '',
  sgbMono = false,
  sheen = false,
  sleeveId,
}: CardBackArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const resolvedId = sleeveId ?? loadCanonicalCharacter()?.equippedCardSleeve ?? 'classic_walnut';
  const sleeve = CARD_SLEEVES[resolvedId] ?? CARD_SLEEVES.classic_walnut;

  const outerGradId = `cb_outer_${uid}`;
  const fieldGradId = `cb_field_${uid}`;
  const rimGradId = `cb_rim_${uid}`;
  const coreGradId = `cb_core_${uid}`;
  const sheenGradId = `cb_sheen_${uid}`;
  const clipFieldId = `cb_clip_${uid}`;

  return (
    <div
      data-card-sleeve={sleeve.id}
      className={`relative w-full h-full overflow-hidden select-none ${className}`}
      style={sgbMono ? { filter: 'grayscale(1) contrast(1.08)' } : undefined}
    >
      <svg
        viewBox="0 0 118 172"
        preserveAspectRatio="none"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={outerGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={sleeve.outerStart} />
            <stop offset="45%" stopColor={sleeve.fieldCenter} />
            <stop offset="100%" stopColor={sleeve.outerEnd} />
          </linearGradient>

          <radialGradient id={fieldGradId} cx="50%" cy="50%" r="68%">
            <stop offset="0%" stopColor={sleeve.fieldCenter} />
            <stop offset="50%" stopColor={sleeve.outerEnd} />
            <stop offset="100%" stopColor={sleeve.fieldEdge} />
          </radialGradient>

          <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={sleeve.rimAccent} />
            <stop offset="50%" stopColor={sleeve.vortexStroke} />
            <stop offset="100%" stopColor={sleeve.outerEnd} />
          </linearGradient>

          <radialGradient id={coreGradId} cx="46%" cy="44%" r="60%">
            <stop offset="0%" stopColor={sleeve.coreColor} />
            <stop offset="68%" stopColor={sleeve.coreColor} />
            <stop offset="92%" stopColor={sleeve.outerEnd} />
            <stop offset="100%" stopColor={sleeve.fieldCenter} />
          </radialGradient>

          <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,238,204,0)" />
            <stop offset="45%" stopColor="rgba(255,238,204,0.16)" />
            <stop offset="55%" stopColor="rgba(255,238,204,0.06)" />
            <stop offset="100%" stopColor="rgba(255,238,204,0)" />
          </linearGradient>

          <clipPath id={clipFieldId}>
            <rect x="9" y="9" width="100" height="154" rx="2.5" />
          </clipPath>
        </defs>

        {/* Outer printed card border & subtle bevel */}
        <rect x="0" y="0" width="118" height="172" fill={`url(#${outerGradId})`} />
        <rect x="1.5" y="1.5" width="115" height="169" fill="none" stroke={sleeve.rimAccent} strokeOpacity="0.45" strokeWidth="1" />
        <rect x="4" y="4" width="110" height="164" fill="none" stroke={sleeve.fieldEdge} strokeOpacity="0.85" strokeWidth="1.5" />

        {/* Engraved inner frame lines */}
        <rect x="7" y="7" width="104" height="158" rx="3" fill={sleeve.outerEnd} stroke={`url(#${rimGradId})`} strokeWidth="1.4" />
        <rect x="9" y="9" width="100" height="154" rx="2.5" fill={`url(#${fieldGradId})`} />

        {/* Multi-layered swirling vortex field */}
        <g clipPath={`url(#${clipFieldId})`}>
          <path
            d="M 59 86 C 42 54, 14 42, 4 14 L 4 58 C 22 68, 38 74, 59 86 Z"
            fill={sleeve.fieldEdge}
            fillOpacity="0.72"
          />
          <path
            d="M 59 86 C 76 118, 104 130, 114 158 L 114 114 C 96 104, 80 98, 59 86 Z"
            fill={sleeve.fieldEdge}
            fillOpacity="0.72"
          />
          <path
            d="M 59 86 C 84 62, 92 28, 114 12 L 82 6 C 68 34, 62 58, 59 86 Z"
            fill={sleeve.coreColor}
            fillOpacity="0.58"
          />
          <path
            d="M 59 86 C 34 110, 26 144, 4 160 L 36 166 C 50 138, 56 114, 59 86 Z"
            fill={sleeve.coreColor}
            fillOpacity="0.58"
          />

          <path
            d="M 12 28 C 36 44, 50 64, 59 86 C 72 64, 92 46, 108 38"
            fill="none"
            stroke={sleeve.vortexStroke}
            strokeOpacity="0.48"
            strokeWidth="2.4"
          />
          <path
            d="M 106 144 C 82 128, 68 108, 59 86 C 46 108, 26 126, 10 134"
            fill="none"
            stroke={sleeve.vortexStroke}
            strokeOpacity="0.48"
            strokeWidth="2.4"
          />
          <path
            d="M 16 96 C 30 82, 46 80, 59 86 C 74 92, 88 90, 104 74"
            fill="none"
            stroke={sleeve.rimAccent}
            strokeOpacity="0.34"
            strokeWidth="1.8"
          />

          <ellipse
            cx="59"
            cy="86"
            rx="44"
            ry="66"
            fill="none"
            stroke={sleeve.vortexStroke}
            strokeOpacity="0.4"
            strokeWidth="1.2"
            strokeDasharray="10 5 4 5"
          />
          <ellipse
            cx="59"
            cy="86"
            rx="37"
            ry="56"
            fill="none"
            stroke={sleeve.fieldEdge}
            strokeOpacity="0.72"
            strokeWidth="2.8"
          />
          <ellipse
            cx="59"
            cy="86"
            rx="34"
            ry="52"
            fill="none"
            stroke={sleeve.rimAccent}
            strokeOpacity="0.42"
            strokeWidth="1"
          />
          <ellipse
            cx="59"
            cy="86"
            rx="29"
            ry="44"
            fill="none"
            stroke={sleeve.coreColor}
            strokeOpacity="0.76"
            strokeWidth="2.5"
          />

          {/* Corner engraved accents */}
          <path d="M 11 19 L 11 11 L 19 11" fill="none" stroke={sleeve.rimAccent} strokeOpacity="0.68" strokeWidth="1.3" />
          <path d="M 107 19 L 107 11 L 99 11" fill="none" stroke={sleeve.rimAccent} strokeOpacity="0.68" strokeWidth="1.3" />
          <path d="M 11 153 L 11 161 L 19 161" fill="none" stroke={sleeve.rimAccent} strokeOpacity="0.68" strokeWidth="1.3" />
          <path d="M 107 153 L 107 161 L 99 161" fill="none" stroke={sleeve.rimAccent} strokeOpacity="0.68" strokeWidth="1.3" />
        </g>

        {/* Recessed Center Vortex Oval */}
        <ellipse
          cx="59"
          cy="86"
          rx="23.5"
          ry="37.5"
          fill={sleeve.outerEnd}
          stroke={`url(#${rimGradId})`}
          strokeWidth="1.9"
        />
        <ellipse
          cx="59"
          cy="86"
          rx="20.5"
          ry="33.5"
          fill={`url(#${coreGradId})`}
          stroke={sleeve.fieldEdge}
          strokeWidth="1.2"
        />
        <path
          d="M 52 66 C 62 68, 68 78, 64 90 C 60 100, 52 104, 48 96"
          fill="none"
          stroke={sleeve.vortexStroke}
          strokeOpacity="0.34"
          strokeWidth="1.2"
        />
        <ellipse
          cx="59"
          cy="86"
          rx="14"
          ry="23"
          fill="none"
          stroke={sleeve.vortexStroke}
          strokeOpacity="0.28"
          strokeWidth="0.9"
        />

        {/* Crisp inner border edge */}
        <rect x="9" y="9" width="100" height="154" rx="2.5" fill="none" stroke={sleeve.rimAccent} strokeOpacity="0.52" strokeWidth="0.9" />

        {sheen && <rect x="0" y="0" width="118" height="172" fill={`url(#${sheenGradId})`} />}
      </svg>
    </div>
  );
}
