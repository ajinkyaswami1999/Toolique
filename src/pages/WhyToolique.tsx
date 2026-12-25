import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Zap, 
  Layers, 
  Lock, 
  Sparkles, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  EyeOff, 
  ShieldCheck, 
  Cpu, 
  Building, 
  Calculator, 
  Code2, 
  HelpCircle, 
  ChevronDown, 
  Activity, 
  WifiOff, 
  Search, 
  BookOpen, 
  Award, 
  ServerOff, 
  Scale, 
  Printer, 
  Terminal, 
  Database, 
  KeyRound, 
  FileSpreadsheet
} from 'lucide-react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { TOOL_COUNT_LABEL } from '../data/siteStats';
import { categories } from '../data/categories';

// --- DATA DEFINITIONS ---

interface ComparisonItem {
  feature: string;
  toolique: string;
  competitors: string;
  category: 'Privacy' | 'Performance' | 'Workflows' | 'Domain' | 'Pricing' | 'UI/UX';
}

const COMPARISONS: ComparisonItem[] = [
  {
    feature: 'Where Your Data Is Processed',
    toolique: 'Most tools process inputs in your browser; nothing is uploaded for calculation',
    competitors: 'Inputs are typically uploaded to a remote server for processing',
    category: 'Privacy'
  },
  {
    feature: 'Tracking & Analytics',
    toolique: 'Google Analytics only after you consent; no ad networks',
    competitors: 'Often ad networks, tracking cookies and third-party analytics',
    category: 'Privacy'
  },
  {
    feature: 'Responsiveness',
    toolique: 'Results computed locally, without waiting on a server round-trip',
    competitors: 'Each action waits for a network round-trip to the server',
    category: 'Performance'
  },
  {
    feature: 'Pricing Model & Usage Caps',
    toolique: 'Free, with no sign-up, accounts, credit cards, or daily limits',
    competitors: 'Often freemium caps, rate limits, forced registration or paywalls',
    category: 'Pricing'
  },
  {
    feature: 'Multi-Tool Workflows',
    toolique: 'Guided multi-step workflows linking related tools (e.g. API Tester -> JSON Formatter -> Diff)',
    competitors: 'Usually isolated single-purpose pages',
    category: 'Workflows'
  },
  {
    feature: 'Offline Use',
    toolique: 'PWA service worker can keep previously opened pages working offline; network tools still need a connection',
    competitors: 'Usually require a connection for every action',
    category: 'Workflows'
  },
  {
    feature: 'Document & Code Exporting',
    toolique: 'Exports such as CSV, PDF, Markdown, Gherkin, DDL & HTML where a tool supports them, without watermarks',
    competitors: 'Sometimes watermarked or locked behind subscriptions',
    category: 'UI/UX'
  },
  {
    feature: 'Indian Rules & Context',
    toolique: 'Tools built around Indian references (NBC 2016, state bye-law data, Income Tax regimes, GST) compiled from public sources; indicative, verify with the official source',
    competitors: 'Often generic, non-India-specific calculators',
    category: 'Domain'
  },
  {
    feature: 'Interface & Distractions',
    toolique: 'Clean interface with dark mode, no banner ads or pop-up ads',
    competitors: 'Often banner ads, modal overlays and redirects',
    category: 'UI/UX'
  }
];

interface DomainPersona {
  id: string;
  title: string;
  roleBadge: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  description: string;
  highlightBenefit: string;
  tools: { name: string; path: string; tag: string }[];
}

