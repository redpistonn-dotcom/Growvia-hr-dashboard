// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { createDemoData, DEMO_EMPLOYEE_ID } from "./demo-data.ts";
import { attendanceKey, computePay, dayStatus, leaveDays, leaveProblem, timeEntryProblem, timesheetKey } from "./hr-rules.ts";

const data = createDemoData("2026-06-17"); // a Wednesday
const employee = data.employees.find((e) => e.id === DEMO_EMPLOYEE_ID)!;

test("pay adds up and unpaid days are deducted", () => {
  const pay = computePay({
    monthlySalary: 60000,
    month: "2026-06",
    unpaidDays: 2,
    bonus: 1000,
    parts: data.settings.salaryParts,
  });
  assert.equal(pay.totalEarnings, 61000);
  assert.equal(pay.deductions.find((d) => d.name === "Unpaid days")?.amount, 4000);
  assert.equal(pay.net, pay.totalEarnings - pay.totalDeductions);
});

test("day status covers late, missed punch and future days", () => {
  const withPunch = (date: string, punch: { in: string; out?: string }) => ({
    ...data,
    attendance: { ...data.attendance, [attendanceKey(employee.id, date)]: { employeeId: employee.id, date, ...punch } },
  });
  assert.equal(dayStatus(withPunch("2026-06-16", { in: "09:15", out: "18:00" }), employee, "2026-06-16"), "present");
  assert.equal(dayStatus(withPunch("2026-06-16", { in: "09:16", out: "18:00" }), employee, "2026-06-16"), "late");
  assert.equal(dayStatus(withPunch("2026-06-16", { in: "09:00" }), employee, "2026-06-16"), "missed");
  assert.equal(dayStatus(withPunch("2026-06-17", { in: "09:00" }), employee, "2026-06-17"), "present");
  assert.equal(dayStatus(data, employee, "2026-06-18"), "none");
});

test("leave skips days off and is refused when invalid", () => {
  assert.equal(leaveDays("2026-06-20", "2026-06-22", data.settings), 2); // Sat to Mon, Sunday off
  const base = { type: "Casual leave", from: "2026-07-06", to: "2026-07-07", reason: "Family event" };
  assert.equal(leaveProblem(data, employee.id, base), null);
  assert.match(leaveProblem(data, employee.id, { ...base, to: "2026-07-01" })!, /before/);
  assert.match(leaveProblem(data, employee.id, { ...base, to: "2026-08-30" })!, /you have/);
  assert.match(leaveProblem(data, employee.id, { ...base, reason: " " })!, /reason/);
});

test("time entries respect the day limit and locked weeks", () => {
  const clean = { ...data, timeEntries: [], timesheets: {} };
  const entry = { employeeId: employee.id, date: "2026-06-16", projectId: "p1", hours: 8, note: "Build" };
  assert.equal(timeEntryProblem(clean, entry), null);
  assert.match(timeEntryProblem(clean, { ...entry, date: "2026-06-18" })!, /future/);
  assert.match(timeEntryProblem(clean, { ...entry, hours: 0 })!, /hours/);
  assert.match(timeEntryProblem({ ...clean, timeEntries: [{ ...entry, id: "a", hours: 20 }] }, entry)!, /24 hours/);
  const locked = { ...clean, timesheets: { [timesheetKey(employee.id, "2026-06-15")]: { status: "submitted" as const } } };
  assert.match(timeEntryProblem(locked, entry)!, /already submitted/);
});
