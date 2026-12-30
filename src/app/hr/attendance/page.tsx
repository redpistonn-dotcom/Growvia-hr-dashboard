import type { Metadata } from "next";
import { TeamAttendance } from "@/features/hr/attendance";

export const metadata: Metadata = { title: "Attendance" };

export default function Page() {
  return <TeamAttendance />;
}
