import { useEffect, useMemo, useState } from 'react';
import { Code2, Download, Pencil, RotateCcw, Search, Trash2 } from 'lucide-react';
import type { Employee, RequestLogEntry } from '../types/employee';

interface DirectoryViewProps {
  employees: Employee[];
  loading: boolean;
  error: string | null;
  lastRequest?: RequestLogEntry;
  onRetry: () => void;
  onAddClick: () => void;
  onInspect: (employee: Employee) => void;
  onEdit: (employee: Employee) => void;
  onDelete: (employeeId: string) => void;
  onReset: () => void;
  resetToken: number;
}

export function DirectoryView({
  employees,
  loading,
  error,
  lastRequest,
  onRetry,
  onAddClick,
  onInspect,
  onEdit,
  onDelete,
  onReset,
  resetToken,
}: DirectoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('All');

  useEffect(() => {
    setSearchQuery('');
    setSelectedDepartment('All');
  }, [resetToken]);

  const departments = useMemo(() => {
    const unique = Array.from(new Set(employees.map((e) => e.department))).sort();
    return ['All', ...unique];
  }, [employees]);

  useEffect(() => {
    if (selectedDepartment !== 'All' && !departments.includes(selectedDepartment)) {
      setSelectedDepartment('All');
    }
  }, [departments, selectedDepartment]);

  const filteredEmployees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesDept =
        selectedDepartment === 'All' || emp.department === selectedDepartment;
      const matchesSearch =
        !query ||
        emp.employee_id.toLowerCase().includes(query) ||
        `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(query) ||
        emp.email.toLowerCase().includes(query) ||
        emp.title.toLowerCase().includes(query) ||
        emp.department.toLowerCase().includes(query);
      return matchesDept && matchesSearch;
    });
  }, [employees, searchQuery, selectedDepartment]);

  const handleExportJson = () => {
    const payload = JSON.stringify({ Employees: employees }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'employees.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Intro & Summary Row */}
      <section className="flex flex-col gap-6 border-b border-neutral-200 pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 text-balance sm:text-4xl">
            Employee Management System
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600">
            Simple RESTful workspace matching the Spring Boot employee service schema. Create,
            inspect, update, and verify live JSON request and response flows.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500">
            <span>Java</span>
            <span aria-hidden="true">·</span>
            <span>Spring Boot</span>
            <span aria-hidden="true">·</span>
            <span>REST API</span>
            <span aria-hidden="true">·</span>
            <span>JSON</span>
          </div>
        </div>

        <dl className="flex flex-wrap items-center gap-8 border-t border-neutral-200 pt-4 md:border-t-0 md:pt-0">
          <div>
            <dt className="text-xs text-neutral-500">Employees</dt>
            <dd className="mt-0.5 font-mono text-2xl font-medium text-neutral-900 tabular-nums">
              {employees.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Departments</dt>
            <dd className="mt-0.5 font-mono text-2xl font-medium text-neutral-900 tabular-nums">
              {Math.max(departments.length - 1, 0)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Last Response</dt>
            <dd className="mt-0.5 font-mono text-sm font-medium text-neutral-900 tabular-nums">
              {lastRequest
                ? `${lastRequest.status} ${lastRequest.method} · ${lastRequest.durationMs} ms`
                : 'Ready'}
            </dd>
          </div>
        </dl>
      </section>

      {/* Toolbar: Search, Department Filter, Secondary Actions */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, ID, role, or email"
              aria-label="Search employees"
              className="w-full rounded-md border border-neutral-200 bg-white py-2 pl-9 pr-3 text-sm text-neutral-900 transition-colors placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:text-neutral-900 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:text-neutral-900 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Data
            </button>
          </div>
        </div>

        {/* Functional segmented department filter */}
        <div
          className="flex items-center gap-1 overflow-x-auto border-b border-neutral-200 pb-px"
          role="tablist"
          aria-label="Filter by department"
        >
          {departments.map((dept) => {
            const active = selectedDepartment === dept;
            return (
              <button
                key={dept}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedDepartment(dept)}
                className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#01A982] text-neutral-900'
                    : 'border-transparent text-neutral-500 hover:text-neutral-800'
                }`}
              >
                {dept}
              </button>
            );
          })}
        </div>
      </section>

      {/* Data Table / States */}
      <section className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        {loading ? (
          <div className="divide-y divide-neutral-200">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="grid grid-cols-12 items-center gap-4 px-5 py-4">
                <div className="col-span-2 h-4 rounded bg-neutral-100" />
                <div className="col-span-3 h-4 rounded bg-neutral-100" />
                <div className="col-span-3 h-4 rounded bg-neutral-100" />
                <div className="col-span-2 h-4 rounded bg-neutral-100" />
                <div className="col-span-2 h-4 rounded bg-neutral-100" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-sm font-medium text-neutral-900">Unable to load employees</p>
            <p className="mt-1 text-sm text-neutral-500">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 rounded-md bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-neutral-800 whitespace-nowrap shrink-0"
            >
              Try Again
            </button>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-sm font-medium text-neutral-900">
              {employees.length === 0 ? 'No employees recorded yet' : 'No matching records'}
            </p>
            <p className="mt-1 text-sm text-neutral-500">
              {employees.length === 0
                ? 'Add your first employee to send a POST request to the service.'
                : 'Try clearing the search query or switching department filter.'}
            </p>
            {employees.length === 0 ? (
              <button
                type="button"
                onClick={onAddClick}
                className="mt-4 rounded-md bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-neutral-800 whitespace-nowrap shrink-0"
              >
                Add Employee
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDepartment('All');
                }}
                className="mt-4 rounded-md border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-50 whitespace-nowrap shrink-0"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/70 text-xs font-medium text-neutral-500">
                <th className="px-5 py-3">ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {filteredEmployees.map((emp) => (
                <tr
                  key={emp.employee_id}
                  className="transition-colors hover:bg-neutral-50/80"
                >
                  <td className="px-5 py-3.5 font-mono text-xs text-neutral-600 tabular-nums whitespace-nowrap">
                    {emp.employee_id}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-neutral-900 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onInspect(emp)}
                      className="text-left hover:underline focus-visible:outline-none"
                    >
                      {emp.first_name} {emp.last_name}
                    </button>
                  </td>
                  <td className="px-4 py-3.5 text-neutral-700">{emp.title}</td>
                  <td className="px-4 py-3.5 text-neutral-600 whitespace-nowrap">
                    {emp.department}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-neutral-600">
                    {emp.email}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onInspect(emp)}
                        title="Inspect JSON"
                        aria-label={`Inspect ${emp.first_name} ${emp.last_name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
                      >
                        <Code2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(emp)}
                        title="Edit record"
                        aria-label={`Edit ${emp.first_name} ${emp.last_name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(emp.employee_id)}
                        title="Delete record"
                        aria-label={`Delete ${emp.first_name} ${emp.last_name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
