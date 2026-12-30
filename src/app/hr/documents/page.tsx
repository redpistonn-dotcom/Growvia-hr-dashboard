import type { Metadata } from "next";
import { Documents } from "@/features/hr/documents";

export const metadata: Metadata = { title: "Documents" };

export default function Page() {
  return <Documents />;
}