const DOMAIN_PERSONAS: DomainPersona[] = [
  {
    id: 'dev',
    title: 'Software Developers & DevOps',
    roleBadge: 'Engineers & Architects',
    icon: Code2,
    color: 'text-indigo-600 dark:text-indigo-400 bg-pastel-indigo/25 border-pastel-indigo/50 dark:bg-indigo-950/40 dark:border-indigo-800/60',
    description: 'Debug API payloads, format multi-megabyte JSON files, decode JWT tokens, validate regex patterns, and parse SQL DDL schemas locally without exposing proprietary source code or private keys.',
    highlightBenefit: 'Tokens and payloads pasted into the formatters and decoders are processed locally, not uploaded (the API tester only sends requests to the endpoint you choose).',
    tools: [
      { name: 'JSON Formatter & Validator', path: '/developer/json-formatter', tag: 'Fast V8 Parser' },
      { name: 'JWT Token Decoder & Verifier', path: '/developer/jwt-decoder', tag: 'No Token Leak' },
      { name: 'REST API Tester & Debugger', path: '/developer/api-tester', tag: 'Sends Your Requests' },
      { name: 'Regex Tester & Explainer', path: '/developer/regex-tester', tag: 'Realtime Match' }
    ]
  },
  {
    id: 'qa',
    title: 'QA Engineers & Test Leads',
    roleBadge: 'Quality & Automation',
    icon: ShieldCheck,
    color: 'text-emerald-600 dark:text-emerald-400 bg-pastel-emerald/25 border-pastel-emerald/50 dark:bg-emerald-950/40 dark:border-emerald-800/60',
    description: 'Synthesize comprehensive test matrices, generate mock KYC datasets, compute 2/3-value Boundary Value Analysis matrices (ISTQB techniques), and batch export test suites directly to Jira, Gherkin, or Playwright.',
    highlightBenefit: 'Boundary values and mock data are generated locally in your browser.',
    tools: [
      { name: 'Boundary Value Analysis Studio', path: '/qa/boundary-value-analysis', tag: 'ISTQB Techniques' },
      { name: 'Test Case Generator & QA Studio', path: '/qa/test-case-generator', tag: 'Playwright & Jira' },
      { name: 'Bug Report Suite Generator', path: '/qa/bug-report-generator', tag: 'Markdown & HTML' },
      { name: 'Test Data Generator', path: '/qa/test-data-generator', tag: 'Mock KYC Data' }
    ]
  },
  {
    id: 'arch',
    title: 'Architects & Civil Engineers',
    roleBadge: 'Planning & Statutory',
    icon: Building,
    color: 'text-amber-600 dark:text-amber-400 bg-pastel-peach/25 border-pastel-peach/50 dark:bg-amber-950/40 dark:border-amber-800/60',
    description: 'Check indicative building feasibility using bye-law data compiled from Indian municipal and state sources. Calculate FAR/FSI allowances, setback buffers, ground coverage, and estimate BOQ construction costs.',
    highlightBenefit: 'Indicative calculations compiled from published bye-laws; always verify with your local authority.',
    tools: [
      { name: 'Building Feasibility Checker', path: '/architecture/building-feasibility-checker', tag: 'Bye-Law Data' },
      { name: 'FAR / FSI Calculator India', path: '/architecture/far-fsi-calculator', tag: 'State Slabs' },
      { name: 'Advanced BOQ Estimator India', path: '/civil/advanced-boq-calculator-india', tag: 'Itemized Schedule' },
      { name: 'Plot Area & Slope Calculator', path: '/architecture/plot-area-calculator', tag: 'Dual Units' }
    ]
  },
  {
    id: 'fin',
    title: 'Finance, Tax & CA Advisors',
    roleBadge: 'Personal & Business Finance',
    icon: Calculator,
    color: 'text-purple-600 dark:text-purple-400 bg-pastel-purple/25 border-pastel-purple/50 dark:bg-purple-950/40 dark:border-purple-800/60',
    description: 'Compare Old vs. New Tax Regimes under the latest Indian Union Budget. Compute HRA exemptions, NPS pension growth, mutual fund SIP returns, loan EMI amortizations, and generate GST invoices.',
    highlightBenefit: 'Salary and financial figures are calculated in your browser and are not uploaded.',
    tools: [
      { name: 'In-Hand Salary Calculator', path: '/calculators/in-hand-salary-calculator', tag: 'Union Budget 2025' },
      { name: 'GST Invoice Generator', path: '/calculators/gst-invoice-generator', tag: 'Print Ready PDF' },
      { name: 'SIP Wealth Calculator', path: '/calculators/sip-calculator', tag: 'Compound Growth' },
      { name: 'Loan EMI Amortization Schedule', path: '/calculators/emi-calculator', tag: 'Prepayment Table' }
    ]
  },
  {
    id: 'maker',
    title: '3D Makers & Hardware Designers',
    roleBadge: 'Rapid Prototyping',
    icon: Printer,
    color: 'text-cyan-600 dark:text-cyan-400 bg-pastel-cyan/25 border-pastel-cyan/50 dark:bg-cyan-950/40 dark:border-cyan-800/60',
    description: 'Calculate multi-color Bambu Lab AMS filament consumption, optimize resin vat volumes, forecast print farm electricity costs, and plan HueForge filament layer swaps with precision.',
    highlightBenefit: 'Accurate layer time and spool cost estimates without installing heavy slicer plugins.',
    tools: [
      { name: '3D Printing Cost Calculator', path: '/3d-printing-tools/3d-printing-cost-calculator', tag: 'AMS Multi-Color' },
      { name: 'Resin Volume Calculator', path: '/3d-printing-tools/resin-volume-calculator', tag: 'Vat Sizing' },
      { name: 'HueForge Color Swap Planner', path: '/3d-printing-tools/hueforge-color-swap-planner', tag: 'Color Transitions' },
      { name: 'Filament Art Maker', path: '/3d-printing-tools/filament-art-maker', tag: 'Vector Slicing' }
    ]
  },
  {
    id: 'math',
    title: 'Math, Science & Academics',
    roleBadge: 'Symbolic & Statistical',
    icon: Scale,
    color: 'text-rose-600 dark:text-rose-400 bg-pastel-rose/25 border-pastel-rose/50 dark:bg-rose-950/40 dark:border-rose-800/60',
    description: 'Solve symbolic derivatives with step-by-step calculus proofs, compute matrix inversions, calculate descriptive statistical distributions, and evaluate trigonometric functions instantly.',
    highlightBenefit: 'Step-by-step mathematical breakdowns without subscription paywalls.',
    tools: [
      { name: 'Symbolic Derivative Calculator', path: '/calculators/derivative-calculator', tag: 'Step-by-Step Proofs' },
      { name: 'Matrix Arithmetic Solver', path: '/calculators/matrix-calculator', tag: 'Eigenvalues & Inv' },
      { name: 'Statistics & Probability Suite', path: '/calculators/statistics-calculator', tag: 'Variance & Normal' },
      { name: 'Unit Converter Studio', path: '/calculators/unit-converter', tag: 'Many Unit Types' }
    ]
  }
];

