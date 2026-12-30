import { formatDay, formatWeekday } from "@/lib/dates";
import { formatHours } from "@/lib/format";
import { totalHours } from "@/lib/hr-rules";
import type { TimeEntry } from "@/lib/types";

/** Bars are full height at this many hours. */
const FULL_DAY_HOURS = 10;

/** Logged hours for the seven days of a week. Days are buttons when `onSelect` is given. */
export function WeekBars({
  dates,
  entries,
  selected,
  onSelect,
}: {
  dates: string[];
  entries: TimeEntry[];
  selected?: string;
  onSelect?: (date: string) => void;
}) {
  return (
    <div className="grid grid-cols-7 gap-1 md:gap-2">
      {dates.map((date) => {
        const hours = totalHours(entries.filter((e) => e.date === date));
        const content = (
          <>
            <span className={`flex w-full items-end overflow-hidden rounded-md bg-canvas ${onSelect ? "h-20" : "h-9"}`}>
              <span
                className="w-full rounded-md bg-leaf"
                style={{ height: `${Math.min(100, (hours / FULL_DAY_HOURS) * 100)}%` }}
              />
            </span>
            <span className="text-sm font-medium tabular-nums">{hours || "–"}</span>
            <span className="text-center text-sm text-muted">
              {onSelect ? (
                <>
                  {formatWeekday(date)}
                  <br />
                  {Number(date.slice(8))}
                </>
              ) : (
                <abbr title={formatDay(date)} className="no-underline">
                  {formatWeekday(date)[0]}
                </abbr>
              )}
            </span>
          </>
        );
        const style = "flex min-w-0 flex-col items-center gap-0.5";
        return onSelect ? (
          <button
            key={date}
            type="button"
            aria-pressed={date === selected}
            aria-label={`${formatDay(date)}, ${formatHours(hours)}`}
            onClick={() => onSelect(date)}
            className={`${style} rounded-lg border p-1 hover:border-brand md:p-2 ${date === selected ? "border-brand ring-1 ring-brand" : "border-transparent"}`}
          >
            {content}
          </button>
        ) : (
          <span key={date} className={style}>
            {content}
          </span>
        );
      })}
    </div>
  );
}
