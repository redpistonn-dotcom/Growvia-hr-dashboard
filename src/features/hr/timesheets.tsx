"use client";
import { Download } from "lucide-react";
import { useState } from "react";
import { usePortal } from "@/components/portal-shell";
import {
  Button,
  Card,
  Empty,
  Field,
  inputClass,
  Modal,
  PageHeader,
  Person,
  SheetBadge,
  Stepper,
  Table,
  Tabs,
} from "@/components/ui";
import { WeekBars } from "@/components/week-bars";
import { addDays, formatDay, formatWeek, weekStartOf } from "@/lib/dates";
import { downloadCsv, formatHours } from "@/lib/format";
import { totalHours, weekTimesheet } from "@/lib/hr-rules";
import { reviewTimesheet } from "@/lib/store";
import type { Employee } from "@/lib/types";

const FILTERS = [
  { value: "all", label: "Everyone" },
  { value: "submitted", label: "Waiting" },
  { value: "draft", label: "Not submitted" },
  { value: "returned", label: "Returned" },
  { value: "approved", label: "Approved" },
] as const;

export function Timesheets() {
  const { data } = usePortal();
  const thisWeek = weekStartOf(data.today);
  // Last week is the one HR normally reviews.
  const [weekStart, setWeekStart] = useState(addDays(thisWeek, -7));
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all");
  const [reviewing, setReviewing] = useState<Employee | null>(null);

  const team = data.employees
    .filter((e) => e.status === "active" && e.joiningDate <= addDays(weekStart, 6))
    .map((employee) => ({ employee, week: weekTimesheet(data, employee.id, weekStart) }));
  const shown = team.filter((t) => filter === "all" || t.week.status === filter);
  const allEntries = team.flatMap((t) => t.week.entries);
  const projects = data.settings.projects
    .map((project) => ({ project, hours: totalHours(allEntries.filter((e) => e.projectId === project.id)) }))
    .filter((p) => p.hours > 0)
    .sort((a, b) => b.hours - a.hours);

  const exportCsv = () =>
    downloadCsv(`timesheets-${weekStart}.csv`, [
      ["Employee ID", "Name", "Date", "Project", "Client", "Hours", "Work done", "Status"],
      ...team.flatMap(({ employee, week }) =>
        [...week.entries]
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((e) => {
            const project = data.settings.projects.find((p) => p.id === e.projectId);
            return [employee.id, employee.name, e.date, project?.name ?? "", project?.client ?? "", e.hours, e.note, week.status];
          }),
      ),
    ]);

  return (
    <>
      <PageHeader title="Timesheets" note={formatWeek(weekStart)}>
        <Stepper
          unit="week"
          previous
          next={weekStart < thisWeek}
          onPrevious={() => setWeekStart(addDays(weekStart, -7))}
          onNext={() => setWeekStart(addDays(weekStart, 7))}
        />
        <Button small variant="secondary" disabled={allEntries.length === 0} onClick={exportCsv} className="min-h-10">
          <Download size={16} aria-hidden /> CSV
        </Button>
      </PageHeader>
      <Card title="Hours by project" className="mb-4">
        {projects.length === 0 && <Empty>No hours logged this week.</Empty>}
        <ul className="grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
          {projects.map(({ project, hours }) => (
            <li key={project.id}>
              <p className="flex flex-wrap justify-between gap-x-3">
                <span className="font-medium">{project.name}</span>
                <span className="font-semibold tabular-nums">{formatHours(hours)}</span>
              </p>
              <p className="mb-1.5 text-sm text-muted">{project.client}</p>
              <div className="h-2 overflow-hidden rounded-full bg-canvas">
                <div className="h-full rounded-full bg-leaf" style={{ width: `${(hours / projects[0].hours) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <div className="mb-4 flex">
        <Tabs
          label="Filter by status"
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((f) => ({
            value: f.value,
            label: `${f.label} ${f.value === "all" ? team.length : team.filter((t) => t.week.status === f.value).length}`,
          }))}
        />
      </div>
      <Card>
        {shown.length === 0 ? (
          <Empty>No timesheets in this list for this week.</Empty>
        ) : (
          <Table
            head={[
              { label: "Employee" },
              { label: "Hours by day" },
              { label: "Total", right: true },
              { label: "Status" },
              { label: "" },
            ]}
          >
            {shown.map(({ employee, week }) => (
              <tr key={employee.id}>
                <td data-wide className="min-w-48">
                  <Person name={employee.name} detail={employee.department} />
                </td>
                <td data-wide className="@min-[860px]:min-w-56">
                  <WeekBars dates={week.dates} entries={week.entries} />
                </td>
                <td data-label="Total" className="text-right font-semibold whitespace-nowrap tabular-nums">
                  {formatHours(week.total)}
                </td>
                <td data-label="Status">
                  <SheetBadge status={week.status} />
                </td>
                <td data-wide className="text-right">
                  <Button
                    small
                    className="@max-[860px]:w-full"
                    variant={week.status === "submitted" ? "primary" : "secondary"}
                    onClick={() => setReviewing(employee)}
                    aria-label={`${week.status === "submitted" ? "Review" : "View"} ${employee.name}'s timesheet`}
                  >
                    {week.status === "submitted" ? "Review" : "View"}
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {reviewing && <ReviewTimesheet employee={reviewing} weekStart={weekStart} onClose={() => setReviewing(null)} />}
    </>
  );
}

function ReviewTimesheet({ employee, weekStart, onClose }: { employee: Employee; weekStart: string; onClose: () => void }) {
  const { data } = usePortal();
  const [returning, setReturning] = useState(false);
  const week = weekTimesheet(data, employee.id, weekStart);
  const days = week.dates
    .map((date) => ({ date, entries: week.entries.filter((e) => e.date === date) }))
    .filter((d) => d.entries.length > 0);

  return (
    <Modal title={`${employee.name}, ${formatWeek(weekStart)}`} onClose={onClose}>
      <p className="mb-4 flex items-center gap-3">
        <span className="text-xl font-bold tabular-nums">{formatHours(week.total)}</span>
        <SheetBadge status={week.status} />
      </p>
      {week.returnNote && <p className="mb-4 rounded-lg bg-canvas px-3 py-2 text-muted">Your note: {week.returnNote}</p>}
      {days.length === 0 && <Empty>Nothing logged this week.</Empty>}
      <ul className="space-y-4">
        {days.map(({ date, entries }) => (
          <li key={date}>
            <p className="flex justify-between gap-3 border-b border-line pb-1 font-semibold">
              <span>{formatDay(date)}</span>
              <span className="tabular-nums">{formatHours(totalHours(entries))}</span>
            </p>
            {entries.map((e) => (
              <p key={e.id} className="flex justify-between gap-3 pt-2">
                <span className="min-w-0">
                  <span className="block">{data.settings.projects.find((p) => p.id === e.projectId)?.name}</span>
                  <span className="block text-sm break-words text-muted">{e.note}</span>
                </span>
                <span className="shrink-0 text-muted tabular-nums">{formatHours(e.hours)}</span>
              </p>
            ))}
          </li>
        ))}
      </ul>
      {week.status === "submitted" && !returning && (
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setReturning(true)}>
            Return for changes
          </Button>
          <Button
            onClick={() => {
              reviewTimesheet(employee.id, weekStart, { status: "approved" });
              onClose();
            }}
          >
            Approve
          </Button>
        </div>
      )}
      {returning && (
        <form
          className="mt-6 space-y-4 border-t border-line pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            const returnNote = String(new FormData(e.currentTarget).get("note")).trim();
            reviewTimesheet(employee.id, weekStart, { status: "returned", returnNote });
            onClose();
          }}
        >
          <Field label="What needs to change?">
            <textarea name="note" rows={2} required maxLength={300} autoFocus className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReturning(false)}>
              Cancel
            </Button>
            <Button type="submit">Return timesheet</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
