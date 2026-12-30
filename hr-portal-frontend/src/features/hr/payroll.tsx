"use client";
import { useState } from "react";
import { PayslipModal } from "@/components/payslip-view";
import { usePortal } from "@/components/portal-shell";
import { Badge, Button, Card, Field, inputClass, Modal, PageHeader, Person, Table } from "@/components/ui";
import { addMonths, daysInMonth, formatMonth, monthOf } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { draftPay, payrollEmployees } from "@/lib/hr-rules";
import { issuePayslips, savePayrollDraft } from "@/lib/store";
import type { Employee } from "@/lib/types";

const MONTHS_SHOWN = 4;

export function Payroll() {
  const { data } = usePortal();
  const thisMonth = monthOf(data.today);
  const [month, setMonth] = useState(thisMonth);
  const [viewing, setViewing] = useState<string | null>(null);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [issuing, setIssuing] = useState<string[] | null>(null);

  const rows = payrollEmployees(data, month).map((employee) => {
    const issued = data.payslips.find((p) => p.employeeId === employee.id && p.month === month);
    return { employee, issued, pay: issued ?? draftPay(data, employee, month) };
  });
  const drafts = rows.filter((r) => !r.issued);
  const total = (pick: (r: (typeof rows)[number]) => number) => rows.reduce((n, r) => n + pick(r), 0);
  const summary = [
    ["Total earnings", formatMoney(total((r) => r.pay.totalEarnings))],
    ["Total deductions", formatMoney(total((r) => r.pay.totalDeductions))],
    ["Net to pay", formatMoney(total((r) => r.pay.net))],
    ["Payslips issued", `${rows.length - drafts.length} of ${rows.length}`],
  ];
  const viewed = rows.find((r) => r.employee.id === viewing);

  return (
    <>
      <PageHeader title="Payroll" note={formatMonth(month)}>
        <Field label="Month">
          <select className={inputClass} value={month} onChange={(e) => setMonth(e.target.value)}>
            {Array.from({ length: MONTHS_SHOWN }, (_, i) => addMonths(thisMonth, -i)).map((m) => (
              <option key={m} value={m}>
                {formatMonth(m)}
              </option>
            ))}
          </select>
        </Field>
        <Button disabled={drafts.length === 0} onClick={() => setIssuing(drafts.map((r) => r.employee.id))}>
          {drafts.length ? `Issue ${drafts.length} payslips` : "All issued"}
        </Button>
      </PageHeader>
      <Card className="mb-4">
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {summary.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="mt-0.5 text-xl font-bold tabular-nums md:text-2xl">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card>
        <Table
          head={[
            { label: "Employee" },
            { label: "Unpaid days", right: true },
            { label: "Earnings", right: true },
            { label: "Deductions", right: true },
            { label: "Net pay", right: true },
            { label: "Status" },
            { label: "" },
          ]}
        >
          {rows.map(({ employee, issued, pay }) => (
            <tr key={employee.id}>
              <td data-wide className="min-w-52">
                <Person name={employee.name} detail={employee.id} />
              </td>
              <td data-label="Unpaid days" className="text-right tabular-nums">
                {pay.unpaidDays}
              </td>
              <td data-label="Earnings" className="text-right tabular-nums">
                {formatMoney(pay.totalEarnings)}
              </td>
              <td data-label="Deductions" className="text-right tabular-nums">
                {formatMoney(pay.totalDeductions)}
              </td>
              <td data-label="Net pay" className="text-right font-semibold tabular-nums">
                {formatMoney(pay.net)}
              </td>
              <td data-label="Status">{issued ? <Badge tone="green">Issued</Badge> : <Badge tone="grey">Draft</Badge>}</td>
              <td data-wide>
                <span className="flex gap-1 @min-[860px]:justify-end @max-[860px]:[&>button]:flex-1 @max-[860px]:[&>button]:border @max-[860px]:[&>button]:border-line">
                  {!issued && (
                    <Button small variant="quiet" onClick={() => setEditing(employee)} aria-label={`Edit ${employee.name}'s pay`}>
                      Edit
                    </Button>
                  )}
                  <Button
                    small
                    variant="quiet"
                    onClick={() => setViewing(employee.id)}
                    aria-label={`${issued ? "View" : "Preview"} ${employee.name}'s payslip`}
                  >
                    {issued ? "View" : "Preview"}
                  </Button>
                  {!issued && (
                    <Button
                      small
                      variant="secondary"
                      onClick={() => setIssuing([employee.id])}
                      aria-label={`Issue ${employee.name}'s payslip`}
                    >
                      Issue
                    </Button>
                  )}
                </span>
              </td>
            </tr>
          ))}
        </Table>
      </Card>
      <p className="mt-3 text-sm text-muted">
        Unpaid days start from absences without approved leave. Change them with Edit before issuing.
      </p>

      {viewed && (
        <PayslipModal
          employee={viewed.employee}
          month={month}
          pay={viewed.pay}
          issuedOn={viewed.issued?.issuedOn}
          onClose={() => setViewing(null)}
        />
      )}
      {editing && <EditDraft employee={editing} month={month} onClose={() => setEditing(null)} />}
      {issuing && (
        <Modal
          title={issuing.length === 1 ? "Issue this payslip?" : `Issue ${issuing.length} payslips?`}
          onClose={() => setIssuing(null)}
        >
          <p className="text-muted">
            {issuing.length === 1 ? "The employee" : "Employees"} can see {issuing.length === 1 ? "it" : "them"} straight away,
            and the amounts for {formatMonth(month)} can no longer be edited.
            {month === thisMonth && " This month is not over yet, so later absences will not be counted."}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setIssuing(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                issuePayslips(issuing, month);
                setIssuing(null);
              }}
            >
              {issuing.length === 1 ? "Issue payslip" : "Issue payslips"}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

function EditDraft({ employee, month, onClose }: { employee: Employee; month: string; onClose: () => void }) {
  const { data } = usePortal();
  const draft = draftPay(data, employee, month);
  return (
    <Modal title={`${employee.name}, ${formatMonth(month)}`} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          savePayrollDraft(employee.id, month, { unpaidDays: Number(form.get("unpaidDays")), bonus: Number(form.get("bonus")) });
          onClose();
        }}
      >
        <Field label="Unpaid days">
          <input
            name="unpaidDays"
            type="number"
            min={0}
            max={daysInMonth(month)}
            step={0.5}
            required
            defaultValue={draft.unpaidDays}
            className={inputClass}
          />
        </Field>
        <Field label="Bonus (₹)">
          <input name="bonus" type="number" min={0} step={1} required defaultValue={draft.bonus} className={inputClass} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Modal>
  );
}
