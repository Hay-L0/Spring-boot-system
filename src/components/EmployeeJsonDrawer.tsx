import { useEffect, useState } from 'react';
import { Check, Copy, Pencil, Trash2, X } from 'lucide-react';
import type { Employee } from '../types/employee';

interface EmployeeJsonDrawerProps {
  employee: Employee | null;
  statusMeta?: { status: number; durationMs: number; endpoint: string };
  onClose: () => void;
  onEdit: (employee: Employee) => void;
  onDelete: (employeeId: string) => void;
}

export function EmployeeJsonDrawer({
  employee,
  statusMeta,
  onClose,
  onEdit,
  onDelete,
}: EmployeeJsonDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!employee) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [employee, onClose]);

  if (!employee) return null;

  const jsonText = JSON.stringify(employee, null, 2);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(jsonText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/30"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-employee-name"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-neutral-200 bg-white">
        <div className="flex items-start justify-between border-b border-neutral-200 px-6 py-5">
          <div className="min-w-0">
            <p className="font-mono text-xs text-neutral-500 tabular-nums">
              {employee.employee_id}
            </p>
            <h2
              id="drawer-employee-name"
              className="mt-1 truncate text-xl font-semibold text-neutral-900"
            >
              {employee.first_name} {employee.last_name}
            </h2>
            <p className="mt-0.5 text-sm text-neutral-600">
              {employee.title} · {employee.department}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <dl className="divide-y divide-neutral-200 border-y border-neutral-200 text-sm">
            <div className="flex items-center justify-between py-3">
              <dt className="text-neutral-500">Email</dt>
              <dd className="truncate font-mono text-xs text-neutral-900">{employee.email}</dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-neutral-500">Department</dt>
              <dd className="text-neutral-900">{employee.department}</dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-neutral-500">Endpoint</dt>
              <dd className="font-mono text-xs text-neutral-900">
                {statusMeta?.endpoint ?? `GET /api/employees/${employee.employee_id}`}
              </dd>
            </div>
            {statusMeta && (
              <div className="flex items-center justify-between py-3">
                <dt className="text-neutral-500">Response</dt>
                <dd className="font-mono text-xs text-[#008566] tabular-nums">
                  {statusMeta.status} OK · {statusMeta.durationMs} ms
                </dd>
              </div>
            )}
          </dl>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-medium text-neutral-600">JSON Response Payload</h3>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#008566]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy JSON'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-md border border-neutral-200 bg-neutral-50 p-4 font-mono text-xs leading-relaxed text-neutral-800">
              {jsonText}
            </pre>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-neutral-200 px-6 py-4">
          <button
            type="button"
            onClick={() => onDelete(employee.employee_id)}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
          <button
            type="button"
            onClick={() => onEdit(employee)}
            className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 whitespace-nowrap shrink-0"
          >
            <Pencil className="h-4 w-4" />
            Edit Record
          </button>
        </div>
      </div>
    </div>
  );
}
