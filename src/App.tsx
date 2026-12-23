/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiExplorerView } from './components/ApiExplorerView';
import { DirectoryView } from './components/DirectoryView';
import { EmployeeJsonDrawer } from './components/EmployeeJsonDrawer';
import { EmployeeModal } from './components/EmployeeModal';
import { SpringBootCodeView } from './components/SpringBootCodeView';
import type {
  ApiErrorResponse,
  AppView,
  Employee,
  EmployeesResponse,
  HttpMethod,
  RequestLogEntry,
} from './types/employee';

function getNextEmployeeId(employees: Employee[]): string {
  let maxNumber = 1000;
  for (const emp of employees) {
    const match = emp.employee_id.match(/(\d+)$/);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNumber) maxNumber = parsed;
    }
  }
  return `EMP-${maxNumber + 1}`;
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function prettyJson(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export default function App() {
  const [view, setView] = useState<AppView>('directory');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<RequestLogEntry[]>([]);
  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  const [inspectedEmployee, setInspectedEmployee] = useState<Employee | null>(null);
  const [resetToken, setResetToken] = useState(0);
  const [inspectedMeta, setInspectedMeta] = useState<{
    status: number;
    durationMs: number;
    endpoint: string;
  }>();

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3200);
  }, []);

  const recordLog = useCallback((entry: RequestLogEntry) => {
    setLogs((prev) => [entry, ...prev].slice(0, 20));
  }, []);

  const executeApiRequest = useCallback(
    async (input: {
      method: HttpMethod;
      path: string;
      body?: string;
    }): Promise<RequestLogEntry> => {
      const started = performance.now();
      const headers: Record<string, string> = {};
      let status = 0;
      let statusText = 'Network Error';
      let responseText = '';

      try {
        const res = await fetch(input.path, {
          method: input.method,
          headers:
            input.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
          body: input.body,
        });
        status = res.status;
        statusText = res.statusText || (res.ok ? 'OK' : 'Error');
        const contentType = res.headers.get('content-type');
        const location = res.headers.get('location');
        if (contentType) headers['content-type'] = contentType;
        if (location) headers['location'] = location;
        responseText = await res.text();
      } catch (err) {
        responseText = JSON.stringify(
          {
            error: 'Network Error',
            message: err instanceof Error ? err.message : 'Unable to reach the server.',
          },
          null,
          2
        );
      }

      const durationMs = Math.max(1, Math.round(performance.now() - started));
      const entry: RequestLogEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        method: input.method,
        path: input.path,
        status,
        statusText,
        durationMs,
        timestamp: formatTimeNow(),
        requestBody: input.body,
        responseBody: prettyJson(responseText),
        headers,
      };
      recordLog(entry);
      return entry;
    },
    [recordLog]
  );

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    const entry = await executeApiRequest({ method: 'GET', path: '/api/employees' });
    if (entry.status >= 200 && entry.status < 300) {
      try {
        const parsed = JSON.parse(entry.responseBody) as EmployeesResponse;
        setEmployees(Array.isArray(parsed.Employees) ? parsed.Employees : []);
      } catch {
        setError('Server returned an unexpected JSON response.');
      }
    } else {
      setError(`Request failed with status ${entry.status || 'unreachable'}.`);
    }
    setLoading(false);
  }, [executeApiRequest]);

  useEffect(() => {
    void loadEmployees();
  }, [loadEmployees]);

  const suggestedId = useMemo(() => getNextEmployeeId(employees), [employees]);

  const handleExplorerRequest = useCallback(
    async (input: { method: HttpMethod; path: string; body?: string }) => {
      const entry = await executeApiRequest(input);
      if (
        input.method !== 'GET' &&
        entry.status >= 200 &&
        entry.status < 300
      ) {
        // Refresh employee list silently after a mutation in the API Explorer
        const refreshRes = await fetch('/api/employees');
        if (refreshRes.ok) {
          const parsed = (await refreshRes.json()) as EmployeesResponse;
          setEmployees(Array.isArray(parsed.Employees) ? parsed.Employees : []);
        }
      }
      return entry;
    },
    [executeApiRequest]
  );

  const handleOpenCreate = () => {
    setModalMode('create');
    setEditingEmployee(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (employee: Employee) => {
    setInspectedEmployee(null);
    setModalMode('edit');
    setEditingEmployee(employee);
    setModalOpen(true);
  };

  const handleInspect = async (employee: Employee) => {
    const endpoint = `/api/employees/${encodeURIComponent(employee.employee_id)}`;
    const entry = await executeApiRequest({ method: 'GET', path: endpoint });
    if (entry.status >= 200 && entry.status < 300) {
      try {
        const data = JSON.parse(entry.responseBody) as Employee;
        setInspectedEmployee(data);
        setInspectedMeta({
          status: entry.status,
          durationMs: entry.durationMs,
          endpoint: `GET ${endpoint}`,
        });
      } catch {
        setInspectedEmployee(employee);
      }
    } else {
      showToast(`Could not load ${employee.employee_id} (${entry.status}).`, true);
    }
  };

  const handleSaveEmployee = async (
    payload: Employee
  ): Promise<{ ok: boolean; error?: ApiErrorResponse }> => {
    const isCreate = modalMode === 'create';
    const path = isCreate
      ? '/api/employees'
      : `/api/employees/${encodeURIComponent(editingEmployee?.employee_id || payload.employee_id)}`;

    const entry = await executeApiRequest({
      method: isCreate ? 'POST' : 'PUT',
      path,
      body: JSON.stringify(payload, null, 2),
    });

    if (entry.status >= 200 && entry.status < 300) {
      const saved = JSON.parse(entry.responseBody) as Employee;
      if (isCreate) {
        setEmployees((prev) => [...prev, saved]);
        showToast(`201 Created · Added ${saved.first_name} ${saved.last_name}`);
      } else {
        setEmployees((prev) =>
          prev.map((emp) => (emp.employee_id === saved.employee_id ? saved : emp))
        );
        showToast(`200 OK · Updated ${saved.first_name} ${saved.last_name}`);
      }
      return { ok: true };
    }

    try {
      const apiError = JSON.parse(entry.responseBody) as ApiErrorResponse;
      return { ok: false, error: apiError };
    } catch {
      return {
        ok: false,
        error: { status: entry.status, error: 'Error', message: 'Request failed.' },
      };
    }
  };

  const handleDeleteEmployee = async (employeeId: string) => {
    const entry = await executeApiRequest({
      method: 'DELETE',
      path: `/api/employees/${encodeURIComponent(employeeId)}`,
    });

    if (entry.status >= 200 && entry.status < 300) {
      setEmployees((prev) => prev.filter((emp) => emp.employee_id !== employeeId));
      if (inspectedEmployee?.employee_id === employeeId) {
        setInspectedEmployee(null);
      }
      showToast(`200 OK · Removed ${employeeId}`);
    } else {
      showToast(`Failed to remove ${employeeId} (${entry.status}).`, true);
    }
  };

  const handleResetData = async () => {
    const entry = await executeApiRequest({
      method: 'POST',
      path: '/api/employees/reset',
    });
    if (entry.status >= 200 && entry.status < 300) {
      const parsed = JSON.parse(entry.responseBody) as EmployeesResponse;
      setEmployees(Array.isArray(parsed.Employees) ? parsed.Employees : []);
      setInspectedEmployee(null);
      setInspectedMeta(undefined);
      setModalOpen(false);
      setEditingEmployee(null);
      setLogs([]);
      setView('directory');
      setResetToken((prev) => prev + 1);
      showToast('Default state restored');
    } else {
      showToast('Unable to reset sample data.', true);
    }
  };

  const navItems: { id: AppView; label: string }[] = [
    { id: 'directory', label: 'Directory' },
    { id: 'explorer', label: 'API Explorer' },
    { id: 'code', label: 'Spring Boot Code' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#111111]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-[#FAFAFA]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('directory')}
            className="text-base font-semibold tracking-tight text-neutral-900 whitespace-nowrap shrink-0"
          >
            Employee Service
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 sm:flex"
          >
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-neutral-900 underline decoration-[#01A982] decoration-2 underline-offset-8'
                      : 'text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleOpenCreate}
              className="rounded-md bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-neutral-800 whitespace-nowrap shrink-0"
            >
              Add Employee
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8 sm:py-10">
        {/* Mobile view switcher inside main canvas (keeps header strictly 1 row) */}
        <div className="mb-6 flex items-center gap-1 border-b border-neutral-200 sm:hidden">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#01A982] text-neutral-900'
                    : 'border-transparent text-neutral-500'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {toast && (
          <div
            role="status"
            className={`mb-6 flex items-center justify-between rounded-md border px-4 py-2.5 text-xs font-medium ${
              toast.isError
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-[#01A982]/30 bg-[#01A982]/8 text-[#006B52]'
            }`}
          >
            <span className="font-mono">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-4 underline-offset-2 hover:underline whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {view === 'directory' && (
          <DirectoryView
            employees={employees}
            loading={loading}
            error={error}
            lastRequest={logs[0]}
            onRetry={loadEmployees}
            onAddClick={handleOpenCreate}
            onInspect={handleInspect}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteEmployee}
            onReset={handleResetData}
            resetToken={resetToken}
          />
        )}

        {view === 'explorer' && (
          <ApiExplorerView
            employees={employees}
            suggestedId={suggestedId}
            logs={logs}
            onExecuteRequest={handleExplorerRequest}
            onClearLogs={() => setLogs([])}
            resetToken={resetToken}
          />
        )}

        {view === 'code' && <SpringBootCodeView />}
      </main>

      <footer className="border-t border-neutral-200 bg-[#FAFAFA]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 text-xs text-neutral-500">
          <span>Spring Boot Employee Management System</span>
          <span>Java · REST API · JSON</span>
        </div>
      </footer>

      <EmployeeModal
        isOpen={modalOpen}
        mode={modalMode}
        initialEmployee={editingEmployee}
        suggestedId={suggestedId}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveEmployee}
      />

      <EmployeeJsonDrawer
        employee={inspectedEmployee}
        statusMeta={inspectedMeta}
        onClose={() => setInspectedEmployee(null)}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteEmployee}
      />
    </div>
  );
}
