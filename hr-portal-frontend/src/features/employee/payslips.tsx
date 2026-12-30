"use client";
import { useState } from "react";
import { PayslipModal } from "@/components/payslip-view";
import { usePortal } from "@/components/portal-shell";
import { Button, Card, Empty, PageHeader } from "@/components/ui";
import { formatDate, formatMonth } from "@/lib/dates";
import { formatMoney } from "@/lib/format";

export function MyPayslips() {
  const { data, me } = usePortal();
  const [openId, setOpenId] = useState<string | null>(null);
  const mine = data.payslips.filter((p) => p.employeeId === me.id).sort((a, b) => b.month.localeCompare(a.month));
  const open = mine.find((p) => p.id === openId);

  return (
    <>
      <PageHeader title="My payslips" note="Only you and HR can see these." />
      <Card>
        {mine.length === 0 && <Empty>No payslips yet. They appear here when HR issues them.</Empty>}
        <ul>
          {mine.map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line py-4 first:border-t-0 first:pt-0 last:pb-0"
            >
              <div className="min-w-40 flex-1">
                <p className="font-semibold">{formatMonth(p.month)}</p>
                <p className="text-sm text-muted">Issued {formatDate(p.issuedOn)}</p>
              </div>
              <p className="text-lg font-semibold tabular-nums">{formatMoney(p.net)}</p>
              <Button small variant="secondary" onClick={() => setOpenId(p.id)}>
                View and download
              </Button>
            </li>
          ))}
        </ul>
      </Card>
      {open && (
        <PayslipModal employee={me} month={open.month} pay={open} issuedOn={open.issuedOn} onClose={() => setOpenId(null)} />
      )}
    </>
  );
}