interface BenchmarkPreset {
  id: string;
  name: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  payload: string;
}

const BENCHMARK_PRESETS: BenchmarkPreset[] = [
  {
    id: 'kyc',
    name: 'Confidential Banking KYC Record',
    badge: 'Finance / PII',
    icon: Database,
    payload: `{\n  "accountId": "ACC_994821038",\n  "accountHolder": "Rahul Sharma",\n  "panNumber": "ABCDE1234F",\n  "aadhaarMasked": "XXXX-XXXX-8921",\n  "monthlyCTC": 185000.00,\n  "annualTaxableIncome": 2220000.00,\n  "pfDeduction": 21600.00,\n  "kycStatus": "VERIFIED_CONFIDENTIAL"\n}`
  },
  {
    id: 'jwt',
    name: 'Production JWT Auth Token',
    badge: 'DevOps / Auth',
    icon: KeyRound,
    payload: `{\n  "alg": "HS256",\n  "typ": "JWT",\n  "sub": "user_admin_091",\n  "roles": ["SUPER_ADMIN", "BILLING_MANAGER", "DB_WRITE"],\n  "tenantId": "org_enterprise_9918",\n  "sessionSecret": "sec_prod_live_99fba29801ec",\n  "exp": 1789094400\n}`
  },
  {
    id: 'plot',
    name: 'Urban Plot & Setback Coordinates',
    badge: 'Civil / Architecture',
    icon: Building,
    payload: `{\n  "plotId": "PL-GGM-SEC54",\n  "authority": "GMDA / Haryana UBBL 2016",\n  "plotAreaSqMtr": 1250.00,\n  "roadWidthMtr": 18.00,\n  "permissibleFSI": 2.25,\n  "groundCoveragePercent": 40.0,\n  "frontSetbackMtr": 6.00,\n  "maxPermissibleHeightMtr": 24.00\n}`
  },
  {
    id: 'qa',
    name: 'QA Automation Test Matrix',
    badge: 'QA / Automation',
    icon: FileSpreadsheet,
    payload: `{\n  "suiteName": "Checkout_Payment_Gateways",\n  "testCases": 48,\n  "boundaryVariables": ["cartValue", "discountCode", "deliveryPincode"],\n  "partitions": ["VALID_INR", "ZERO_VAL", "NEGATIVE_BOUND", "OVERFLOW_INT"],\n  "framework": "Playwright_TypeScript_POM"\n}`
  }
];

const COMPLIANCE_STANDARDS = [
  {
    name: 'DPDP Act 2023 (Data Minimisation)',
    jurisdiction: 'India Digital Personal Data Protection',
    icon: ShieldCheck,
    desc: 'Most tools never send your inputs to a server, which keeps the personal data we handle to a minimum. This is a design choice, not a certification.',
    color: 'text-emerald-700 dark:text-emerald-400 bg-pastel-emerald/25 border-pastel-emerald/50 dark:bg-emerald-950/40 dark:border-emerald-800/60'
  },
  {
    name: 'GDPR Article 25 (Privacy by Design)',
    jurisdiction: 'European Union Principle',
    icon: Lock,
    desc: 'Browser-side processing follows the data-minimisation principle. We have not been independently audited, so this is not a compliance claim.',
    color: 'text-indigo-700 dark:text-indigo-400 bg-pastel-indigo/25 border-pastel-indigo/50 dark:bg-indigo-950/40 dark:border-indigo-800/60'
  },
  {
    name: 'NBC 2016 & State Bye-Law References',
    jurisdiction: 'Compiled from public sources',
    icon: Building,
    desc: 'Building calculators use rules compiled from the National Building Code 2016 and published state and municipal bye-laws. Indicative only; verify with the official source.',
    color: 'text-amber-700 dark:text-amber-400 bg-pastel-peach/25 border-pastel-peach/50 dark:bg-amber-950/40 dark:border-amber-800/60'
  },
  {
    name: 'ISTQB Test Design Techniques',
    jurisdiction: 'Based on the ISTQB syllabus',
    icon: Award,
    desc: 'Equivalence Partitioning and 2-value & 3-value Boundary Value Analysis follow the techniques described in the ISTQB Foundation syllabus.',
    color: 'text-purple-700 dark:text-purple-400 bg-pastel-purple/25 border-pastel-purple/50 dark:bg-purple-950/40 dark:border-purple-800/60'
  },
  {
    name: 'Union Budget 2025-26 Tax Slabs',
    jurisdiction: 'Compiled from Ministry of Finance announcements',
    icon: Calculator,
    desc: 'New Tax Regime slabs (Section 115BAC), standard deduction and 87A rebate as announced. Estimates only; consult a CA or the Income Tax Department for filing.',
    color: 'text-rose-700 dark:text-rose-400 bg-pastel-rose/25 border-pastel-rose/50 dark:bg-rose-950/40 dark:border-rose-800/60'
  },
  {
    name: 'Offline-Capable PWA',
    jurisdiction: 'Service Worker caching',
    icon: ServerOff,
    desc: 'Pages you have already opened can keep working without a connection. Some libraries load from a CDN on first use, and network tools always need a connection.',
    color: 'text-cyan-700 dark:text-cyan-400 bg-pastel-cyan/25 border-pastel-cyan/50 dark:bg-cyan-950/40 dark:border-cyan-800/60'
  }
];

