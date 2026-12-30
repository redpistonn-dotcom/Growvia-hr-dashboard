"use client";
import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePortal } from "@/components/portal-shell";
import { Badge, Button, Card, Empty, inputClass, PageHeader, Person } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { EmployeeForm } from "./employee-form";

export function Employees() {
  const { data } = usePortal();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("active");
  const [adding, setAdding] = useState(false);

  const departments = [...new Set(data.employees.map((e) => e.department))].sort();
  const query = search.trim().toLowerCase();
  const shown = data.employees.filter(
    (e) =>
      (!status || e.status === status) &&
      (!department || e.department === department) &&
      (!query || `${e.name} ${e.id} ${e.designation} ${e.email}`.toLowerCase().includes(query)),
  );

  return (
    <>
      <PageHeader title="Employees" note={`${data.employees.filter((e) => e.status === "active").length} active`}>
        <Button onClick={() => setAdding(true)}>
          <Plus size={18} aria-hidden /> Add employee
        </Button>
      </PageHeader>
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_200px_160px]">
        <input
          type="search"
          aria-label="Search employees"
          placeholder="Search by name, ID or designation"
          className={inputClass}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select aria-label="Department" className={inputClass} value={department} onChange={(e) => setDepartment(e.target.value)}>
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <select aria-label="Status" className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="">All</option>
        </select>
      </div>
      <Card className="p-2 md:p-2">
        {shown.length === 0 && <Empty>No employees match. Clear the search or change a filter.</Empty>}
        <ul>
          {shown.map((e) => (
            <li key={e.id} className="border-t border-line first:border-t-0">
              <Link
                href={`/hr/employees/${e.id}`}
                className="grid grid-cols-[1fr_auto] items-center gap-4 rounded-lg px-3 py-3 hover:bg-canvas md:grid-cols-[minmax(0,1.5fr)_1fr_1fr_1fr_auto]"
              >
                <Person name={e.name} detail={`${e.id}, ${e.designation}`} />
                <span className="hidden md:block">{e.department}</span>
                <span className="hidden md:block">{e.employmentType}</span>
                <span className="hidden text-muted md:block">Joined {formatDate(e.joiningDate)}</span>
                <span className="flex items-center gap-2">
                  {e.status === "inactive" && <Badge tone="grey">Inactive</Badge>}
                  <ChevronRight size={18} className="text-muted" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      {adding && <EmployeeForm onClose={() => setAdding(false)} onSaved={(id) => router.push(`/hr/employees/${id}`)} />}
    </>
  );
}
