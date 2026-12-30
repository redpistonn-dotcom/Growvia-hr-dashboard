"use client";
import { Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { usePortal } from "@/components/portal-shell";
import { Badge, Button, Card, Field, FormError, inputClass, Modal, PageHeader, Person, Tabs } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { resetDemo, saveSettings, setEmployeeRole } from "@/lib/store";
import type { Role, SalaryPart } from "@/lib/types";

const SECTIONS = [
  { value: "company", label: "Company" },
  { value: "holidays", label: "Holidays" },
  { value: "leave", label: "Leave rules" },
  { value: "salary", label: "Salary parts" },
  { value: "projects", label: "Projects" },
  { value: "users", label: "User permissions" },
] as const;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const rowClass = "flex flex-wrap items-center gap-3 border-t border-line py-3 first:border-t-0 first:pt-0";
const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

function RemoveButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-10 place-items-center rounded-lg text-muted hover:bg-red-soft hover:text-red-ink disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Trash2 size={18} aria-hidden />
    </button>
  );
}

/** Form that hands over its values and says when they are saved. */
function SettingsForm({
  onSave,
  submitLabel = "Save",
  clearOnSave,
  children,
}: {
  /** Returns an error message, or nothing when saved. */
  onSave: (form: FormData) => string | void;
  submitLabel?: string;
  /** For "add" forms, which start empty again after each save. */
  clearOnSave?: boolean;
  children: ReactNode;
}) {
  const [message, setMessage] = useState<{ error?: string; saved?: boolean }>({});
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const error = onSave(new FormData(form));
    setMessage(error ? { error } : { saved: true });
    if (!error && clearOnSave) form.reset();
  }
  return (
    <form className="space-y-4" onSubmit={submit} onChange={() => setMessage({})}>
      {children}
      <FormError>{message.error}</FormError>
      <div className="flex items-center gap-3">
        <Button type="submit">{submitLabel}</Button>
        <span role="status" className="text-sm font-medium text-brand">
          {message.saved && "Saved"}
        </span>
      </div>
    </form>
  );
}

