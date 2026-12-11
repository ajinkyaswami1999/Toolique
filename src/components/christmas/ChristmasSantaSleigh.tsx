/** Animated Santa sleigh & reindeer silhouette gliding gently across the upper sky. */
export default function ChristmasSantaSleigh() {
  return (
    <div
      className="fixed inset-x-0 top-20 sm:top-24 pointer-events-none z-20 overflow-hidden select-none"
      aria-hidden="true"
    >
      <div className="christmas-sleigh-fly inline-flex items-center gap-1.5 opacity-60 dark:opacity-75">
        {/* Sparkle stardust trail */}
        <span className="text-[10px] text-amber-400 christmas-star-twinkle">✦</span>
        <span className="text-[8px] text-amber-300 christmas-star-twinkle" style={{ animationDelay: '0.6s' }}>✧</span>

        {/* Sleigh + Reindeer Silhouette */}
        <svg
          viewBox="0 0 180 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-36 sm:w-44 h-10 text-red-700/75 dark:text-amber-200/80 drop-shadow-[0_2px_8px_rgba(245,158,11,0.28)]"
        >
          {/* Sleigh runner & body */}
          <path
            d="M12 36 C24 38, 44 38, 56 32 L60 28 M18 35 L20 26 L44 26 C48 26, 51 22, 54 19 L58 22 C56 29, 48 34, 22 34"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22 26 L44 26 L49 33 L20 33 Z"
            fill="currentColor"
            fillOpacity="0.85"
          />
          {/* Gift sack & Santa silhouette */}
          <circle cx="29" cy="21" r="4.5" fill="currentColor" />
          <circle cx="38" cy="18" r="3.5" fill="currentColor" />
          <path d="M35 16 L41 11 L43 16 Z" fill="#DC2626" />
          <circle cx="42" cy="10.5" r="1.4" fill="#FFFFFF" />

          {/* Reins */}
          <path
            d="M52 24 Q 82 28, 118 22"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="2 2"
            opacity="0.7"
          />

          {/* Reindeer 1 (Back) */}
          <g transform="translate(86, 12)">
            <ellipse cx="14" cy="14" rx="8" ry="4" fill="currentColor" />
            <path d="M19 12 L23 6 L27 7 L25 10 L21 13 Z" fill="currentColor" />
            <path d="M23 6 L21 1 M23 6 L25 2 M24 5 L27 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M9 17 L6 25 M12 17 L11 25 M17 17 L20 25 M19 17 L23 24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </g>

          {/* Reindeer 2 (Lead - Rudolph!) */}
          <g transform="translate(124, 9)">
            <ellipse cx="14" cy="14" rx="8.5" ry="4.2" fill="currentColor" />
            <path d="M20 12 L24 5.5 L28.5 7 L26 10 L21.5 13 Z" fill="currentColor" />
            <path d="M24 5.5 L22 0.5 M24 5.5 L26 1.5 M25 4.5 L28 2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            <path d="M9 17 L5 24 M12 17 L11 25 M18 17 L21 25 M20 17 L25 23" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            {/* Glowing red nose */}
            <circle cx="29" cy="7.2" r="2" fill="#EF4444" className="christmas-bulb" />
          </g>
        </svg>
      </div>
    </div>
  );
}
