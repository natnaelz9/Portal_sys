export const ANNUAL_LEAVE_DAYS = 16.5;

export type LeaveSlice = {
  days?: unknown;
  startDate: Date | string;
  endDate: Date | string;
  status: string;
};

export function roundLeaveDays(value: number) {
  return Math.round(value * 10) / 10;
}

export function utcDay(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function inclusiveLeaveDays(start: Date | string, end: Date | string) {
  const span = utcDay(end).getTime() - utcDay(start).getTime();
  return Math.round(span / 86_400_000) + 1;
}

export function leaveDayCount(leave: LeaveSlice) {
  const stored = Number(leave.days ?? 0);
  if (stored > 0) return stored;
  return inclusiveLeaveDays(leave.startDate, leave.endDate);
}

export function leaveBalance(leaves: LeaveSlice[], year = new Date().getUTCFullYear()) {
  let used = 0;
  let pending = 0;
  for (const leave of leaves) {
    if (utcDay(leave.startDate).getUTCFullYear() !== year) continue;
    const days = leaveDayCount(leave);
    if (leave.status === 'APPROVED') used += days;
    else if (leave.status === 'PENDING') pending += days;
  }
  used = roundLeaveDays(used);
  pending = roundLeaveDays(pending);
  return {
    year,
    entitlement: ANNUAL_LEAVE_DAYS,
    used,
    pending,
    remaining: roundLeaveDays(ANNUAL_LEAVE_DAYS - used - pending),
  };
}

export function parseRequestedDays(start: string, end: string, raw?: string) {
  const startDate = utcDay(start);
  const endDate = utcDay(end);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new Error('Choose a start date and an end date');
  }
  if (endDate.getTime() < startDate.getTime()) {
    throw new Error('The end date must be on or after the start date');
  }
  const span = inclusiveLeaveDays(startDate, endDate);
  const trimmed = raw?.trim();
  if (trimmed && !/^\d+(\.\d)?$/.test(trimmed)) {
    throw new Error('Leave days can use one decimal place, such as 0.5');
  }
  const days = trimmed ? Number(trimmed) : span;
  if (!Number.isFinite(days) || days <= 0) {
    throw new Error('Leave days must be greater than zero');
  }
  const rounded = roundLeaveDays(days);
  if (rounded > span) {
    throw new Error(`This date range is ${span} day${span === 1 ? '' : 's'}. Requested days cannot be higher.`);
  }
  return { startDate, endDate, days: rounded, year: startDate.getUTCFullYear() };
}
