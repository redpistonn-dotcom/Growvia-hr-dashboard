"use client";
import { Download } from "lucide-react";
import { useState } from "react";
import { usePortal } from "@/components/portal-shell";
import { Button, Card, Empty, Field, inputClass, PageHeader } from "@/components/ui";
import { addMonths, formatMonth, monthOf } from "@/lib/dates";
import { downloadCsv, formatMoney } from "@/lib/format";
import { leaveBalances, monthSummary, payrollEmployees } from "@/lib/hr-rules";

type Bar = { label: string; value: number; text: string };

function Bars({ bars, max }: { bars: Bar[]; max?: number }) {
  const top = max ?? Math.max(1, ...bars.map((b) => b.value));
  if (bars.length === 0) return <Empty>Nothing to report for this month.</Empty>;
  return (
    <ul className="space-y-3">
      {bars.map((bar) => (
        <li key={bar.label}>
          <div className="mb-1 flex justify-between gap-4 text-[15px]">
            <span>{bar.label}</span>
            <span className="font-semibold tabular-nums">{bar.text}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-sm bg-canvas">
            <div className="h-full rounded-sm bg-leaf" style={{ width: `${Math.min(100, (bar.value / top) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Reports() {
  const { data } = usePortal();
  const thisMonth = monthOf(data.today);
  const [month, setMonth] = useState(thisMonth);
  const active = data.employees.filter((e) => e.status === "active");
  const departments = [...new Set(active.map((e) => e.department))].sort();

  const attendance = active
    .filter((e) => e.joiningDate.slice(0, 7) <= month)
    .map((employee) => ({ employee, ...monthSummary(data, employee, month) }));
  const attendanceBars = departments.flatMap((department) => {
    const rows = attendance.filter((r) => r.employee.department === department);
    const attended = rows.reduce((n, r) => n + r.attended, 0);
    const expected = attended + rows.reduce((n, r) => n + r.absent + r.leave, 0);
    if (!expected) return [];
    const percent = Math.round((attended / expected) * 100);
    return [{ label: department, value: percent, text: `${percent}%` }];
  });

  const issued = data.payslips.filter((p) => p.month === month);
  const payrollBars = departments.flatMap((department) => {
    const ids = data.employees.filter((e) => e.department === department).map((e) => e.id);
    const value = issued.filter((p) => ids.includes(p.employeeId)).reduce((n, p) => n + p.net, 0);
    return value ? [{ label: department, value, text: formatMoney(value) }] : [];
  });

  const headcountBars = departments.map((department) => {
    const value = active.filter((e) => e.department === department).length;
    return { label: department, value, text: String(value) };
  });

  const balances = active.map((employee) => ({ employee, types: leaveBalances(data, employee.id) }));
  const leaveBars = data.settings.leaveRules.map(({ type }) => {
    const value = balances.reduce((n, b) => n + (b.types.find((t) => t.type === type)?.taken ?? 0), 0);
    return { label: type, value, text: `${value} days` };
  });

  const exports = {
    attendance: () =>
      downloadCsv(`attendance-${month}.csv`, [
        ["Employee ID", "Name", "Department", "Days present", "Late", "Missed punches", "On leave", "Absent", "Hours worked"],
        ...attendance.map((r) => [
          r.employee.id,
          r.employee.name,
          r.employee.department,
          r.attended,
          r.late,
          r.missed,
          r.leave,
          r.absent,
          (r.minutes / 60).toFixed(1),
        ]),
      ]),
    payroll: () =>
      downloadCsv(`payroll-${month}.csv`, [
        ["Employee ID", "Name", "Unpaid days", "Earnings", "Deductions", "Net pay", "Issued on"],
        ...payrollEmployees(data, month).flatMap((e) => {
          const p = issued.find((slip) => slip.employeeId === e.id);
          return p ? [[e.id, e.name, p.unpaidDays, p.totalEarnings, p.totalDeductions, p.net, p.issuedOn]] : [];
        }),
      ]),
    employees: () =>
      downloadCsv("employees.csv", [
        ["Employee ID", "Name", "Email", "Designation", "Department", "Employment type", "Manager", "Joining date", "Status"],
        ...data.employees.map((e) => [
          e.id,
          e.name,
          e.email,
          e.designation,
          e.department,
          e.employmentType,
          e.manager,
          e.joiningDate,
          e.status,
        ]),
      ]),
    leave: () =>
      downloadCsv(`leave-${data.today.slice(0, 4)}.csv`, [
        ["Employee ID", "Name", "Leave type", "Allowed", "Taken", "Pending", "Left"],
        ...balances.flatMap(({ employee, types }) =>
          types.map((t) => [employee.id, employee.name, t.type, t.allowed, t.taken, t.pending, t.left]),
        ),
      ]),
  };
  const exportButton = (name: keyof typeof exports, disabled = false) => (
    <Button small variant="secondary" disabled={disabled} onClick={exports[name]} aria-label={`Download ${name} CSV`}>
      <Download size={16} aria-hidden /> CSV
    </Button>
  );

  return (
    <>
      <PageHeader title="Reports">
        <Field label="Month">
          <select className={inputClass} value={month} onChange={(e) => setMonth(e.target.value)}>
            {[0, -1, -2, -3]
              .map((n) => addMonths(thisMonth, n))
              .map((m) => (
                <option key={m} value={m}>
                  {formatMonth(m)}
                </option>
              ))}
          </select>
        </Field>
      </PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="Attendance rate" action={exportButton("attendance")}>
          <p className="mb-4 text-sm text-muted">Working days attended in {formatMonth(month)}</p>
          <Bars bars={attendanceBars} max={100} />
        </Card>
        <Card title="Payroll" action={exportButton("payroll", issued.length === 0)}>
          <p className="mb-4 text-sm text-muted">Net pay issued for {formatMonth(month)}</p>
          <Bars bars={payrollBars} />
        </Card>
        <Card title="Employees" action={exportButton("employees")}>
          <p className="mb-4 text-sm text-muted">Active people by department today</p>
          <Bars bars={headcountBars} />
        </Card>
        <Card title="Leave" action={exportButton("leave")}>
          <p className="mb-4 text-sm text-muted">Approved days in {data.today.slice(0, 4)}, all employees</p>
          <Bars bars={leaveBars} />
        </Card>
      </div>
    </>
  );
}
