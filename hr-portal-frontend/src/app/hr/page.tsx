import type { Metadata } from "next";
import { HrDashboard } from "@/features/hr/dashboard";

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return <HrDashboard />;
}
