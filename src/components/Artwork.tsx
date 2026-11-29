import type { CSSProperties } from "react";

/**
 * Animated lunar astrolabe centerpiece for Landing Screen
 */
export function ObservatoryEmblem() {
  return (
    <div className="astrolabe-wrap" aria-hidden="true">
      <svg viewBox="0 0 260 260" className="astrolabe-svg">
        <defs>
          <radialGradient id="astroGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e5c185" stopOpacity="0.24" />
            <stop offset="55%" stopColor="#818cf8" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="brassStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f5e6c8" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#d4a76a" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#f5e6c8" stopOpacity="0.22" />
          </linearGradient>
        </defs>

        <circle cx="130" cy="130" r="118" fill="url(#astroGlow)" />

        {/* Outer slow rotating degree ring */}
        <g className="spin-slow">
          <circle
            cx="130"
            cy="130"
            r="108"
            fill="none"
            stroke="url(#brassStroke)"
            strokeWidth="0.9"
            strokeDasharray="3 7"
          />
          {Array.from({ length: 24 }).map((_, i) => {
            const angle = (i * 15 * Math.PI) / 180;
            const r1 = i % 6 === 0 ? 96 : 102;
            const r2 = 108;
            return (
              <line
                key={i}
                x1={130 + Math.cos(angle) * r1}
                y1={130 + Math.sin(angle) * r1}
                x2={130 + Math.cos(angle) * r2}
                y2={130 + Math.sin(angle) * r2}
                stroke="#e5c185"
                strokeOpacity={i % 6 === 0 ? 0.85 : 0.3}
                strokeWidth={i % 6 === 0 ? 1.4 : 0.8}
              />
            );
          })}
          {/* Orbiting star dots */}
          <circle cx="130" cy="22" r="2.6" fill="#f5efe6" />
          <circle cx="238" cy="130" r="2" fill="#e5c185" />
          <circle cx="130" cy="238" r="2" fill="#e5c185" />
          <circle cx="22" cy="130" r="2.4" fill="#f5efe6" />
        </g>

        {/* Counter-rotating inner elliptical orbit */}
        <g className="spin-reverse">
          <circle
            cx="130"
            cy="130"
            r="78"
            fill="none"
            stroke="rgba(245, 239, 230, 0.22)"
            strokeWidth="1"
          />
          <ellipse
            cx="130"
            cy="130"
            rx="84"
            ry="36"
            transform="rotate(-28 130 130)"
            fill="none"
            stroke="rgba(229, 193, 133, 0.4)"
            strokeWidth="0.9"
          />
          <ellipse
            cx="130"
            cy="130"
            rx="84"
            ry="36"
            transform="rotate(32 130 130)"
            fill="none"
            stroke="rgba(196, 181, 253, 0.26)"
            strokeWidth="0.8"
            strokeDasharray="4 4"
          />
          <circle cx="204" cy="91" r="3" fill="#e5c185" />
          <circle cx="62" cy="174" r="2.2" fill="#cbd5e1" />
        </g>

        {/* Crosshair */}
        <line x1="130" y1="42" x2="130" y2="218" stroke="rgba(245,239,230,0.09)" strokeWidth="0.8" />
        <line x1="42" y1="130" x2="218" y2="130" stroke="rgba(245,239,230,0.09)" strokeWidth="0.8" />

        {/* Central crescent moon + 4-point north star */}
        <circle
          cx="130"
          cy="130"
          r="42"
          fill="rgba(12, 11, 18, 0.82)"
          stroke="rgba(229, 193, 133, 0.45)"
          strokeWidth="1"
        />
        <path
          d="M137 104a26 26 0 1 0 19 44 21 21 0 1 1-19-44z"
          fill="#f5efe6"
          opacity="0.94"
        />
        <path
          d="M148 112 l2.5 7 7 2.5 -7 2.5 -2.5 7 -2.5-7 -7-2.5 7-2.5z"
          fill="#e5c185"
        />
      </svg>
    </div>
  );
}

/**
 * 16 bespoke delicate line-art Tarot Totems, one tailored per archetype
 */
