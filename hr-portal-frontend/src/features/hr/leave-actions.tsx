"use client";
import { useState } from "react";
import { usePortal } from "@/components/portal-shell";
import { Button, Field, inputClass, Modal } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { leaveBalances } from "@/lib/hr-rules";
import { decideLeave } from "@/lib/store";
import type { LeaveRequest } from "@/lib/types";

/** Approve and reject buttons for one pending request. Rejecting asks for a note. */
export function LeaveActions({ request, name }: { request: LeaveRequest; name: string }) {
  const { data } = usePortal();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const balance = leaveBalances(data, request.employeeId, request.from.slice(0, 4)).find((b) => b.type === request.type);
  const enough = (balance?.left ?? 0) >= request.days;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button small variant="secondary" onClick={() => setRejecting(true)} aria-label={`Reject ${name}'s request`}>
        Reject
      </Button>
      <Button
        small
        disabled={!enough}
        onClick={() => decideLeave(request.id, "approved")}
        aria-label={`Approve ${name}'s request`}
      >
        Approve
      </Button>
      {!enough && <span className="text-sm text-red-ink">Not enough balance</span>}
      {rejecting && (
        <Modal title="Reject leave request" onClose={() => setRejecting(false)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              decideLeave(request.id, "rejected", note.trim() || undefined);
              setRejecting(false);
            }}
          >
            <p className="text-muted">
              {name}, {request.type.toLowerCase()} from {formatDate(request.from)} to {formatDate(request.to)}.
            </p>
            <Field label="Note to the employee (optional)">
              <textarea className={inputClass} rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setRejecting(false)}>
                Keep pending
              </Button>
              <Button type="submit" variant="danger">
                Reject request
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
