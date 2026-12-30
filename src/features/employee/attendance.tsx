"use client";
import { MonthGrid } from "@/components/month-grid";
import { usePortal } from "@/components/portal-shell";
import { PageHeader } from "@/components/ui";
import { formatTime } from "@/lib/dates";

export function MyAttendance() {
  const { data, me } = usePortal();
  const { shift } = data.settings;
  return (
    <>
      <PageHeader
        title="My attendance"
        note={`Working hours are ${formatTime(shift.start)} to ${formatTime(shift.end)}, with ${shift.graceMinutes} minutes of grace. Ask HR to correct a missed punch.`}
      />
      <MonthGrid employee={me} />
    </>
  );
}
