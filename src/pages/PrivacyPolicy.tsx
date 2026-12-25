import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  EyeOff, 
  Lock, 
  ServerOff, 
  HardDrive, 
  CheckCircle2, 
  HelpCircle, 
  ChevronDown, 
  Globe2, 
  FileText, 
  Scale, 
  UserCheck,
  Search,
  BarChart3
} from 'lucide-react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { TOOL_COUNT_LABEL } from '../data/siteStats';
import {
  CONSENT_CHANGED_EVENT,
  getAnalyticsConsent,
  openConsentPreferences,
  setAnalyticsConsent,
  type ConsentChoice,
} from '../utils/analyticsConsent';

interface PolicySection {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  badge?: string;
  content: React.ReactNode;
}

const PRIVACY_DESCRIPTION = 'How Toolique handles your data: tool inputs are processed in your browser, Google Analytics runs only with your consent, and how to exercise your rights under the DPDP Act 2023.';

const PRIVACY_FAQS = [
  {
    q: 'Does Toolique send my files, passwords, or calculation inputs to a Toolique server?',
    a: 'No. Toolique has no backend that receives tool inputs. Calculations, formatting, hashing, conversions and file processing run in your browser. A few tools that only work with the network (for example the IP lookup, internet speed test, currency rates, API tester and website crawler/SEO audit) send requests directly from your browser to the third-party service or the URL you enter; each of those tools says so in its interface.'
  },
  {
    q: 'Does Toolique use cookies or analytics?',
    a: 'Only if you agree. We use Google Analytics 4 to count visits and see which tools are used, but it is not loaded and sets no cookies until you press "Accept analytics" in the cookie banner. You can change your choice at any time with "Cookie preferences" in the footer or the buttons in the Analytics section of this page. We do not run advertising cookies and do not sell data.'
  },
  {
    q: 'How does the DPDP Act 2023 apply to Toolique?',
    a: 'For the limited analytics data described in this policy, Toolique acts as a Data Fiduciary under India\'s Digital Personal Data Protection Act 2023 and Google acts as our processor. We process it only with your consent, which you can withdraw as easily as you gave it. Your tool inputs are not collected by us at all. You can contact us about access, correction, erasure or a grievance through the Contact page.'
  },
  {
    q: 'What is stored in my browser\'s localStorage or IndexedDB?',
    a: 'Preferences and conveniences only: theme, language choice, favorites, recently used tools, scratchpad notes, academy progress, your analytics choice, and some tools\' own saved inputs. This data stays on your device and is not sent to us. You can clear it from the Dashboard or your browser\'s site-data settings.'
  },
  {
    q: 'Can I check what the site sends over the network?',
    a: 'Yes. Open your browser Developer Tools (F12) and watch the Network tab while using a tool. Offline-capable tools make no requests with your inputs. You will see requests for the site\'s own files, Google Fonts, Google Analytics (only after you accept), and, for network-based tools, the third-party service the tool uses.'
  }
];

