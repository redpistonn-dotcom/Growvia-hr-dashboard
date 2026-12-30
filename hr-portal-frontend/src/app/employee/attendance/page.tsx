import type { Metadata } from "next";
import { MyAttendance } from "@/features/employee/attendance";

export const metadata: Metadata = { title: "My attendance" };

export default function Page() {
  return <MyAttendance />;
}
