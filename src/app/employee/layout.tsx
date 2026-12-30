import { Suspense } from "react";
import { PortalShell, ShellSkeleton } from "@/components/portal-shell";

export default function EmployeeLayout({ children }: LayoutProps<"/employee">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <PortalShell role="employee">{children}</PortalShell>
    </Suspense>
  );
}
