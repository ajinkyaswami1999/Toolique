function MiniChristmasTree({ delay = 0 }: { delay?: number }) {
  return (
    <svg viewBox="0 0 40 52" className="w-8 h-10 sm:w-9 sm:h-11 drop-shadow-xs" fill="none">
      {/* Trunk */}
      <rect x="17" y="42" width="6" height="8" rx="1" fill="#78350F" />
      {/* Pine tiers */}
      <path d="M20 7 L33 24 H7 Z" fill="#047857" />
      <path d="M20 15 L35 33 H5 Z" fill="#059669" />
      <path d="M20 23 L37 43 H3 Z" fill="#10B981" />
      {/* Star topper */}
      <polygon
        points="20,1 21.8,5.2 26.2,5.5 22.8,8.4 23.8,12.8 20,10.3 16.2,12.8 17.2,8.4 13.8,5.5 18.2,5.2"
        fill="#FBBF24"
        className="christmas-star-twinkle"
        style={{ animationDelay: `${delay}s` }}
      />
      {/* Twinkling ornaments */}
      <circle cx="16" cy="21" r="1.8" fill="#EF4444" className="christmas-bulb" style={{ animationDelay: `${delay}s` }} />
      <circle cx="24" cy="27" r="1.8" fill="#FBBF24" className="christmas-bulb" style={{ animationDelay: `${delay + 0.5}s` }} />
      <circle cx="14" cy="35" r="1.9" fill="#38BDF8" className="christmas-bulb" style={{ animationDelay: `${delay + 1.0}s` }} />
      <circle cx="26" cy="37" r="1.9" fill="#EF4444" className="christmas-bulb" style={{ animationDelay: `${delay + 0.7}s` }} />
    </svg>
  );
}

function WrappedGifts() {
  return (
    <svg viewBox="0 0 44 26" className="w-9 h-6" fill="none">
      {/* Red gift */}
      <rect x="2" y="8" width="16" height="16" rx="2" fill="#DC2626" />
      <rect x="9" y="8" width="2.5" height="16" fill="#FBBF24" />
      <rect x="2" y="14.5" width="16" height="2.5" fill="#FBBF24" />
      <path d="M10 8 C7 4, 4 6, 7 8 M10 8 C13 4, 16 6, 13 8" stroke="#FBBF24" strokeWidth="1.5" strokeLinecap="round" />
      {/* Emerald gift */}
      <rect x="22" y="11" width="18" height="13" rx="2" fill="#059669" />
      <rect x="29.5" y="11" width="2.5" height="13" fill="#FECACA" />
      <rect x="22" y="16" width="18" height="2.5" fill="#FECACA" />
      <path d="M31 11 C28 7, 25 9, 28 11 M31 11 C34 7, 37 9, 34 11" stroke="#FECACA" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Festive snowy border with twinkling Christmas trees and wrapped gifts along the top of the footer. */
export default function ChristmasFooterScene() {
  return (
    <div className="relative w-full overflow-hidden pointer-events-none select-none" aria-hidden="true">
      <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-6 sm:px-10 pt-4 flex items-end justify-between">
        <div className="flex items-end gap-2">
          <MiniChristmasTree delay={0} />
          <WrappedGifts />
        </div>

        <div className="hidden sm:flex items-center gap-2 pb-2 text-[10px] font-extrabold uppercase tracking-widest text-red-600/80 dark:text-emerald-300/80">
          <span className="christmas-star-twinkle text-amber-500">✦</span>
          <span>Season&apos;s Greetings from Toolique</span>
          <span className="christmas-star-twinkle text-amber-500" style={{ animationDelay: '0.8s' }}>✦</span>
        </div>

        <div className="flex items-end gap-2">
          <WrappedGifts />
          <MiniChristmasTree delay={0.6} />
        </div>
      </div>

      {/* Frosty snowdrift wave divider */}
      <svg
        viewBox="0 0 1440 24"
        preserveAspectRatio="none"
        className="w-full h-4 -mt-1 text-red-100/70 dark:text-emerald-950/50"
        fill="currentColor"
      >
        <path d="M0,12 C180,24 360,0 540,12 C720,24 900,0 1080,12 C1260,24 1350,6 1440,12 L1440,24 L0,24 Z" />
      </svg>
    </div>
  );
}
