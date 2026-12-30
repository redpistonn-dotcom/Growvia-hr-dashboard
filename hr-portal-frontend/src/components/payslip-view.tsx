"use client";
import { Printer } from "lucide-react";
import Image from "next/image";
import { usePortal } from "@/components/portal-shell";
import { Button, Modal } from "@/components/ui";
import { formatDate, formatMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import type { Employee, PayBreakdown, PayLine } from "@/lib/types";

function Lines({ title, lines, total, totalLabel }: { title: string; lines: PayLine[]; total: number; totalLabel: string }) {
  return (
    <div>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <dl className="tabular-nums">
        {lines.map((line) => (
          <div key={line.name} className="flex justify-between gap-4 border-t border-line py-2">
            <dt className="text-muted">{line.name}</dt>
            <dd>{formatMoney(line.amount)}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-ink py-2 font-semibold">
          <dt>{totalLabel}</dt>
          <dd>{formatMoney(total)}</dd>
        </div>
      </dl>
    </div>
  );
}

export function PayslipModal({
  employee,
  month,
  pay,
  issuedOn,
  onClose,
}: {
  employee: Employee;
  month: string;
  pay: PayBreakdown & { unpaidDays: number };
  /** Missing while the payslip is still a draft. */
  issuedOn?: string;
  onClose: () => void;
}) {
  const { data } = usePortal();
  const { company } = data.settings;
  const facts: [string, string | number][] = [
    ["Employee", employee.name],
    ["Employee ID", employee.id],
    ["Designation", employee.designation],
    ["Department", employee.department],
    ["Unpaid days", pay.unpaidDays],
    ["Issued on", issuedOn ? formatDate(issuedOn) : "Draft, not issued"],
  ];

  return (
    <Modal title={`Payslip, ${formatMonth(month)}`} wide onClose={onClose}>
      <article className="print-area rounded-lg border border-line p-4 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Image src="/growvia-mark.png" alt="" width={48} height={48} loading="eager" />
            <div>
              <p className="text-xl font-bold">{company.name}</p>
              <p className="text-sm text-muted">{company.address}</p>
            </div>
          </div>
          <p className="text-lg font-semibold">Payslip for {formatMonth(month)}</p>
        </div>
        <dl className="my-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="grid gap-6 sm:grid-cols-2">
          <Lines title="Earnings" lines={pay.earnings} total={pay.totalEarnings} totalLabel="Total earnings" />
          <Lines title="Deductions" lines={pay.deductions} total={pay.totalDeductions} totalLabel="Total deductions" />
        </div>
        <p className="mt-6 flex flex-wrap items-baseline justify-between gap-2 rounded-lg bg-brand-soft px-4 py-3 text-brand-dark">
          <span className="font-medium">Net pay</span>
          <span className="text-2xl font-bold tabular-nums">{formatMoney(pay.net)}</span>
        </p>
      </article>
      {issuedOn && (
        <div className="no-print mt-5 flex justify-end">
          <Button onClick={() => window.print()}>
            <Printer size={18} aria-hidden /> Print or save as PDF
          </Button>
        </div>
      )}
    </Modal>
  );
}
