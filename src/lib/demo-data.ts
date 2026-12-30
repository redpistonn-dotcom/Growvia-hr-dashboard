// Made-up people and records so every screen has something to show.
import { addDays, addMonths, datesOfWeek, fromISO, monthOf, weekStartOf } from "./dates.ts";
import { attendanceKey, computePay, isWorkingDay, leaveDays, monthSummary, timesheetKey, workedMinutes } from "./hr-rules.ts";
import type { Employee, LeaveRequest, LeaveStatus, PortalData, Settings, TimesheetStatus } from "./types.ts";

export const DEMO_EMPLOYEE_ID = "GV-004";
const HISTORY_DAYS = 125;
const TIMESHEET_WEEKS = 4;

// name, designation, department, joined N days ago, type, manager, monthly salary
type Row = [string, string, string, number, string, string, number];
const PEOPLE: Row[] = [
  ["Ananya Rao", "HR Manager", "People", 1480, "Full-time", "—", 92000],
  ["Vikram Shetty", "Engineering Lead", "Engineering", 1310, "Full-time", "—", 145000],
  ["Meera Nair", "Marketing Lead", "Marketing", 1105, "Full-time", "—", 98000],
  ["Arjun Kumar", "Frontend Developer", "Engineering", 640, "Full-time", "Vikram Shetty", 68000],
  ["Sana Sheikh", "Backend Developer", "Engineering", 590, "Full-time", "Vikram Shetty", 74000],
  ["Rohit Verma", "Sales Executive", "Sales", 455, "Full-time", "Divya Menon", 46000],
  ["Divya Menon", "Sales Lead", "Sales", 930, "Full-time", "—", 88000],
  ["Karthik Iyer", "Accountant", "Finance", 820, "Full-time", "Ananya Rao", 57000],
  ["Priya Das", "Content Writer", "Marketing", 310, "Contract", "Meera Nair", 39000],
  ["Imran Ali", "QA Engineer", "Engineering", 275, "Full-time", "Vikram Shetty", 52000],
  ["Neha Kulkarni", "Design Intern", "Marketing", 150, "Intern", "Meera Nair", 18000],
  ["Joseph Mathew", "Support Executive", "Sales", 205, "Full-time", "Divya Menon", 34000],
];

