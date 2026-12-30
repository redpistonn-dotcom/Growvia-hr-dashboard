import type { Metadata } from "next";
import { EmployeeHome } from "@/features/employee/home";

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return <EmployeeHome />;
}
