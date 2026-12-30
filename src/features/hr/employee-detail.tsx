"use client";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { MonthGrid } from "@/components/month-grid";
import { PayslipModal } from "@/components/payslip-view";
import { usePortal } from "@/components/portal-shell";
import { Avatar, Badge, Button, Card, Details, Empty, LeaveBadge, Modal, Tabs } from "@/components/ui";
import { formatDate, formatMonth } from "@/lib/dates";
import { formatMoney, maskAccount } from "@/lib/format";
import { leaveBalances } from "@/lib/hr-rules";
import { setEmployeeStatus } from "@/lib/store";
import { EmployeeForm } from "./employee-form";

const TABS = [
  { value: "details", label: "Details" },
  { value: "attendance", label: "Attendance" },
  { value: "leave", label: "Leave" },
  { value: "pay", label: "Salary and payslips" },
] as const;

const rowClass = "flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0";

export function EmployeeDetail({ id }: { id: string }) {
  const { data, me } = usePortal();
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("details");
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [payslipId, setPayslipId] = useState<string | null>(null);
  const employee = data.employees.find((e) => e.id === id);

  const back = (
    <Link href="/hr/employees" className="mb-4 inline-flex min-h-9 items-center gap-2 font-medium text-brand hover:underline">
      <ArrowLeft size={18} aria-hidden /> All employees
    </Link>
  );
  if (!employee)
    return (
      <>
        {back}
        <Empty>No employee has the ID {id}.</Empty>
      </>
    );

  const active = employee.status === "active";
  const leaves = data.leaves.filter((l) => l.employeeId === id).sort((a, b) => b.from.localeCompare(a.from));
  const payslips = data.payslips.filter((p) => p.employeeId === id).sort((a, b) => b.month.localeCompare(a.month));
  const payslip = payslips.find((p) => p.id === payslipId);
  const { emergencyContact, bank } = employee;

  return (
    <>
      {back}
      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={employee.name} large />
          <div className="min-w-48 flex-1">
            <h1 className="flex flex-wrap items-center gap-3 font-serif text-[28px] font-semibold tracking-tight">
              {employee.name}
              {!active && <Badge tone="grey">Inactive</Badge>}
            </h1>
            <p className="text-muted">
              {employee.designation}, {employee.department}
            </p>
          </div>
          <div className="flex gap-2">
            {employee.id !== me.id && (
              <Button variant="secondary" onClick={() => (active ? setConfirming(true) : setEmployeeStatus(id, "active"))}>
                {active ? "Deactivate" : "Reactivate"}
              </Button>
            )}
            <Button onClick={() => setEditing(true)}>Edit</Button>
          </div>
        </div>
      </Card>
      <div className="mb-4 flex">
        <Tabs label="Employee sections" options={[...TABS]} value={tab} onChange={setTab} />
      </div>

      {tab === "details" && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Card title="Personal">
            <Details
              items={[
                ["Phone", employee.phone],
                ["Email", employee.email],
                ["Address", employee.address],
                [
                  "Emergency contact",
                  emergencyContact.name &&
                    `${emergencyContact.name} (${emergencyContact.relation || "relation not set"}), ${emergencyContact.phone}`,
                ],
              ]}
            />
          </Card>
          <Card title="Job">
            <Details
              items={[
                ["Employee ID", employee.id],
                ["Username", employee.username],
                ["Joined", formatDate(employee.joiningDate)],
                ["Employment type", employee.employmentType],
                ["Manager", employee.manager],
              ]}
            />
          </Card>
          <Card
            title="Documents"
            className="lg:col-span-2"
            action={
              <Link href="/hr/documents" className="font-semibold text-brand hover:underline">
                Manage
              </Link>
            }
          >
            <ul>
              {data.documents
                .filter((d) => d.employeeId === id)
                .map((d) => (
                  <li key={d.id} className={rowClass}>
                    <span className="font-medium">{d.type}</span>
                    <span className="text-sm break-all text-muted">
                      {d.fileName}, added {formatDate(d.addedOn)}
                    </span>
                  </li>
                ))}
            </ul>
          </Card>
        </div>
      )}

      {tab === "attendance" && <MonthGrid employee={employee} />}

      {tab === "leave" && (
        <div className="grid items-start gap-4 lg:grid-cols-[320px_1fr]">
          <Card title="Balance this year">
            <dl>
              {leaveBalances(data, id).map((b) => (
                <div
                  key={b.type}
                  className="flex items-baseline justify-between gap-4 border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0"
                >
                  <dt>{b.type}</dt>
                  <dd className="tabular-nums">
                    <span className="text-xl font-bold">{b.left}</span> <span className="text-muted">of {b.allowed}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card title="Requests">
            {leaves.length === 0 && <Empty>No leave requests yet.</Empty>}
            <ul>
              {leaves.map((l) => (
                <li key={l.id} className={rowClass}>
                  <span className="min-w-48 flex-1">
                    <span className="block font-medium">
                      {l.type}, {l.days} {l.days === 1 ? "day" : "days"}
                    </span>
                    <span className="block text-sm text-muted">
                      {formatDate(l.from)} to {formatDate(l.to)}. {l.reason}
                    </span>
                  </span>
                  <LeaveBadge status={l.status} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {tab === "pay" && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Card title="Salary and bank">
            <Details
              items={[
                ["Monthly salary", formatMoney(employee.monthlySalary)],
                ["Bank", bank.name],
                ["Account number", maskAccount(bank.accountNumber)],
                ["IFSC", bank.ifsc],
              ]}
            />
            <p className="mt-4 text-sm text-muted">Only HR can see this section.</p>
          </Card>
          <Card title="Issued payslips">
            {payslips.length === 0 && <Empty>Nothing issued yet. Prepare one in Payroll.</Empty>}
            <ul>
              {payslips.map((p) => (
                <li key={p.id} className={rowClass}>
                  <span className="flex-1 font-medium">{formatMonth(p.month)}</span>
                  <span className="tabular-nums">{formatMoney(p.net)}</span>
                  <Button small variant="secondary" onClick={() => setPayslipId(p.id)}>
                    View
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {editing && <EmployeeForm employee={employee} onClose={() => setEditing(false)} />}
      {payslip && (
        <PayslipModal
          employee={employee}
          month={payslip.month}
          pay={payslip}
          issuedOn={payslip.issuedOn}
          onClose={() => setPayslipId(null)}
        />
      )}
      {confirming && (
        <Modal title={`Deactivate ${employee.name}?`} onClose={() => setConfirming(false)}>
          <p className="text-muted">
            They can no longer sign in and drop out of attendance and payroll. Their records stay, and you can reactivate them
            later.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setEmployeeStatus(id, "inactive");
                setConfirming(false);
              }}
            >
              Deactivate
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
