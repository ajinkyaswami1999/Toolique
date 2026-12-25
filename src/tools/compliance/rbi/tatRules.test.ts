import { describe, it, expect } from 'vitest';
import { TAT_CATEGORIES, computeTat } from './tatRules';

const byId = (id: string) => TAT_CATEGORIES.find((c) => c.id === id)!;

describe('TAT harmonisation', () => {
  it('UPI P2M is T+5 and P2P is T+1', () => {
    expect(byId('upi_p2m').tatDays).toBe(5);
    expect(byId('upi_p2p').tatDays).toBe(1);
  });
  it('all compensation is ₹100/day', () => {
    expect(TAT_CATEGORIES.every((c) => c.fixedDailyComp === 100)).toBe(true);
  });
  it('computes calendar-day delay', () => {
    const r = computeTat('2026-12-01', '2026-12-09', byId('upi_p2m'))!;
    expect(r.deadlineISO).toBe('2026-12-06');
    expect(r.delayDays).toBe(3);
    expect(r.compensation).toBe(300);
  });
  it('no compensation within TAT', () => {
    const r = computeTat('2026-12-01', '2026-12-02', byId('imps'))!;
    expect(r.delayDays).toBe(0);
    expect(r.isOverdue).toBe(false);
  });
  it('invalid dates', () => {
    expect(computeTat('', '2026-12-02', byId('imps'))).toBeNull();
  });
});
