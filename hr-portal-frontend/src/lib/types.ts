// Shapes shared by every screen. The NestJS API should return these same shapes.

export type Role = "hr" | "employee";

export type Employee = {
  id: string;
  username: string;
  role: Role;
  status: "active" | "inactive";
  // Personal
  name: string;
  email: string;
  phone: string;
  address: string;
  emergencyContact: { name: string; relation: string; phone: string };
  // Job
  designation: string;
  department: string;
  joiningDate: string;
  employmentType: string;
  manager: string;
  // Restricted: HR only
  monthlySalary: number;
  bank: { name: string; accountNumber: string; ifsc: string };
};

/** Dates are local `YYYY-MM-DD`, times are local `HH:mm`. */
export type AttendanceRecord = {
  employeeId: string;
  date: string;
  in: string;
  out?: string;
  correctedNote?: string;
};

export type DayStatus = "present" | "late" | "missed" | "absent" | "leave" | "holiday" | "off" | "none";

export type LeaveStatus = "pending" | "approved" | "rejected";

export type LeaveRequest = {
  id: string;
  employeeId: string;
  type: string;
  from: string;
  to: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  appliedOn: string;
  decisionNote?: string;
};

export type PayLine = { name: string; amount: number };

export type PayBreakdown = {
  earnings: PayLine[];
  deductions: PayLine[];
  totalEarnings: number;
  totalDeductions: number;
  net: number;
};

/** An issued payslip is a snapshot: later salary changes never alter it. */
export type Payslip = PayBreakdown & {
  id: string;
  employeeId: string;
  month: string; // YYYY-MM
  unpaidDays: number;
  issuedOn: string;
};

/** HR's edits to a month that is not issued yet. */
export type PayrollDraft = { unpaidDays: number; bonus: number };

export type EmployeeDocument = {
  id: string;
  employeeId: string;
  type: string;
  fileName: string;
  addedOn: string;
};

export type Project = { id: string; name: string; client: string; active: boolean };

export type TimeEntry = {
  id: string;
  employeeId: string;
  date: string;
  projectId: string;
  hours: number;
  note: string;
};

export type TimesheetStatus = "draft" | "submitted" | "approved" | "returned";

/** One employee's week. A week without a record is a draft. */
export type Timesheet = { status: TimesheetStatus; submittedOn?: string; returnNote?: string };

export type SalaryPart = {
  id: string;
  name: string;
  kind: "earning" | "deduction";
  mode: "percent" | "fixed";
  value: number;
};

export type LeaveRule = { type: string; daysPerYear: number };
export type Holiday = { date: string; name: string };

export type Settings = {
  company: { name: string; email: string; address: string };
  shift: { start: string; end: string; graceMinutes: number };
  weeklyOff: number[]; // 0 = Sunday
  holidays: Holiday[];
  leaveRules: LeaveRule[];
  salaryParts: SalaryPart[];
  projects: Project[];
};

export type PortalData = {
  today: string;
  employees: Employee[];
  /** Keyed by `attendanceKey(employeeId, date)`. */
  attendance: Record<string, AttendanceRecord>;
  leaves: LeaveRequest[];
  payslips: Payslip[];
  /** Keyed by `payslipKey(employeeId, month)`. */
  payrollDrafts: Record<string, PayrollDraft>;
  documents: EmployeeDocument[];
  timeEntries: TimeEntry[];
  /** Keyed by `timesheetKey(employeeId, weekStart)`. */
  timesheets: Record<string, Timesheet>;
  settings: Settings;
};
