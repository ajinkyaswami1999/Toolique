import { addDays, diffYMD, formatISODate, parseISODate } from '../../../utils/dates';

/**
 * RBI circular DPSS.CO.PD No.629/02.01.014/2019-20 dated 20 Sep 2019
 * ("Harmonisation of Turn Around Time (TAT) and customer compensation for failed
 * transactions using authorised Payment Systems"). T is the day of the
 * transaction and refers to the CALENDAR date; R is the day the reversal is
 * concluded and funds reach the customer. Compensation is ₹100 per day of delay
 * beyond the TAT and is to be paid without the customer having to complain.
 */
export interface TatCategory {
  id: string;
  channel: string;
  scenario: string;
  tatSla: string;
  tatDays: number;
  compensationRule: string;
  fixedDailyComp: number;
}

const cat = (id: string, channel: string, scenario: string, tatDays: number): TatCategory => ({
  id,
  channel,
  scenario,
  tatSla: `T + ${tatDays} day${tatDays === 1 ? '' : 's'} (calendar)`,
  tatDays,
  compensationRule: `₹100 per day of delay beyond T + ${tatDays}`,
  fixedDailyComp: 100,
});

export const TAT_CATEGORIES: TatCategory[] = [
  cat('atm_cash', 'ATM / Micro-ATM', 'Account debited but cash not dispensed', 5),
  cat('card_to_card', 'Card to card transfer', 'Card account debited but beneficiary card account not credited', 1),
  cat('pos', 'Card at PoS (card present, incl. cash at PoS)', 'Account debited but confirmation not received at merchant location', 5),
  cat('cnp', 'Card not present (e-commerce)', "Account debited but confirmation not received at merchant's system", 5),
  cat('imps', 'IMPS', 'Account debited but beneficiary account not credited', 1),
  cat('upi_p2p', 'UPI - funds transfer', 'Account debited but beneficiary account not credited', 1),
  cat('upi_p2m', 'UPI - payment to merchant', 'Account debited but transaction confirmation not received at merchant location', 5),
  cat('aeps_merchant', 'Aadhaar Enabled Payments (incl. Aadhaar Pay) - merchant', 'Account debited but confirmation not received at merchant location', 5),
  cat('aeps_transfer', 'Aadhaar Enabled Payments - transfer', 'Account debited but beneficiary account not credited', 1),
  cat('apbs', 'Aadhaar Payment Bridge System (APBS)', "Delay in crediting beneficiary's account", 1),
  cat('nach_credit', 'NACH', "Delay in crediting beneficiary's account or reversal of amount", 1),
  cat('nach_mandate', 'NACH - revoked mandate', 'Account debited despite revocation of debit mandate with the bank', 1),
  cat('ppi_onus', 'PPI (card / wallet) - on-us', "Beneficiary's PPI not credited, or PPI debited but confirmation not received at merchant", 1),
];

export interface TatResult {
  deadlineISO: string;
  delayDays: number;
  compensation: number;
  isOverdue: boolean;
}

/** Deadline = T + tatDays (calendar); delay = calendar days from deadline to R. */
export function computeTat(transactionISO: string, resolvedISO: string, category: TatCategory): TatResult | null {
  const t = parseISODate(transactionISO);
  const r = parseISODate(resolvedISO);
  if (!t || !r) return null;
  const deadline = addDays(t, category.tatDays);
  const diff = diffYMD(deadline, r);
  const delayDays = diff.negative ? 0 : diff.totalDays;
  return {
    deadlineISO: formatISODate(deadline),
    delayDays,
    compensation: delayDays * category.fixedDailyComp,
    isOverdue: delayDays > 0,
  };
}
