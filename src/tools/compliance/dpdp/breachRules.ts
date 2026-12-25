/**
 * DPDP Act 2023 / DPDP Rules 2025 personal data breach rules (pure logic).
 *
 * - Section 8(6): on a personal data breach the Data Fiduciary must intimate the
 *   Board AND each affected Data Principal. The Act has no severity threshold.
 * - Rule 7 (DPDP Rules 2025): intimation to each affected Data Principal without
 *   delay; to the Board, an initial intimation without delay and a detailed report
 *   within 72 hours of becoming aware (or a longer period allowed by the Board on
 *   a written request).
 * - Schedule to s.33: maximum penalties per item (the Board fixes the amount
 *   under s.33(2) having regard to nature, gravity, duration, mitigation etc.).
 */

export interface ScheduleItem {
  item: number;
  provision: string;
  description: string;
  maxCrore: number | null;
  maxLabel: string;
}

export const DPDP_PENALTY_SCHEDULE: ScheduleItem[] = [
  { item: 1, provision: 's.8(5)', description: 'Failure to take reasonable security safeguards to prevent a personal data breach', maxCrore: 250, maxLabel: '₹250 crore' },
  { item: 2, provision: 's.8(6)', description: 'Failure to intimate the Board or affected Data Principals of a personal data breach', maxCrore: 200, maxLabel: '₹200 crore' },
  { item: 3, provision: 's.9', description: 'Breach of additional obligations in relation to children', maxCrore: 200, maxLabel: '₹200 crore' },
  { item: 4, provision: 's.10', description: 'Breach of additional obligations of a Significant Data Fiduciary', maxCrore: 150, maxLabel: '₹150 crore' },
  { item: 5, provision: 's.15', description: 'Breach of duties of a Data Principal', maxCrore: null, maxLabel: '₹10,000' },
  { item: 6, provision: 's.32', description: 'Breach of a voluntary undertaking accepted by the Board', maxCrore: null, maxLabel: 'Up to the amount applicable to the original breach' },
  { item: 7, provision: 'Residual', description: 'Breach of any other provision of the Act or rules', maxCrore: 50, maxLabel: '₹50 crore' },
];

export const BOARD_DETAILED_REPORT_HOURS = 72;

export interface BreachDeadlines {
  /** ISO local datetime string (yyyy-MM-ddTHH:mm) of the 72-hour detailed-report deadline, or null. */
  boardDetailedReportDue: string | null;
  hoursRemaining: number | null;
}

/** Compute the Rule 7(2)(b) 72-hour deadline from the time the fiduciary became aware. */
export function computeBreachDeadlines(awareAt: string, now: Date = new Date()): BreachDeadlines {
  const t = Date.parse(awareAt);
  if (!awareAt || Number.isNaN(t)) return { boardDetailedReportDue: null, hoursRemaining: null };
  const due = new Date(t + BOARD_DETAILED_REPORT_HOURS * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const local = `${due.getFullYear()}-${pad(due.getMonth() + 1)}-${pad(due.getDate())}T${pad(due.getHours())}:${pad(due.getMinutes())}`;
  return { boardDetailedReportDue: local, hoursRemaining: Math.round(((due.getTime() - now.getTime()) / 3_600_000) * 10) / 10 };
}

export interface BreachFactors {
  hasFinancialData: boolean;
  hasAadhaarOrBiometrics: boolean;
  hasChildrenData: boolean;
  wasDataEncrypted: boolean;
  safeguardGapSuspected: boolean;
  notificationsDelayed: boolean;
}

/** Schedule items potentially engaged by the facts entered (indicative only). */
export function relevantScheduleItems(f: BreachFactors): ScheduleItem[] {
  const items = new Set<number>();
  if (f.safeguardGapSuspected || !f.wasDataEncrypted) items.add(1);
  if (f.notificationsDelayed) items.add(2);
  return DPDP_PENALTY_SCHEDULE.filter((s) => items.has(s.item));
}

/** Every personal data breach must be notified: the answer never depends on severity. */
export function isNotificationRequired(): true {
  return true;
}
