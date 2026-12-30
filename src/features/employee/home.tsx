"use client";
import { CalendarPlus, ChevronRight, Timer, UserRound, Wallet } from "lucide-react";
import Link from "next/link";
import { LeaveCalendar } from "@/components/leave-calendar";
import { usePortal } from "@/components/portal-shell";
import { Button, Card, DayBadge, PageHeader, SheetBadge } from "@/components/ui";
import { WeekBars } from "@/components/week-bars";
import { useNow } from "@/components/use-now";
import { Workday, WorkdayScale } from "@/components/workday";
import { addDays, formatDay, formatDuration, formatTime, monthOf, toMinutes, toTime, weekStartOf } from "@/lib/dates";
import { attendanceKey, dayStatus, leaveBalances, monthSummary, weekTimesheet, workedMinutes } from "@/lib/hr-rules";
import { formatHours } from "@/lib/format";
import { punch } from "@/lib/store";

const RECENT_DAYS = 7;
const SHORTCUTS = [
  { href: "/employee/timesheet", label: "Log my hours", icon: Timer },
  { href: "/employee/leave", label: "Apply for leave", icon: CalendarPlus },
  { href: "/employee/payslips", label: "My payslips", icon: Wallet },
  { href: "/employee/profile", label: "My profile", icon: UserRound },
];

export function EmployeeHome() {
  const { data, me } = usePortal();
  const { today, settings } = data;
  const now = useNow();
  const time = toTime(now);
  const record = data.attendance[attendanceKey(me.id, today)];
  const working = record && !record.out;
  const minutesSoFar = record ? workedMinutes({ ...record, out: record.out ?? time }) : 0;

  const month = monthSummary(data, me, monthOf(today));
  const week = weekTimesheet(data, me.id, weekStartOf(today));
  const balances = leaveBalances(data, me.id);
  const total = (key: "taken" | "left") => balances.reduce((n, b) => n + b[key], 0);
  const stats = [
    { label: "Days present this month", value: month.attended },
    { label: "Leave taken this year", value: total("taken") },
    { label: "Leave balance", value: total("left") },
  ];
  const recent = Array.from({ length: RECENT_DAYS }, (_, i) => addDays(today, -i - 1)).filter(
    (date) => dayStatus(data, me, date) !== "none",
  );

  const headline = !record
    ? "You haven't punched in yet"
    : working
      ? `Working since ${formatTime(record.in)}`
      : `Done for today, ${formatDuration(minutesSoFar)} worked`;

  return (
    <>
      <PageHeader title={`Hello, ${me.name.split(" ")[0]}`} note={formatDay(today)} />

      <Card className="mb-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">{headline}</h2>
            <p className="mt-1 text-muted tabular-nums">
              {record
                ? `In ${formatTime(record.in)}, out ${formatTime(record.out)}`
                : `Your day starts at ${formatTime(settings.shift.start)}`}
              {working && toMinutes(time) > toMinutes(record.in) && `, ${formatDuration(minutesSoFar)} so far`}
            </p>
          </div>
          {!record?.out && (
            <Button
              onClick={() => punch(me.id)}
              variant={working ? "secondary" : "primary"}
              className="w-full sm:w-auto sm:min-w-36"
            >
              {working ? "Punch out" : "Punch in"}
            </Button>
          )}
        </div>
        <div className="mt-5">
          <Workday record={record} shift={settings.shift} now={record?.out ? undefined : time} tall />
          <WorkdayScale shift={settings.shift} />
        </div>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-4">
          <Card
            title="This week's timesheet"
            action={
              <Link href="/employee/timesheet" className="font-semibold text-brand hover:underline">
                Open
              </Link>
            }
          >
            <WeekBars dates={week.dates} entries={week.entries} />
            <p className="mt-3 flex items-center gap-3">
              <span className="text-xl font-bold tabular-nums">{formatHours(week.total)}</span>
              <SheetBadge status={week.status} />
            </p>
          </Card>
          <Card
            title="Recent attendance"
            action={
              <Link href="/employee/attendance" className="font-semibold text-brand hover:underline">
                See all
              </Link>
            }
          >
            <ul>
              {recent.map((date) => {
                const day = data.attendance[attendanceKey(me.id, date)];
                return (
                  <li
                    key={date}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0"
                  >
                    <span className="flex flex-1 flex-col sm:flex-row sm:items-baseline sm:gap-4">
                      <span className="w-28 font-medium">{formatDay(date)}</span>
                      <span className="text-sm text-muted tabular-nums">
                        {day ? `${formatTime(day.in)} to ${formatTime(day.out)}` : ""}
                      </span>
                    </span>
                    <DayBadge status={dayStatus(data, me, date)} />
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card className="p-2 md:p-2">
            <nav aria-label="Shortcuts">
              {SHORTCUTS.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex min-h-12 items-center gap-3 rounded-lg px-3 font-medium hover:bg-brand-soft hover:text-brand-dark"
                >
                  <Icon size={19} className="text-brand" aria-hidden />
                  {label}
                  <ChevronRight size={18} className="ml-auto text-muted" aria-hidden />
                </Link>
              ))}
            </nav>
          </Card>
        </div>
        <div className="grid gap-4">
          <Card>
            <dl className="space-y-3">
              {stats.map(({ label, value }) => (
                <div key={label} className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-2xl font-bold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <LeaveCalendar leaves={data.leaves.filter((l) => l.employeeId === me.id)} compact title="My leave" />
        </div>
      </div>
    </>
  );
}
