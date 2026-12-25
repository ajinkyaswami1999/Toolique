import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import FloatingActionMenu from './floating/FloatingActionMenu';
import ChristmasSnowfall from './christmas/ChristmasSnowfall';
import ChristmasSantaSleigh from './christmas/ChristmasSantaSleigh';
import { useChristmasTheme } from '../utils/festiveTheme';
import ConsentBanner from './ConsentBanner';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const { pathname, hash } = useLocation();
  const { isChristmas } = useChristmasTheme();

  // Scroll to top on path change, or to element on hash change
  useEffect(() => {
    if (hash) {
      const element = document.getElementById(hash.replace('#', ''));
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="flex flex-col min-h-screen pastel-canvas-bg text-zinc-900 dark:text-zinc-100 transition-colors duration-300 relative overflow-x-clip">
      {/* Hardware-accelerated ambient pastel aura blooms with layout containment */}
      <div className="hidden sm:block fixed inset-0 pointer-events-none -z-10 overflow-hidden select-none" aria-hidden="true" style={{ contain: 'strict' }}>
        {isChristmas ? (
          <>
            <div className="absolute -top-[10%] -left-[10%] w-[55vw] h-[55vw] max-w-[700px] bg-gradient-to-br from-rose-300/30 via-red-200/20 to-transparent dark:from-rose-500/[0.22] dark:via-red-600/[0.15] dark:to-transparent rounded-full blur-[90px] transform-gpu" />
            <div className="absolute top-[10%] -right-[8%] w-[55vw] h-[55vw] max-w-[680px] bg-gradient-to-bl from-emerald-200/30 via-green-100/20 to-transparent dark:from-emerald-500/[0.22] dark:via-teal-500/[0.16] dark:to-transparent rounded-full blur-[90px] transform-gpu" />
            <div className="absolute top-[45%] -left-[8%] w-[50vw] h-[50vw] max-w-[620px] bg-gradient-to-tr from-sky-200/25 via-cyan-100/20 to-transparent dark:from-sky-400/[0.16] dark:via-emerald-500/[0.14] dark:to-transparent rounded-full blur-[80px] transform-gpu" />
            <div className="absolute top-[55%] -right-[8%] w-[50vw] h-[50vw] max-w-[620px] bg-gradient-to-tl from-amber-200/25 via-rose-200/20 to-transparent dark:from-amber-400/[0.16] dark:via-rose-500/[0.15] dark:to-transparent rounded-full blur-[90px] transform-gpu" />
            <div className="absolute -bottom-[10%] -left-[8%] w-[45vw] h-[45vw] max-w-[580px] bg-gradient-to-tr from-emerald-200/25 via-sky-200/20 to-transparent dark:from-emerald-500/[0.18] dark:via-red-500/[0.12] dark:to-transparent rounded-full blur-[80px] transform-gpu" />
          </>
        ) : (
          <>
            <div className="absolute -top-[10%] -left-[10%] w-[55vw] h-[55vw] max-w-[700px] bg-gradient-to-br from-indigo-300/30 via-purple-200/20 to-transparent dark:from-sky-500/[0.22] dark:via-indigo-500/[0.16] dark:to-transparent rounded-full blur-[90px] transform-gpu" />
            <div className="absolute top-[10%] -right-[8%] w-[55vw] h-[55vw] max-w-[680px] bg-gradient-to-bl from-rose-200/30 via-pink-100/20 to-transparent dark:from-pink-500/[0.22] dark:via-rose-500/[0.16] dark:to-transparent rounded-full blur-[90px] transform-gpu" />
            <div className="absolute top-[45%] -left-[8%] w-[50vw] h-[50vw] max-w-[620px] bg-gradient-to-tr from-cyan-200/25 via-teal-200/20 to-transparent dark:from-blue-500/[0.20] dark:via-cyan-400/[0.15] dark:to-transparent rounded-full blur-[80px] transform-gpu" />
            <div className="absolute top-[55%] -right-[8%] w-[50vw] h-[50vw] max-w-[620px] bg-gradient-to-tl from-amber-200/25 via-rose-200/20 to-transparent dark:from-rose-400/[0.20] dark:via-pink-500/[0.16] dark:to-transparent rounded-full blur-[90px] transform-gpu" />
            <div className="absolute -bottom-[10%] -left-[8%] w-[45vw] h-[45vw] max-w-[580px] bg-gradient-to-tr from-indigo-200/25 via-sky-200/20 to-transparent dark:from-sky-400/[0.18] dark:via-indigo-600/[0.14] dark:to-transparent rounded-full blur-[80px] transform-gpu" />
          </>
        )}
      </div>

      {isChristmas && (
        <>
          <ChristmasSnowfall />
          <ChristmasSantaSleigh />
        </>
      )}

      <Header />
      {/* Spacer for fixed floating top navigation bar */}
      <div className="h-[4.5rem] sm:h-20 w-full shrink-0" aria-hidden="true" />
      {pathname === '/' ? (
        <main className="flex-grow w-full relative z-10">
          {children}
        </main>
      ) : (
        <main className="flex-grow max-w-7xl 2xl:max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 relative z-10">
          {children}
        </main>
      )}
      <Footer />

      {/* Global Speed Dial Floating Action Menu */}
      <FloatingActionMenu />

      {/* Analytics consent (Google Analytics loads only after acceptance) */}
      <ConsentBanner />
    </div>
  );
}
