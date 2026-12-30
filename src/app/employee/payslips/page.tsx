import type { Metadata } from "next";
import { MyPayslips } from "@/features/employee/payslips";

export const metadata: Metadata = { title: "My payslips" };

export default function Page() {
  return <MyPayslips />;
}