const FAQS = [
  {
    q: 'How can I check that my data is not sent to your servers?',
    a: 'Open your browser Developer Tools (F12) -> Network tab while using a tool. For calculators, formatters and converters you will see the page assets load, but no request carrying your input. You will also see Google Analytics requests if you accepted analytics, CDN downloads for some heavy libraries on first use, and, for tools whose purpose is networking (API tester, speed test, URL checks), the requests you asked them to make. The check on this page measures the requests made while it processes a sample payload.'
  },
  {
    q: 'Why is Toolique free with no account, credit card, or subscription required?',
    a: `Because most processing happens in your browser, hosting costs are low: the site is mostly static JavaScript/WebAssembly served from a CDN, with no per-query server compute. That lets us offer all ${TOOL_COUNT_LABEL} tools free without paywalls or quotas.`
  },
  {
    q: 'Can Toolique be used offline or behind strict corporate networks?',
    a: 'Partly. Toolique is a Progressive Web App, so pages you have already opened can keep working offline. Some tools load libraries from a CDN on first use, and network-based tools need a connection. Check with your security team before using it on sensitive networks; we make no formal DLP or audit claims.'
  },
  {
    q: 'How does Toolique relate to India\'s DPDP Act 2023 and the EU GDPR?',
    a: 'For tools that run in your browser, your inputs are not sent to Toolique, so we do not collect or store that data. Analytics (Google Analytics) only run if you consent; see our Privacy Policy for details. We have not been independently audited, so this describes how the site works and is not a compliance certification.'
  },
  {
    q: 'How are state-specific building bye-laws and income tax rules maintained?',
    a: 'Rules are compiled from public sources such as the National Building Code of India (NBC 2016), state and municipal bye-laws, master plans, and Union Budget announcements, and updated when we can. They may lag behind the latest notifications, so treat results as indicative and verify with the official source.'
  },
  {
    q: 'How does Toolique handle large files (PDFs, images, big JSON files)?',
    a: 'Files are processed on your own device rather than uploaded, so the practical limit is your browser\'s memory rather than an upload cap. Some tools use Web Workers or WebAssembly to keep the page responsive; very large files may still be slow on low-memory devices.'
  },
  {
    q: 'What is the difference between standalone single-purpose tools and Toolique\'s workflows?',
    a: 'Completing an end-to-end task often means bouncing between several sites. Toolique groups related tools into guided workflows (e.g. REST API Tester -> JSON Formatter -> JSON Diff -> JWT Decoder -> QA test cases) so you can move between steps in one place.'
  },
  {
    q: 'Are tool calculation formulas and methodologies disclosed?',
    a: 'Most calculators include a how-to-use guide, the formulas used, and notes on the assumptions behind them. If you find a discrepancy, please report it via the Contact page.'
  }
];

interface LocalCheckResult {
  durationMs: number;
  payloadBytes: number;
  sha256: string;
  validJson: boolean;
  requestCount: number;
  requestHosts: string[];
}

