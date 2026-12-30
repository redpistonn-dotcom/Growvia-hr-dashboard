import { formatTime, toMinutes } from "@/lib/dates";
import { isLate } from "@/lib/hr-rules";
import type { AttendanceRecord, Settings } from "@/lib/types";

/** Padding on each side of the shift, so early and late punches stay visible. */
const MARGIN_MINUTES = 90;

/** One day drawn to scale: the shift as the track, the punches as the bar. */
export function Workday({
  record,
  shift,
  now,
  tall,
}: {
  record?: AttendanceRecord;
  shift: Settings["shift"];
  /** Current time as HH:mm when the day is still running. */
  now?: string;
  tall?: boolean;
}) {
  const start = toMinutes(shift.start) - MARGIN_MINUTES;
  const end = toMinutes(shift.end) + MARGIN_MINUTES;
  const at = (time: string) => Math.min(100, Math.max(0, ((toMinutes(time) - start) / (end - start)) * 100));
  const bar = (from: number, to: number) => ({ left: `${from}%`, width: `${Math.max(0, to - from)}%` });

  const until = record?.out ?? now;
  const late = record && isLate(record.in, shift);
  const description = record
    ? `In ${formatTime(record.in)}, ${record.out ? `out ${formatTime(record.out)}` : now ? "still working" : "no punch out"}`
    : "No punches";

  return (
    <div
      role="img"
      aria-label={description}
      className={`relative w-full overflow-hidden rounded-md bg-canvas ${tall ? "h-10" : "h-4 min-w-36"}`}
    >
      <span className="absolute inset-y-0 bg-line/80" style={bar(at(shift.start), at(shift.end))} />
      {late && <span className="absolute inset-y-0 bg-amber" style={bar(at(shift.start), at(record.in))} />}
      {record && until && <span className="absolute inset-y-0 rounded-r-sm bg-leaf" style={bar(at(record.in), at(until))} />}
      {record && !until && <span className="absolute inset-y-0 w-1.5 bg-red-ink" style={{ left: `${at(record.in)}%` }} />}
      {now && <span className="absolute inset-y-0 w-0.5 bg-ink" style={{ left: `${at(now)}%` }} />}
    </div>
  );
}

export function WorkdayScale({ shift }: { shift: Settings["shift"] }) {
  return (
    <div className="mt-1.5 flex justify-between px-[11%] text-sm text-muted">
      <span>{formatTime(shift.start)}</span>
      <span>{formatTime(shift.end)}</span>
    </div>
  );
}
