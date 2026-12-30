"use client";
// Stand-in for the NestJS API: everything lives in this browser. Screens only use
// the hooks and functions exported here, so replacing their bodies with API calls
// connects the backend without touching the screens.
import { useSyncExternalStore } from "react";
import { toISO, toTime } from "./dates.ts";
import { DEMO_ACCOUNTS } from "./demo-accounts.ts";
import { createDemoData } from "./demo-data.ts";
import { attendanceKey, draftPay, leaveDays, payslipKey, timesheetKey } from "./hr-rules.ts";
import type {
  AttendanceRecord,
  Employee,
  EmployeeDocument,
  LeaveRequest,
  PayrollDraft,
  PortalData,
  Role,
  Settings,
  TimeEntry,
  Timesheet,
} from "./types.ts";

const DATA_KEY = "growvia-demo-data-v2";
// Session is per tab, so HR and an employee can be open side by side.
const SESSION_KEY = "growvia-demo-session";

let data: PortalData | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function save(next: PortalData) {
  data = next;
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(next));
  } catch (err) {
    console.error("[save] demo data kept in memory only", err);
  }
  notify();
}

function getData(): PortalData {
  if (data) return data;
  const today = toISO(new Date());
  try {
    const stored = JSON.parse(localStorage.getItem(DATA_KEY) ?? "null") as PortalData | null;
    // Demo records are relative to today, so a new day starts fresh.
    if (stored?.today === today) return (data = stored);
  } catch (err) {
    console.error("[getData] stored demo data unreadable, starting fresh", err);
  }
  data = createDemoData(today);
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("[getData] demo data kept in memory only", err);
  }
  return data;
}

function subscribe(listener: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== DATA_KEY) return;
    data = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Null while the page is being prepared on the server. */
export const usePortalData = () => useSyncExternalStore(subscribe, getData, () => null);

export const useSessionId = () =>
  useSyncExternalStore(
    subscribe,
    () => sessionStorage.getItem(SESSION_KEY),
    () => null,
  );

const update = (change: (current: PortalData) => Partial<PortalData>) => {
  const current = getData();
  save({ ...current, ...change(current) });
};
const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

// Session
export function signIn(username: string, password: string): Employee | null {
  const account = DEMO_ACCOUNTS.find((a) => a.username === username.trim().toLowerCase() && a.password === password);
  const employee = getData().employees.find((e) => e.id === account?.employeeId && e.status === "active");
  if (!employee) return null;
  sessionStorage.setItem(SESSION_KEY, employee.id);
  notify();
  return employee;
}

export function signOut() {
  sessionStorage.removeItem(SESSION_KEY);
  notify();
}

// Attendance
export function saveAttendance(record: AttendanceRecord) {
  update((d) => ({ attendance: { ...d.attendance, [attendanceKey(record.employeeId, record.date)]: record } }));
}

export function punch(employeeId: string) {
  const now = new Date();
  const { attendance, today } = getData();
  const record = attendance[attendanceKey(employeeId, today)];
  if (record?.out) return;
  saveAttendance(record ? { ...record, out: toTime(now) } : { employeeId, date: today, in: toTime(now) });
}

// Leave
export function applyLeave(request: Pick<LeaveRequest, "employeeId" | "type" | "from" | "to" | "reason">) {
  update((d) => ({
    leaves: [
      {
        ...request,
        id: newId("L"),
        days: leaveDays(request.from, request.to, d.settings),
        status: "pending",
        appliedOn: d.today,
      },
      ...d.leaves,
    ],
  }));
}

export function decideLeave(id: string, status: "approved" | "rejected", decisionNote?: string) {
  update((d) => ({ leaves: d.leaves.map((l) => (l.id === id ? { ...l, status, decisionNote } : l)) }));
}

// Timesheets
export function saveTimeEntry(entry: Omit<TimeEntry, "id"> & { id?: string }) {
  const saved = { ...entry, id: entry.id ?? newId("T") };
  update((d) => ({
    timeEntries: entry.id ? d.timeEntries.map((e) => (e.id === entry.id ? saved : e)) : [...d.timeEntries, saved],
  }));
}

export const deleteTimeEntry = (id: string) => update((d) => ({ timeEntries: d.timeEntries.filter((e) => e.id !== id) }));

export const submitTimesheet = (employeeId: string, weekStart: string) =>
  update((d) => ({
    timesheets: { ...d.timesheets, [timesheetKey(employeeId, weekStart)]: { status: "submitted", submittedOn: d.today } },
  }));

export const reviewTimesheet = (employeeId: string, weekStart: string, review: Pick<Timesheet, "status" | "returnNote">) =>
  update((d) => {
    const key = timesheetKey(employeeId, weekStart);
    return { timesheets: { ...d.timesheets, [key]: { ...d.timesheets[key], ...review } } };
  });

// Employees
export function saveEmployee(employee: Omit<Employee, "id"> & { id?: string }): string {
  const { employees } = getData();
  const highest = Math.max(0, ...employees.map((e) => Number(e.id.replace("GV-", ""))));
  const id = employee.id ?? `GV-${String(highest + 1).padStart(3, "0")}`;
  const saved = { ...employee, id };
  update((d) => ({
    employees: employee.id ? d.employees.map((e) => (e.id === id ? saved : e)) : [...d.employees, saved],
  }));
  return id;
}

export const setEmployeeStatus = (id: string, status: Employee["status"]) =>
  update((d) => ({ employees: d.employees.map((e) => (e.id === id ? { ...e, status } : e)) }));

export const setEmployeeRole = (id: string, role: Role) =>
  update((d) => ({ employees: d.employees.map((e) => (e.id === id ? { ...e, role } : e)) }));

// Payroll
export const savePayrollDraft = (employeeId: string, month: string, draft: PayrollDraft) =>
  update((d) => ({ payrollDrafts: { ...d.payrollDrafts, [payslipKey(employeeId, month)]: draft } }));

export function issuePayslips(employeeIds: string[], month: string) {
  update((d) => {
    const issued = d.employees
      .filter((e) => employeeIds.includes(e.id) && !d.payslips.some((p) => p.employeeId === e.id && p.month === month))
      .map((e) => {
        const { earnings, deductions, totalEarnings, totalDeductions, net, unpaidDays } = draftPay(d, e, month);
        return {
          id: payslipKey(e.id, month),
          employeeId: e.id,
          month,
          issuedOn: d.today,
          earnings,
          deductions,
          totalEarnings,
          totalDeductions,
          net,
          unpaidDays,
        };
      });
    return { payslips: [...d.payslips, ...issued] };
  });
}

// Documents and settings
export const addDocument = (document: Pick<EmployeeDocument, "employeeId" | "type" | "fileName">) =>
  update((d) => ({ documents: [{ ...document, id: newId("D"), addedOn: d.today }, ...d.documents] }));

export const saveSettings = (settings: Partial<Settings>) => update((d) => ({ settings: { ...d.settings, ...settings } }));

export const resetDemo = () => save(createDemoData(toISO(new Date())));
