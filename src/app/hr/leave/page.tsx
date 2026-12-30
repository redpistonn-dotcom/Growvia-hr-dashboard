import type { Metadata } from "next";
import { LeaveRequests } from "@/features/hr/leave";

export const metadata: Metadata = { title: "Leave" };

export default function Page() {
  return <LeaveRequests />;
}
