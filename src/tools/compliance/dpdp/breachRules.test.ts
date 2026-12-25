import { describe, it, expect } from 'vitest';
import { computeBreachDeadlines, relevantScheduleItems, DPDP_PENALTY_SCHEDULE, isNotificationRequired } from './breachRules';

describe('DPDP breach rules', () => {
  it('always requires notification', () => {
    expect(isNotificationRequired()).toBe(true);
  });

  it('computes 72-hour Board report deadline', () => {
    const d = computeBreachDeadlines('2026-12-20T10:00', new Date('2026-12-20T10:00'));
    expect(d.boardDetailedReportDue).toBe('2026-12-23T10:00');
    expect(d.hoursRemaining).toBe(72);
  });

  it('handles empty input', () => {
    expect(computeBreachDeadlines('').boardDetailedReportDue).toBeNull();
  });

  it('schedule ceilings match the Act', () => {
    const byItem = Object.fromEntries(DPDP_PENALTY_SCHEDULE.map((s) => [s.item, s.maxLabel]));
    expect(byItem[1]).toBe('₹250 crore');
    expect(byItem[2]).toBe('₹200 crore');
    expect(byItem[3]).toBe('₹200 crore');
    expect(byItem[4]).toBe('₹150 crore');
    expect(byItem[5]).toBe('₹10,000');
    expect(byItem[7]).toBe('₹50 crore');
  });

  it('maps facts to schedule items', () => {
    const items = relevantScheduleItems({
      hasFinancialData: false, hasAadhaarOrBiometrics: false, hasChildrenData: false,
      wasDataEncrypted: false, safeguardGapSuspected: false, notificationsDelayed: true,
    }).map((i) => i.item);
    expect(items).toEqual([1, 2]);
  });
});
