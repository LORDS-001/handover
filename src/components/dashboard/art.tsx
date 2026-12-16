/**
 * Small illustrations for the phone app's action tiles and the order sheet: a kraft parcel (what
 * changes hands at a handover) and a phone sharing a link. Decorative: always aria-hidden.
 * `uid` keeps gradient ids unique when the same art appears twice on a page.
 */

export function ParcelArt({ className, uid = "pa", tag = false }: { className?: string; uid?: string; tag?: boolean }) {
  return (
    <svg viewBox="0 0 140 130" className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id={`${uid}-top`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FAD7A4" />
          <stop offset="1" stopColor="#F2B573" />
        </linearGradient>
        <linearGradient id={`${uid}-left`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#EFAC66" />
          <stop offset="1" stopColor="#DC914C" />
        </linearGradient>
        <linearGradient id={`${uid}-right`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#D28540" />
          <stop offset="1" stopColor="#B96E33" />
        </linearGradient>
        <filter id={`${uid}-blur`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <ellipse cx="72" cy="117" rx="52" ry="7" fill="#000" opacity="0.16" filter={`url(#${uid}-blur)`} />
      {/* Faces */}
      <path d="M14 42 L70 70 L70 116 L14 88 Z" fill={`url(#${uid}-left)`} />
      <path d="M70 70 L126 42 L126 88 L70 116 Z" fill={`url(#${uid}-right)`} />
      <path d="M70 14 L126 42 L70 70 L14 42 Z" fill={`url(#${uid}-top)`} />
      {/* Flap seam and tape */}
      <path d="M98 28 L42 56" stroke="#C98A4B" strokeWidth="1" opacity="0.5" />
      <path d="M91.3 24.6 L104.7 31.4 L48.7 59.4 L35.3 52.6 Z" fill="#FBE3BE" opacity="0.9" />
      <path d="M35.3 52.6 L48.7 59.4 L48.7 105.4 L35.3 98.6 Z" fill="#F6D3A1" opacity="0.85" />
      {/* Shipping label */}
      <path d="M95.2 71.4 L117.6 60.2 L117.6 80.2 L95.2 91.4 Z" fill="#FFFDF8" />
      <path d="M99 76 L113.5 68.8 M99 81 L110 75.5 M99 86 L106 82.5" stroke="#12151C" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
      {/* Edge highlights */}
      <path d="M14 42 L70 70 L126 42" stroke="#FFF3E0" strokeWidth="1" fill="none" opacity="0.6" />
      <path d="M70 70 L70 116" stroke="#9E5D2A" strokeWidth="0.8" opacity="0.35" />
      {tag && (
        <g>
          <path d="M100 6 L101.5 24" stroke="#12151C" strokeWidth="1.2" opacity="0.5" />
          <path d="M104 3 h24 a5 5 0 0 1 5 5 v19 a5 5 0 0 1 -5 5 h-24 l-9 -14.5 z" fill="#3CC68A" />
          <circle cx="104" cy="17.5" r="2.6" fill="#E7F8F0" />
          <path d="M121 8.5 l-6.5 10 h5 l-2 8.5 l7.5 -11 h-5.2 z" fill="#04130B" />
        </g>
      )}
    </svg>
  );
}

export function ShareArt({ className, uid = "sa" }: { className?: string; uid?: string }) {
  return (
    <svg viewBox="0 0 140 130" className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3A404D" />
          <stop offset="1" stopColor="#0E1117" />
        </linearGradient>
        <linearGradient id={`${uid}-green`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5BD3A0" />
          <stop offset="1" stopColor="#2FAE77" />
        </linearGradient>
        <filter id={`${uid}-blur`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <ellipse cx="68" cy="119" rx="44" ry="6" fill="#000" opacity="0.16" filter={`url(#${uid}-blur)`} />
      <g transform="rotate(-11 70 64)">
        <rect x="40" y="8" width="60" height="110" rx="14" fill={`url(#${uid}-body)`} />
        <rect x="43.5" y="11.5" width="53" height="103" rx="11" fill="#F4F6F9" />
        <rect x="61" y="15.5" width="18" height="5" rx="2.5" fill="#12151C" />
        <rect x="49" y="30" width="30" height="11" rx="5.5" fill="#DDE2EA" />
        <rect x="56" y="47" width="35" height="30" rx="9" fill={`url(#${uid}-green)`} />
        <rect x="60" y="51" width="13" height="13" rx="3.5" fill="#FFFFFF" opacity="0.9" />
        <path d="M76 54 h11 M76 59 h7" stroke="#04130B" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
        <path d="M60 70 h20" stroke="#04130B" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
        <rect x="49" y="84" width="24" height="11" rx="5.5" fill="#DDE2EA" />
      </g>
      {/* The link being shared */}
      <circle cx="108" cy="90" r="17" fill="#12151C" />
      <g fill="none" stroke="#3CC68A" strokeWidth="2.6" strokeLinecap="round">
        <path d="M105.5 92.5 l5 -5" />
        <path d="M103.6 89.4 l-2 2 a3.6 3.6 0 0 0 5.1 5.1 l2 -2" />
        <path d="M112.4 91.6 l2 -2 a3.6 3.6 0 0 0 -5.1 -5.1 l-2 2" />
      </g>
    </svg>
  );
}
