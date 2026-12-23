import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { ApiErrorResponse, Employee } from '../types/employee';

interface EmployeeModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialEmployee?: Employee | null;
  suggestedId: string;
  onClose: () => void;
  onSubmit: (employee: Employee) => Promise<{ ok: boolean; error?: ApiErrorResponse }>;
}

const DEFAULT_DEPARTMENTS = [
  'Engineering',
  'Quality Engineering',
  'Cloud Operations',
  'Product Delivery',
  'General',
];

export function EmployeeModal({
  isOpen,
  mode,
  initialEmployee,
  suggestedId,
  onClose,
  onSubmit,
}: EmployeeModalProps) {
  const [form, setForm] = useState<Employee>({
    employee_id: suggestedId,
    first_name: '',
    last_name: '',
    email: '',
    title: '',
    department: 'Engineering',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialEmployee) {
      setForm({ ...initialEmployee });
    } else {
      setForm({
        employee_id: suggestedId,
        first_name: '',
        last_name: '',
        email: '',
        title: '',
        department: 'Engineering',
      });
    }
    setFieldErrors({});
    setGeneralError('');
  }, [isOpen, mode, initialEmployee, suggestedId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleChange = (field: keyof Employee, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (generalError) setGeneralError('');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setGeneralError('');

    const result = await onSubmit(form);
    setSubmitting(false);

    if (result.ok) {
      onClose();
      return;
    }

    if (result.error?.fieldErrors) {
      setFieldErrors(result.error.fieldErrors);
    }
    setGeneralError(result.error?.message || 'Unable to save employee record.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="employee-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-lg border border-neutral-200 bg-white">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <div>
            <h2 id="employee-modal-title" className="text-lg font-semibold text-neutral-900">
              {mode === 'create' ? 'Add Employee' : 'Edit Employee'}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              {mode === 'create'
                ? 'Sends a POST request to /api/employees'
                : `Sends a PUT request to /api/employees/${form.employee_id}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          {generalError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {generalError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="emp-id" className="mb-1.5 block text-xs font-medium text-neutral-700">
                Employee ID
              </label>
              <input
                id="emp-id"
                type="text"
                value={form.employee_id}
                onChange={(e) => handleChange('employee_id', e.target.value)}
                disabled={mode === 'edit'}
                placeholder="EMP-1006"
                className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 font-mono text-sm text-neutral-900 transition-colors placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-500"
              />
              {fieldErrors.employee_id && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.employee_id}</p>
              )}
            </div>

            <div>
              <label htmlFor="emp-dept" className="mb-1.5 block text-xs font-medium text-neutral-700">
                Department
              </label>
              <input
                id="emp-dept"
                list="department-options"
                type="text"
                value={form.department}
                onChange={(e) => handleChange('department', e.target.value)}
                placeholder="Platform Engineering"
                className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 transition-colors placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
              <datalist id="department-options">
                {DEFAULT_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept} />
                ))}
              </datalist>
              {fieldErrors.department && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.department}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="emp-first" className="mb-1.5 block text-xs font-medium text-neutral-700">
                First Name
              </label>
              <input
                id="emp-first"
                type="text"
                value={form.first_name}
                onChange={(e) => handleChange('first_name', e.target.value)}
                placeholder="Zainab"
                className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 transition-colors placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
              {fieldErrors.first_name && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.first_name}</p>
              )}
            </div>

            <div>
              <label htmlFor="emp-last" className="mb-1.5 block text-xs font-medium text-neutral-700">
                Last Name
              </label>
              <input
                id="emp-last"
                type="text"
                value={form.last_name}
                onChange={(e) => handleChange('last_name', e.target.value)}
                placeholder="Yusuf"
                className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 transition-colors placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
              {fieldErrors.last_name && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.last_name}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="emp-email" className="mb-1.5 block text-xs font-medium text-neutral-700">
              Email Address
            </label>
            <input
              id="emp-email"
              type="email"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="zainab.yusuf@example.com"
              className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 transition-colors placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="emp-title" className="mb-1.5 block text-xs font-medium text-neutral-700">
              Job Title
            </label>
            <input
              id="emp-title"
              type="text"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="Backend Engineer"
              className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 transition-colors placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-neutral-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-4 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {submitting
                ? 'Saving...'
                : mode === 'create'
                  ? 'Save Employee'
                  : 'Update Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
