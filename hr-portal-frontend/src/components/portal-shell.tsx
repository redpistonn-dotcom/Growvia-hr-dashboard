"use client";
import {
  BarChart3,
  CalendarClock,
  CalendarDays,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Timer,
  UserRound,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui";
import { Logo } from "@/components/logo";
import { signOut, usePortalData, useSessionId } from "@/lib/store";
import type { Employee, PortalData, Role } from "@/lib/types";

type NavItem = { href: string; label: string; icon: LucideIcon };

const NAV: Record<Role, NavItem[]> = {
  employee: [
    { href: "/employee", label: "Overview", icon: LayoutDashboard },
    { href: "/employee/attendance", label: "Attendance", icon: CalendarClock },
    { href: "/employee/timesheet", label: "Timesheet", icon: Timer },
    { href: "/employee/leave", label: "Leave", icon: CalendarDays },
    { href: "/employee/payslips", label: "Payslips", icon: Wallet },
    { href: "/employee/profile", label: "Profile", icon: UserRound },
  ],
  hr: [
    { href: "/hr", label: "Overview", icon: LayoutDashboard },
    { href: "/hr/attendance", label: "Attendance", icon: CalendarClock },
    { href: "/hr/timesheets", label: "Timesheets", icon: Timer },
    { href: "/hr/leave", label: "Leave", icon: CalendarDays },
    { href: "/hr/employees", label: "Employees", icon: Users },
    { href: "/hr/payroll", label: "Payroll", icon: Wallet },
    { href: "/hr/reports", label: "Reports", icon: BarChart3 },
    { href: "/hr/documents", label: "Documents", icon: FileText },
    { href: "/hr/settings", label: "Settings", icon: Settings },
  ],
};

/** Phones show this many links in the bottom bar; the rest sit behind the Menu button. */
const BOTTOM_BAR_LINKS = 4;

const barItemClass =
  "flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted aria-[current]:text-brand";

const PortalContext = createContext<{ data: PortalData; me: Employee } | null>(null);

/** Portal data and the signed-in person. Only works inside PortalShell. */
export function usePortal() {
  const portal = useContext(PortalContext);
  if (!portal) throw new Error("usePortal must be used inside PortalShell");
  return portal;
}

export function PortalShell({ role, children }: { role: Role; children: ReactNode }) {
  const data = usePortalData();
  const sessionId = useSessionId();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const me = data?.employees.find((e) => e.id === sessionId && e.status === "active");
  // Screen guard for the demo. The API must check the role on every request.
  const redirectTo = !data ? null : !me ? "/" : me.role !== role ? `/${me.role}` : null;
  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);

  if (!data || !me || redirectTo) return <ShellSkeleton />;

  const nav = NAV[role];
  const isCurrent = (href: string) => (href === `/${role}` ? pathname === href : pathname.startsWith(href));
  const waiting: Record<string, number> =
    role === "hr"
      ? {
          "/hr/leave": data.leaves.filter((l) => l.status === "pending").length,
          "/hr/timesheets": Object.values(data.timesheets).filter((t) => t.status === "submitted").length,
        }
      : {};
  const inBar = nav.slice(0, BOTTOM_BAR_LINKS);
  const menuIsCurrent = menuOpen || !inBar.some((item) => isCurrent(item.href));

  const leave = () => {
    signOut();
    router.replace("/");
  };

  const links = nav.map(({ href, label, icon: Icon }) => (
    <Link
      key={href}
      href={href}
      onClick={() => setMenuOpen(false)}
      aria-current={isCurrent(href) ? "page" : undefined}
      className="flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-mint aria-[current=page]:bg-brand aria-[current=page]:text-white"
    >
      <Icon size={19} aria-hidden />
      {label}
      {waiting[href] > 0 && (
        <span className="ml-auto rounded-md bg-mint px-1.5 text-sm font-semibold text-night">
          {waiting[href]}
          <span className="sr-only"> waiting</span>
        </span>
      )}
    </Link>
  ));

  const account = (
    <div className="mt-auto flex items-center gap-3 border-t border-white/15 pt-4 text-white">
      <Avatar name={me.name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{me.name}</span>
        <span className="block truncate text-sm text-white/70">{me.designation}</span>
      </span>
      <button
        type="button"
        onClick={leave}
        aria-label="Sign out"
        title="Sign out"
        className="grid size-10 place-items-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-mint"
      >
        <LogOut size={19} aria-hidden />
      </button>
    </div>
  );

  return (
    <PortalContext value={{ data, me }}>
      <div className="lg:grid lg:grid-cols-[248px_1fr]">
        <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-night p-4 lg:flex">
          <div className="px-2 pt-2 pb-6">
            <Logo />
          </div>
          <nav aria-label="Main" className="flex flex-col gap-1">
            {links}
          </nav>
          {account}
        </aside>

        <header className="sticky top-0 z-20 flex h-15 items-center justify-between bg-night px-4 lg:hidden">
          <Logo />
          {role === "employee" ? (
            <Link href="/employee/profile" aria-label="My profile" className="rounded-full focus-visible:outline-mint">
              <Avatar name={me.name} />
            </Link>
          ) : (
            <Avatar name={me.name} />
          )}
        </header>
        {menuOpen && (
          <div className="fixed inset-x-0 top-15 bottom-16 z-20 flex flex-col overflow-y-auto bg-night p-4 lg:hidden">
            <nav aria-label="All pages" className="mb-4 flex flex-col gap-1">
              {links}
            </nav>
            {account}
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl min-w-0 px-4 pt-6 pb-24 md:px-8 lg:py-8">{children}</main>

        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          {inBar.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenuOpen(false)}
              aria-current={!menuOpen && isCurrent(href) ? "page" : undefined}
              className={barItemClass}
            >
              <span className="relative">
                <Icon size={21} aria-hidden />
                {waiting[href] > 0 && (
                  <span className="absolute -top-0.5 -right-1.5 size-2.5 rounded-full border-2 border-surface bg-red-ink" />
                )}
              </span>
              {label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-current={menuIsCurrent ? "true" : undefined}
            className={barItemClass}
          >
            {menuOpen ? <X size={21} aria-hidden /> : <Menu size={21} aria-hidden />}
            Menu
          </button>
        </nav>
      </div>
    </PortalContext>
  );
}

export function ShellSkeleton() {
  return (
    <div className="lg:grid lg:grid-cols-[248px_1fr]" aria-busy="true">
      <div className="h-15 bg-night lg:h-dvh" />
      <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-8 motion-safe:animate-pulse md:px-8">
        <p className="sr-only">Loading</p>
        <div className="h-8 w-48 rounded-lg bg-line" />
        <div className="h-40 rounded-xl bg-line/70" />
        <div className="h-64 rounded-xl bg-line/70" />
      </div>
    </div>
  );
}
