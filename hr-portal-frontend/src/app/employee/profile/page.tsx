import type { Metadata } from "next";
import { MyProfile } from "@/features/employee/profile";

export const metadata: Metadata = { title: "My profile" };

export default function Page() {
  return <MyProfile />;
}
