"use client";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import type { DayStatus, LeaveStatus, TimesheetStatus } from "@/lib/types";

const cx = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(" ");

const BUTTON_STYLES = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary: "border border-line bg-surface text-ink hover:border-brand hover:text-brand",
  danger: "bg-red-ink text-white hover:opacity-90",
  quiet: "text-brand hover:bg-brand-soft",
};

export function Button({
  variant = "primary",
  small,
  className,
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof BUTTON_STYLES; small?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        small ? "min-h-9 px-3 text-sm" : "min-h-11 px-4 text-[15px]",
        BUTTON_STYLES[variant],
        className,
      )}
    />
  );
}

export const inputClass =
  "min-h-11 w-full rounded-lg border border-field bg-surface px-3 py-2 text-[15px] text-ink placeholder:text-muted/70 focus:border-brand";

export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg bg-red-soft px-3 py-2 text-sm text-red-ink">
      {children}
    </p>
  );
}

export function PageHeader({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div>
        <h1 className="font-serif text-[28px] leading-tight font-semibold tracking-tight md:text-[32px]">{title}</h1>
        {note && <p className="mt-1 text-muted">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap items-end gap-2">{children}</div>}
    </header>
  );
}

export function Card({
  title,
  action,
  className,
  children,
}: {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cx("min-w-0 rounded-xl border border-line bg-surface p-4 md:p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex min-h-9 items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const TONES = {
  green: "bg-brand-soft text-brand-dark",
  amber: "bg-amber-soft text-amber-ink",
  red: "bg-red-soft text-red-ink",
  blue: "bg-blue-soft text-blue-ink",
  grey: "bg-canvas text-muted",
};

export function Badge({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return (
    <span className={cx("inline-flex items-center rounded-md px-2 py-0.5 text-sm font-medium whitespace-nowrap", TONES[tone])}>
      {children}
    </span>
  );
}

export const DAY_STATUS: Record<DayStatus, { label: string; tone: keyof typeof TONES }> = {
  present: { label: "Present", tone: "green" },
  late: { label: "Late", tone: "amber" },
  missed: { label: "Missed punch out", tone: "red" },
  absent: { label: "Absent", tone: "red" },
  leave: { label: "On leave", tone: "blue" },
  holiday: { label: "Holiday", tone: "grey" },
  off: { label: "Day off", tone: "grey" },
  none: { label: "—", tone: "grey" },
};

export function DayBadge({ status, isToday }: { status: DayStatus; isToday?: boolean }) {
  const { label, tone } = DAY_STATUS[status];
  if (isToday && status === "absent") return <Badge tone="grey">Not in yet</Badge>;
  return <Badge tone={tone}>{label}</Badge>;
}

export function LeaveBadge({ status }: { status: LeaveStatus }) {
  const tone = { pending: "amber", approved: "green", rejected: "red" } as const;
  return <Badge tone={tone[status]}>{status[0].toUpperCase() + status.slice(1)}</Badge>;
}

const SHEET_STATUS = {
  draft: ["Not submitted", "grey"],
  submitted: ["Waiting for HR", "amber"],
  approved: ["Approved", "green"],
  returned: ["Returned", "red"],
} as const;

export function SheetBadge({ status }: { status: TimesheetStatus }) {
  const [label, tone] = SHEET_STATUS[status];
  return <Badge tone={tone}>{label}</Badge>;
}

export function Stepper({
  previous,
  next,
  onPrevious,
  onNext,
  unit,
}: {
  /** Whether each direction is available. */
  previous: boolean;
  next: boolean;
  onPrevious: () => void;
  onNext: () => void;
  unit: "month" | "week";
}) {
  const style =
    "grid size-10 place-items-center rounded-lg border border-line bg-surface hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex gap-1">
      <button type="button" className={style} aria-label={`Previous ${unit}`} disabled={!previous} onClick={onPrevious}>
        <ChevronLeft size={18} aria-hidden />
      </button>
      <button type="button" className={style} aria-label={`Next ${unit}`} disabled={!next} onClick={onNext}>
        <ChevronRight size={18} aria-hidden />
      </button>
    </div>
  );
}

export function Avatar({ name, large }: { name: string; large?: boolean }) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={cx(
        "grid shrink-0 place-items-center rounded-full bg-brand-soft font-semibold text-brand-dark",
        large ? "size-16 text-xl" : "size-9 text-sm",
      )}
    >
      {initials}
    </span>
  );
}

export function Person({ name, detail }: { name: string; detail: string }) {
  return (
    <span className="flex min-w-0 items-center gap-3 text-left">
      <Avatar name={name} />
      <span className="min-w-0">
        <span className="block truncate font-medium">{name}</span>
        <span className="block truncate text-sm text-muted">{detail}</span>
      </span>
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg bg-canvas px-4 py-8 text-center text-muted">{children}</p>;
}

export function Details({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="mt-0.5 font-medium break-words">{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

/** In narrow spaces each row turns into a card: give cells `data-label`, and `data-wide` to span the card. */
export function Table({ head, children }: { head: { label: string; right?: boolean }[]; children: ReactNode }) {
  return (
    <div className="@container -mx-4 overflow-x-auto px-4 md:-mx-5 md:px-5">
      <table className="stack-table w-full text-left text-[15px] [&_td]:border-t [&_td]:border-line [&_td]:py-3 [&_td]:pr-4 [&_td:last-child]:pr-0 [&_th]:pr-4 [&_th]:pb-2 [&_th:last-child]:pr-0">
        <thead>
          <tr>
            {head.map(({ label, right }) => (
              <th
                key={label}
                scope="col"
                className={cx("text-sm font-medium whitespace-nowrap text-muted", right && "text-right")}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex max-w-full gap-1 overflow-x-auto [scrollbar-width:none] rounded-lg border border-line bg-surface p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cx(
            "min-h-9 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors",
            option.value === value ? "bg-brand text-white" : "text-muted hover:text-ink",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Native dialog: the browser handles focus, Escape and the backdrop. */
export function Modal({
  title,
  wide,
  onClose,
  children,
}: {
  title: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={cx(
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-xl bg-surface p-5 text-ink shadow-xl md:p-6",
        wide ? "max-w-3xl" : "max-w-lg",
      )}
    >
      <div className="no-print mb-4 flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-xl font-semibold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-m-2 grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-canvas hover:text-ink"
        >
          <X size={20} aria-hidden />
        </button>
      </div>
      {children}
    </dialog>
  );
}
