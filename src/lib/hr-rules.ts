// Pure HR rules (attendance, leave, pay). Move these to the NestJS API when it
// takes over: the server has to decide, the screens only display.
import { addDays, datesBetween, datesOfMonth, datesOfWeek, daysInMonth, fromISO, toMinutes, weekStartOf } from "./dates.ts";
import type {
  AttendanceRecord,
  DayStatus,
  Employee,
  LeaveRequest,
  PayBreakdown,
  PortalData,
  SalaryPart,
  Settings,
  TimeEntry,
  Timesheet,
} from "./types.ts";

export const attendanceKey = (employeeId: string, date: string) => `${employeeId}_${date}`;
export const payslipKey = (employeeId: string, month: string) => `${employeeId}_${month}`;

export const timesheetKey = (employeeId: string, weekStart: string) => `${employeeId}_${weekStart}`;

export const isWorkingDay = (date: string, settings: Settings) =>
  !settings.weeklyOff.includes(fromISO(date).getDay()) && !settings.holidays.some((h) => h.date === date);

export const isLate = (time: string, shift: Settings["shift"]) => toMinutes(time) > toMinutes(shift.start) + shift.graceMinutes;

export const workedMinutes = (record?: AttendanceRecord) =>
  record?.out ? Math.max(0, toMinutes(record.out) - toMinutes(record.in)) : 0;

export function dayStatus(data: PortalData, employee: Employee, date: string): DayStatus {
  if (date > data.today || date < employee.joiningDate) return "none";

  const record = data.attendance[attendanceKey(employee.id, date)];
  if (record) {
    if (!record.out && date < data.today) return "missed";
    return isLate(record.in, data.settings.shift) ? "late" : "present";
  }

  if (data.settings.holidays.some((h) => h.date === date)) return "holiday";
  if (!isWorkingDay(date, data.settings)) return "off";
  const onLeave = data.leaves.some(
    (l) => l.employeeId === employee.id && l.status === "approved" && l.from <= date && date <= l.to,
  );
  return onLeave ? "leave" : "absent";
}

export function monthSummary(data: PortalData, employee: Employee, month: string) {
  const count: Record<DayStatus, number> = {
    present: 0,
    late: 0,
    missed: 0,
    absent: 0,
    leave: 0,
    holiday: 0,
    off: 0,
    none: 0,
  };
  let minutes = 0;
  for (const date of datesOfMonth(month)) {
    count[dayStatus(data, employee, date)]++;
    minutes += workedMinutes(data.attendance[attendanceKey(employee.id, date)]);
  }
  // Today without a punch is "not in yet", so it is not an absence until the day is over.
  if (data.today.startsWith(month) && dayStatus(data, employee, data.today) === "absent") count.absent--;
  return { ...count, attended: count.present + count.late + count.missed, minutes };
}

export const leaveDays = (from: string, to: string, settings: Settings) =>
  datesBetween(from, to).filter((d) => isWorkingDay(d, settings)).length;

// ponytail: a request that crosses New Year counts fully in the year it starts.
export function leaveBalances(data: PortalData, employeeId: string, year = data.today.slice(0, 4)) {
  const mine = data.leaves.filter((l) => l.employeeId === employeeId && l.from.startsWith(year));
  const sum = (type: string, status: LeaveRequest["status"]) =>
    mine.filter((l) => l.type === type && l.status === status).reduce((n, l) => n + l.days, 0);

  return data.settings.leaveRules.map(({ type, daysPerYear }) => {
    const taken = sum(type, "approved");
    return { type, allowed: daysPerYear, taken, pending: sum(type, "pending"), left: daysPerYear - taken };
  });
}

/** Returns the reason a request cannot be sent, or null when it is fine. */
export function leaveProblem(
  data: PortalData,
  employeeId: string,
  request: Pick<LeaveRequest, "type" | "from" | "to" | "reason">,
): string | null {
  const { type, from, to, reason } = request;
  if (!from || !to) return "Choose the first and last day of leave.";
  if (to < from) return "The last day is before the first day.";
  if (to > addDays(from, 365)) return "A request can cover one year at most.";
  const days = leaveDays(from, to, data.settings);
  if (days === 0) return "Those dates are already days off.";

  const overlaps = data.leaves.some(
    (l) => l.employeeId === employeeId && l.status !== "rejected" && l.from <= to && from <= l.to,
  );
  if (overlaps) return "You already have a leave request for some of these dates.";

  const balance = leaveBalances(data, employeeId, from.slice(0, 4)).find((b) => b.type === type);
  const available = balance ? balance.left - balance.pending : 0;
  if (days > available) return `This needs ${days} days and you have ${Math.max(0, available)} ${type.toLowerCase()} left.`;
  if (!reason.trim()) return "Add a short reason so HR can decide.";
  return null;
}