export default function PrivacyPolicy() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [consent, setConsent] = useState<ConsentChoice | null>(() => getAnalyticsConsent());

  useEffect(() => {
    const sync = () => setConsent(getAnalyticsConsent());
    window.addEventListener(CONSENT_CHANGED_EVENT, sync);
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, sync);
  }, []);

  const toggleFaq = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  const privacySchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': 'https://www.toolique.in/privacy-policy#webpage',
        'url': 'https://www.toolique.in/privacy-policy',
        'name': 'Privacy Policy | Toolique',
        'description': PRIVACY_DESCRIPTION,
        'breadcrumb': {
          '@type': 'BreadcrumbList',
          'itemListElement': [
            {
              '@type': 'ListItem',
              'position': 1,
              'name': 'Home',
              'item': 'https://www.toolique.in/'
            },
            {
              '@type': 'ListItem',
              'position': 2,
              'name': 'Privacy Policy',
              'item': 'https://www.toolique.in/privacy-policy'
            }
          ]
        }
      },
      {
        '@type': 'FAQPage',
        '@id': 'https://www.toolique.in/privacy-policy#faq',
        'mainEntity': PRIVACY_FAQS.map(faq => ({
          '@type': 'Question',
          'name': faq.q,
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': faq.a
          }
        }))
      }
    ]
  };

  const policySections: PolicySection[] = [
    {
      id: 'architecture',
      icon: EyeOff,
      title: '1. Your Tool Inputs Stay in Your Browser',
      badge: 'Core Principle',
      content: (
        <div className="space-y-3">
          <p>
            Toolique has no backend that receives what you type or upload into a tool. Calculations, formatting, conversions, image and PDF processing run in your browser using JavaScript, Web Workers and WebAssembly.
          </p>
          <p>
            Some tools only make sense with the network. They send requests <strong>directly from your browser</strong> to a third party, never through a Toolique server:
          </p>
          <ul className="space-y-1.5 list-disc pl-5">
            <li>IP lookup and network info (public IP APIs such as ipify / freeipapi), internet speed test (Cloudflare speed test endpoints), currency converter (public exchange-rate API).</li>
            <li>API tester, website crawler and SEO audit: requests go to the URL you enter; some cross-origin fetches may be relayed through a public CORS proxy, which then sees that URL.</li>
            <li>Map views load tiles from OpenStreetMap; some tools load open-source libraries from cdn.jsdelivr.net or unpkg.com.</li>
          </ul>
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs sm:text-sm text-emerald-900 dark:text-emerald-300 font-semibold leading-relaxed flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <strong>Check it yourself:</strong> open Developer Tools (F12) and the Network tab while using a tool to see exactly which requests are made.
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'analytics',
      icon: BarChart3,
      title: '2. Analytics Cookies (Google Analytics 4), Only With Your Consent',
      badge: 'Optional',
      content: (
        <div className="space-y-3">
          <p>
            <strong>What:</strong> If you accept, we load Google Analytics 4 (measurement ID G-2EPVEKJ07X), provided by Google LLC / Google Ireland Ltd. It records pages viewed, tools opened, referrer, approximate location derived from your IP address, and device/browser information. It never receives your tool inputs or files. Advertising features, Google signals and ad personalisation are switched off.
          </p>
          <p>
            <strong>Why:</strong> to count visitors and understand which tools are useful so we can improve them.
          </p>
          <p>
            <strong>Cookies:</strong> <code className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-xs">_ga</code> and <code className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-xs">_ga_2EPVEKJ07X</code> (first-party, set on toolique.in, used to distinguish visitors and sessions; Google documents a lifetime of up to 2 years). Analytics data is retained in Google Analytics for the property&apos;s configured retention period (Google allows 2 to 14 months for event-level data) and may be processed by Google outside India.
          </p>
          <p>
            <strong>Your choice:</strong> nothing from Google Analytics loads and no analytics cookie is set until you press &ldquo;Accept analytics&rdquo;. If you decline or later withdraw consent, analytics is disabled and its cookies are deleted from your browser. You can also use Google&apos;s{' '}
            <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">
              Analytics opt-out add-on
            </a>.
          </p>
          <div className="p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs font-bold text-zinc-700 dark:text-zinc-200" aria-live="polite">
              Your current choice:{' '}
              {consent === 'granted' ? 'analytics allowed' : consent === 'denied' ? 'analytics declined' : 'not chosen yet (analytics off)'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAnalyticsConsent('denied')}
                className="px-3 py-1.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-100 cursor-pointer"
              >
                {consent === 'granted' ? 'Withdraw consent' : 'Decline analytics'}
              </button>
              <button
                type="button"
                onClick={() => setAnalyticsConsent('granted')}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white cursor-pointer"
              >
                Allow analytics
              </button>
              <button
                type="button"
                onClick={openConsentPreferences}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Open cookie banner
              </button>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'dpdp-gdpr',
      icon: ShieldCheck,
      title: '3. DPDP Act 2023 and Your Rights',
      badge: 'Legal',
      content: (
        <div className="space-y-3">
          <p>
            Under India&apos;s <strong>Digital Personal Data Protection Act, 2023</strong>, Toolique is the Data Fiduciary for the analytics data described above, and Google acts as our Data Processor. Our basis for processing is your consent, given through the cookie banner; you can withdraw it at any time, as easily as you gave it, and withdrawal does not affect any other part of the site.
          </p>
          <ul className="space-y-2 list-disc pl-5">
            <li>You may ask for a summary of personal data processed about you, and for its correction or erasure. Because analytics identifiers are pseudonymous and live in your browser, deleting the cookies (or withdrawing consent) removes the link between you and that data.</li>
            <li>You may raise a grievance with us through the <Link to="/contact" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">Contact page</Link>; if it is not resolved, you may approach the Data Protection Board of India once it is operational for such complaints.</li>
            <li>Visitors from the EU/UK have equivalent rights under the GDPR (access, rectification, erasure, objection, and withdrawal of consent).</li>
          </ul>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            This section describes how we intend to meet these laws; it is not legal advice.
          </p>
        </div>
      )
    },
    {
      id: 'local-storage',
      icon: HardDrive,
      title: '4. Browser Storage on Your Device',
      badge: 'On-Device',
      content: (
        <div className="space-y-3">
          <p>
            Toolique uses <code className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-xs">localStorage</code>, <code className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-xs">IndexedDB</code> and a service-worker cache for features you use. This is strictly necessary or functional storage and is never sent to us:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-white/70 dark:bg-zinc-900/60 border border-zinc-200/70 dark:border-zinc-800/70 space-y-1">
              <div className="text-xs font-bold text-zinc-900 dark:text-white">Preferences</div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Theme, festive theme, language choice and your analytics consent choice.
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/70 dark:bg-zinc-900/60 border border-zinc-200/70 dark:border-zinc-800/70 space-y-1">
              <div className="text-xs font-bold text-zinc-900 dark:text-white">Your Workspace</div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Favorites, recently used tools, scratchpad notes, academy progress and some tools&apos; saved inputs.
              </div>
            </div>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Clear it any time from the <Link to="/dashboard" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">Dashboard</Link> or your browser&apos;s &ldquo;Clear site data&rdquo; setting.
          </p>
        </div>
      )
    },
    {
      id: 'third-parties',
      icon: Globe2,
      title: '5. Hosting, Fonts and Translation',
      badge: 'Third Parties',
      content: (
        <div className="space-y-3">
          <p>
            <strong>Hosting:</strong> the site is served by Vercel&apos;s CDN, which processes standard connection data (IP address, user agent, requested URL, status code) to deliver pages and protect against abuse. These logs never contain your tool inputs.
          </p>
          <p>
            <strong>Fonts:</strong> typefaces are loaded from Google Fonts, so your browser connects to Google&apos;s font servers (which see your IP address and user agent).
          </p>
          <p>
            <strong>Translation:</strong> if you choose a language other than English, the page text is sent to Google Translate to be translated and Google sets a <code className="font-mono bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-xs">googtrans</code> cookie to remember the language. Interactive tool areas are excluded from translation, so your inputs and results are not sent. Switching back to English stops this.
          </p>
        </div>
      )
    },
    {
      id: 'cookies-ads',
      icon: Lock,
      title: '6. No Advertising or Data Sales',
      content: (
        <p>
          Toolique does not show third-party ads, does not use advertising or cross-site tracking cookies, and does not sell or rent personal data.
        </p>
      )
    },
    {
      id: 'air-gap',
      icon: ServerOff,
      title: '7. Offline Use',
      content: (
        <p>
          Toolique is a Progressive Web App. After the site&apos;s files are cached by your browser&apos;s service worker, many calculators and formatters keep working without a connection. Network-based tools (listed in section 1) still need the internet.
        </p>
      )
    },
    {
      id: 'children-privacy',
      icon: UserCheck,
      title: '8. Children',
      content: (
        <p>
          Toolique does not knowingly process personal data of children. Analytics stays off unless consent is given; under the DPDP Act, consent for a child must come from a parent or lawful guardian, so children should not accept the analytics banner themselves.
        </p>
      )
    },
    {
      id: 'updates',
      icon: FileText,
      title: '9. Policy Updates & Contact',
      content: (
        <div className="space-y-3">
          <p>
            We will update this page when our practices change and revise the effective date above. Material changes to analytics will ask for your consent again.
          </p>
          <p>
            Questions, requests or grievances:{' '}
            <Link to="/contact" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">
              Contact Page
            </Link>
            .
          </p>
        </div>
      )
    }
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-16 text-left py-8 px-4 sm:px-6 animate-fadeIn">
      <SEO
        title="Privacy Policy | Toolique"
        description={PRIVACY_DESCRIPTION}
        keywords={[
          'toolique privacy policy',
          'client side tools privacy',
          'google analytics consent',
          'dpdp act 2023 privacy notice',
          'cookie policy'
        ]}
        schemaMarkup={privacySchema}
      />

      {/* --- 1. HERO SECTION WITH AMBIENT PASTEL GLOW --- */}
      <div className="relative text-center max-w-4xl mx-auto space-y-6 pt-4">
        {/* Ambient Glows */}
        <div 
          className="absolute -left-20 top-1/2 -translate-y-1/2 w-72 h-72 rounded-full pointer-events-none opacity-0 dark:opacity-100 blur-3xl transition-opacity duration-500 -z-10"
          style={{ background: 'radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, transparent 70%)' }}
          aria-hidden="true"
        />
        <div 
          className="absolute -right-20 top-1/2 -translate-y-1/2 w-72 h-72 rounded-full pointer-events-none opacity-0 dark:opacity-100 blur-3xl transition-opacity duration-500 -z-10"
          style={{ background: 'radial-gradient(circle, rgba(244, 114, 182, 0.25) 0%, transparent 70%)' }}
          aria-hidden="true"
        />

        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-white/80 dark:bg-zinc-900/80 text-indigo-700 dark:text-indigo-400 border border-pastel-indigo/60 dark:border-indigo-800/60 shadow-xs backdrop-blur-sm"
        >
          <ShieldCheck className="w-4 h-4 text-emerald-500 animate-pulse" />
          <span>Browser-Side Processing • Consent-Based Analytics • DPDP Act 2023</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-3xl sm:text-5xl md:text-6xl font-black text-zinc-900 dark:text-white tracking-tight leading-[1.12]"
        >
          Privacy Policy &{' '}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 dark:from-emerald-400 dark:via-teal-400 dark:to-indigo-400">
            Cookie Notice
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-base sm:text-lg text-zinc-650 dark:text-zinc-300 leading-relaxed max-w-3xl mx-auto font-medium"
        >
          Toolique has no backend for your tool inputs: queries, code, financial numbers and files are processed <strong>inside your browser</strong>. Google Analytics runs only if you accept it. This page explains every exception.
        </motion.p>

        <div className="flex items-center justify-center gap-3 pt-2 text-xs font-bold text-zinc-400 uppercase tracking-wider">
          <span>Effective Date: 25 December 2026</span>
          <span>•</span>
          <span>Version 2.5</span>
        </div>
      </div>

      {/* --- 2. THE 4 PILLARS OF OUR PRIVACY PROMISE --- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="saas-card p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-2 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md shadow-2xs">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 w-fit">
            <ServerOff className="w-5 h-5" />
          </div>
          <div className="text-sm font-black text-zinc-900 dark:text-white">No Toolique Backend</div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed font-medium">
            Calculations and conversions run in your browser; inputs are not uploaded to us.
          </div>
        </div>

        <div className="saas-card p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-2 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md shadow-2xs">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 w-fit">
            <Scale className="w-5 h-5" />
          </div>
          <div className="text-sm font-black text-zinc-900 dark:text-white">DPDP 2023 Rights</div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed font-medium">
            Consent you can withdraw anytime, plus access, correction, erasure and grievance routes.
          </div>
        </div>

        <div className="saas-card p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-2 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md shadow-2xs">
          <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 w-fit">
            <Lock className="w-5 h-5" />
          </div>
          <div className="text-sm font-black text-zinc-900 dark:text-white">Opt-In Analytics Only</div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed font-medium">
            Google Analytics cookies only after you accept. No advertising cookies.
          </div>
        </div>

        <div className="saas-card p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-2 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md shadow-2xs">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 w-fit">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="text-sm font-black text-zinc-900 dark:text-white">Works Offline</div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed font-medium">
            Many tools keep working without a connection once the site is cached.
          </div>
        </div>
      </div>

      {/* --- 3. DETAILED POLICY SECTIONS --- */}
      <div className="space-y-6">
        {policySections.map((sec) => {
          const Icon = sec.icon;
          return (
            <div
              key={sec.id}
              id={sec.id}
              className="saas-card p-6 sm:p-8 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-zinc-900 dark:text-white">
                    {sec.title}
                  </h2>
                </div>
                {sec.badge && (
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-[10px] font-black uppercase tracking-wider border border-indigo-500/20">
                    {sec.badge}
                  </span>
                )}
              </div>

              <div className="text-xs sm:text-sm text-zinc-650 dark:text-zinc-300 leading-relaxed font-medium">
                {sec.content}
              </div>
            </div>
          );
        })}
      </div>

      {/* --- 4. PRIVACY FAQS ACCORDION --- */}
      <div className="saas-card p-6 sm:p-8 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20 mb-1.5">
            <HelpCircle className="w-3 h-3 text-indigo-500" />
            <span>Common Privacy Questions</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white">
            Frequently Asked Privacy Questions
          </h2>
        </div>

        <div className="divide-y divide-zinc-200/60 dark:divide-zinc-800/60">
          {PRIVACY_FAQS.map((faq, idx) => (
            <div key={idx} className="py-4">
              <button
                onClick={() => toggleFaq(idx)}
                className="w-full flex justify-between items-center text-left text-sm font-black text-zinc-900 dark:text-white cursor-pointer group"
              >
                <span className="group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  {faq.q}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-zinc-400 transition-transform duration-200 shrink-0 ml-2 ${
                    openFaq === idx ? 'rotate-180 text-indigo-600' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {openFaq === idx && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <p className="text-xs text-zinc-650 dark:text-zinc-400 leading-relaxed font-medium pt-3 pr-4">
                      {faq.a}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* --- 5. CALL TO ACTION & TRANSPARENCY HUBS --- */}
      <div className="saas-card p-8 sm:p-10 rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-emerald-500/5 via-indigo-500/5 to-purple-500/5 space-y-6 text-center shadow-md">
        <div className="max-w-2xl mx-auto space-y-2">
          <h3 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
            Experience 100% Private, Client-Side Tools
          </h3>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            No sign-up, and no upload of your tool inputs, across all {TOOL_COUNT_LABEL} calculators and utilities.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/tools"
            className="saas-button-primary py-3 px-6 text-xs font-extrabold inline-flex items-center gap-2 shadow-md cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Explore All {TOOL_COUNT_LABEL} Tools</span>
          </Link>

          <Link
            to="/why-toolique"
            className="saas-button-secondary py-3 px-6 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Why Choose Toolique</span>
          </Link>

          <Link
            to="/about"
            className="saas-button-secondary py-3 px-6 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Globe2 className="w-4 h-4" />
            <span>About Our Platform</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