export function ArchetypeTotem({
  code,
  accent,
  size = 112,
  style,
}: {
  code: string;
  accent: string;
  size?: number;
  style?: CSSProperties;
}) {
  const renderArtwork = () => {
    switch (code) {
      case "CURA": // Midnight Curator: Gallery archway + keyhole
        return (
          <>
            <path d="M36 96 V50 A24 24 0 0 1 84 50 V96" fill="none" stroke="#f5efe6" strokeWidth="1.7" />
            <path d="M44 96 V52 A16 16 0 0 1 76 52 V96" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="1.2" />
            <circle cx="60" cy="54" r="6" fill="none" stroke="#f5efe6" strokeWidth="1.6" />
            <path d="M57 60 L54 78 H66 L63 60" fill={accent} fillOpacity="0.55" stroke="#f5efe6" strokeWidth="1.3" />
            <line x1="26" y1="96" x2="94" y2="96" stroke="#f5efe6" strokeWidth="1.4" />
          </>
        );
      case "BOMB": // Precision Defuser: Calibrated reticle + calm core
        return (
          <>
            <circle cx="60" cy="60" r="34" fill="none" stroke={accent} strokeWidth="1.3" strokeDasharray="5 4" />
            <circle cx="60" cy="60" r="22" fill={accent} fillOpacity="0.12" stroke="#f5efe6" strokeWidth="1.6" />
            <polygon points="60,44 74,60 60,76 46,60" fill="none" stroke={accent} strokeWidth="1.5" />
            <circle cx="60" cy="60" r="4" fill="#f5efe6" />
            <line x1="60" y1="18" x2="60" y2="34" stroke="#f5efe6" strokeWidth="1.4" />
            <line x1="60" y1="86" x2="60" y2="102" stroke="#f5efe6" strokeWidth="1.4" />
            <line x1="18" y1="60" x2="34" y2="60" stroke="#f5efe6" strokeWidth="1.4" />
            <line x1="86" y1="60" x2="102" y2="60" stroke="#f5efe6" strokeWidth="1.4" />
          </>
        );
      case "MIRR": // Glass-Sea Empath: Crescent reflected over horizon waves
        return (
          <>
            <path d="M64 26 a18 18 0 1 0 14 30 a14 14 0 1 1-14-30z" fill={accent} fillOpacity="0.82" />
            <line x1="22" y1="68" x2="98" y2="68" stroke="#f5efe6" strokeWidth="1.3" />
            <path d="M28 76 Q44 71 60 76 T92 76" fill="none" stroke="#f5efe6" strokeWidth="1.4" opacity="0.85" />
            <path d="M36 85 Q48 81 60 85 T84 85" fill="none" stroke={accent} strokeWidth="1.3" opacity="0.7" />
            <path d="M46 94 Q53 91 60 94 T74 94" fill="none" stroke="#f5efe6" strokeWidth="1.1" opacity="0.5" />
          </>
        );
      case "NOVA": // Rogue Dreamweaver: Bursting compass star escaping ring
        return (
          <>
            <circle cx="60" cy="60" r="30" fill="none" stroke="rgba(245,239,230,0.35)" strokeWidth="1.2" strokeDasharray="3 5" />
            <path d="M60 18 L67 51 L100 60 L67 69 L60 102 L53 69 L20 60 L53 51 Z" fill={accent} fillOpacity="0.22" stroke="#f5efe6" strokeWidth="1.5" />
            <circle cx="60" cy="60" r="6" fill={accent} />
            <circle cx="88" cy="32" r="3" fill="#f5efe6" />
            <path d="M78 42 L94 26" stroke={accent} strokeWidth="1.4" />
          </>
        );
      case "ANCH": // Lighthouse Keeper: Beam tower + concentric beacon
        return (
          <>
            <path d="M60 32 L22 50 L22 30 Z" fill={accent} fillOpacity="0.2" />
            <path d="M60 32 L98 50 L98 30 Z" fill={accent} fillOpacity="0.2" />
            <circle cx="60" cy="38" r="7" fill={accent} />
            <path d="M51 45 L45 94 H75 L69 45 Z" fill="none" stroke="#f5efe6" strokeWidth="1.6" />
            <line x1="48" y1="62" x2="72" y2="62" stroke={accent} strokeWidth="1.3" />
            <line x1="46" y1="78" x2="74" y2="78" stroke={accent} strokeWidth="1.3" />
            <line x1="30" y1="94" x2="90" y2="94" stroke="#f5efe6" strokeWidth="1.5" />
          </>
        );
      case "GHOST": // Polite Phantom: Floating eclipsed veil & orbital ring
        return (
          <>
            <ellipse cx="60" cy="60" rx="38" ry="15" transform="rotate(-18 60 60)" fill="none" stroke={accent} strokeWidth="1.3" strokeDasharray="4 4" />
            <circle cx="60" cy="54" r="22" fill="rgba(12,11,18,0.85)" stroke="#f5efe6" strokeWidth="1.6" />
            <circle cx="68" cy="50" r="18" fill="#09090b" />
            <circle cx="52" cy="56" r="2.2" fill={accent} />
            <line x1="42" y1="88" x2="78" y2="88" stroke="rgba(245,239,230,0.45)" strokeWidth="1.2" />
          </>
        );
      case "FUSE": // Deadline Ignition: Hourglass + lightning bolt spark
        return (
          <>
            <path d="M38 26 H82 L60 60 L82 94 H38 L60 60 Z" fill={accent} fillOpacity="0.12" stroke="#f5efe6" strokeWidth="1.5" />
            <path d="M63 40 L52 60 H62 L57 80 L70 57 H60 Z" fill={accent} stroke="#f5efe6" strokeWidth="0.9" />
            <line x1="32" y1="26" x2="88" y2="26" stroke="#f5efe6" strokeWidth="1.6" />
            <line x1="32" y1="94" x2="88" y2="94" stroke="#f5efe6" strokeWidth="1.6" />
          </>
        );
      case "ARCH": // Nocturnal Architect: Isometric cube blueprint
        return (
          <>
            <polygon points="60,22 92,40 92,78 60,96 28,78 28,40" fill={accent} fillOpacity="0.12" stroke="#f5efe6" strokeWidth="1.6" />
            <polyline points="28,40 60,58 92,40" fill="none" stroke={accent} strokeWidth="1.5" />
            <line x1="60" y1="58" x2="60" y2="96" stroke={accent} strokeWidth="1.5" />
            <polygon points="60,38 76,47 60,56 44,47" fill="none" stroke="#f5efe6" strokeWidth="1.2" />
            <circle cx="60" cy="58" r="3" fill="#f5efe6" />
          </>
        );
      case "LAMP": // 24h Warm Glow: Glowing lantern halo
        return (
          <>
            <circle cx="60" cy="58" r="34" fill={accent} fillOpacity="0.14" />
            <circle cx="60" cy="58" r="20" fill={accent} fillOpacity="0.28" stroke="#f5efe6" strokeWidth="1.5" />
            <circle cx="60" cy="58" r="8" fill="#f5efe6" />
            <line x1="60" y1="18" x2="60" y2="30" stroke="#f5efe6" strokeWidth="1.4" />
            <line x1="48" y1="90" x2="72" y2="90" stroke={accent} strokeWidth="1.5" />
            <line x1="53" y1="96" x2="67" y2="96" stroke="#f5efe6" strokeWidth="1.2" />
          </>
        );
      case "BLADE": // Lucid Scalpel: Vertical double-edge obelisk blade
        return (
          <>
            <polygon points="60,18 71,62 60,100 49,62" fill={accent} fillOpacity="0.22" stroke="#f5efe6" strokeWidth="1.6" />
            <line x1="60" y1="18" x2="60" y2="100" stroke="#f5efe6" strokeWidth="1.1" />
            <line x1="34" y1="62" x2="86" y2="62" stroke={accent} strokeWidth="1.5" />
            <circle cx="60" cy="62" r="4" fill={accent} />
          </>
        );
      case "VELV": // Velvet Perfectionist: Precision concentric diamond lattice
        return (
          <>
            <polygon points="60,22 96,60 60,98 24,60" fill={accent} fillOpacity="0.12" stroke="#f5efe6" strokeWidth="1.5" />
            <polygon points="60,34 84,60 60,86 36,60" fill="none" stroke={accent} strokeWidth="1.5" />
            <circle cx="60" cy="60" r="9" fill="none" stroke="#f5efe6" strokeWidth="1.4" />
            <circle cx="60" cy="60" r="2.8" fill={accent} />
          </>
        );
      case "DRFT": // Zero-G Drifter: Floating planetary rings & free wave
        return (
          <>
            <circle cx="56" cy="58" r="20" fill={accent} fillOpacity="0.22" stroke="#f5efe6" strokeWidth="1.5" />
            <ellipse cx="56" cy="58" rx="40" ry="13" transform="rotate(-24 56 58)" fill="none" stroke={accent} strokeWidth="1.6" />
            <circle cx="88" cy="38" r="5" fill="#f5efe6" />
            <path d="M26 88 Q42 80 58 88 T92 88" fill="none" stroke="rgba(245,239,230,0.55)" strokeWidth="1.3" />
          </>
        );
      case "ECHO": // Tidal Echo: Rippling soundwave arcs
        return (
          <>
            <circle cx="60" cy="60" r="8" fill={accent} />
            <circle cx="60" cy="60" r="19" fill="none" stroke="#f5efe6" strokeWidth="1.5" />
            <circle cx="60" cy="60" r="30" fill="none" stroke={accent} strokeWidth="1.3" strokeDasharray="6 4" />
            <circle cx="60" cy="60" r="41" fill="none" stroke="rgba(245,239,230,0.28)" strokeWidth="1.1" />
          </>
        );
      case "IRON": // Pragmatic Ballast: Heavy monolith & golden ratio grid
        return (
          <>
            <rect x="30" y="28" width="60" height="64" rx="4" fill={accent} fillOpacity="0.14" stroke="#f5efe6" strokeWidth="1.6" />
            <line x1="30" y1="68" x2="90" y2="68" stroke={accent} strokeWidth="1.5" />
            <line x1="60" y1="28" x2="60" y2="68" stroke="#f5efe6" strokeWidth="1.3" />
            <rect x="42" y="76" width="36" height="8" rx="2" fill={accent} fillOpacity="0.7" />
          </>
        );
      case "KNOT": // Undercurrent Decoder: Interlocked shield loops
        return (
          <>
            <rect x="34" y="34" width="36" height="36" rx="8" transform="rotate(45 52 52)" fill="none" stroke="#f5efe6" strokeWidth="1.6" />
            <rect x="50" y="50" width="36" height="36" rx="8" transform="rotate(45 68 68)" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="1.6" />
            <circle cx="60" cy="60" r="4" fill="#f5efe6" />
          </>
        );
      case "SPARK": // Firework Straightshooter: Radiant sunburst arcs
      default:
        return (
          <>
            <circle cx="60" cy="60" r="12" fill={accent} />
            {Array.from({ length: 12 }).map((_, idx) => {
              const a = (idx * 30 * Math.PI) / 180;
              const r1 = 19;
              const r2 = idx % 2 === 0 ? 40 : 30;
              return (
                <line
                  key={idx}
                  x1={60 + Math.cos(a) * r1}
                  y1={60 + Math.sin(a) * r1}
                  x2={60 + Math.cos(a) * r2}
                  y2={60 + Math.sin(a) * r2}
                  stroke={idx % 2 === 0 ? "#f5efe6" : accent}
                  strokeWidth={idx % 2 === 0 ? 1.8 : 1.3}
                  strokeLinecap="round"
                />
              );
            })}
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      style={{ display: "block", ...style }}
      aria-hidden="true"
    >
      <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(245,239,230,0.1)" strokeWidth="1" />
      <circle cx="60" cy="60" r="48" fill="none" stroke={accent} strokeOpacity="0.24" strokeWidth="0.8" strokeDasharray="2 5" />
      {renderArtwork()}
    </svg>
  );
}

/**
 * Minimal thermal receipt barcode SVG
 */
export function ReceiptBarcode({ seedText }: { seedText: string }) {
  const bars: Array<{ x: number; w: number }> = [];
  let cursor = 0;
  for (let i = 0; i < 42; i += 1) {
    const ch = seedText.charCodeAt(i % seedText.length) || 65;
    const w = ((ch + i * 7) % 3) + 1;
    const gap = ((ch + i * 3) % 2) + 1.5;
    bars.push({ x: cursor, w });
    cursor += w + gap;
  }

  return (
    <svg
      viewBox={`0 0 ${Math.max(120, cursor)} 28`}
      height="26"
      style={{ width: "100%", maxWidth: 210, display: "block", margin: "0 auto" }}
      aria-hidden="true"
    >
      {bars.map((b, idx) => (
        <rect key={idx} x={b.x} y={0} width={b.w} height={28} fill="currentColor" opacity={0.85} />
      ))}
    </svg>
  );
}
