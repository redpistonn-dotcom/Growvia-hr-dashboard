"use client";
import { useState } from "react";
import { usePortal } from "@/components/portal-shell";
import {
  Button,
  Card,
  DayBadge,
  Empty,
  Field,
  FormError,
  inputClass,
  Modal,
  PageHeader,
  Person,
  Table,
  Tabs,
} from "@/components/ui";
import { useNow } from "@/components/use-now";
import { Workday } from "@/components/workday";
import { formatDay, formatDuration, formatTime, toTime } from "@/lib/dates";
import { attendanceKey, dayStatus, workedMinutes } from "@/lib/hr-rules";
import { saveAttendance } from "@/lib/store";
import type { DayStatus, Employee } from "@/lib/types";

const FILTERS = [
  { value: "all", label: "Everyone" },
  { value: "late", label: "Late" },
  { value: "missed", label: "Missed punch" },
  { value: "absent", label: "Absent" },
  { value: "leave", label: "On leave" },
] as const;

export function TeamAttendance() {
  const { data } = usePortal();
  const { today, settings } = data;
  const time = toTime(useNow());
  const [date, setDate] = useState(today);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all");
  const [correcting, setCorrecting] = useState<Employee | null>(null);
  const isToday = date === today;

  const team = data.employees
    .filter((e) => e.status === "active" && e.joiningDate <= date)
    .map((employee) => ({
      employee,
      status: dayStatus(data, employee, date),
      record: data.attendance[attendanceKey(employee.id, date)],
    }));
  const count = (status: DayStatus) => team.filter((t) => t.status === status).length;
  const shown = filter === "all" ? team : team.filter((t) => t.status === filter);

  const missedDates = [
    ...new Set(
      Object.values(data.attendance)
        .filter((r) => !r.out && r.date < today)
        .map((r) => r.date),
    ),
  ]
    .sort()
    .reverse()
    .slice(0, 4);

  return (
    <>
      <PageHeader title="Attendance" note={formatDay(date)}>
        <Field label="Date">
          <input
            type="date"
            className={inputClass}
            value={date}
            max={today}
            onChange={(e) => e.target.value && e.target.value <= today && setDate(e.target.value)}
          />
        </Field>
      </PageHeader>
      {missedDates.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-amber-soft px-4 py-3 text-amber-ink">
          <span className="font-medium">Recent days with a missed punch:</span>
          {missedDates.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDate(d);
                setFilter("missed");
              }}
              className="min-h-9 rounded-md px-2 font-semibold underline underline-offset-4 hover:bg-amber/30"
            >
              {formatDay(d)}
            </button>
          ))}
        </div>
      )}
      <div className="mb-4 flex">
        <Tabs
          label="Filter by status"
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((f) => ({
            value: f.value,
            label: `${f.value === "absent" && isToday ? "Not in yet" : f.label} ${f.value === "all" ? team.length : count(f.value)}`,
          }))}
        />
      </div>
      <Card>
        {shown.length === 0 ? (
          <Empty>Nobody in this list on {formatDay(date)}.</Empty>
        ) : (
          <Table
            head={[
              { label: "Employee" },
              { label: "Workday" },
              { label: "In" },
              { label: "Out" },
              { label: "Hours" },
              { label: "Status" },
              { label: "" },
            ]}
          >
            {shown.map(({ employee, status, record }) => (
              <tr key={employee.id}>
                <td data-wide className="min-w-52">
                  <Person name={employee.name} detail={employee.department} />
                </td>
                <td data-wide className="w-1/4">
                  <Workday record={record} shift={settings.shift} now={isToday && !record?.out ? time : undefined} />
                </td>
                <td data-label="In" className="whitespace-nowrap tabular-nums">
                  {formatTime(record?.in)}
                </td>
                <td data-label="Out" className="whitespace-nowrap tabular-nums">
                  {formatTime(record?.out)}
                </td>
                <td data-label="Hours" className="whitespace-nowrap tabular-nums">
                  {record?.out ? formatDuration(workedMinutes(record)) : "—"}
                </td>
                <td data-label="Status" title={record?.correctedNote && `Corrected by HR: ${record.correctedNote}`}>
                  <DayBadge status={status} isToday={isToday} />
                  {record?.correctedNote && <span className="mt-1 block text-sm text-muted">Corrected</span>}
                </td>
                <td data-wide className="text-right">
                  <Button
                    small
                    className="@max-[860px]:w-full"
                    variant={status === "missed" ? "primary" : "secondary"}
                    onClick={() => setCorrecting(employee)}
                    aria-label={`Correct punches for ${employee.name}`}
                  >
                    Correct
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {correcting && <CorrectPunch employee={correcting} date={date} onClose={() => setCorrecting(null)} />}
    </>
  );
}

function CorrectPunch({ employee, date, onClose }: { employee: Employee; date: string; onClose: () => void }) {
  const { data } = usePortal();
  const record = data.attendance[attendanceKey(employee.id, date)];
  const [form, setForm] = useState({ in: record?.in ?? "", out: record?.out ?? "", note: record?.correctedNote ?? "" });
  const [error, setError] = useState("");
  const outRequired = date < data.today;

  return (
    <Modal title="Correct punches" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (form.out && form.out <= form.in) return setError("Punch out must be later than punch in.");
          saveAttendance({
            employeeId: employee.id,
            date,
            in: form.in,
            out: form.out || undefined,
            correctedNote: form.note.trim(),
          });
          onClose();
        }}
      >
        <p className="text-muted">
          {employee.name}, {formatDay(date)}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Punch in">
            <input
              type="time"
              required
              className={inputClass}
              value={form.in}
              onChange={(e) => setForm({ ...form, in: e.target.value })}
            />
          </Field>
          <Field label="Punch out">
            <input
              type="time"
              required={outRequired}
              className={inputClass}
              value={form.out}
              onChange={(e) => setForm({ ...form, out: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Reason for the change" hint="Kept with the record.">
          <input
            required
            maxLength={200}
            className={inputClass}
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
        </Field>
        <FormError>{error}</FormError>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save punches</Button>
        </div>
      </form>
    </Modal>
  );
}
