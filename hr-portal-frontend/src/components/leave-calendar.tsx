"use client";
import { useState } from "react";
import { usePortal } from "@/components/portal-shell";
import { Card, LeaveBadge, Stepper } from "@/components/ui";
import { addMonths, datesOfMonth, formatDay, formatMonth, fromISO, monthOf } from "@/lib/dates";
import { isWorkingDay, leavesOn } from "@/lib/hr-rules";
import type { LeaveRequest } from "@/lib/types";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MAX_NAMES = 2;

/**
 * Month view of leave and holidays. HR passes everyone's leave with `team`;
 * employees pass only their own, because colleagues' leave is private.
 */
export function LeaveCalendar({
  leaves,
  team,
  compact,
  title = "Leave calendar",
}: {
  leaves: LeaveRequest[];
  team?: boolean;
  /** Dots instead of names, for overviews and side columns. Phones always use dots. */
  compact?: boolean;
  title?: string;
}) {
  const { data } = usePortal();
  const [month, setMonth] = useState(monthOf(data.today));
  const [selected, setSelected] = useState(data.today);
  const dates = datesOfMonth(month);
  const leadingBlanks = (fromISO(dates[0]).getDay() + 6) % 7;
  const { holidays } = data.settings;

  const nameOf = (l: LeaveRequest) => data.employees.find((e) => e.id === l.employeeId)?.name ?? l.employeeId;
  const labelOf = (l: LeaveRequest) => (team ? nameOf(l).split(" ")[0] : l.type);
  // Leave does not use up days off, so it is not drawn on them.
  const awayOn = (date: string) => (isWorkingDay(date, data.settings) ? leavesOn(leaves, date) : []);
  const holidayOn = (date: string) => holidays.find((h) => h.date === date);

  const step = (count: number) => {
    const next = addMonths(month, count);
    setMonth(next);
    setSelected(next === monthOf(data.today) ? data.today : `${next}-01`);
  };
  const selectedAway = awayOn(selected);
  const selectedHoliday = holidayOn(selected);
  const wide = compact ? "hidden" : "hidden md:block";
  const small = compact ? "" : "md:hidden";

  return (
    <Card title={title} action={<Stepper unit="month" previous next onPrevious={() => step(-1)} onNext={() => step(1)} />}>
      <p className="-mt-2 mb-3 font-medium text-muted">{formatMonth(month)}</p>
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((day) => (
          <span key={day} className="pb-1 text-center text-sm text-muted">
            {day}
          </span>
        ))}
        {Array.from({ length: leadingBlanks }, (_, i) => (
          <span key={i} />
        ))}
        {dates.map((date) => {
          const away = awayOn(date);
          const holiday = holidayOn(date);
          const off = !isWorkingDay(date, data.settings);
          const summary = [
            holiday?.name,
            ...away.map((l) => `${team ? nameOf(l) : l.type}${l.status === "pending" ? " (waiting)" : ""}`),
          ]
            .filter(Boolean)
            .join(", ");
          return (
            <button
              key={date}
              type="button"
              aria-pressed={date === selected}
              aria-label={`${formatDay(date)}${summary && `: ${summary}`}`}
              onClick={() => setSelected(date)}
              className={`flex min-w-0 flex-col rounded-lg border p-1.5 text-left transition-colors hover:border-brand ${compact ? "min-h-11 items-center" : "min-h-12 items-center md:min-h-21 md:items-stretch"} ${date === selected ? "border-brand ring-1 ring-brand" : "border-transparent"} ${off ? "bg-canvas text-muted" : "bg-surface"}`}
            >
              <span
                className={`grid size-6 shrink-0 place-items-center rounded-full text-sm font-medium tabular-nums ${date === data.today ? "bg-brand text-white" : ""}`}
              >
                {Number(date.slice(8))}
              </span>
              <span className={`flex h-2 items-center gap-0.5 ${small}`}>
                {holiday && <span className="size-1.5 rounded-full bg-leaf" />}
                {away.slice(0, 3).map((l) => (
                  <span key={l.id} className={`size-1.5 rounded-full ${l.status === "pending" ? "bg-amber" : "bg-blue"}`} />
                ))}
              </span>
              <span className={`mt-1 w-full space-y-0.5 text-sm leading-snug ${wide}`}>
                {holiday && <span className="block truncate rounded bg-brand-soft px-1.5 text-brand-dark">{holiday.name}</span>}
                {away.slice(0, MAX_NAMES).map((l) => (
                  <span
                    key={l.id}
                    className={`block truncate rounded px-1.5 ${l.status === "pending" ? "bg-amber-soft text-amber-ink" : "bg-blue-soft text-blue-ink"}`}
                  >
                    {labelOf(l)}
                  </span>
                ))}
                {away.length > MAX_NAMES && <span className="block px-1.5 text-muted">+{away.length - MAX_NAMES} more</span>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-lg bg-canvas px-4 py-3" aria-live="polite">
        <p className="font-semibold">{formatDay(selected)}</p>
        {selectedHoliday && <p className="mt-1">Holiday: {selectedHoliday.name}</p>}
        {selectedAway.map((l) => (
          <p key={l.id} className="mt-2 flex items-center justify-between gap-3">
            <span>{team ? `${nameOf(l)}, ${l.type.toLowerCase()}` : l.type}</span>
            <LeaveBadge status={l.status} />
          </p>
        ))}
        {!selectedHoliday && selectedAway.length === 0 && (
          <p className="mt-1 text-muted">
            {!isWorkingDay(selected, data.settings) ? "Weekly day off." : team ? "Nobody is on leave." : "No leave on this day."}
          </p>
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {[
          ["Approved leave", "bg-blue"],
          ["Waiting for approval", "bg-amber"],
          ["Holiday", "bg-leaf"],
        ].map(([label, colour]) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className={`size-2 rounded-full ${colour}`} />
            {label}
          </li>
        ))}
      </ul>
    </Card>
  );
}
