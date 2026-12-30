import type { Metadata } from "next";
import { MyLeave } from "@/features/employee/leave";

export const metadata: Metadata = { title: "My leave" };

export default function Page() {
  return <MyLeave />;
}
