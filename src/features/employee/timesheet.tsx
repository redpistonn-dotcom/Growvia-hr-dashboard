"use client";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { usePortal } from "@/components/portal-shell";
import { Button, Card, Empty, Field, FormError, inputClass, Modal, PageHeader, SheetBadge, Stepper } from "@/components/ui";
import { WeekBars } from "@/components/week-bars";
import { addDays, formatDay, formatDuration, formatWeek, weekStartOf } from "@/lib/dates";
import { formatHours } from "@/lib/format";
import { attendanceKey, timeEntryProblem, totalHours, weekTimesheet, workedMinutes } from "@/lib/hr-rules";
import { deleteTimeEntry, saveTimeEntry, submitTimesheet } from "@/lib/store";
import type { TimeEntry } from "@/lib/types";

export function MyTimesheet() {
  const { data, me } = usePortal();
  const { today } = data;
  const [weekStart, setWeekStart] = useState(weekStartOf(today));
  const [selected, setSelected] = useState(today);
  const [form, setForm] = useState<TimeEntry | "new" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const week = weekTimesheet(data, me.id, weekStart);
  const isThisWeek = weekStart === weekStartOf(today);

  const goTo = (start: string) => {
    setWeekStart(start);
    setSelected(start === weekStartOf(today) ? today : start);
  };
  const entries = week.entries.filter((e) => e.date === selected);
  const punched = workedMinutes(data.attendance[attendanceKey(me.id, selected)]);
  const iconButton = "grid size-10 place-items-center rounded-lg text-muted";

  return (
    <>
      <PageHeader title="My timesheet" note="Log the hours you spend on each project, then send the week to HR." />
      {week.status === "returned" && (
        <p role="alert" className="mb-4 rounded-xl bg-red-soft px-4 py-3 text-red-ink">
          <span className="font-semibold">HR returned this week. Make the changes and submit it again.</span>
          {week.returnNote && <span className="mt-1 block">{week.returnNote}</span>}
        </p>
      )}
      <Card
        className="mb-4"
        title={formatWeek(weekStart)}
        action={
          <Stepper
            unit="week"
            previous={weekStart > weekStartOf(me.joiningDate)}
            next={!isThisWeek}
            onPrevious={() => goTo(addDays(weekStart, -7))}
            onNext={() => goTo(addDays(weekStart, 7))}
          />
        }
      >
        <WeekBars dates={week.dates} entries={week.entries} selected={selected} onSelect={setSelected} />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-4">
          <p className="flex items-center gap-3">
            <span className="text-2xl font-bold tabular-nums">{formatHours(week.total)}</span>
            <SheetBadge status={week.status} />
          </p>
          {!week.locked && (
            <Button disabled={week.entries.length === 0} onClick={() => setConfirming(true)} className="max-sm:w-full">
              Submit week
            </Button>
          )}
        </div>
      </Card>

      <Card
        title={formatDay(selected)}
        action={
          !week.locked &&
          selected <= today && (
            <Button small variant="secondary" onClick={() => setForm("new")}>
              <Plus size={17} aria-hidden /> Add time
            </Button>
          )
        }
      >
        {punched > 0 && (
          <p className="-mt-2 mb-3 text-sm text-muted">
            Punched {formatDuration(punched)}, logged {formatHours(totalHours(entries))}
          </p>
        )}
        {entries.length === 0 && (
          <Empty>
            {selected > today
              ? "This day hasn't come yet."
              : week.locked
                ? "Nothing logged on this day."
                : "Nothing logged yet. Use Add time."}
          </Empty>
        )}
        <ul>
          {entries.map((entry) => {
            const project = data.settings.projects.find((p) => p.id === entry.projectId);
            return (
              <li
                key={entry.id}
                className="flex items-center gap-3 border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{project?.name ?? "Unknown project"}</p>
                  <p className="text-sm break-words text-muted">{entry.note}</p>
                </div>
                <span className="font-semibold tabular-nums">{formatHours(entry.hours)}</span>
                {!week.locked && (
                  <span className="-mr-2 flex">
                    <button
                      type="button"
                      aria-label={`Edit ${project?.name}`}
                      onClick={() => setForm(entry)}
                      className={`${iconButton} hover:bg-brand-soft hover:text-brand`}
                    >
                      <Pencil size={17} aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${project?.name}`}
                      onClick={() => deleteTimeEntry(entry.id)}
                      className={`${iconButton} hover:bg-red-soft hover:text-red-ink`}
                    >
                      <Trash2 size={17} aria-hidden />
                    </button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      {form && (
        <TimeEntryForm
          entry={form === "new" ? undefined : form}
          date={selected}
          onClose={() => setForm(null)}
          onSaved={(date) => {
            setWeekStart(weekStartOf(date));
            setSelected(date);
          }}
        />
      )}
      {confirming && (
        <Modal title="Submit this week?" onClose={() => setConfirming(false)}>
          <p className="text-muted">
            {formatWeek(weekStart)}, {formatHours(week.total)} in total. You can&apos;t change it after submitting unless HR
            returns it.
            {isThisWeek && " This week isn't over yet."}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                submitTimesheet(me.id, weekStart);
                setConfirming(false);
              }}
            >
              Submit week
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

function TimeEntryForm({
  entry,
  date,
  onClose,
  onSaved,
}: {
  entry?: TimeEntry;
  date: string;
  onClose: () => void;
  onSaved: (date: string) => void;
}) {
  const { data, me } = usePortal();
  const [error, setError] = useState<string | null>(null);
  const projects = data.settings.projects.filter((p) => p.active || p.id === entry?.projectId);

  return (
    <Modal title={entry ? "Edit time" : "Add time"} onClose={onClose}>
      <form
        className="space-y-4"
        onChange={() => setError(null)}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const next = {
            id: entry?.id,
            employeeId: me.id,
            date: String(form.get("date")),
            projectId: String(form.get("projectId") ?? ""),
            hours: Number(form.get("hours")),
            note: String(form.get("note")).trim(),
          };
          const problem = timeEntryProblem(data, next);
          if (problem) return setError(problem);
          saveTimeEntry(next);
          onSaved(next.date);
          onClose();
        }}
      >
        <Field label="Project">
          <select name="projectId" defaultValue={entry?.projectId} className={inputClass}>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.client})
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date">
            <input name="date" type="date" required max={data.today} defaultValue={entry?.date ?? date} className={inputClass} />
          </Field>
          <Field label="Hours">
            <input
              name="hours"
              type="number"
              inputMode="decimal"
              required
              min={0.25}
              max={24}
              step={0.25}
              defaultValue={entry?.hours}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="What did you work on?">
          <textarea name="note" rows={2} required maxLength={200} defaultValue={entry?.note} className={inputClass} />
        </Field>
        <FormError>{error}</FormError>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save time</Button>
        </div>
      </form>
    </Modal>
  );
}
