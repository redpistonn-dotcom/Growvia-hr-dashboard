import type { Metadata } from "next";
import { Timesheets } from "@/features/hr/timesheets";

export const metadata: Metadata = { title: "Timesheets" };

export default function Page() {
  return <Timesheets />;
}
