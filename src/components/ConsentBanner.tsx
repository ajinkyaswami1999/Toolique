import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CONSENT_OPEN_EVENT,
  getAnalyticsConsent,
  setAnalyticsConsent,
  type ConsentChoice,
} from '../utils/analyticsConsent';

/**
 * Small, non-blocking analytics consent banner. Google Analytics stays off
 * until "Accept analytics" is pressed. Both choices are equally prominent and
 * the decision can be changed later from the footer or the Privacy Policy.
 */
export default function ConsentBanner() {
  const [open, setOpen] = useState<boolean>(() => getAnalyticsConsent() === null);
  const [current, setCurrent] = useState<ConsentChoice | null>(() => getAnalyticsConsent());
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const handleOpen = () => {
      setCurrent(getAnalyticsConsent());
      setOpen(true);
      // Move focus to the banner when re-opened on request
      requestAnimationFrame(() => headingRef.current?.focus());
    };
    window.addEventListener(CONSENT_OPEN_EVENT, handleOpen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, handleOpen);
  }, []);

  if (!open) return null;

  const choose = (choice: ConsentChoice) => {
    setAnalyticsConsent(choice);
    setCurrent(choice);
    setOpen(false);
  };

  return (
    <section
      role="region"
      aria-labelledby="consent-banner-title"
      aria-describedby="consent-banner-desc"
      className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:left-4 sm:bottom-4 sm:max-w-md z-[120] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl shadow-2xl p-4 sm:p-5 text-left"
    >
      <h2
        id="consent-banner-title"
        ref={headingRef}
        tabIndex={-1}
        className="text-sm font-black text-zinc-900 dark:text-white outline-none"
      >
        Analytics cookies
      </h2>
      <p id="consent-banner-desc" className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
        With your permission we use Google Analytics to count visits and see which tools are used. It sets cookies and
        sends usage data (pages viewed, approximate location, device info) to Google. Your tool inputs and files are
        never sent. Analytics stays off unless you accept.{' '}
        <Link to="/privacy-policy#analytics" className="font-bold text-indigo-600 dark:text-indigo-400 underline">
          Privacy Policy
        </Link>
      </p>
      {current && (
        <p className="mt-1.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
          Current choice: {current === 'granted' ? 'analytics allowed' : 'analytics declined'}
        </p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => choose('denied')}
          className="px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => choose('granted')}
          className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500"
        >
          Accept analytics
        </button>
      </div>
    </section>
  );
}
