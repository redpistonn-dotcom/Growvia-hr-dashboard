"use client";
import { usePortal } from "@/components/portal-shell";
import { Avatar, Card, Details, Empty, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/dates";

export function MyProfile() {
  const { data, me } = usePortal();
  const documents = data.documents.filter((d) => d.employeeId === me.id);
  const { emergencyContact } = me;

  return (
    <>
      <PageHeader title="My profile" note="Something out of date? Ask HR to change it." />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <div className="flex items-center gap-4">
            <Avatar name={me.name} large />
            <div>
              <h2 className="text-xl font-semibold">{me.name}</h2>
              <p className="text-muted">
                {me.designation}, {me.department}
              </p>
            </div>
          </div>
        </Card>
        <Card title="Personal">
          <Details
            items={[
              ["Phone", me.phone],
              ["Email", me.email],
              ["Address", me.address],
              ["Emergency contact", `${emergencyContact.name} (${emergencyContact.relation}), ${emergencyContact.phone}`],
            ]}
          />
        </Card>
        <Card title="Job">
          <Details
            items={[
              ["Employee ID", me.id],
              ["Joined", formatDate(me.joiningDate)],
              ["Employment type", me.employmentType],
              ["Manager", me.manager],
            ]}
          />
        </Card>
        <Card title="Documents" className="lg:col-span-2">
          {documents.length === 0 && <Empty>HR has not added any documents yet.</Empty>}
          <ul>
            {documents.map((d) => (
              <li key={d.id} className="border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0">
                <p className="font-medium">{d.type}</p>
                <p className="text-sm break-all text-muted">
                  {d.fileName}, added {formatDate(d.addedOn)}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
