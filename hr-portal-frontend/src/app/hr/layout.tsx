import { Suspense } from "react";
import { PortalShell, ShellSkeleton } from "@/components/portal-shell";

export default function HRLayout({ children }: LayoutProps<"/hr">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <PortalShell role="hr">{children}</PortalShell>
    </Suspense>
  );
}