export default function WhyToolique() {
  const [activePersona, setActivePersona] = useState<string>('dev');
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Local processing check (real measurements, no simulated numbers)
  const [activePreset, setActivePreset] = useState<string>('kyc');
  const [samplePayload, setSamplePayload] = useState<string>(BENCHMARK_PRESETS[0].payload);
  const [checkResult, setCheckResult] = useState<LocalCheckResult | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState<boolean>(false);

  const handleSelectPreset = (preset: BenchmarkPreset) => {
    setActivePreset(preset.id);
    setSamplePayload(preset.payload);
    setCheckResult(null);
  };

  const handleRunLocalCheck = async () => {
    setIsChecking(true);
    setCheckError(null);
    try {
      const start = performance.now();
      let validJson = true;
      let normalized = samplePayload;
      try {
        normalized = JSON.stringify(JSON.parse(samplePayload));
      } catch {
        validJson = false;
      }
      const bytes = new TextEncoder().encode(normalized);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const end = performance.now();
      const sha256 = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');

      // Give any request triggered during processing time to show up in Resource Timing.
      await new Promise((resolve) => setTimeout(resolve, 300));
      const requests = performance
        .getEntriesByType('resource')
        .filter((entry) => entry.startTime >= start && entry.startTime <= end + 300);
      const requestHosts = Array.from(new Set(requests.map((entry) => {
        try {
          return new URL(entry.name).host;
        } catch {
          return entry.name;
        }
      })));

      setCheckResult({
        durationMs: end - start,
        payloadBytes: bytes.length,
        sha256,
        validJson,
        requestCount: requests.length,
        requestHosts
      });
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsChecking(false);
    }
  };

  const toggleFaq = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  const filteredComparisons = useMemo(() => {
    if (selectedCategory === 'All') return COMPARISONS;
    return COMPARISONS.filter(c => c.category === selectedCategory);
  }, [selectedCategory]);

  const categoriesList = ['All', 'Privacy', 'Performance', 'Workflows', 'Domain', 'Pricing', 'UI/UX'];

  // SEO Schema Markup
  const whySchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': 'https://www.toolique.in/why-toolique#webpage',
        'url': 'https://www.toolique.in/why-toolique',
        'name': 'Why Choose Toolique | Browser-First, Privacy-Focused Free Tools',
        'description': `Why developers, QA test leads, architects, and finance professionals use Toolique: ${TOOL_COUNT_LABEL} free tools, most of which run entirely in your browser, with no sign-up.`,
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
              'name': 'Why Toolique',
              'item': 'https://www.toolique.in/why-toolique'
            }
          ]
        }
      },
      {
        '@type': 'FAQPage',
        '@id': 'https://www.toolique.in/why-toolique#faq',
        'mainEntity': FAQS.map(faq => ({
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

  return (
    <div className="max-w-6xl mx-auto space-y-16 text-left py-8 px-4 sm:px-6 animate-fadeIn">
      <SEO
        title="Why Choose Toolique | Privacy-First Developer, QA & Creator Tools"
        description={`Why software developers, QA test leads, architects, and finance professionals use Toolique: ${TOOL_COUNT_LABEL} free tools, most of which run entirely in your browser, with no sign-up.`}
        keywords={[
          'why toolique',
          'client side developer tools',
          'privacy first online calculators',
          'browser based developer tools',
          'offline qa test generator',
          'free developer utilities no signup'
        ]}
        schemaMarkup={whySchema}
      />

      {/* --- 1. HERO SECTION WITH AMBIENT PASTEL GLOW --- */}
      <div className="relative text-center max-w-4xl mx-auto space-y-6 pt-4">
        {/* Soft Ambient Background Glows */}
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
          <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
          <span>Browser-First • Free • No Sign-Up</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-3xl sm:text-5xl md:text-6xl font-black text-zinc-900 dark:text-white tracking-tight leading-[1.12]"
        >
          Why Engineers & Builders Choose{' '}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-500 dark:from-indigo-400 dark:via-purple-400 dark:to-pink-400">
            Toolique
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-base sm:text-lg text-zinc-650 dark:text-zinc-300 leading-relaxed max-w-3xl mx-auto font-medium"
        >
          Many web tools upload your data for processing, show ads, or lock basic exports behind paywalls.
          Toolique takes a different approach: <strong>{TOOL_COUNT_LABEL} tools</strong>, most of which run entirely inside your browser.
        </motion.p>

        {/* Live Metrics Strip */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-4 max-w-4xl mx-auto"
        >
          <div className="saas-card p-4 text-center rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md shadow-2xs">
            <div className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400">{TOOL_COUNT_LABEL}</div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mt-0.5">
              Production Tools
            </div>
          </div>

          <div className="saas-card p-4 text-center rounded-2xl border border-pastel-emerald/50 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md shadow-2xs">
            <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">Local</div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mt-0.5">
              Processing (Most Tools)
            </div>
          </div>

          <div className="saas-card p-4 text-center rounded-2xl border border-pastel-indigo/50 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md shadow-2xs">
            <div className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400">{categories.length}</div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mt-0.5">
              Tool Categories
            </div>
          </div>

          <div className="saas-card p-4 text-center rounded-2xl border border-pastel-peach/50 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md shadow-2xs">
            <div className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400">Free</div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mt-0.5">
              No Sign-Up
            </div>
          </div>
        </motion.div>
      </div>

      {/* --- 2. LIVE INTERACTIVE PRIVACY & PERFORMANCE BENCHMARK SANDBOX --- */}
      <div className="saas-card p-6 sm:p-8 rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/[0.04] via-transparent to-purple-500/[0.04] space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-zinc-200/60 dark:border-zinc-800/60">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
              <Activity className="w-3 h-3 text-emerald-500 animate-pulse" />
              <span>Local Processing Check</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-zinc-900 dark:text-white">
              Check Local Processing Yourself
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Parses the payload below and computes its SHA-256 hash in your browser, then reports the real processing time and how many network requests this page started meanwhile (from the browser's Resource Timing API). For a full picture, watch the Network tab in DevTools.
            </p>
          </div>

          <button
            onClick={handleRunLocalCheck}
            disabled={isChecking}
            className="saas-button-primary py-2.5 px-5 text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm shrink-0"
          >
            <Zap className="w-4 h-4 text-white" />
            <span>{isChecking ? 'Processing…' : 'Run Local Check'}</span>
          </button>
        </div>

        {/* Preset Switcher */}
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Select Test Payload Scenario:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {BENCHMARK_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => handleSelectPreset(preset)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                  activePreset === preset.id
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/50 border-indigo-500/50 text-indigo-950 dark:text-white shadow-2xs'
                    : 'bg-white/60 dark:bg-zinc-900/50 border-zinc-200/70 dark:border-zinc-800/70 text-zinc-700 dark:text-zinc-300 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <preset.icon className={`w-3.5 h-3.5 ${activePreset === preset.id ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-400'}`} />
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-zinc-200/50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                    {preset.badge}
                  </span>
                </div>
                <div className="text-xs font-bold truncate">{preset.name}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-indigo-500" />
                <span>Editable Sample Payload</span>
              </label>
              <span className="text-[10px] text-zinc-400 font-mono">
                {new Blob([samplePayload]).size} Bytes
              </span>
            </div>
            <textarea
              rows={5}
              value={samplePayload}
              onChange={(e) => setSamplePayload(e.target.value)}
              className="saas-input font-mono text-xs resize-none bg-zinc-950 text-emerald-400 border-zinc-800 focus:border-indigo-500"
              placeholder="Paste any sample text or JSON here..."
            />
          </div>

          <div className="lg:col-span-6 space-y-2">
            <div className="text-[10px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-500" />
              <span>Measured Results</span>
            </div>

            {checkResult ? (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-white/70 dark:bg-zinc-950/50 border border-zinc-200/70 dark:border-zinc-800/80 space-y-1">
                  <div className="text-[9.5px] font-black uppercase text-zinc-500 dark:text-zinc-400">Requests Started While Processing</div>
                  <div className={`text-xs font-black flex items-center gap-1 ${checkResult.requestCount === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                    {checkResult.requestCount === 0 ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    <span>{checkResult.requestCount}{checkResult.requestHosts.length > 0 ? ` (${checkResult.requestHosts.join(', ')})` : ''}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/70 dark:bg-zinc-950/50 border border-zinc-200/70 dark:border-zinc-800/80 space-y-1">
                  <div className="text-[9.5px] font-black uppercase text-zinc-500 dark:text-zinc-400">Processing Time (This Device)</div>
                  <div className="text-xs font-black text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>{checkResult.durationMs.toFixed(2)} ms</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/70 dark:bg-zinc-950/50 border border-zinc-200/70 dark:border-zinc-800/80 space-y-1">
                  <div className="text-[9.5px] font-black uppercase text-zinc-500 dark:text-zinc-400">Payload</div>
                  <div className="text-xs font-black text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                    <EyeOff className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{checkResult.payloadBytes} bytes{checkResult.validJson ? ', valid JSON' : ', not JSON (hashed as text)'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/70 dark:bg-zinc-950/50 border border-zinc-200/70 dark:border-zinc-800/80 space-y-1">
                  <div className="text-[9.5px] font-black uppercase text-zinc-500 dark:text-zinc-400">SHA-256 (Computed Locally)</div>
                  <div className="text-[10px] font-mono font-bold text-zinc-700 dark:text-zinc-300 break-all">
                    {checkResult.sha256.slice(0, 32)}…
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-white/70 dark:bg-zinc-950/50 border border-zinc-200/70 dark:border-zinc-800/80 text-xs text-zinc-500 dark:text-zinc-400">
                Press <strong>Run Local Check</strong> to measure. Results come from your own browser; nothing here is pre-filled.
              </div>
            )}

            {checkError && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                Check failed: {checkError}
              </div>
            )}

            {checkResult && checkResult.requestCount > 0 && (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Requests listed above were started by the page during the check (for example analytics or a lazy-loaded asset); the sample payload itself is never included in a request.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* --- 3. ARCHITECTURE BLUEPRINT: TOOLIQUE VS CLOUD SERVICES --- */}
      <div className="saas-card p-6 sm:p-8 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-indigo-500">System Architecture</span>
          <h2 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
            Browser-Side Processing vs. Server-Side Tools
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            How the two approaches differ in where your data goes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* Toolique Flow */}
          <div className="p-5 sm:p-6 rounded-2xl bg-emerald-500/[0.04] border border-emerald-500/30 dark:border-emerald-500/20 space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Toolique Client-Side Architecture</span>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">No upload step</span>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-emerald-500/30 flex items-center justify-between">
                <span className="text-zinc-700 dark:text-zinc-300 font-bold">1. User Device & Browser</span>
                <span className="text-[10px] text-emerald-600 font-bold">Input Entered</span>
              </div>
              <div className="text-center text-zinc-400 text-xs">↓ (Processed on your device)</div>
              <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-emerald-500/30 flex items-center justify-between">
                <span className="text-zinc-700 dark:text-zinc-300 font-bold">2. Local V8 / WebAssembly Engine</span>
                <span className="text-[10px] text-emerald-600 font-bold">Computed in RAM</span>
              </div>
              <div className="text-center text-zinc-400 text-xs">↓ (No server round-trip)</div>
              <div className="p-3 rounded-xl bg-emerald-600 text-white font-bold flex items-center justify-between shadow-xs">
                <span>3. Instant Formatted Output & Export</span>
                <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded">Local</span>
              </div>
            </div>

            <ul className="space-y-1.5 text-xs text-zinc-650 dark:text-zinc-300 pt-2 font-medium">
              <li className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Tool inputs are not uploaded or stored on our servers</span>
              </li>
              <li className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Less personal data handled by any server (data minimisation)</span>
              </li>
              <li className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Previously opened pages can keep working offline (PWA)</span>
              </li>
            </ul>
          </div>

          {/* Cloud Competitor Flow */}
          <div className="p-5 sm:p-6 rounded-2xl bg-rose-500/[0.03] border border-rose-500/20 space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-500/10 text-rose-700 dark:text-rose-400">
                <XCircle className="w-3.5 h-3.5" />
                <span>Traditional Web Utility Services</span>
              </div>
              <span className="text-xs font-mono font-bold text-rose-500">Network round-trip</span>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-rose-500/20 flex items-center justify-between">
                <span className="text-zinc-700 dark:text-zinc-300 font-bold">1. User Browser Input</span>
                <span className="text-[10px] text-zinc-400 font-bold">Payload Sent</span>
              </div>
              <div className="text-center text-zinc-400 text-xs">↓ (HTTP Round-Trip over Public Internet)</div>
              <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-rose-500/20 flex items-center justify-between">
                <span className="text-zinc-700 dark:text-zinc-300 font-bold">2. Remote Backend Cloud Server</span>
                <span className="text-[10px] text-rose-500 font-bold">Processed remotely</span>
              </div>
              <div className="text-center text-zinc-400 text-xs">↓ (Response sent back over the network)</div>
              <div className="p-3 rounded-xl bg-zinc-800 text-zinc-300 font-bold flex items-center justify-between">
                <span>3. Server Response Received</span>
                <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded">Round-trip</span>
              </div>
            </div>

            <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400 pt-2 font-medium">
              <li className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Your input leaves your device to be processed</span>
              </li>
              <li className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Often accompanied by ad trackers and tracking cookies</span>
              </li>
              <li className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Sometimes daily usage caps, export watermarks or paywalls</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* --- 4. THE 6 CORE ARCHITECTURAL PILLARS --- */}
      <div className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-indigo-500">Core Foundations</span>
          <h2 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
            The 6 Pillars of the Toolique Architecture
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            Built for developers, auditors, architects, and analysts who care about privacy and speed.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Pillar 1 */}
          <div className="saas-card p-6 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-3.5 hover:border-emerald-500/30 transition-all">
            <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 w-fit">
              <EyeOff className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-zinc-900 dark:text-white">
              1. Local-First Privacy
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
              In most tools, SQL queries, API keys, PAN numbers, salaries and JWT tokens are processed in your browser and never uploaded. Analytics only run if you consent, and never include tool inputs.
            </p>
          </div>

          {/* Pillar 2 */}
          <div className="saas-card p-6 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-3.5 hover:border-indigo-500/30 transition-all">
            <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 w-fit">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-zinc-900 dark:text-white">
              2. Fast, Local Execution
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
              Without a server round-trip for each action, formatters, diff tools and solvers respond as fast as your device can compute them.
            </p>
          </div>

          {/* Pillar 3 */}
          <div className="saas-card p-6 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-3.5 hover:border-purple-500/30 transition-all">
            <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 w-fit">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-zinc-900 dark:text-white">
              3. Connected Tool Workflows
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
              Instead of isolated single-purpose pages, Toolique groups tools into guided workflows (e.g., API Endpoint → JSON Formatter → Diff Comparator → Test Case Suite).
            </p>
          </div>

          {/* Pillar 4 */}
          <div className="saas-card p-6 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-3.5 hover:border-amber-500/30 transition-all">
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 w-fit">
              <WifiOff className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-zinc-900 dark:text-white">
              4. Offline-Capable
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
              As a Progressive Web App, pages you have opened can keep working without a connection, and some tools save state locally in IndexedDB. Tools that need the network (or load libraries from a CDN on first use) still need a connection.
            </p>
          </div>

          {/* Pillar 5 */}
          <div className="saas-card p-6 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-3.5 hover:border-rose-500/30 transition-all">
            <div className="p-3 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 w-fit">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-zinc-900 dark:text-white">
              5. No Subscriptions or Paywalls
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
              Free, with no registration, no daily limits, no watermarked exports, and no forced upgrades. All {TOOL_COUNT_LABEL} tools are unlocked.
            </p>
          </div>

          {/* Pillar 6 */}
          <div className="saas-card p-6 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-3.5 hover:border-cyan-500/30 transition-all">
            <div className="p-3 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 w-fit">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-zinc-900 dark:text-white">
              6. Built for Indian Rules
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
              Tools built around NBC 2016 references, state bye-law data, Old/New Income Tax Regimes and GST invoices, compiled from public sources. Indicative; verify with the official source.
            </p>
          </div>
        </div>
      </div>

      {/* --- 5. DOMAIN EXPLORER ("BUILT FOR EVERY DISCIPLINE") --- */}
      <div className="saas-card p-6 sm:p-8 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-500">Professional Personas</span>
            <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white">
              Built for Every Engineering Discipline
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Select your role to explore how Toolique accelerates daily workflows.
            </p>
          </div>

          {/* Persona Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/60 overflow-x-auto max-w-full">
            {DOMAIN_PERSONAS.map((p) => (
              <button
                key={p.id}
                onClick={() => setActivePersona(p.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  activePersona === p.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <p.icon className="w-3.5 h-3.5" />
                <span>{p.title.split('&')[0].trim()}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Selected Persona Detail */}
        {(() => {
          const current = DOMAIN_PERSONAS.find((p) => p.id === activePersona) || DOMAIN_PERSONAS[0];
          return (
            <div className="p-6 rounded-2xl bg-zinc-50/70 dark:bg-zinc-950/40 border border-zinc-200/60 dark:border-zinc-800/60 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl border ${current.color}`}>
                    <current.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-zinc-900 dark:text-white">{current.title}</h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">{current.description}</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-[10px] font-black uppercase tracking-wider border border-indigo-500/20">
                  {current.roleBadge}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white/80 dark:bg-zinc-900/60 border border-zinc-200/50 dark:border-zinc-800/50 text-xs text-zinc-700 dark:text-zinc-300 font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
                <span><strong>Key Security Advantage:</strong> {current.highlightBenefit}</span>
              </div>

              <div className="pt-1">
                <div className="text-[10px] font-black uppercase tracking-wider text-zinc-400 mb-2">
                  Featured Specialized Studios & Utilities:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {current.tools.map((t, idx) => (
                    <Link
                      key={idx}
                      to={t.path}
                      className="p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800/70 hover:border-indigo-500/50 hover:bg-pastel-indigo/20 dark:hover:bg-indigo-950/30 transition-all flex flex-col justify-between gap-2 group shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {t.name}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>
                      <span className="text-[9px] font-black uppercase text-indigo-600 dark:text-indigo-400 self-start px-2 py-0.2 rounded-md bg-indigo-500/10">
                        {t.tag}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* --- 6. STATUTORY COMPLIANCE & STANDARDS VERIFICATION GRID --- */}
      <div className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-indigo-500">Legal & Regulatory Trust</span>
          <h2 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
            Standards & Sources We Build On
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            Compiled from official national codes, data-protection principles, and international testing frameworks. Indicative; verify with the official source.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {COMPLIANCE_STANDARDS.map((std, idx) => {
            const Icon = std.icon;
            return (
              <div
                key={idx}
                className="saas-card p-5.5 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-3 hover:border-indigo-500/40 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className={`p-2.5 rounded-2xl border ${std.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[9.5px] font-mono uppercase font-extrabold text-zinc-400">
                    Reference
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white">{std.name}</h3>
                  <div className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mt-0.5">
                    {std.jurisdiction}
                  </div>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
                  {std.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* --- 7. DETAILED 10-POINT COMPARISON MATRIX WITH FILTER PILLS --- */}
      <div className="saas-card p-6 sm:p-8 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-500">Comparison</span>
            <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white">
              Toolique vs. Typical Server-Side Tools
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              A qualitative comparison with typical server-side utility sites (individual sites vary).
            </p>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/60 overflow-x-auto max-w-full">
            {categoriesList.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 text-[10px] font-black uppercase text-zinc-500 tracking-wider">
                <th className="py-3.5 px-4 rounded-l-xl">Evaluation Criteria</th>
                <th className="py-3.5 px-4 text-indigo-600 dark:text-indigo-400">Toolique</th>
                <th className="py-3.5 px-4 rounded-r-xl text-zinc-400">Typical Server-Side Utilities</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/40 dark:divide-zinc-800/40">
              {filteredComparisons.map((item, idx) => (
                <tr key={idx} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/20 transition">
                  <td className="py-3.5 px-4 font-bold text-zinc-900 dark:text-white">
                    <div>{item.feature}</div>
                    <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 mt-1 inline-block">
                      {item.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-extrabold text-emerald-600 dark:text-emerald-400 align-top">
                    <div className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                      <span>{item.toolique}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-zinc-500 dark:text-zinc-400 font-medium align-top">
                    <div className="flex items-start gap-1.5 text-zinc-450 dark:text-zinc-500">
                      <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                      <span>{item.competitors}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- 8. INTERACTIVE FAQS ACCORDION --- */}
      <div className="saas-card p-6 sm:p-8 rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80 space-y-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20 mb-1.5">
            <HelpCircle className="w-3 h-3 text-indigo-500" />
            <span>Frequently Answered Questions</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white">
            Everything You Need to Know About Toolique
          </h2>
        </div>

        <div className="divide-y divide-zinc-200/60 dark:divide-zinc-800/60">
          {FAQS.map((faq, idx) => (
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

      {/* --- 9. QUICK LAUNCH CTA & CORE HUBS --- */}
      <div className="saas-card p-8 sm:p-10 rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-rose-500/5 space-y-6 text-center shadow-md">
        <div className="max-w-2xl mx-auto space-y-2">
          <h3 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
            Ready to Try Fast, Privacy-First Tools?
          </h3>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Access {TOOL_COUNT_LABEL} browser-based utilities, calculators, formatters, and suites with no sign-up. Analytics only run with your consent.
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
            to="/developer"
            className="saas-button-secondary py-3 px-6 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Code2 className="w-4 h-4" />
            <span>Developer Hub</span>
          </Link>

          <Link
            to="/finance"
            className="saas-button-secondary py-3 px-6 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <Calculator className="w-4 h-4" />
            <span>Finance Hub</span>
          </Link>

          <Link
            to="/academy"
            className="saas-button-secondary py-3 px-6 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Toolique Academy</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