export function SettingsPage() {
  const [section, setSection] = useState<(typeof SECTIONS)[number]["value"]>("company");
  const [resetting, setResetting] = useState(false);
  return (
    <>
      <PageHeader title="Settings">
        <Button variant="secondary" onClick={() => setResetting(true)}>
          Reset demo data
        </Button>
      </PageHeader>
      <div className="mb-4 flex">
        <Tabs label="Settings sections" options={[...SECTIONS]} value={section} onChange={setSection} />
      </div>
      {section === "company" && <CompanySection />}
      {section === "holidays" && <HolidaysSection />}
      {section === "leave" && <LeaveSection />}
      {section === "salary" && <SalarySection />}
      {section === "projects" && <ProjectsSection />}
      {section === "users" && <UsersSection />}
      {resetting && (
        <Modal title="Reset demo data?" onClose={() => setResetting(false)}>
          <p className="text-muted">
            Everything you added or changed in this browser is removed and the sample records come back.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setResetting(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                resetDemo();
                setResetting(false);
              }}
            >
              Reset
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

function CompanySection() {
  const { company, shift, weeklyOff } = usePortal().data.settings;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card title="Company details">
        <SettingsForm
          onSave={(form) =>
            saveSettings({ company: { name: text(form, "name"), email: text(form, "email"), address: text(form, "address") } })
          }
        >
          <Field label="Company name">
            <input name="name" required defaultValue={company.name} className={inputClass} />
          </Field>
          <Field label="HR email">
            <input name="email" type="email" required defaultValue={company.email} className={inputClass} />
          </Field>
          <Field label="Address" hint="Printed on payslips.">
            <textarea name="address" rows={2} defaultValue={company.address} className={inputClass} />
          </Field>
        </SettingsForm>
      </Card>
      <Card title="Working hours">
        <SettingsForm
          onSave={(form) => {
            const start = text(form, "start");
            const end = text(form, "end");
            if (end <= start) return "The day must end after it starts.";
            const off = form.getAll("weeklyOff").map(Number);
            if (off.length === 7) return "At least one day has to be a working day.";
            saveSettings({ shift: { start, end, graceMinutes: Number(form.get("graceMinutes")) }, weeklyOff: off });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Starts">
              <input name="start" type="time" required defaultValue={shift.start} className={inputClass} />
            </Field>
            <Field label="Ends">
              <input name="end" type="time" required defaultValue={shift.end} className={inputClass} />
            </Field>
          </div>
          <Field label="Grace before counted late (minutes)">
            <input
              name="graceMinutes"
              type="number"
              min={0}
              max={120}
              required
              defaultValue={shift.graceMinutes}
              className={inputClass}
            />
          </Field>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Weekly days off</legend>
            <div className="flex flex-wrap gap-x-5">
              {WEEKDAYS.map((day, i) => (
                <label key={day} className="flex min-h-10 items-center gap-2">
                  <input
                    type="checkbox"
                    name="weeklyOff"
                    value={i}
                    defaultChecked={weeklyOff.includes(i)}
                    className="size-4 accent-brand"
                  />{" "}
                  {day}
                </label>
              ))}
            </div>
          </fieldset>
        </SettingsForm>
      </Card>
    </div>
  );
}

function HolidaysSection() {
  const { holidays } = usePortal().data.settings;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
      <Card title="Holidays">
        <ul>
          {holidays.map((h) => (
            <li key={h.date} className={rowClass}>
              <span className="w-32 text-muted">{formatDate(h.date)}</span>
              <span className="flex-1 font-medium">{h.name}</span>
              <RemoveButton
                label={`Remove ${h.name}`}
                onClick={() => saveSettings({ holidays: holidays.filter((x) => x !== h) })}
              />
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Add a holiday">
        <SettingsForm
          clearOnSave
          submitLabel="Add holiday"
          onSave={(form) => {
            const holiday = { date: text(form, "date"), name: text(form, "name") };
            if (holidays.some((h) => h.date === holiday.date)) return "That date already has a holiday.";
            saveSettings({ holidays: [...holidays, holiday].sort((a, b) => a.date.localeCompare(b.date)) });
          }}
        >
          <Field label="Date">
            <input name="date" type="date" required className={inputClass} />
          </Field>
          <Field label="Name">
            <input name="name" required maxLength={60} className={inputClass} />
          </Field>
        </SettingsForm>
      </Card>
    </div>
  );
}

function LeaveSection() {
  const { leaveRules } = usePortal().data.settings;
  return (
    <Card title="Days allowed per year" className="max-w-xl">
      <SettingsForm
        onSave={(form) => saveSettings({ leaveRules: leaveRules.map((r) => ({ ...r, daysPerYear: Number(form.get(r.type)) })) })}
      >
        {leaveRules.map((r) => (
          <Field key={r.type} label={r.type}>
            <input name={r.type} type="number" min={0} max={365} required defaultValue={r.daysPerYear} className={inputClass} />
          </Field>
        ))}
      </SettingsForm>
    </Card>
  );
}

function SalarySection() {
  const { salaryParts } = usePortal().data.settings;
  const [error, setError] = useState("");
  const describe = (p: SalaryPart) => (p.mode === "percent" ? `${p.value}% of monthly salary` : `₹${p.value} fixed`);
  const earningPercent = salaryParts.filter((p) => p.kind === "earning" && p.mode === "percent").reduce((n, p) => n + p.value, 0);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
      <Card title="Salary parts">
        {earningPercent !== 100 && (
          <p role="alert" className="mb-4 rounded-lg bg-amber-soft px-3 py-2 text-amber-ink">
            Percentage earnings add up to {earningPercent}%. They should total 100% so people get their full salary.
          </p>
        )}
        <ul>
          {salaryParts.map((p) => (
            <li key={p.id} className={rowClass}>
              <span className="flex-1">
                <span className="block font-medium">{p.name}</span>
                <span className="block text-sm text-muted">
                  {p.kind === "earning" ? "Earning" : "Deduction"}, {describe(p)}
                </span>
              </span>
              <RemoveButton
                label={`Remove ${p.name}`}
                onClick={() => {
                  const rest = salaryParts.filter((x) => x.id !== p.id);
                  if (!rest.some((x) => x.kind === "earning")) return setError("Keep at least one earning.");
                  setError("");
                  saveSettings({ salaryParts: rest });
                }}
              />
            </li>
          ))}
        </ul>
        <FormError>{error}</FormError>
        <p className="mt-3 text-sm text-muted">
          Sample values. Confirm provident fund and tax rules with your accountant. Issued payslips never change.
        </p>
      </Card>
      <Card title="Add a part">
        <SettingsForm
          clearOnSave
          submitLabel="Add part"
          onSave={(form) => {
            const mode = text(form, "mode") as SalaryPart["mode"];
            const value = Number(form.get("value"));
            if (mode === "percent" && value > 100) return "A percentage cannot be more than 100.";
            saveSettings({
              salaryParts: [
                ...salaryParts,
                {
                  id: crypto.randomUUID(),
                  name: text(form, "name"),
                  kind: text(form, "kind") as SalaryPart["kind"],
                  mode,
                  value,
                },
              ],
            });
          }}
        >
          <Field label="Name">
            <input name="name" required maxLength={60} className={inputClass} />
          </Field>
          <Field label="Kind">
            <select name="kind" className={inputClass}>
              <option value="earning">Earning</option>
              <option value="deduction">Deduction</option>
            </select>
          </Field>
          <Field label="Worked out as">
            <select name="mode" className={inputClass}>
              <option value="percent">Percent of monthly salary</option>
              <option value="fixed">Fixed amount (₹)</option>
            </select>
          </Field>
          <Field label="Value">
            <input name="value" type="number" min={0} step="any" required className={inputClass} />
          </Field>
        </SettingsForm>
      </Card>
    </div>
  );
}

function ProjectsSection() {
  const { projects } = usePortal().data.settings;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
      <Card title="Projects for timesheets">
        <ul>
          {projects.map((p) => (
            <li key={p.id} className={rowClass}>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-medium">
                  {p.name}
                  {!p.active && <Badge tone="grey">Closed</Badge>}
                </span>
                <span className="block text-sm text-muted">{p.client}</span>
              </span>
              <Button
                small
                variant="secondary"
                aria-label={`${p.active ? "Close" : "Reopen"} ${p.name}`}
                onClick={() => saveSettings({ projects: projects.map((x) => (x.id === p.id ? { ...x, active: !x.active } : x)) })}
              >
                {p.active ? "Close" : "Reopen"}
              </Button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">Closed projects keep their hours but can&apos;t get new ones.</p>
      </Card>
      <Card title="Add a project">
        <SettingsForm
          clearOnSave
          submitLabel="Add project"
          onSave={(form) => {
            const name = text(form, "name");
            if (projects.some((p) => p.name.toLowerCase() === name.toLowerCase()))
              return "A project with that name already exists.";
            saveSettings({
              projects: [...projects, { id: crypto.randomUUID(), name, client: text(form, "client"), active: true }],
            });
          }}
        >
          <Field label="Project name">
            <input name="name" required maxLength={60} className={inputClass} />
          </Field>
          <Field label="Client">
            <input name="client" required maxLength={60} className={inputClass} />
          </Field>
        </SettingsForm>
      </Card>
    </div>
  );
}

function UsersSection() {
  const { data, me } = usePortal();
  return (
    <Card title="Who has HR access">
      <p className="mb-4 max-w-prose text-muted">
        HR can manage every record, including salaries. Employees see only their own. You can&apos;t change your own access.
      </p>
      <ul>
        {data.employees
          .filter((e) => e.status === "active")
          .map((e) => (
            <li key={e.id} className={rowClass}>
              <span className="min-w-48 flex-1">
                <Person name={e.name} detail={e.username} />
              </span>
              <select
                aria-label={`Access for ${e.name}`}
                className={`${inputClass} max-w-40`}
                value={e.role}
                disabled={e.id === me.id}
                onChange={(ev) => setEmployeeRole(e.id, ev.target.value as Role)}
              >
                <option value="employee">Employee</option>
                <option value="hr">Admin / HR</option>
              </select>
            </li>
          ))}
      </ul>
    </Card>
  );
}
