"use client";
import { useState } from "react";
import { LeaveCalendar } from "@/components/leave-calendar";
import { usePortal } from "@/components/portal-shell";
import { Card, Empty, LeaveBadge, PageHeader, Person, Tabs } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { leaveBalances } from "@/lib/hr-rules";
import type { LeaveStatus } from "@/lib/types";
import { LeaveActions } from "./leave-actions";

const STATUSES: LeaveStatus[] = ["pending", "approved", "rejected"];
type View = LeaveStatus | "calendar";

export function LeaveRequests() {
  const { data } = usePortal();
  const [status, setStatus] = useState<View>("pending");
  const shown = data.leaves
    .filter((l) => l.status === status)
    .sort((a, b) => (status === "pending" ? a.from.localeCompare(b.from) : b.from.localeCompare(a.from)));

  return (
    <>
      <PageHeader title="Leave" />
      <div className="mb-4 flex">
        <Tabs
          label="Leave view"
          value={status}
          onChange={setStatus}
          options={[
            ...STATUSES.map((s) => ({
              value: s as View,
              label: `${s[0].toUpperCase()}${s.slice(1)} ${data.leaves.filter((l) => l.status === s).length}`,
            })),
            { value: "calendar", label: "Calendar" },
          ]}
        />
      </div>
      {status === "calendar" ? (
        <LeaveCalendar leaves={data.leaves} team />
      ) : (
        <Card>
          {shown.length === 0 && (
            <Empty>{status === "pending" ? "No requests waiting for a decision." : `No ${status} requests.`}</Empty>
          )}
          <ul>
            {shown.map((l) => {
              const employee = data.employees.find((e) => e.id === l.employeeId);
              const name = employee?.name ?? l.employeeId;
              const balance = leaveBalances(data, l.employeeId, l.from.slice(0, 4)).find((b) => b.type === l.type);
              return (
                <li
                  key={l.id}
                  className="grid items-center gap-x-6 gap-y-3 border-t border-line py-4 first:border-t-0 first:pt-0 last:pb-0 lg:grid-cols-[220px_1fr_auto]"
                >
                  <Person name={name} detail={employee?.designation ?? ""} />
                  <div>
                    <p className="font-medium">
                      {l.type}, {l.days} {l.days === 1 ? "day" : "days"}
                    </p>
                    <p className="text-sm text-muted">
                      {formatDate(l.from)}
                      {l.to !== l.from && ` to ${formatDate(l.to)}`}
                      {l.status === "pending" && balance && `. Balance ${balance.left} of ${balance.allowed}`}
                    </p>
                    <p className="mt-1">{l.reason}</p>
                    {l.decisionNote && <p className="mt-1 text-sm text-muted">Your note: {l.decisionNote}</p>}
                  </div>
                  {l.status === "pending" ? <LeaveActions request={l} name={name} /> : <LeaveBadge status={l.status} />}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