export function computePay(input: {
  monthlySalary: number;
  month: string;
  unpaidDays: number;
  bonus: number;
  parts: SalaryPart[];
}): PayBreakdown {
  const { monthlySalary, month, unpaidDays, bonus, parts } = input;
  const lines = (kind: SalaryPart["kind"]) =>
    parts
      .filter((p) => p.kind === kind)
      .map((p) => ({
        name: p.name,
        amount: p.mode === "percent" ? Math.round((monthlySalary * p.value) / 100) : p.value,
      }));

  const earnings = lines("earning");
  if (bonus > 0) earnings.push({ name: "Bonus", amount: bonus });
  const deductions = lines("deduction");
  if (unpaidDays > 0) {
    deductions.push({ name: "Unpaid days", amount: Math.round((monthlySalary / daysInMonth(month)) * unpaidDays) });
  }

  const total = (items: { amount: number }[]) => items.reduce((n, i) => n + i.amount, 0);
  const totalEarnings = total(earnings);
  const totalDeductions = total(deductions);
  return { earnings, deductions, totalEarnings, totalDeductions, net: Math.max(0, totalEarnings - totalDeductions) };
}

/** What a month looks like for one employee before it is issued. */
export function draftPay(data: PortalData, employee: Employee, month: string) {
  const draft = data.payrollDrafts[payslipKey(employee.id, month)] ?? {
    unpaidDays: monthSummary(data, employee, month).absent,
    bonus: 0,
  };
  const pay = computePay({ ...draft, month, monthlySalary: employee.monthlySalary, parts: data.settings.salaryParts });
  return { ...draft, ...pay };
}

/** Active employees, plus anyone already paid, who had joined by the end of the month. */
export const payrollEmployees = (data: PortalData, month: string) =>
  data.employees.filter(
    (e) =>
      e.joiningDate.slice(0, 7) <= month &&
      (e.status === "active" || data.payslips.some((p) => p.employeeId === e.id && p.month === month)),
  );

/** Leave on one date, approved or still waiting. */
export const leavesOn = (leaves: LeaveRequest[], date: string) =>
  leaves.filter((l) => l.status !== "rejected" && l.from <= date && date <= l.to);

const MAX_HOURS_PER_DAY = 24;

export const totalHours = (entries: TimeEntry[]) => entries.reduce((n, e) => n + e.hours, 0);

export function weekTimesheet(data: PortalData, employeeId: string, weekStart: string) {
  const dates = datesOfWeek(weekStart);
  const entries = data.timeEntries.filter((e) => e.employeeId === employeeId && dates.includes(e.date));
  const sheet: Timesheet = data.timesheets[timesheetKey(employeeId, weekStart)] ?? { status: "draft" };
  const locked = sheet.status === "submitted" || sheet.status === "approved";
  return { ...sheet, dates, entries, locked, total: totalHours(entries) };
}

/** Returns the reason a time entry cannot be saved, or null when it is fine. */
export function timeEntryProblem(data: PortalData, entry: Omit<TimeEntry, "id"> & { id?: string }): string | null {
  if (!entry.date) return "Choose a date.";
  if (entry.date > data.today) return "You can't log time for a future day.";
  if (weekTimesheet(data, entry.employeeId, weekStartOf(entry.date)).locked) return "That week is already submitted.";
  if (!entry.projectId) return "Choose a project.";
  if (!(entry.hours > 0)) return "Enter how many hours you worked.";
  const others = data.timeEntries.filter((e) => e.employeeId === entry.employeeId && e.date === entry.date && e.id !== entry.id);
  if (totalHours(others) + entry.hours > MAX_HOURS_PER_DAY) return "That is more than 24 hours in one day.";
  if (!entry.note.trim()) return "Add a few words on what you worked on.";
  return null;
}
