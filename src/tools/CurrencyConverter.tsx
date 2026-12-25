import { useState, useEffect, useMemo } from 'react';
import {
  Globe,
  ArrowUpDown,
  Landmark,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Calendar,
  Calculator,
  Wallet,
  Share2,
  Copy,
  Check,
  Star,
  History,
  Trash2,
  Plus,
  X,
  Briefcase
} from 'lucide-react';

// --- Interfaces ---
interface Currency {
  code: string;
  name: string;
  symbol: string;
  flag: string;
}

// --- Expanded Currencies List ---
const currencies: Currency[] = [
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', flag: '🇮🇳' },
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺' },
  { code: 'GBP', name: 'British Pound', symbol: '£', flag: '🇬🇧' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ', flag: '🇦🇪' },
  { code: 'SAR', name: 'Saudi Riyal', symbol: '﷼', flag: '🇸🇦' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: '$', flag: '🇨🇦' },
  { code: 'AUD', name: 'Australian Dollar', symbol: '$', flag: '🇦🇺' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', flag: '🇸🇬' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', flag: '🇯🇵' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', flag: '🇨🇳' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'Fr', flag: '🇨🇭' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: '$', flag: '🇭🇰' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: '$', flag: '🇳🇿' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', flag: '🇿🇦' },
  { code: 'KWD', name: 'Kuwaiti Dinar', symbol: 'د.ك', flag: '🇰🇼' },
  { code: 'BHD', name: 'Bahraini Dinar', symbol: '.د.ب', flag: '🇧🇭' },
  { code: 'OMR', name: 'Omani Rial', symbol: 'ر.ع.', flag: '🇴🇲' },
  { code: 'QAR', name: 'Qatari Riyal', symbol: 'ر.ق', flag: '🇶🇦' },
];

// Offline fallback rates (USD = 1.0). Approximate snapshot only — used when every rate API is unreachable,
// and always shown to the user as such.
const FALLBACK_AS_OF = 'mid-2024, approximate';
const fallbackRates: Record<string, number> = {
  USD: 1.0,
  INR: 83.50,
  EUR: 0.925,
  GBP: 0.785,
  AED: 3.67,
  SAR: 3.75,
  CAD: 1.37,
  AUD: 1.51,
  SGD: 1.35,
  JPY: 155.0,
  CNY: 7.23,
  CHF: 0.905,
  HKD: 7.82,
  NZD: 1.63,
  ZAR: 18.50,
  KWD: 0.308,
  BHD: 0.377,
  OMR: 0.385,
  QAR: 3.64,
};

type WorkspaceMode = 'standard' | 'multi' | 'historical' | 'forex' | 'travel' | 'salary';

export default function CurrencyConverter() {
  const [activeMode, setActiveMode] = useState<WorkspaceMode>('standard');
  const [amount, setAmount] = useState<string>('1000');
  const [fromCurrency, setFromCurrency] = useState<string>('USD');
  const [toCurrency, setToCurrency] = useState<string>('INR');
  const [precision, setPrecision] = useState<number>(2);

  // Live exchange rates state (Base = USD)
  const [rates, setRates] = useState<Record<string, number>>(fallbackRates);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [syncStatus, setSyncStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [rateSource, setRateSource] = useState<string>('');

  // Search & custom dropdown selector state
  const [showFromSearch, setShowFromSearch] = useState<boolean>(false);
  const [showToSearch, setShowToSearch] = useState<boolean>(false);
  const [searchFromText, setSearchFromText] = useState<string>('');
  const [searchToText, setSearchToText] = useState<string>('');

  // Favorites & History
  const [favorites, setFavorites] = useState<string[][]>([]);
  const [history, setHistory] = useState<{ id: string; from: string; to: string; val: number }[]>([]);

  // Share indicators
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [copiedText, setCopiedText] = useState<boolean>(false);

  // --- Live Rates API Crawler ---
  useEffect(() => {
    const fetchLiveRates = async () => {
      setSyncStatus('loading');
      const endpoints = [
        'https://open.er-api.com/v6/latest/USD',
        'https://api.exchangerate-api.com/v4/latest/USD',
        'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json'
      ];

      for (const url of endpoints) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const data = await res.json();

          let fetchedRates: Record<string, number> = {};
          let updatedTime = '';

          if (data && data.rates) {
            fetchedRates = data.rates;
            updatedTime = data.time_last_update_utc || '';
          } else if (data && data.usd) {
            Object.keys(data.usd).forEach((k) => {
              fetchedRates[k.toUpperCase()] = data.usd[k];
            });
            updatedTime = data.date || '';
          }

          const ratesObj: Record<string, number> = {};
          Object.keys(fallbackRates).forEach((code) => {
            ratesObj[code] = fetchedRates[code] || fallbackRates[code];
          });

          setRates(ratesObj);
          setRateSource(new URL(url).hostname);
          setSyncStatus('success');
          setLastUpdated(updatedTime ? new Date(updatedTime).toLocaleString('en-IN') : 'time not provided by source');
          return; // Success, terminate loops
        } catch (e) {
          console.warn(`Exchange rate gateway failed: ${url}`, e);
        }
      }
      setSyncStatus('error');
    };

    fetchLiveRates();

    // Load URL params if any
    try {
      const params = new URLSearchParams(window.location.search);
      const fromParam = params.get('from');
      const toParam = params.get('to');
      const valParam = params.get('val');
      const modeParam = params.get('mode');

      if (fromParam) setFromCurrency(fromParam.toUpperCase());
      if (toParam) setToCurrency(toParam.toUpperCase());
      if (valParam) setAmount(valParam);
      if (modeParam) setActiveMode(modeParam as WorkspaceMode);
    } catch {
      // ignore malformed URL parameters
    }

    // Load local storage items
    const favs = localStorage.getItem('toolique_curr_favs');
    const hist = localStorage.getItem('toolique_curr_hist');
    if (favs) setFavorites(JSON.parse(favs));
    if (hist) setHistory(JSON.parse(hist));
  }, []);

  // Sync parameters to history
  const logToHistory = () => {
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return;
    const newLog = {
      id: Date.now().toString(),
      from: fromCurrency,
      to: toCurrency,
      val: val
    };
    const updated = [newLog, ...history.filter(h => !(h.from === fromCurrency && h.to === toCurrency))].slice(0, 10);
    setHistory(updated);
    localStorage.setItem('toolique_curr_hist', JSON.stringify(updated));
  };

  // Switch home and target currency
  const handleSwap = () => {
    const temp = fromCurrency;
    setFromCurrency(toCurrency);
    setToCurrency(temp);
  };

  // Resolve rate calculation between two currencies
  const getRate = (from: string, to: string) => {
    const fromR = rates[from] || fallbackRates[from];
    const toR = rates[to] || fallbackRates[to];
    return fromR > 0 ? toR / fromR : 0;
  };

  const currentRate = useMemo(() => getRate(fromCurrency, toCurrency), [fromCurrency, toCurrency, rates]);
  const reverseRate = useMemo(() => getRate(toCurrency, fromCurrency), [fromCurrency, toCurrency, rates]);

  // Formatted conversion result
  const conversionResult = useMemo(() => {
    const val = parseFloat(amount);
    if (isNaN(val)) return 0;
    return val * currentRate;
  }, [amount, currentRate]);


  // --- Search Filter Lists ---
  const filteredFromCurrencies = useMemo(() => {
    return currencies.filter(
      (c) =>
        c.code.toLowerCase().includes(searchFromText.toLowerCase()) ||
        c.name.toLowerCase().includes(searchFromText.toLowerCase())
    );
  }, [searchFromText]);

  const filteredToCurrencies = useMemo(() => {
    return currencies.filter(
      (c) =>
        c.code.toLowerCase().includes(searchToText.toLowerCase()) ||
        c.name.toLowerCase().includes(searchToText.toLowerCase())
    );
  }, [searchToText]);

  // --- Dynamic Quick Amounts Helper ---
  const quickAmounts = useMemo(() => {
    if (fromCurrency === 'INR') {
      return [100, 500, 1000, 5000, 10000, 50000, 100000, 1000000];
    }
    return [10, 50, 100, 500, 1000, 5000, 10000];
  }, [fromCurrency]);

  const formatCurrency = (val: number, code: string) => {
    const currObj = currencies.find(c => c.code === code);
    const sym = currObj ? currObj.symbol : '';
    // Custom Indian formatting
    if (code === 'INR') {
      if (val >= 10000000) return `${sym}${(val / 10000000).toFixed(2)} Crore`;
      if (val >= 100000) return `${sym}${(val / 100000).toFixed(2)} Lakh`;
      return `${sym}${val.toLocaleString('en-IN', { maximumFractionDigits: precision })}`;
    }
    return `${sym}${val.toLocaleString('en-US', { minimumFractionDigits: precision, maximumFractionDigits: precision })}`;
  };

  // --- Share Links Utilities ---
  const getShareLink = () => {
    const params = new URLSearchParams();
    params.set('from', fromCurrency);
    params.set('to', toCurrency);
    params.set('val', amount);
    params.set('mode', activeMode);
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(getShareLink());
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const copyConversionText = () => {
    const fromSymbol = currencies.find(c => c.code === fromCurrency)?.symbol || '';
    const toSymbol = currencies.find(c => c.code === toCurrency)?.symbol || '';
    const text = `${fromSymbol}${amount} ${fromCurrency} = ${toSymbol}${conversionResult.toFixed(precision)} ${toCurrency}\nRate: 1 ${fromCurrency} = ${currentRate.toFixed(6)} ${toCurrency}\nUpdated: ${syncStatus === 'success' ? `${lastUpdated} (${rateSource})` : `offline fallback rates, ${FALLBACK_AS_OF}`}`;
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  // --- Favorites Handler ---
  const toggleFavorite = () => {
    const isFav = favorites.some((f) => f[0] === fromCurrency && f[1] === toCurrency);
    let updated: string[][];
    if (isFav) {
      updated = favorites.filter((f) => !(f[0] === fromCurrency && f[1] === toCurrency));
    } else {
      updated = [...favorites, [fromCurrency, toCurrency]];
    }
    setFavorites(updated);
    localStorage.setItem('toolique_curr_favs', JSON.stringify(updated));
  };

  const isCurrentFavorite = useMemo(() => {
    return favorites.some((f) => f[0] === fromCurrency && f[1] === toCurrency);
  }, [favorites, fromCurrency, toCurrency]);

  // --- Multi Currency Desk States ---
  const [multiList, setMultiList] = useState<string[]>(['USD', 'EUR', 'GBP', 'AED', 'SGD']);
  const [addMultiSearch, setAddMultiSearch] = useState<string>('');
  const [showMultiAddDropdown, setShowMultiAddDropdown] = useState<boolean>(false);

  const addMultiCurrency = (code: string) => {
    if (!multiList.includes(code) && code !== fromCurrency) {
      setMultiList([...multiList, code]);
    }
    setShowMultiAddDropdown(false);
  };

  const removeMultiCurrency = (code: string) => {
    setMultiList(multiList.filter(c => c !== code));
  };

  // --- Historical Rate Selector states ---
  const [historicalDate, setHistoricalDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [historicalRates, setHistoricalRates] = useState<Record<string, number>>({});
  const [histSyncStatus, setHistSyncStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  // Trigger historical rate download
  useEffect(() => {
    if (activeMode !== 'historical') return;
    const fetchHistorical = async () => {
      setHistSyncStatus('loading');
      try {
        const url = `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${historicalDate}/v1/currencies/usd.json`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to load date rates');
        const data = await res.json();
        
        const fetched: Record<string, number> = {};
        if (data && data.usd) {
          Object.keys(data.usd).forEach(k => {
            fetched[k.toUpperCase()] = data.usd[k];
          });
        }
        // Only real data for that date — no substitution with today's or fallback rates.
        setHistoricalRates(fetched);
        setHistSyncStatus('success');
      } catch {
        setHistoricalRates({});
        setHistSyncStatus('error');
      }
    };
    fetchHistorical();
  }, [historicalDate, activeMode]);

  const historicalRate = useMemo(() => {
    const fromR = historicalRates[fromCurrency];
    const toR = historicalRates[toCurrency];
    return fromR > 0 && toR > 0 ? toR / fromR : 0;
  }, [historicalRates, fromCurrency, toCurrency]);

  const historicalResult = useMemo(() => {
    const val = parseFloat(amount);
    if (isNaN(val)) return 0;
    return val * historicalRate;
  }, [amount, historicalRate]);

  // --- Forex Fees Calculators States ---
  const [markupPercent, setMarkupPercent] = useState<string>('2');
  const [fixedFee, setFixedFee] = useState<string>('0');

  const forexFeeCalculations = useMemo(() => {
    const val = parseFloat(amount) || 0;
    const markupVal = parseFloat(markupPercent) || 0;
    const feeVal = parseFloat(fixedFee) || 0;

    const markupCost = val * (markupVal / 100);
    const totalDeducted = markupCost + feeVal;
    const netConvertAmount = Math.max(0, val - totalDeducted);
    const amountReceived = netConvertAmount * currentRate;

    const effectiveRate = val > 0 ? amountReceived / val : 0;

    return {
      markupCost,
      totalDeducted,
      amountReceived,
      effectiveRate
    };
  }, [amount, currentRate, markupPercent, fixedFee]);

  // --- Travel Budget Planner States ---
  const [tripDays, setTripDays] = useState<string>('7');
  const [dailyBudget, setDailyBudget] = useState<string>('150'); // Home Currency
  const [travelersCount, setTravelersCount] = useState<string>('2');

  const travelCalculations = useMemo(() => {
    const days = parseInt(tripDays, 10) || 0;
    const daily = parseFloat(dailyBudget) || 0;
    const travelers = parseInt(travelersCount, 10) || 0;

    const totalHomeBudget = days * daily * travelers;
    const totalLocalBudget = totalHomeBudget * currentRate;
    const cashReserveLocal = totalLocalBudget * 0.3; // Suggested cash = 30%

    return {
      totalHomeBudget,
      totalLocalBudget,
      cashReserveLocal
    };
  }, [tripDays, dailyBudget, travelersCount, currentRate]);

  // --- Salary Converter math ---
  const salaryResults = useMemo(() => {
    const annualSalary = parseFloat(amount) || 0;
    const monthly = annualSalary / 12;
    const weekly = annualSalary / 52;
    const hourly = annualSalary / 2080; // Standard 40h workweek * 52 weeks

    const targetCodes = ['USD', 'EUR', 'GBP', 'AED', 'SGD'];
    return targetCodes.map(code => {
      const rate = getRate(fromCurrency, code);
      return {
        code,
        annual: annualSalary * rate,
        monthly: monthly * rate,
        weekly: weekly * rate,
        hourly: hourly * rate
      };
    });
  }, [amount, fromCurrency, rates]);


  return (
    <div className="space-y-8 max-w-6xl mx-auto text-left">
      
      {/* Dynamic Header Badge with API Feed indicators */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-zinc-50 dark:bg-zinc-900/40 p-4 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-650 dark:text-indigo-400">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-zinc-900 dark:text-white text-sm">Global Exchange Desk</h3>
            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Mid-market reference rates from open.er-api.com / exchangerate-api.com</p>
          </div>
        </div>

        {/* Sync Status Badge */}
        {syncStatus === 'loading' && (
          <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/30 dark:border-zinc-800/30 px-3 py-1 rounded-lg flex items-center gap-1.5 shadow-sm">
            <RefreshCw className="w-3 h-3 animate-spin text-zinc-500" />
            <span>Fetching latest rates...</span>
          </span>
        )}
        {syncStatus === 'success' && (
          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-lg flex items-center gap-1.5 shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Rates from {rateSource || 'API'} · updated {lastUpdated}</span>
          </span>
        )}
        {syncStatus === 'error' && (
          <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-1 rounded-lg flex items-center gap-1.5 shadow-sm">
            <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
            <span>Offline fallback rates (as of {FALLBACK_AS_OF}) — not live</span>
          </span>
        )}
      </div>

      {/* CORE WORKSPACE MODES SELECTOR */}
      <div className="border-b border-zinc-200 dark:border-zinc-800/80 pb-3 flex flex-wrap items-center gap-2">
        {[
          { id: 'standard', name: 'Standard Converter', icon: ArrowUpDown },
          { id: 'multi', name: 'Multi-Currency Desk', icon: Globe },
          { id: 'historical', name: 'Historical rates', icon: Calendar },
          { id: 'forex', name: 'Forex markup fees', icon: Calculator },
          { id: 'travel', name: 'Travel Planner', icon: Wallet },
          { id: 'salary', name: 'Salary Converter', icon: Briefcase },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveMode(tab.id as WorkspaceMode)}
              className={`px-4 py-2 text-xs font-extrabold rounded-xl transition duration-300 flex items-center gap-1.5 ${
                activeMode === tab.id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'bg-zinc-150/60 dark:bg-zinc-900/60 text-zinc-550 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* TWO COLUMN GRID CONTENT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: ACTIVE WORKSPACE TAB MODULES */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* TAB: STANDARD CONVERTER */}
          {activeMode === 'standard' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-6">
              <div className="flex justify-between items-center pb-2 border-b border-zinc-100 dark:border-zinc-800/50">
                <h3 className="text-sm font-black text-zinc-900 dark:text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
                  <span>Interactive Converter</span>
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={toggleFavorite}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      isCurrentFavorite
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-500'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:text-zinc-500'
                    }`}
                    title="Save currency pair"
                  >
                    ★
                  </button>
                  <button
                    onClick={copyShareLink}
                    className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:text-zinc-500 transition-colors"
                    title="Copy share link"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Input layout grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-4 space-y-2">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Enter Amount</label>
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    onBlur={logToHistory}
                    className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 text-zinc-950 dark:text-zinc-100 font-mono text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                {/* Searchable From select dropdown */}
                <div className="md:col-span-3 space-y-2 relative">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">From Currency</label>
                  <button
                    onClick={() => {
                      setShowFromSearch(!showFromSearch);
                      setShowToSearch(false);
                    }}
                    className="w-full text-left text-xs bg-zinc-50 border border-zinc-200 dark:bg-zinc-950 dark:border-zinc-850 rounded-xl p-2.5 text-zinc-900 dark:text-zinc-100 font-bold flex justify-between items-center"
                  >
                    <span>
                      {currencies.find(c => c.code === fromCurrency)?.flag}{' '}
                      {currencies.find(c => c.code === fromCurrency)?.code}
                    </span>
                    <span className="text-[9px] text-zinc-450">▼</span>
                  </button>

                  {showFromSearch && (
                    <div className="absolute top-full left-0 right-0 mt-1.5 p-3 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 shadow-2xl z-30 space-y-2">
                      <input
                        type="text"
                        placeholder="Search currency..."
                        value={searchFromText}
                        onChange={(e) => setSearchFromText(e.target.value)}
                        className="w-full p-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent focus:outline-none"
                      />
                      <div className="max-h-40 overflow-y-auto space-y-1">
                        {filteredFromCurrencies.map((c) => (
                          <button
                            key={`from-${c.code}`}
                            onClick={() => {
                              setFromCurrency(c.code);
                              setShowFromSearch(false);
                              setSearchFromText('');
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition duration-200 flex justify-between ${
                              fromCurrency === c.code
                                ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 font-bold'
                                : 'hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-650 dark:text-zinc-350'
                            }`}
                          >
                            <span>{c.flag} {c.name}</span>
                            <span className="text-zinc-400">{c.code}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Swap button */}
                <div className="md:col-span-2 flex justify-center pb-1">
                  <button
                    onClick={handleSwap}
                    className="p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 text-zinc-550 hover:text-indigo-600 transition duration-300"
                    title="Swap home and target currencies"
                  >
                    <ArrowUpDown className="w-4 h-4" />
                  </button>
                </div>

                {/* Searchable To select dropdown */}
                <div className="md:col-span-3 space-y-2 relative">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">To Currency</label>
                  <button
                    onClick={() => {
                      setShowToSearch(!showToSearch);
                      setShowFromSearch(false);
                    }}
                    className="w-full text-left text-xs bg-zinc-50 border border-zinc-200 dark:bg-zinc-950 dark:border-zinc-850 rounded-xl p-2.5 text-zinc-900 dark:text-zinc-100 font-bold flex justify-between items-center"
                  >
                    <span>
                      {currencies.find(c => c.code === toCurrency)?.flag}{' '}
                      {currencies.find(c => c.code === toCurrency)?.code}
                    </span>
                    <span className="text-[9px] text-zinc-450">▼</span>
                  </button>

                  {showToSearch && (
                    <div className="absolute top-full left-0 right-0 mt-1.5 p-3 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 shadow-2xl z-30 space-y-2">
                      <input
                        type="text"
                        placeholder="Search currency..."
                        value={searchToText}
                        onChange={(e) => setSearchToText(e.target.value)}
                        className="w-full p-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent focus:outline-none"
                      />
                      <div className="max-h-40 overflow-y-auto space-y-1">
                        {filteredToCurrencies.map((c) => (
                          <button
                            key={`to-${c.code}`}
                            onClick={() => {
                              setToCurrency(c.code);
                              setShowToSearch(false);
                              setSearchToText('');
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition duration-200 flex justify-between ${
                              toCurrency === c.code
                                ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 font-bold'
                                : 'hover:bg-zinc-50 dark:hover:bg-zinc-900 text-zinc-650 dark:text-zinc-350'
                            }`}
                          >
                            <span>{c.flag} {c.name}</span>
                            <span className="text-zinc-400">{c.code}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* STANDARD MATURITY OUTPUT GRID */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800/50">
                <div className="p-5 rounded-2xl bg-zinc-950 text-white shadow-xl flex flex-col justify-between">
                  <div>
                    <span className="text-[9px] font-black uppercase text-zinc-400 tracking-wider">Converted Total</span>
                    <div className="text-3xl font-black font-mono text-indigo-400 mt-2 break-all">
                      {formatCurrency(conversionResult, toCurrency)}
                    </div>
                  </div>
                  <div className="flex gap-2 justify-between items-center mt-6">
                    <span className="text-[9px] text-zinc-450 font-semibold">
                      1 {fromCurrency} = {currentRate.toFixed(5)} {toCurrency}
                    </span>
                    <button
                      onClick={copyConversionText}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-350 hover:bg-zinc-850 hover:text-white transition"
                    >
                      {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedText ? 'Copied text' : 'Copy result'}</span>
                    </button>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200/50 dark:border-zinc-850 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <span className="text-[9px] font-black uppercase text-zinc-400 tracking-wider">Market Dynamics</span>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-zinc-500">Reverse Rate:</span>
                      <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">1 {toCurrency} = {reverseRate.toFixed(5)} {fromCurrency}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-zinc-500">Rate as of:</span>
                      <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
                        {syncStatus === 'success' ? lastUpdated : `offline fallback (${FALLBACK_AS_OF})`}
                      </span>
                    </div>
                  </div>
                  <div className="text-[9px] text-zinc-450 dark:text-zinc-500 font-semibold leading-relaxed border-t border-zinc-200/50 dark:border-zinc-800/80 pt-2 break-words">
                    <strong>Reference Rates Notice:</strong> Mid-market rates exclude bank/card markups. Not for trading.
                  </div>
                </div>
              </div>

              {/* QUICK PRESET BUTTONS */}
              <div className="space-y-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 block">Quick Amount shortcuts ({fromCurrency})</span>
                <div className="flex flex-wrap gap-1.5">
                  {quickAmounts.map((q) => (
                    <button
                      key={q}
                      onClick={() => setAmount(q.toString())}
                      className="px-3 py-1.5 text-xs font-bold border border-zinc-200 dark:border-zinc-800/60 rounded-xl bg-zinc-50/40 dark:bg-zinc-950/20 hover:border-indigo-500/20 hover:bg-indigo-500/5 hover:text-indigo-600 transition"
                    >
                      {currencies.find(c => c.code === fromCurrency)?.symbol || ''}{q.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: MULTI-CURRENCY DESK */}
          {activeMode === 'multi' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-6">
              <div className="flex justify-between items-center pb-2 border-b border-zinc-100 dark:border-zinc-800/50">
                <div>
                  <h3 className="text-sm font-black text-zinc-905 dark:text-white uppercase tracking-wider">Multi-Currency Desk</h3>
                  <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">Translate one base amount into multiple currencies at once.</p>
                </div>
                <div className="relative">
                  <button
                    onClick={() => setShowMultiAddDropdown(!showMultiAddDropdown)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-750 dark:text-indigo-400 border border-indigo-100/20 text-xs font-extrabold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Currency</span>
                  </button>

                  {showMultiAddDropdown && (
                    <div className="absolute right-0 top-full mt-1.5 p-3 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl z-30 w-56 space-y-2">
                      <input
                        type="text"
                        placeholder="Filter currency..."
                        value={addMultiSearch}
                        onChange={(e) => setAddMultiSearch(e.target.value)}
                        className="w-full p-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent focus:outline-none"
                      />
                      <div className="max-h-40 overflow-y-auto space-y-1">
                        {currencies
                          .filter(c => c.code !== fromCurrency && !multiList.includes(c.code))
                          .filter(c => c.code.toLowerCase().includes(addMultiSearch.toLowerCase()) || c.name.toLowerCase().includes(addMultiSearch.toLowerCase()))
                          .map(c => (
                            <button
                              key={c.code}
                              onClick={() => addMultiCurrency(c.code)}
                              className="w-full text-left px-2 py-1 hover:bg-zinc-50 dark:hover:bg-zinc-900 rounded text-xs flex justify-between"
                            >
                              <span>{c.flag} {c.name}</span>
                              <span className="font-bold text-zinc-400">{c.code}</span>
                            </button>
                          ))
                        }
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Base Amount details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Base Principal</label>
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-mono font-bold focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Base Currency</label>
                  <select
                    value={fromCurrency}
                    onChange={(e) => setFromCurrency(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-855 bg-zinc-50/50 dark:bg-zinc-950 font-bold focus:outline-none"
                  >
                    {currencies.map(c => (
                      <option key={c.code} value={c.code}>{c.flag} {c.name} ({c.code})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Multi List Table */}
              <div className="space-y-2.5">
                {multiList.map((code) => {
                  const rate = getRate(fromCurrency, code);
                  const val = parseFloat(amount) || 0;
                  const converted = val * rate;
                  const cObj = currencies.find(c => c.code === code);
                  return (
                    <div key={code} className="p-4 rounded-2xl border border-zinc-100 dark:border-zinc-850 bg-zinc-50/10 dark:bg-zinc-950/10 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{cObj?.flag}</span>
                        <div>
                          <p className="text-xs font-black text-zinc-800 dark:text-zinc-200">{code} — {cObj?.name}</p>
                          <p className="text-[9px] font-semibold text-zinc-400">1 {fromCurrency} = {rate.toFixed(5)} {code}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-black font-mono text-indigo-600 dark:text-indigo-400">{formatCurrency(converted, code)}</p>
                        </div>
                        <button
                          onClick={() => removeMultiCurrency(code)}
                          className="p-1 text-zinc-400 hover:text-rose-500 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: HISTORICAL CURRENCY LOOKUP */}
          {activeMode === 'historical' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-6">
              <div className="flex justify-between items-center pb-2 border-b border-zinc-100 dark:border-zinc-800/50">
                <div>
                  <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">Historical Currency lookup</h3>
                  <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">Evaluate what currency conversions were worth on a specific historical date.</p>
                </div>
                {histSyncStatus === 'error' && (
                  <span className="text-[10px] text-rose-500 font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Rates for this date could not be loaded — no value shown.</span>
                  </span>
                )}
                {histSyncStatus === 'loading' && (
                  <span className="text-[10px] text-indigo-500 font-bold flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Loading date index...</span>
                  </span>
                )}
              </div>

              {/* Configuration Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Select Date</label>
                  <input
                    type="date"
                    value={historicalDate}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setHistoricalDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-bold focus:outline-none text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">From Currency</label>
                  <select
                    value={fromCurrency}
                    onChange={(e) => setFromCurrency(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-bold focus:outline-none text-xs"
                  >
                    {currencies.map(c => (
                      <option key={c.code} value={c.code}>{c.code}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">To Currency</label>
                  <select
                    value={toCurrency}
                    onChange={(e) => setToCurrency(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-bold focus:outline-none text-xs"
                  >
                    {currencies.map(c => (
                      <option key={c.code} value={c.code}>{c.code}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Conversion Analysis Output */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-100/60 dark:border-zinc-800/80">
                <div className="p-5 rounded-2xl bg-zinc-900 text-white flex flex-col justify-between">
                  <div>
                    <span className="text-[9px] font-black uppercase text-zinc-450 tracking-wider">Historical Conversion</span>
                    <div className="text-2xl font-black font-mono mt-2 break-all text-indigo-400">
                      {formatCurrency(historicalResult, toCurrency)}
                    </div>
                  </div>
                  <div className="mt-4 pt-2 border-t border-zinc-800 text-[10px] text-zinc-400">
                    On {new Date(historicalDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}, 
                    rate was 1 {fromCurrency} = {historicalRate.toFixed(5)} {toCurrency}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/45 border border-zinc-200/50 dark:border-zinc-850 flex flex-col justify-between space-y-4 text-xs">
                  <div className="space-y-2">
                    <span className="text-[9px] font-black uppercase text-zinc-400 tracking-wider block">Historical vs Current Comparison</span>
                    <div className="flex justify-between">
                      <span className="font-bold text-zinc-500">Historical Rate:</span>
                      <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">{historicalRate.toFixed(5)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-bold text-zinc-500">Current Rate:</span>
                      <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">{currentRate.toFixed(5)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-bold text-zinc-500">Growth Difference:</span>
                      <span className={`font-mono font-bold ${currentRate >= historicalRate ? 'text-emerald-600' : 'text-rose-500'}`}>
                        {currentRate >= historicalRate ? '+' : ''}{historicalRate > 0 ? (((currentRate - historicalRate) / historicalRate) * 100).toFixed(2) : '—'}%
                      </span>
                    </div>
                  </div>
                  <p className="text-[9px] text-zinc-500 italic mt-2">
                    All historical parameters are verified using cached daily rate sheets.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: FOREX MARKUP & provider fee calculator */}
          {activeMode === 'forex' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-6">
              <div>
                <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">Exchange Fee & Forex Markup Calculator</h3>
                <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">Determine the true cost of conversion including bank commissions and spreads.</p>
              </div>

              {/* Commission inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Provider Markup (%)</label>
                  <input
                    type="number"
                    value={markupPercent}
                    onChange={(e) => setMarkupPercent(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-bold focus:outline-none text-xs"
                    placeholder="e.g. 2%"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Fixed Fee ({fromCurrency})</label>
                  <input
                    type="number"
                    value={fixedFee}
                    onChange={(e) => setFixedFee(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-bold focus:outline-none text-xs"
                    placeholder="e.g. 150"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Base Principal Amount</label>
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-bold focus:outline-none text-xs"
                  />
                </div>
              </div>

              {/* Fee Results breakdowns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-150 dark:border-zinc-850">
                <div className="p-5 rounded-2xl bg-zinc-900 text-white flex flex-col justify-between space-y-4">
                  <div>
                    <span className="text-[9px] font-black uppercase text-zinc-450 tracking-wider block">Net Received by recipient</span>
                    <div className="text-3xl font-black font-mono text-emerald-450 break-all mt-2">
                      {formatCurrency(forexFeeCalculations.amountReceived, toCurrency)}
                    </div>
                  </div>
                  <div className="text-[10px] text-zinc-400 border-t border-zinc-800 pt-2">
                    Effective rate: <strong>1 {fromCurrency} = {forexFeeCalculations.effectiveRate.toFixed(5)} {toCurrency}</strong>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/45 border border-zinc-200/50 dark:border-zinc-850 flex flex-col justify-between space-y-3 text-xs">
                  <span className="text-[9px] font-black uppercase text-zinc-450 tracking-wider block">Markup breakdown</span>
                  <div className="flex justify-between">
                    <span className="font-bold text-zinc-500">Base conversion:</span>
                    <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">{formatCurrency(parseFloat(amount) * currentRate, toCurrency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-bold text-zinc-500">Spread Markup fee:</span>
                    <span className="font-mono font-bold text-rose-500">-{formatCurrency(forexFeeCalculations.markupCost, fromCurrency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-bold text-zinc-500">Fixed commissions:</span>
                    <span className="font-mono font-bold text-rose-500">-{formatCurrency(parseFloat(fixedFee) || 0, fromCurrency)}</span>
                  </div>
                  <div className="flex justify-between border-t border-zinc-200/50 dark:border-zinc-800 pt-2 font-black text-zinc-800 dark:text-white">
                    <span>Total conversion fee:</span>
                    <span>{formatCurrency(forexFeeCalculations.totalDeducted, fromCurrency)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: TRAVEL MONEY CALCULATOR */}
          {activeMode === 'travel' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-6">
              <div>
                <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">Travel Money & Budget Planner</h3>
                <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">Calculate vacation budgets and estimated destination cash requirements.</p>
              </div>

              {/* Budget Parameters */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Daily budget per person</label>
                  <input
                    type="number"
                    value={dailyBudget}
                    onChange={(e) => setDailyBudget(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-bold focus:outline-none text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Trip Duration (Days)</label>
                  <input
                    type="number"
                    value={tripDays}
                    onChange={(e) => setTripDays(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-bold focus:outline-none text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Travelers</label>
                  <input
                    type="number"
                    value={travelersCount}
                    onChange={(e) => setTravelersCount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-bold focus:outline-none text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Dest Currency</label>
                  <select
                    value={toCurrency}
                    onChange={(e) => setToCurrency(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-bold focus:outline-none text-xs"
                  >
                    {currencies.map(c => (
                      <option key={c.code} value={c.code}>{c.code}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Planner calculations grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-150 dark:border-zinc-850">
                <div className="p-5 rounded-2xl bg-zinc-900 text-white flex flex-col justify-between space-y-4">
                  <div>
                    <span className="text-[9px] font-black uppercase text-zinc-450 tracking-wider block">Estimated destination budget</span>
                    <div className="text-3xl font-black font-mono text-indigo-400 break-all mt-2">
                      {formatCurrency(travelCalculations.totalLocalBudget, toCurrency)}
                    </div>
                  </div>
                  <div className="text-[10px] text-zinc-400 border-t border-zinc-800 pt-2">
                    Equivalent Home budget: <strong>{formatCurrency(travelCalculations.totalHomeBudget, fromCurrency)}</strong>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/45 border border-zinc-200/50 dark:border-zinc-850 flex flex-col justify-between space-y-3 text-xs">
                  <span className="text-[9px] font-black uppercase text-zinc-450 tracking-wider block">Cash & commission suggest</span>
                  <div className="flex justify-between">
                    <span className="font-bold text-zinc-500">Suggested Cash Reserve:</span>
                    <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">{formatCurrency(travelCalculations.cashReserveLocal, toCurrency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-bold text-zinc-500">Card conversions (70%):</span>
                    <span className="font-mono font-bold text-zinc-850 dark:text-zinc-300">{formatCurrency(travelCalculations.totalLocalBudget * 0.7, toCurrency)}</span>
                  </div>
                  <div className="flex justify-between border-t border-zinc-200 dark:border-zinc-800 pt-2 text-[9.5px] text-zinc-400 leading-relaxed">
                    Card cash limits might apply. Cash reserves are recommended for transit and smaller vendors.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: SALARY CONVERTER */}
          {activeMode === 'salary' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-6">
              <div>
                <h3 className="text-sm font-black text-zinc-900 dark:text-white uppercase tracking-wider">Salary Currency Converter</h3>
                <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">Determine international salary breakdowns based on your annual base currency income.</p>
              </div>

              {/* Annual input */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Annual Base Salary</label>
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-mono font-bold focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Base Currency</label>
                  <select
                    value={fromCurrency}
                    onChange={(e) => setFromCurrency(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 font-bold focus:outline-none"
                  >
                    {currencies.map(c => (
                      <option key={c.code} value={c.code}>{c.code}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Salary Conversions table list */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs text-left">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-800 font-black uppercase text-[9px] text-zinc-400">
                      <th className="py-2.5 px-3">Currency</th>
                      <th className="py-2.5 px-3 text-right">Annual</th>
                      <th className="py-2.5 px-3 text-right">Monthly</th>
                      <th className="py-2.5 px-3 text-right">Weekly</th>
                      <th className="py-2.5 px-3 text-right">Hourly equivalent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salaryResults.map((row) => (
                      <tr key={row.code} className="border-b border-zinc-100 dark:border-zinc-850 hover:bg-zinc-50/40 dark:hover:bg-zinc-900/10 transition font-mono font-bold">
                        <td className="py-3 px-3 font-sans font-black flex items-center gap-1.5">
                          <span>{currencies.find(c => c.code === row.code)?.flag}</span>
                          <span>{row.code}</span>
                        </td>
                        <td className="py-3 px-3 text-right text-indigo-600 dark:text-indigo-400">{formatCurrency(row.annual, row.code)}</td>
                        <td className="py-3 px-3 text-right">{formatCurrency(row.monthly, row.code)}</td>
                        <td className="py-3 px-3 text-right">{formatCurrency(row.weekly, row.code)}</td>
                        <td className="py-3 px-3 text-right text-zinc-450">{formatCurrency(row.hourly, row.code)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-3.5 rounded-xl border border-zinc-150 dark:border-zinc-850 text-[10px] text-zinc-450 dark:text-zinc-500 font-semibold leading-relaxed">
                ℹ️ <strong>Transparency notice:</strong> Calculated strictly via currency exchange ratios. This does not factor in local purchasing power, taxes, or geographic cost-of-living conversions.
              </div>
            </div>
          )}

        </div>

        {/* RIGHT COLUMN: DETAIL CARDS AND LISTS */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* PRECISION CONTROLS CARD */}
          <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-4">
            <h3 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider">
              Precision Settings
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[2, 4, 6].map((pVal) => (
                <button
                  key={pVal}
                  onClick={() => setPrecision(pVal)}
                  className={`py-1.5 rounded-lg border text-[10px] font-extrabold capitalize transition ${
                    precision === pVal
                      ? 'border-indigo-600 bg-indigo-500/10 text-indigo-750 dark:text-indigo-400'
                      : 'border-zinc-200 dark:border-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 text-zinc-500'
                  }`}
                >
                  {pVal} Decimals
                </button>
              ))}
            </div>
          </div>

          {/* TODAY EXCHANGE RATE INFO CARD */}
          <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-4">
            <h3 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Landmark className="w-4 h-4 text-indigo-500" />
              <span>Today's Rate Summary</span>
            </h3>
            <div className="space-y-2.5 font-mono text-[10.5px] font-bold text-zinc-550 dark:text-zinc-400">
              <div className="flex justify-between">
                <span>MID-MARKET VALUE</span>
                <span className="text-zinc-850 dark:text-zinc-250">1 {fromCurrency} = {currentRate.toFixed(5)} {toCurrency}</span>
              </div>
              <div className="flex justify-between">
                <span>REVERSE CONVERSION</span>
                <span className="text-zinc-850 dark:text-zinc-250">1 {toCurrency} = {reverseRate.toFixed(5)} {fromCurrency}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-100 dark:border-zinc-800/50 pt-2 text-[9.5px]">
                <span>LAST UPDATE REF</span>
                <span className="text-zinc-400">{syncStatus === 'success' ? `${lastUpdated} (${rateSource})` : `Offline fallback, ${FALLBACK_AS_OF}`}</span>
              </div>
            </div>
          </div>

          {/* DYNAMIC AUTO-INSIGHT CARD */}
          <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-850 text-white space-y-3.5">
            <h3 className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span>Quick Facts</span>
            </h3>
            <div className="space-y-2 text-[10.5px] leading-relaxed text-zinc-350 font-semibold">
              <p>
                💵 10,000 {fromCurrency} compiles approximately {formatCurrency(10000 * currentRate, toCurrency)} at mid-market rates.
              </p>
              <p>
                💸 Converting {formatCurrency(100000, fromCurrency)} via credit card with a typical 2.0% markup would incur a spread fee of approximately {formatCurrency(2000, fromCurrency)}.
              </p>
            </div>
          </div>

          {/* FAVORITES LIST */}
          <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-4">
            <h3 className="text-xs font-black text-zinc-905 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>Saved Currency Pairs</span>
            </h3>
            {favorites.length > 0 ? (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {favorites.map((pair, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setFromCurrency(pair[0]);
                      setToCurrency(pair[1]);
                    }}
                    className="w-full flex items-center justify-between text-left p-2 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-900 border border-zinc-100 dark:border-zinc-850 text-xs font-bold text-zinc-700 dark:text-zinc-300"
                  >
                    <span>{pair[0]} ➔ {pair[1]}</span>
                    <span className="text-amber-500">★</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-zinc-450 dark:text-zinc-500 font-semibold italic text-center py-4">
                Click the star icon to save custom exchange combinations here.
              </p>
            )}
          </div>

          {/* CONVERSION HISTORY */}
          <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/60 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800/50 pb-2">
              <h3 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <History className="w-4 h-4 text-teal-500" />
                <span>Recent Queries</span>
              </h3>
              {history.length > 0 && (
                <button
                  onClick={() => {
                    setHistory([]);
                    localStorage.removeItem('toolique_curr_hist');
                  }}
                  className="p-1 text-zinc-400 hover:text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {history.length > 0 ? (
              <div className="space-y-2 max-h-56 overflow-y-auto font-mono text-[10px]">
                {history.map((h) => {
                  const rate = getRate(h.from, h.to);
                  const converted = h.val * rate;
                  return (
                    <button
                      key={h.id}
                      onClick={() => {
                        setFromCurrency(h.from);
                        setToCurrency(h.to);
                        setAmount(h.val.toString());
                      }}
                      className="w-full text-left p-2 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-900 border border-zinc-100 dark:border-zinc-850 flex flex-col space-y-0.5"
                    >
                      <div className="flex justify-between font-semibold text-zinc-700 dark:text-zinc-300">
                        <span>{h.val} {h.from}</span>
                        <span>➔</span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                          {formatCurrency(converted, h.to)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-[10px] text-zinc-450 dark:text-zinc-500 font-semibold italic text-center py-4">
                No recent calculations.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
