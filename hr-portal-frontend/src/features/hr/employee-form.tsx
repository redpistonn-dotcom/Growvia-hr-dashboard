"use client";
import { useState } from "react";
import { usePortal } from "@/components/portal-shell";
import { Button, Field, FormError, inputClass, Modal } from "@/components/ui";
import { saveEmployee } from "@/lib/store";
import type { Employee } from "@/lib/types";

const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Intern"];

type TextField = { name: string; label: string; value?: string; type?: string; optional?: boolean; hint?: string };

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-semibold">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function TextInput({ name, label, value, type = "text", optional, hint }: TextField) {
  return (
    <Field label={optional ? `${label} (optional)` : label} hint={hint}>
      <input name={name} type={type} defaultValue={value} required={!optional} maxLength={200} className={inputClass} />
    </Field>
  );
}

/** Adds an employee, or edits the one passed in. */
export function EmployeeForm({
  employee,
  onClose,
  onSaved,
}: {
  employee?: Employee;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const { data } = usePortal();
  const [error, setError] = useState("");
  const departments = [...new Set(data.employees.map((e) => e.department))].sort();
  const managers = data.employees.filter((e) => e.status === "active" && e.id !== employee?.id).map((e) => e.name);

  function submit(form: FormData) {
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const username = text("username").toLowerCase();
    if (data.employees.some((e) => e.username === username && e.id !== employee?.id)) {
      setError(`The username ${username} is already taken. Choose another.`);
      return;
    }
    const id = saveEmployee({
      id: employee?.id,
      role: employee?.role ?? "employee",
      status: employee?.status ?? "active",
      username,
      name: text("name"),
      email: text("email"),
      phone: text("phone"),
      address: text("address"),
      emergencyContact: { name: text("emergencyName"), relation: text("emergencyRelation"), phone: text("emergencyPhone") },
      designation: text("designation"),
      department: text("department"),
      joiningDate: text("joiningDate"),
      employmentType: text("employmentType"),
      manager: text("manager"),
      monthlySalary: Number(text("monthlySalary")),
      bank: { name: text("bankName"), accountNumber: text("accountNumber"), ifsc: text("ifsc").toUpperCase() },
    });
    onSaved?.(id);
    onClose();
  }

  return (
    <Modal title={employee ? `Edit ${employee.name}` : "Add employee"} wide onClose={onClose}>
      <form
        className="space-y-7"
        onSubmit={(e) => {
          e.preventDefault();
          submit(new FormData(e.currentTarget));
        }}
      >
        <Group title="Personal">
          <TextInput name="name" label="Full name" value={employee?.name} />
          <TextInput name="username" label="Username" value={employee?.username} hint="Used to sign in" />
          <TextInput name="email" label="Email" type="email" value={employee?.email} />
          <TextInput name="phone" label="Phone" type="tel" value={employee?.phone} />
          <div className="sm:col-span-2">
            <TextInput name="address" label="Address" value={employee?.address} optional />
          </div>
          <TextInput name="emergencyName" label="Emergency contact name" value={employee?.emergencyContact.name} optional />
          <TextInput name="emergencyRelation" label="Relation" value={employee?.emergencyContact.relation} optional />
          <TextInput
            name="emergencyPhone"
            label="Emergency contact phone"
            type="tel"
            value={employee?.emergencyContact.phone}
            optional
          />
        </Group>
        <Group title="Job">
          <TextInput name="designation" label="Designation" value={employee?.designation} />
          <Field label="Department">
            <input name="department" list="departments" defaultValue={employee?.department} required className={inputClass} />
            <datalist id="departments">
              {departments.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </Field>
          <TextInput name="joiningDate" label="Joining date" type="date" value={employee?.joiningDate ?? data.today} />
          <Field label="Employment type">
            <select name="employmentType" defaultValue={employee?.employmentType} className={inputClass}>
              {EMPLOYMENT_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Manager">
            <select name="manager" defaultValue={employee?.manager ?? "—"} className={inputClass}>
              <option value="—">No manager</option>
              {managers.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Field>
        </Group>
        <Group title="Salary and bank (HR only)">
          <Field label="Monthly salary, before deductions (₹)">
            <input
              name="monthlySalary"
              type="number"
              min={1}
              step={1}
              required
              defaultValue={employee?.monthlySalary}
              className={inputClass}
            />
          </Field>
          <TextInput name="bankName" label="Bank name" value={employee?.bank.name} optional />
          <TextInput name="accountNumber" label="Account number" value={employee?.bank.accountNumber} optional />
          <TextInput name="ifsc" label="IFSC" value={employee?.bank.ifsc} optional />
        </Group>
        <FormError>{error}</FormError>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{employee ? "Save changes" : "Add employee"}</Button>
        </div>
      </form>
    </Modal>
  );
}
