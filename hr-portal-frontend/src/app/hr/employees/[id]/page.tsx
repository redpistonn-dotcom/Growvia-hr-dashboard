import type { Metadata } from "next";
import { EmployeeDetail } from "@/features/hr/employee-detail";

export const metadata: Metadata = { title: "Employee" };

export default async function Page({ params }: PageProps<"/hr/employees/[id]">) {
  const { id } = await params;
  return <EmployeeDetail id={id} />;
}
