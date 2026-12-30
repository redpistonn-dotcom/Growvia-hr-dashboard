"use client";
import { useState } from "react";
import { usePortal } from "@/components/portal-shell";
import { Card, DAY_STATUS, DayBadge, Stepper } from "@/components/ui";
import { addMonths, datesOfMonth, formatDay, formatDuration, formatMonth, formatTime, fromISO, monthOf } from "@/lib/dates";
import { attendanceKey, dayStatus, monthSummary } from "@/lib/hr-rules";
import type { DayStatus, Employee } from "@/lib/types";

const CELL: Record<DayStatus, string> = {
  present: "bg-brand-soft text-brand-dark",
  late: "bg-amber-soft text-amber-ink",
  missed: "bg-red-soft text-red-ink",
  absent: "bg-red-soft text-red-ink",
  leave: "bg-blue-soft text-blue-ink",
  holiday: "bg-canvas text-muted",
  off: "bg-canvas text-muted",
  none: "text-muted/70",
};
const SHORT: Record<DayStatus, string> = {
  present: "",
  late: "",
  missed: "No out",
  absent: "Absent",
  leave: "Leave",
  holiday: "Holiday",
  off: "Off",
  none: "",
};
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** One employee's attendance for a month, with totals. */
export function MonthGrid({ employee }: { employee: Employee }) {
  const { data } = usePortal();
  const [month, setMonth] = useState(monthOf(data.today));
  const [selected, setSelected] = useState(data.today);
  const dates = datesOfMonth(month);
  const leadingBlanks = (fromISO(dates[0]).getDay() + 6) % 7;
  const summary = monthSummary(data, employee, month);
  const totals: [string, string | number][] = [
    ["Days present", summary.attended],
    ["Late", summary.late],
    ["On leave", summary.leave],
    ["Absent", summary.absent],
    ["Hours worked", formatDuration(summary.minutes)],
  ];
  const step = (count: number) => {
    const next = addMonths(month, count);
    setMonth(next);
    setSelected(next === monthOf(data.today) ? data.today : `${next}-01`);
  };
  const selectedRecord = data.attendance[attendanceKey(employee.id, selected)];

  return (
    <Card
      title={formatMonth(month)}
      action={
        <Stepper
          unit="month"
          previous={month > monthOf(employee.joiningDate)}
          next={month < monthOf(data.today)}
          onPrevious={() => step(-1)}
          onNext={() => step(1)}
        />
      }
    >
      <dl className="mb-5 flex flex-wrap gap-x-8 gap-y-3">
        {totals.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid grid-cols-7 gap-1 md:gap-1.5">
        {WEEKDAYS.map((day) => (
          <span key={day} className="pb-1 text-center text-sm text-muted">
            {day}
          </span>
        ))}
        {Array.from({ length: leadingBlanks }, (_, i) => (
          <span key={i} />
        ))}
        {dates.map((date) => {
          const raw = dayStatus(data, employee, date);
          const isToday = date === data.today;
          const status = isToday && raw === "absent" ? "none" : raw;
          const record = data.attendance[attendanceKey(employee.id, date)];
          const label = record
            ? `${DAY_STATUS[status].label}, in ${formatTime(record.in)}, out ${formatTime(record.out)}`
            : DAY_STATUS[status].label;
          return (
            <button
              key={date}
              type="button"
              aria-pressed={date === selected}
              onClick={() => setSelected(date)}
              className={`min-h-12 rounded-md p-1.5 text-left align-top md:min-h-19 md:p-2 ${CELL[status]} ${date === selected ? "ring-2 ring-brand" : isToday ? "ring-1 ring-field" : ""}`}
            >
              <span className="block text-sm font-semibold tabular-nums">{Number(date.slice(8))}</span>
              <span className="sr-only">{label}</span>
              <span aria-hidden className="hidden text-sm leading-snug md:block">
                {record?.out ? (
                  <>
                    {record.in}
                    <br />
                    {record.out}
                  </>
                ) : record ? (
                  <>
                    {record.in}
                    <br />
                    {SHORT[status]}
                  </>
                ) : (
                  SHORT[status]
                )}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-canvas px-4 py-3" aria-live="polite">
        <span className="font-semibold">{formatDay(selected)}</span>
        <span className="text-muted tabular-nums">
          {selectedRecord
            ? `${formatTime(selectedRecord.in)} to ${formatTime(selectedRecord.out)}`
            : selected > data.today
              ? "Not here yet"
              : "No punches"}
        </span>
        {selected <= data.today && (
          <span className="ml-auto">
            <DayBadge status={dayStatus(data, employee, selected)} isToday={selected === data.today} />
          </span>
        )}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
        {[
          ["Present", "bg-brand-soft"],
          ["Late", "bg-amber-soft"],
          ["Absent or missed punch", "bg-red-soft"],
          ["On leave", "bg-blue-soft"],
          ["Day off", "bg-canvas"],
        ].map(([label, colour]) => (
          <li key={label} className="flex items-center gap-2">
            <span className={`size-3.5 rounded-sm border border-ink/10 ${colour}`} /> {label}
          </li>
        ))}
      </ul>
    </Card>
  );
}
