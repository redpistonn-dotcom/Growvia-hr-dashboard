"use client";
import Link from "next/link";
import { LeaveCalendar } from "@/components/leave-calendar";
import { usePortal } from "@/components/portal-shell";
import { Card, DayBadge, Empty, PageHeader, Person } from "@/components/ui";
import { useNow } from "@/components/use-now";
import { Workday } from "@/components/workday";
import { formatDate, formatDay, formatMonth, formatTime, monthOf, toTime } from "@/lib/dates";
import { attendanceKey, dayStatus, payrollEmployees } from "@/lib/hr-rules";
import { LeaveActions } from "./leave-actions";

/** Requests shown on the overview; the rest are one click away on the Leave page. */
const REQUESTS_SHOWN = 2;

const linkClass = "font-semibold text-brand hover:underline";

export function HrDashboard() {
  const { data } = usePortal();
  const { today, settings } = data;
  const time = toTime(useNow());
  const team = data.employees
    .filter((e) => e.status === "active")
    .map((employee) => ({
      employee,
      status: dayStatus(data, employee, today),
      record: data.attendance[attendanceKey(employee.id, today)],
    }));
  const count = (...statuses: string[]) => team.filter((t) => statuses.includes(t.status)).length;

  const present = count("present", "late");
  const onLeave = count("leave");
  const notIn = count("absent");
  const groups = [
    { label: "Present", value: present, colour: "bg-leaf" },
    { label: "On leave", value: onLeave, colour: "bg-blue" },
    { label: "Not in yet", value: notIn, colour: "bg-amber" },
    { label: "Day off", value: team.length - present - onLeave - notIn, colour: "bg-line" },
  ].filter((g) => g.label !== "Day off" || g.value > 0);

  const pending = data.leaves.filter((l) => l.status === "pending").sort((a, b) => a.from.localeCompare(b.from));
  const missed = Object.values(data.attendance).filter((r) => !r.out && r.date < today && r.date >= `${monthOf(today)}-01`);
  const month = monthOf(today);
  const toIssue = payrollEmployees(data, month).filter(
    (e) => !data.payslips.some((p) => p.employeeId === e.id && p.month === month),
  );
  const sheets = Object.values(data.timesheets).filter((t) => t.status === "submitted").length;
  const todo = [
    { label: "Timesheets to approve", value: sheets, href: "/hr/timesheets", action: "Review" },
    { label: "Missed punches this month", value: missed.length, href: "/hr/attendance", action: "Correct" },
    { label: `Payslips to issue, ${formatMonth(month)}`, value: toIssue.length, href: "/hr/payroll", action: "Prepare" },
  ];

  return (
    <>
      <PageHeader title="Overview" note={formatDay(today)} />

      <Card className="mb-4 md:p-6">
        <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
          <p>
            <span className="block text-5xl font-bold tracking-tight tabular-nums">{team.length}</span>
            <span className="text-muted">employees</span>
          </p>
          <dl className="flex flex-wrap gap-x-8 gap-y-3">
            {groups.map(({ label, value, colour }) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="flex items-center gap-2 text-muted">
                  <span className={`size-3 rounded-sm ${colour}`} />
                  {label}
                </dt>
                <dd className="text-3xl font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="mt-5 flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
          {groups.map(({ label, value, colour }) => (
            <span key={label} className={colour} style={{ flexGrow: value }} />
          ))}
        </div>
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_360px]">
        <LeaveCalendar leaves={data.leaves} team />

        <div className="grid gap-4">
          <Card title="To do">
            <ul>
              {todo.map(({ label, value, href, action }) => (
                <li
                  key={label}
                  className="flex items-center gap-3 border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0"
                >
                  <span className="w-8 text-xl font-bold tabular-nums">{value}</span>
                  <span className="flex-1 text-[15px]">{label}</span>
                  <Link href={href} className={linkClass}>
                    {action}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          <Card
            title="Leave waiting for you"
            action={
              <Link href="/hr/leave" className={linkClass}>
                {pending.length > REQUESTS_SHOWN ? `See all ${pending.length}` : "See all"}
              </Link>
            }
          >
            {pending.length === 0 && <Empty>No requests waiting.</Empty>}
            <ul>
              {pending.slice(0, REQUESTS_SHOWN).map((l) => {
                const name = data.employees.find((e) => e.id === l.employeeId)?.name ?? l.employeeId;
                return (
                  <li key={l.id} className="border-t border-line py-4 first:border-t-0 first:pt-0 last:pb-0">
                    <p className="font-medium">{name}</p>
                    <p className="text-sm text-muted">
                      {l.type}, {l.days} {l.days === 1 ? "day" : "days"} from {formatDate(l.from)}
                    </p>
                    <p className="mt-1 mb-3 text-[15px]">{l.reason}</p>
                    <LeaveActions request={l} name={name} />
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>

      <Card
        className="mt-4"
        title="Who is in today"
        action={
          <Link href="/hr/attendance" className={linkClass}>
            Open attendance
          </Link>
        }
      >
        <ul>
          {team.map(({ employee, status, record }) => (
            <li
              key={employee.id}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-t border-line py-2.5 first:border-t-0 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_80px_92px]"
            >
              <Person name={employee.name} detail={employee.designation} />
              <span className="hidden md:block">
                <Workday record={record} shift={settings.shift} now={record?.out ? undefined : time} />
              </span>
              <span className="hidden text-sm text-muted tabular-nums md:block">{record ? formatTime(record.in) : ""}</span>
              <span className="justify-self-end">
                <DayBadge status={status} isToday />
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