/** Stable 0..1 number per input, so the demo looks the same on every reload. */
function noise(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(Math.floor(minutes % 60)).padStart(2, "0")}`;

function createSettings(today: string): Settings {
  const year = fromISO(today).getFullYear();
  return {
    company: { name: "Growvia", email: "hr@growvia.example", address: "Company address goes here" },
    shift: { start: "09:00", end: "18:00", graceMinutes: 15 },
    weeklyOff: [0],
    holidays: [
      { date: `${year}-01-01`, name: "New Year's Day" },
      { date: `${year}-01-26`, name: "Republic Day" },
      { date: `${year}-05-01`, name: "Labour Day" },
      { date: `${year}-08-15`, name: "Independence Day" },
      { date: `${year}-10-02`, name: "Gandhi Jayanti" },
      { date: `${year}-12-25`, name: "Christmas Day" },
    ],
    leaveRules: [
      { type: "Casual leave", daysPerYear: 12 },
      { type: "Sick leave", daysPerYear: 8 },
      { type: "Earned leave", daysPerYear: 15 },
    ],
    salaryParts: [
      { id: "basic", name: "Basic", kind: "earning", mode: "percent", value: 50 },
      { id: "hra", name: "House rent allowance", kind: "earning", mode: "percent", value: 20 },
      { id: "special", name: "Special allowance", kind: "earning", mode: "percent", value: 30 },
      { id: "pf", name: "Provident fund", kind: "deduction", mode: "percent", value: 6 },
      { id: "pt", name: "Professional tax", kind: "deduction", mode: "fixed", value: 200 },
    ],
    projects: [
      { id: "P-1", name: "Website redesign", client: "Sample client A", active: true },
      { id: "P-2", name: "Booking app", client: "Sample client B", active: true },
      { id: "P-3", name: "Brand and content", client: "Sample client C", active: true },
      { id: "P-4", name: "Internal work", client: "Growvia", active: true },
    ],
  };
}

function createEmployees(today: string): Employee[] {
  return PEOPLE.map(([name, designation, department, joinedDaysAgo, employmentType, manager, monthlySalary], i) => {
    const number = String(i + 1).padStart(3, "0");
    const username = name.toLowerCase().replace(" ", ".");
    return {
      id: `GV-${number}`,
      username,
      role: i === 0 ? "hr" : "employee",
      status: "active",
      name,
      email: `${username}@growvia.example`,
      phone: `00000 00${number}`,
      address: `Sample address ${i + 1}`,
      emergencyContact: { name: `Family contact ${i + 1}`, relation: "Family", phone: `00000 01${number}` },
      designation,
      department,
      joiningDate: addDays(today, -joinedDaysAgo),
      employmentType,
      manager,
      monthlySalary,
      bank: { name: "Sample Bank", accountNumber: `000000000${number}`, ifsc: "SMPL0000001" },
    };
  });
}

function createLeaves(today: string, settings: Settings): LeaveRequest[] {
  const casual = "Casual leave";
  const sick = "Sick leave";
  const earned = "Earned leave";
  // employee, type, first day, last day (both relative to today), status, reason
  const rows: [string, string, number, number, LeaveStatus, string][] = [
    ["GV-009", casual, 5, 6, "pending", "Travelling for a family wedding"],
    ["GV-006", sick, 1, 2, "pending", "Dental procedure and one day of rest"],
    ["GV-010", earned, 12, 16, "pending", "Annual trip home"],
    ["GV-008", sick, -1, 1, "approved", "Viral fever"],
    ["GV-004", casual, -24, -23, "approved", "House shifting"],
    ["GV-004", sick, -61, -61, "approved", "Not feeling well"],
    ["GV-004", earned, -40, -36, "rejected", "Short break"],
    ["GV-005", earned, -33, -29, "approved", "Family holiday"],
    ["GV-012", casual, -12, -12, "approved", "Personal work"],
    ["GV-003", earned, -52, -48, "approved", "Family visit"],
    ["GV-007", earned, -9, -7, "approved", "Family function"],
    ["GV-002", casual, 3, 3, "approved", "Personal work"],
    ["GV-004", casual, 9, 10, "pending", "Visiting parents"],
  ];
  return rows.map(([employeeId, type, from, to, status, reason], i) => {
    const start = addDays(today, from);
    const end = addDays(today, to);
    return {
      id: `L-${i + 1}`,
      employeeId,
      type,
      from: start,
      to: end,
      days: Math.max(1, leaveDays(start, end, settings)),
      reason,
      status,
      appliedOn: addDays(today, Math.min(from - 4, -1)),
      decisionNote: status === "rejected" ? "Release week. Please pick later dates." : undefined,
    };
  });
}

function addAttendance(data: PortalData) {
  const { today, settings } = data;
  const lastWorkday = [1, 2, 3, 4, 5, 6].map((n) => addDays(today, -n)).find((d) => isWorkingDay(d, settings));

  for (const employee of data.employees) {
    for (let ago = HISTORY_DAYS; ago >= 0; ago--) {
      const date = addDays(today, -ago);
      const isToday = ago === 0;
      // Today always gets punches, so the demo is not empty on a Sunday or holiday.
      if (date < employee.joiningDate || (!isToday && !isWorkingDay(date, settings))) continue;
      if (data.leaves.some((l) => l.employeeId === employee.id && l.status === "approved" && l.from <= date && date <= l.to))
        continue;
      // The demo employee has not punched in yet, so the button can be tried.
      if (isToday && [DEMO_EMPLOYEE_ID, "GV-011"].includes(employee.id)) continue;

      const roll = noise(`${employee.id}${date}`);
      const spread = noise(`${date}${employee.id}`);
      if (!isToday && roll < 0.02) continue; // absent
      const late = roll > 0.89;
      const missedOut = roll < 0.03 || (date === lastWorkday && employee.id === "GV-005");
      data.attendance[attendanceKey(employee.id, date)] = {
        employeeId: employee.id,
        date,
        in: clock(late ? 560 + spread * 50 : 525 + spread * 28),
        out: isToday || missedOut ? undefined : clock(1078 + spread * 55),
      };
    }
  }
}

const PROJECTS_BY_DEPARTMENT: Record<string, string[]> = {
  Engineering: ["P-1", "P-2"],
  Marketing: ["P-3", "P-1"],
  Sales: ["P-2", "P-4"],
};
const NOTES: Record<string, string[]> = {
  "P-1": ["Homepage sections", "Contact form and fixes", "Page speed work"],
  "P-2": ["Booking flow", "Client feedback changes", "Payment screen"],
  "P-3": ["Blog drafts", "Social posts", "Landing page copy"],
  "P-4": ["Team meeting and planning", "Monthly reports", "Records and paperwork"],
};

function addTimesheets(data: PortalData) {
  const thisWeek = weekStartOf(data.today);
  for (const employee of data.employees) {
    const [main, second] = PROJECTS_BY_DEPARTMENT[employee.department] ?? ["P-4", "P-4"];
    for (let ago = 0; ago < TIMESHEET_WEEKS; ago++) {
      const weekStart = addDays(thisWeek, -7 * ago);
      for (const date of datesOfWeek(weekStart)) {
        const worked = Math.floor(workedMinutes(data.attendance[attendanceKey(employee.id, date)]) / 30) / 2 - 1; // minus lunch
        if (worked <= 0 || date >= data.today) continue;
        const roll = noise(`${date}-${employee.id}`);
        const side = main !== second && roll > 0.45 ? 2 : 0;
        const add = (projectId: string, hours: number) =>
          data.timeEntries.push({
            id: `T-${employee.id}-${date}-${projectId}`,
            employeeId: employee.id,
            date,
            projectId,
            hours,
            note: NOTES[projectId][Math.floor(roll * 3)],
          });
        add(main, worked - side);
        if (side) add(second, side);
      }
      if (ago === 0) continue; // the current week is still a draft
      let status: TimesheetStatus = "approved";
      if (ago === 1 && ["GV-002", "GV-005", "GV-006", "GV-010"].includes(employee.id)) status = "submitted";
      if (ago === 1 && employee.id === "GV-009") status = "returned";
      if (ago === 1 && employee.id === "GV-012") status = "draft";
      if (status === "draft") continue;
      data.timesheets[timesheetKey(employee.id, weekStart)] = {
        status,
        submittedOn: addDays(weekStart, 5),
        returnNote: status === "returned" ? "Please add more detail for Wednesday." : undefined,
      };
    }
  }
}

export function createDemoData(today: string): PortalData {
  const settings = createSettings(today);
  const data: PortalData = {
    today,
    settings,
    employees: createEmployees(today),
    leaves: createLeaves(today, settings),
    attendance: {},
    payslips: [],
    payrollDrafts: {},
    documents: [],
    timeEntries: [],
    timesheets: {},
  };
  addAttendance(data);
  addTimesheets(data);

  const thisMonth = monthOf(today);
  for (const employee of data.employees) {
    for (const month of [-3, -2, -1].map((n) => addMonths(thisMonth, n))) {
      if (employee.joiningDate.slice(0, 7) > month) continue;
      const unpaidDays = monthSummary(data, employee, month).absent;
      data.payslips.push({
        ...computePay({ monthlySalary: employee.monthlySalary, month, unpaidDays, bonus: 0, parts: settings.salaryParts }),
        id: `${employee.id}_${month}`,
        employeeId: employee.id,
        month,
        unpaidDays,
        issuedOn: `${addMonths(month, 1)}-01`,
      });
    }
    const letter = employee.employmentType === "Intern" ? "Internship letter" : "Offer letter";
    data.documents.push({
      id: `D-${employee.id}`,
      employeeId: employee.id,
      type: letter,
      fileName: `${employee.username}-${letter.toLowerCase().replace(" ", "-")}.pdf`,
      addedOn: employee.joiningDate,
    });
  }
  return data;
}
