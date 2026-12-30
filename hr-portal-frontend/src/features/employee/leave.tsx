"use client";
import { useState } from "react";
import { LeaveCalendar } from "@/components/leave-calendar";
import { usePortal } from "@/components/portal-shell";
import { Button, Card, Empty, Field, FormError, inputClass, LeaveBadge, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { leaveBalances, leaveDays, leaveProblem } from "@/lib/hr-rules";
import { applyLeave } from "@/lib/store";

export function MyLeave() {
  const { data, me } = usePortal();
  const balances = leaveBalances(data, me.id);
  const emptyForm = { type: balances[0]?.type ?? "", from: "", to: "", reason: "" };
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const mine = data.leaves.filter((l) => l.employeeId === me.id).sort((a, b) => b.from.localeCompare(a.from));
  const days = form.from && form.to >= form.from ? leaveDays(form.from, form.to, data.settings) : 0;
  const set = (change: Partial<typeof form>) => {
    setForm({ ...form, ...change });
    setError(null);
    setSent(false);
  };

  return (
    <>
      <PageHeader title="My leave" />
      <div className="mb-4 grid grid-cols-3 gap-2 sm:gap-4">
        {balances.map((b) => (
          <Card key={b.type} className="max-sm:p-3">
            <h2 className="font-medium max-sm:text-sm">{b.type}</h2>
            <p className="mt-2">
              <span className="text-3xl font-bold tabular-nums">{b.left}</span>{" "}
              <span className="text-muted max-sm:block max-sm:text-sm">of {b.allowed} days left</span>
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-canvas">
              <div
                className="h-full rounded-full bg-leaf"
                style={{ width: `${b.allowed ? Math.max(0, (b.left / b.allowed) * 100) : 0}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-muted">
              {b.taken} taken{b.pending > 0 && `, ${b.pending} waiting`}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="Apply for leave">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const problem = leaveProblem(data, me.id, form);
              setError(problem);
              if (problem) return;
              applyLeave({ ...form, reason: form.reason.trim(), employeeId: me.id });
              setForm(emptyForm);
              setSent(true);
            }}
          >
            <Field label="Type">
              <select className={inputClass} value={form.type} onChange={(e) => set({ type: e.target.value })}>
                {balances.map((b) => (
                  <option key={b.type}>{b.type}</option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="First day">
                <input
                  type="date"
                  className={inputClass}
                  value={form.from}
                  onChange={(e) => set({ from: e.target.value, to: form.to || e.target.value })}
                />
              </Field>
              <Field label="Last day">
                <input
                  type="date"
                  className={inputClass}
                  min={form.from}
                  value={form.to}
                  onChange={(e) => set({ to: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Reason">
              <textarea
                className={inputClass}
                rows={3}
                maxLength={300}
                value={form.reason}
                onChange={(e) => set({ reason: e.target.value })}
              />
            </Field>
            {days > 0 && (
              <p className="text-sm text-muted">
                Counts as {days} working {days === 1 ? "day" : "days"}.
              </p>
            )}
            <FormError>{error}</FormError>
            <Button type="submit" className="w-full">
              Send request
            </Button>
            <p role="status" className="text-sm font-medium text-brand">
              {sent && "Request sent. HR will review it."}
            </p>
          </form>
        </Card>

        <LeaveCalendar leaves={mine} compact title="My leave calendar" />

        <Card title="My requests" className="lg:col-span-2">
          {mine.length === 0 && <Empty>No leave requests yet. Send one with the form.</Empty>}
          <ul>
            {mine.map((l) => (
              <li key={l.id} className="border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium">
                      {l.type}, {l.days} {l.days === 1 ? "day" : "days"}
                    </p>
                    <p className="text-sm text-muted">
                      {formatDate(l.from)}
                      {l.to !== l.from && ` to ${formatDate(l.to)}`}
                    </p>
                  </div>
                  <LeaveBadge status={l.status} />
                </div>
                <p className="mt-1.5 text-[15px]">{l.reason}</p>
                {l.decisionNote && <p className="mt-1.5 text-sm text-muted">HR: {l.decisionNote}</p>}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
