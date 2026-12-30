import type { Metadata } from "next";
import { MyTimesheet } from "@/features/employee/timesheet";

export const metadata: Metadata = { title: "My timesheet" };

export default function Page() {
  return <MyTimesheet />;
}
