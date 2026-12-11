const BULB_PALETTE = [
  { color: '#ef4444', glow: 'rgba(239, 68, 68, 0.78)' },  // Crimson Red
  { color: '#10b981', glow: 'rgba(16, 185, 129, 0.78)' }, // Pine Emerald
  { color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.78)' }, // Warm Gold
  { color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.78)' }, // Frost Blue
];

const BULB_COUNT = 26;

function HangingOrnament({
  side,
  primaryColor,
  accentColor,
  delaySec,
}: {
  side: 'left' | 'right';
  primaryColor: string;
  accentColor: string;
  delaySec: number;
}) {
  return (
    <div
      style={{ animationDelay: `${delaySec}s` }}
      className={`hidden md:flex flex-col items-center christmas-ornament-swing absolute top-0 ${
        side === 'left' ? 'left-3' : 'right-3'
      }`}
    >
      {/* Hanging ribbon */}
      <span className="w-[1.5px] h-3.5 bg-amber-500/80 dark:bg-amber-400/75" />
      {/* Gold cap */}
      <span className="w-2.5 h-1 rounded-t-xs bg-amber-400 border border-amber-600/40" />
      {/* Glossy bauble */}
      <svg viewBox="0 0 24 24" className="w-5 h-5 drop-shadow-sm" fill="none">
        <circle cx="12" cy="12" r="10" fill={primaryColor} />
        <path d="M5 13C7.5 11.2 10 14.5 12.5 12.8C15 11 17 14 19 12.5" stroke={accentColor} strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="8.5" cy="7.5" r="2.2" fill="white" fillOpacity="0.45" />
      </svg>
    </div>
  );
}

/** Twinkling holiday string lights & swaying bauble ornaments draped under the header navigation bar. */
export default function ChristmasLightsBar() {
  return (
    <div
      className="relative max-w-7xl 2xl:max-w-[1440px] mx-auto px-7 sm:px-12 -mt-0.5 pointer-events-none select-none overflow-visible"
      aria-hidden="true"
    >
      <HangingOrnament side="left" primaryColor="#dc2626" accentColor="#fde68a" delaySec={0} />
      <HangingOrnament side="right" primaryColor="#059669" accentColor="#fecaca" delaySec={0.9} />

      <div className="relative h-4 flex items-start justify-between">
        {/* Scalloped festive pine-and-gold garland wire */}
        <svg
          viewBox="0 0 1200 12"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-0 w-full h-3 text-emerald-700/45 dark:text-emerald-400/45"
          fill="none"
        >
          <path
            d="M0 1 Q 60 11, 120 1 T 240 1 T 360 1 T 480 1 T 600 1 T 720 1 T 840 1 T 960 1 T 1080 1 T 1200 1"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>

        {Array.from({ length: BULB_COUNT }).map((_, idx) => {
          const bulb = BULB_PALETTE[idx % BULB_PALETTE.length];
          const delay = ((idx % 4) * 0.5).toFixed(2);
          const hideOnMobile = idx % 2 === 1 ? 'hidden sm:flex' : 'flex';
          const dropOffset = idx % 2 === 0 ? 'mt-0.5' : 'mt-1.5';

          return (
            <div
              key={idx}
              className={`${hideOnMobile} flex-col items-center ${dropOffset}`}
            >
              <span className="w-1.5 h-1 rounded-t-xs bg-zinc-700 dark:bg-zinc-300/80" />
              <span
                className="christmas-bulb w-2 h-2.5 rounded-full"
                style={{
                  backgroundColor: bulb.color,
                  boxShadow: `0 2px 9px ${bulb.glow}`,
                  animationDelay: `${delay}s`,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
