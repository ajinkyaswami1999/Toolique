import type { CSSProperties } from 'react';

interface SnowflakeSpec {
  id: number;
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  swayPx: number;
  opacity: number;
  kind: 'flake' | 'dot' | 'star';
}

interface TwinkleStarSpec {
  id: number;
  leftPct: number;
  topPct: number;
  sizePx: number;
  delaySec: number;
}

const SNOWFLAKES: SnowflakeSpec[] = [
  { id: 1, leftPct: 3, sizePx: 13, durationSec: 13, delaySec: -2, swayPx: 22, opacity: 0.68, kind: 'flake' },
  { id: 2, leftPct: 7, sizePx: 5, durationSec: 10.5, delaySec: -7, swayPx: -16, opacity: 0.55, kind: 'dot' },
  { id: 3, leftPct: 12, sizePx: 15, durationSec: 16, delaySec: -4, swayPx: 26, opacity: 0.64, kind: 'flake' },
  { id: 4, leftPct: 16, sizePx: 10, durationSec: 14, delaySec: -9, swayPx: -18, opacity: 0.58, kind: 'star' },
  { id: 5, leftPct: 21, sizePx: 6, durationSec: 11.5, delaySec: -1, swayPx: 20, opacity: 0.52, kind: 'dot' },
  { id: 6, leftPct: 26, sizePx: 12, durationSec: 15, delaySec: -6, swayPx: -15, opacity: 0.62, kind: 'flake' },
  { id: 7, leftPct: 31, sizePx: 7, durationSec: 10, delaySec: -11, swayPx: 24, opacity: 0.48, kind: 'dot' },
  { id: 8, leftPct: 36, sizePx: 14, durationSec: 17, delaySec: -3, swayPx: -22, opacity: 0.65, kind: 'flake' },
  { id: 9, leftPct: 41, sizePx: 10, durationSec: 13.5, delaySec: -8, swayPx: 18, opacity: 0.56, kind: 'star' },
  { id: 10, leftPct: 46, sizePx: 6, durationSec: 11, delaySec: -5, swayPx: -22, opacity: 0.5, kind: 'dot' },
  { id: 11, leftPct: 51, sizePx: 13, durationSec: 16.5, delaySec: -12, swayPx: 24, opacity: 0.62, kind: 'flake' },
  { id: 12, leftPct: 56, sizePx: 5, durationSec: 9.8, delaySec: -2, swayPx: -14, opacity: 0.48, kind: 'dot' },
  { id: 13, leftPct: 61, sizePx: 15, durationSec: 18, delaySec: -10, swayPx: 22, opacity: 0.66, kind: 'flake' },
  { id: 14, leftPct: 66, sizePx: 9, durationSec: 14.2, delaySec: -4, swayPx: -18, opacity: 0.55, kind: 'star' },
  { id: 15, leftPct: 71, sizePx: 7, durationSec: 11, delaySec: -7, swayPx: 20, opacity: 0.52, kind: 'dot' },
  { id: 16, leftPct: 76, sizePx: 13, durationSec: 16, delaySec: -1, swayPx: -20, opacity: 0.64, kind: 'flake' },
  { id: 17, leftPct: 81, sizePx: 6, durationSec: 12.2, delaySec: -9, swayPx: 16, opacity: 0.5, kind: 'dot' },
  { id: 18, leftPct: 86, sizePx: 14, durationSec: 15.5, delaySec: -6, swayPx: -18, opacity: 0.65, kind: 'flake' },
  { id: 19, leftPct: 91, sizePx: 10, durationSec: 13.8, delaySec: -3, swayPx: 18, opacity: 0.58, kind: 'star' },
  { id: 20, leftPct: 96, sizePx: 6, durationSec: 11.2, delaySec: -8, swayPx: -15, opacity: 0.5, kind: 'dot' },
];

const TWINKLE_STARS: TwinkleStarSpec[] = [
  { id: 1, leftPct: 8, topPct: 16, sizePx: 12, delaySec: 0 },
  { id: 2, leftPct: 22, topPct: 28, sizePx: 10, delaySec: 0.8 },
  { id: 3, leftPct: 38, topPct: 12, sizePx: 11, delaySec: 1.5 },
  { id: 4, leftPct: 64, topPct: 14, sizePx: 12, delaySec: 0.4 },
  { id: 5, leftPct: 80, topPct: 24, sizePx: 10, delaySec: 1.2 },
  { id: 6, leftPct: 92, topPct: 15, sizePx: 12, delaySec: 2.0 },
];

/** Multi-layer GPU-composited snowfall and starlight overlay; respects prefers-reduced-motion in CSS. */
export default function ChristmasSnowfall() {
  return (
    <div
      className="fixed inset-0 pointer-events-none z-30 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Ambient twinkling holiday stars in upper sky (desktop/tablet to keep mobile lean) */}
      {TWINKLE_STARS.map((star) => (
        <span
          key={`star-${star.id}`}
          style={{
            left: `${star.leftPct}%`,
            top: `${star.topPct}%`,
            fontSize: `${star.sizePx}px`,
            animationDelay: `${star.delaySec}s`,
          }}
          className="hidden sm:inline fixed christmas-star-twinkle leading-none text-amber-400/75 dark:text-amber-300/80 drop-shadow-[0_0_6px_rgba(251,191,36,0.45)]"
        >
          ✦
        </span>
      ))}

      {/* Falling snowflakes, frost dots & crystalline stars (halved & filter-free on mobile for 60fps) */}
      {SNOWFLAKES.map((flake) => {
        const mobileVisibility = flake.id % 2 === 0 ? 'hidden sm:inline-block' : '';
        const style = {
          left: `${flake.leftPct}%`,
          width: flake.kind === 'dot' ? `${flake.sizePx}px` : undefined,
          height: flake.kind === 'dot' ? `${flake.sizePx}px` : undefined,
          fontSize: flake.kind !== 'dot' ? `${flake.sizePx}px` : undefined,
          animationDuration: `${flake.durationSec}s`,
          animationDelay: `${flake.delaySec}s`,
          '--flake-sway': `${flake.swayPx}px`,
          '--flake-opacity': `${flake.opacity}`,
        } as CSSProperties;

        if (flake.kind === 'flake') {
          return (
            <span
              key={flake.id}
              style={style}
              className={`christmas-snowflake ${mobileVisibility} leading-none text-sky-400/75 dark:text-white/80 sm:drop-shadow-[0_0_3px_rgba(56,189,248,0.35)] sm:dark:drop-shadow-[0_0_5px_rgba(255,255,255,0.45)]`}
            >
              ❄
            </span>
          );
        }

        if (flake.kind === 'star') {
          return (
            <span
              key={flake.id}
              style={style}
              className={`christmas-snowflake ${mobileVisibility} leading-none text-amber-400/70 dark:text-amber-200/75 sm:drop-shadow-[0_0_4px_rgba(251,191,36,0.35)]`}
            >
              ✧
            </span>
          );
        }

        return (
          <span
            key={flake.id}
            style={style}
            className={`christmas-snowflake ${mobileVisibility} rounded-full bg-sky-300/80 dark:bg-white/85 sm:shadow-[0_0_6px_rgba(56,189,248,0.45)] sm:dark:shadow-[0_0_6px_rgba(255,255,255,0.65)]`}
          />
        );
      })}
    </div>
  );
}
