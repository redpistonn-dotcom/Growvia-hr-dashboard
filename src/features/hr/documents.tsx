"use client";
import { Plus } from "lucide-react";
import { useState } from "react";
import { usePortal } from "@/components/portal-shell";
import { Button, Card, Empty, Field, inputClass, Modal, PageHeader, Person, Table } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { addDocument } from "@/lib/store";

const DOCUMENT_TYPES = ["Offer letter", "Internship letter", "Experience letter", "Contract", "ID proof", "Other"];

export function Documents() {
  const { data } = usePortal();
  const [type, setType] = useState("");
  const [adding, setAdding] = useState(false);
  const shown = data.documents.filter((d) => !type || d.type === type);

  return (
    <>
      <PageHeader title="Documents" note="Offer letters, internship letters and other employment files.">
        <Button onClick={() => setAdding(true)}>
          <Plus size={18} aria-hidden /> Add document
        </Button>
      </PageHeader>
      <select
        aria-label="Document type"
        className={`${inputClass} mb-4 sm:max-w-60`}
        value={type}
        onChange={(e) => setType(e.target.value)}
      >
        <option value="">All types</option>
        {DOCUMENT_TYPES.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      <Card>
        {shown.length === 0 ? (
          <Empty>No documents of this type yet.</Empty>
        ) : (
          <Table head={[{ label: "Employee" }, { label: "Type" }, { label: "File" }, { label: "Added" }]}>
            {shown.map((d) => {
              const employee = data.employees.find((e) => e.id === d.employeeId);
              return (
                <tr key={d.id}>
                  <td data-wide className="min-w-52">
                    <Person name={employee?.name ?? d.employeeId} detail={d.employeeId} />
                  </td>
                  <td data-label="Type">{d.type}</td>
                  <td data-wide data-label="File" className="min-w-48 break-all text-muted @max-[860px]:order-last">
                    {d.fileName}
                  </td>
                  <td data-label="Added" className="whitespace-nowrap">
                    {formatDate(d.addedOn)}
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
      {adding && (
        <Modal title="Add document" onClose={() => setAdding(false)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              addDocument({
                employeeId: String(form.get("employeeId")),
                type: String(form.get("type")),
                fileName: (form.get("file") as File).name,
              });
              setAdding(false);
            }}
          >
            <Field label="Employee">
              <select name="employeeId" className={inputClass}>
                {data.employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Type">
              <select name="type" className={inputClass}>
                {DOCUMENT_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="File" hint="Demo: only the file name is saved. The file itself is not uploaded yet.">
              <input name="file" type="file" required accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" className={inputClass} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setAdding(false)}>
                Cancel
              </Button>
              <Button type="submit">Add document</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
