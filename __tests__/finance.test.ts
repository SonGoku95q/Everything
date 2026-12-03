/// <reference types="jest" />
import { budgetStatus, dueDateInMonth, dueState, goalProgress, loanProgress, loanRemaining, monthlyNeeded, recurringStatus } from '../src/lib/finance';
import { addDays, addMonths, daysBetween, formatMonth, greeting, monthRange, relativeDay } from '../src/lib/dates';

describe('budgets', () => {
  it('is ok under 80%', () => {
    expect(budgetStatus(5_000, 10_000)).toMatchObject({ level: 'ok', left: 5_000, fill: 0.5 });
  });
  it('warns from 80% up to the limit', () => {
    expect(budgetStatus(8_000, 10_000).level).toBe('warn');
    expect(budgetStatus(10_000, 10_000).level).toBe('warn');
  });
  it('is over past the limit, with fill capped', () => {
    const s = budgetStatus(12_000, 10_000);
    expect(s.level).toBe('over');
    expect(s.left).toBe(-2_000);
    expect(s.fill).toBe(1);
  });
  it('handles a zero limit', () => {
    expect(budgetStatus(0, 0).level).toBe('ok');
    expect(budgetStatus(100, 0).level).toBe('over');
  });
});

describe('loans', () => {
  it('subtracts repayments', () => {
    expect(loanRemaining(100_000, [20_000, 30_000])).toBe(50_000);
    expect(loanRemaining(100_000, [])).toBe(100_000);
  });
  it('never goes negative', () => {
    expect(loanRemaining(100_000, [150_000])).toBe(0);
  });
  it('reports progress', () => {
    expect(loanProgress(100_000, 25_000)).toBe(0.75);
    expect(loanProgress(0, 0)).toBe(1);
  });
  it('knows when a due date is near or past', () => {
    expect(dueState(null, '2026-12-03')).toEqual({ kind: 'none' });
    expect(dueState('2026-12-01', '2026-12-03')).toEqual({ kind: 'overdue', days: 2 });
    expect(dueState('2026-12-03', '2026-12-03')).toEqual({ kind: 'soon', days: 0 });
    expect(dueState('2026-12-10', '2026-12-03')).toEqual({ kind: 'soon', days: 7 });
    expect(dueState('2026-12-20', '2026-12-03')).toEqual({ kind: 'later', days: 17 });
  });
});

describe('salary & recurring', () => {
  it('clamps day 31 to the end of short months', () => {
    expect(dueDateInMonth(31, '2027-02')).toBe('2027-02-28');
    expect(dueDateInMonth(31, '2028-02')).toBe('2028-02-29');
    expect(dueDateInMonth(31, '2026-04')).toBe('2026-04-30');
    expect(dueDateInMonth(5, '2026-12')).toBe('2026-12-05');
  });
  it('is upcoming before the day', () => {
    expect(recurringStatus(10, null, '2026-12-03')).toEqual({ kind: 'upcoming', dueDate: '2026-12-10', daysLeft: 7 });
  });
  it('is due on and after the day until marked', () => {
    expect(recurringStatus(3, null, '2026-12-03')).toEqual({ kind: 'due', dueDate: '2026-12-03', daysLate: 0 });
    expect(recurringStatus(1, '2026-11', '2026-12-03')).toEqual({ kind: 'due', dueDate: '2026-12-01', daysLate: 2 });
  });
  it('is paid once this month is marked', () => {
    expect(recurringStatus(1, '2026-12', '2026-12-03')).toEqual({ kind: 'paid' });
  });
});

describe('goals', () => {
  it('tracks progress', () => {
    expect(goalProgress(25_000, 100_000)).toEqual({ fill: 0.25, left: 75_000, done: false });
    expect(goalProgress(120_000, 100_000)).toEqual({ fill: 1, left: 0, done: true });
  });
  it('works out monthly saving to a deadline (inclusive of this month)', () => {
    expect(monthlyNeeded(0, 120_000, '2027-11-30', '2026-12-03')).toBe(10_000);
    expect(monthlyNeeded(0, 100_000, '2026-12-31', '2026-12-03')).toBe(100_000);
    expect(monthlyNeeded(100_000, 100_000, '2027-06-01', '2026-12-03')).toBe(0);
    expect(monthlyNeeded(0, 100_000, null, '2026-12-03')).toBeNull();
  });
});

describe('dates', () => {
  it('moves across months and years', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-12-01', '2026-12-03')).toBe(2);
  });
  it('builds month ranges', () => {
    expect(monthRange('2026-02')).toEqual({ start: '2026-02-01', end: '2026-02-28' });
    expect(formatMonth('2026-12')).toBe('December 2026');
  });
  it('describes days relative to today', () => {
    const now = new Date(2026, 11, 3);
    expect(relativeDay('2026-12-03', now)).toBe('Today');
    expect(relativeDay('2026-12-04', now)).toBe('Tomorrow');
    expect(relativeDay('2026-12-02', now)).toBe('Yesterday');
    expect(relativeDay('2026-12-06', now)).toBe('in 3 days');
    expect(relativeDay('2026-11-30', now)).toBe('3 days ago');
    expect(relativeDay('2026-12-25', now)).toBe('Fri, 25 Dec');
  });
  it('greets by time of day', () => {
    expect(greeting('Ali', new Date(2026, 11, 3, 8)).title).toBe('Good morning, Ali');
    expect(greeting('', new Date(2026, 11, 3, 19)).title).toBe('Good evening');
  });
});
