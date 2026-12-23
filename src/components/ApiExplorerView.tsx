import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Play, Trash2 } from 'lucide-react';
import type { Employee, HttpMethod, RequestLogEntry } from '../types/employee';

interface EndpointTemplate {
  id: string;
  method: HttpMethod;
  label: string;
  path: string;
  description: string;
  hasId: boolean;
  hasBody: boolean;
}

const ENDPOINTS: EndpointTemplate[] = [
  {
    id: 'list',
    method: 'GET',
    label: 'List Employees',
    path: '/api/employees',
    description: 'Returns all employee records inside the { "Employees": [...] } wrapper.',
    hasId: false,
    hasBody: false,
  },
  {
    id: 'get-one',
    method: 'GET',
    label: 'Get Employee by ID',
    path: '/api/employees/:id',
    description: 'Fetches a single employee record or returns 404 Not Found.',
    hasId: true,
    hasBody: false,
  },
  {
    id: 'create',
    method: 'POST',
    label: 'Create Employee',
    path: '/api/employees',
    description: 'Validates JSON payload and returns 201 Created with a Location header.',
    hasId: false,
    hasBody: true,
  },
  {
    id: 'update',
    method: 'PUT',
    label: 'Update Employee',
    path: '/api/employees/:id',
    description: 'Updates an existing employee record and returns 200 OK.',
    hasId: true,
    hasBody: true,
  },
  {
    id: 'delete',
    method: 'DELETE',
    label: 'Delete Employee',
    path: '/api/employees/:id',
    description: 'Removes an employee record by ID and confirms deletion.',
    hasId: true,
    hasBody: false,
  },
];

interface ApiExplorerViewProps {
  employees: Employee[];
  suggestedId: string;
  logs: RequestLogEntry[];
  onExecuteRequest: (input: {
    method: HttpMethod;
    path: string;
    body?: string;
  }) => Promise<RequestLogEntry>;
  onClearLogs: () => void;
  resetToken: number;
}

export function ApiExplorerView({
  employees,
  suggestedId,
  logs,
  onExecuteRequest,
  onClearLogs,
  resetToken,
}: ApiExplorerViewProps) {
  const [selectedId, setSelectedId] = useState<string>('list');
  const [employeeIdParam, setEmployeeIdParam] = useState<string>(
    employees[0]?.employee_id || 'EMP-1001'
  );
  const [bodyText, setBodyText] = useState<string>(() =>
    JSON.stringify(
      {
        employee_id: suggestedId,
        first_name: 'Zainab',
        last_name: 'Yusuf',
        email: 'zainab.yusuf@example.com',
        title: 'Backend Engineer',
        department: 'Engineering',
      },
      null,
      2
    )
  );
  const [activeResponse, setActiveResponse] = useState<RequestLogEntry | null>(
    logs[0] ?? null
  );
  const [sending, setSending] = useState(false);
  const [jsonFormatError, setJsonFormatError] = useState<string>('');
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [copiedBody, setCopiedBody] = useState(false);

  useEffect(() => {
    if (logs.length === 0) {
      setActiveResponse(null);
    }
  }, [logs.length]);

  useEffect(() => {
    setSelectedId('list');
    setEmployeeIdParam(employees[0]?.employee_id || 'EMP-1001');
    setJsonFormatError('');
    setActiveResponse(null);
    setBodyText(
      JSON.stringify(
        {
          employee_id: suggestedId,
          first_name: 'Zainab',
          last_name: 'Yusuf',
          email: 'zainab.yusuf@example.com',
          title: 'Backend Engineer',
          department: 'Engineering',
        },
        null,
        2
      )
    );
  }, [resetToken]);

  const selectedEndpoint = useMemo(
    () => ENDPOINTS.find((ep) => ep.id === selectedId) ?? ENDPOINTS[0],
    [selectedId]
  );

  const resolvedPath = useMemo(() => {
    if (!selectedEndpoint.hasId) return selectedEndpoint.path;
    const cleanId = employeeIdParam.trim() || 'EMP-1001';
    return `/api/employees/${encodeURIComponent(cleanId)}`;
  }, [selectedEndpoint, employeeIdParam]);

  const springBootCurl = useMemo(() => {
    const springPath = resolvedPath.replace(/^\/api/, '');
    const url = `http://localhost:8080${springPath}`;
    if (selectedEndpoint.hasBody) {
      const singleLine = bodyText.replace(/\s+/g, ' ').trim();
      return `curl -i -X ${selectedEndpoint.method} ${url} \\\n  -H "Content-Type: application/json" \\\n  -d '${singleLine}'`;
    }
    return `curl -i -X ${selectedEndpoint.method} ${url}`;
  }, [resolvedPath, selectedEndpoint, bodyText]);

  const handleSelectEndpoint = (ep: EndpointTemplate) => {
    setSelectedId(ep.id);
    setJsonFormatError('');
    if (ep.id === 'create') {
      setBodyText(
        JSON.stringify(
          {
            employee_id: suggestedId,
            first_name: 'Zainab',
            last_name: 'Yusuf',
            email: 'zainab.yusuf@example.com',
            title: 'Backend Engineer',
            department: 'Engineering',
          },
          null,
          2
        )
      );
    } else if (ep.id === 'update') {
      const target =
        employees.find(
          (emp) => emp.employee_id.toLowerCase() === employeeIdParam.trim().toLowerCase()
        ) ?? employees[0];
      if (target) {
        setEmployeeIdParam(target.employee_id);
        setBodyText(
          JSON.stringify(
            {
              employee_id: target.employee_id,
              first_name: target.first_name,
              last_name: target.last_name,
              email: target.email,
              title: target.title,
              department: target.department,
            },
            null,
            2
          )
        );
      }
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(bodyText);
      setBodyText(JSON.stringify(parsed, null, 2));
      setJsonFormatError('');
    } catch {
      setJsonFormatError('Invalid JSON syntax — cannot format.');
    }
  };

  const handleSend = async () => {
    setJsonFormatError('');
    setSending(true);
    const entry = await onExecuteRequest({
      method: selectedEndpoint.method,
      path: resolvedPath,
      body: selectedEndpoint.hasBody ? bodyText : undefined,
    });
    setActiveResponse(entry);
    setSending(false);
  };

  const handleCopyCurl = async () => {
    await navigator.clipboard.writeText(springBootCurl);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 1800);
  };

  const handleCopyResponse = async () => {
    if (!activeResponse) return;
    await navigator.clipboard.writeText(activeResponse.responseBody);
    setCopiedBody(true);
    setTimeout(() => setCopiedBody(false), 1800);
  };

  const isSuccessStatus = activeResponse && activeResponse.status >= 200 && activeResponse.status < 300;

  return (
    <div className="space-y-8">
      <section className="border-b border-neutral-200 pb-6">
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 text-balance">
          API Explorer
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600">
          Test GET, POST, PUT, and DELETE flows against the live local backend and copy the
          matching curl command for your Spring Boot server on localhost:8080.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left column: endpoint selector */}
        <aside className="space-y-2 lg:col-span-4">
          <h2 className="mb-3 text-xs font-medium text-neutral-500">Endpoints</h2>
          <div className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white">
            {ENDPOINTS.map((ep) => {
              const active = ep.id === selectedId;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => handleSelectEndpoint(ep)}
                  className={`flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors ${
                    active ? 'bg-neutral-50 text-neutral-900' : 'text-neutral-700 hover:bg-neutral-50/70'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono text-xs font-semibold ${
                          ep.method === 'GET'
                            ? 'text-[#008566]'
                            : ep.method === 'DELETE'
                              ? 'text-red-600'
                              : 'text-neutral-900'
                        }`}
                      >
                        {ep.method}
                      </span>
                      <span className="truncate font-mono text-xs text-neutral-600">
                        {ep.path}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-500">{ep.label}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right column: request builder & response */}
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-lg border border-neutral-200 bg-white p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2 font-mono text-sm font-medium text-neutral-900">
                  <span
                    className={
                      selectedEndpoint.method === 'GET'
                        ? 'text-[#008566]'
                        : selectedEndpoint.method === 'DELETE'
                          ? 'text-red-600'
                          : 'text-neutral-900'
                    }
                  >
                    {selectedEndpoint.method}
                  </span>
                  <span>{resolvedPath}</span>
                </div>
                <p className="mt-1 text-xs text-neutral-500">{selectedEndpoint.description}</p>
              </div>
              <button
                type="button"
                onClick={handleSend}
                disabled={sending}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5" />
                {sending ? 'Sending...' : 'Send Request'}
              </button>
            </div>

            {selectedEndpoint.hasId && (
              <div className="mt-4 border-t border-neutral-200 pt-4">
                <label
                  htmlFor="explorer-emp-id"
                  className="mb-1.5 block text-xs font-medium text-neutral-700"
                >
                  Path Parameter (:id)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="explorer-emp-id"
                    type="text"
                    value={employeeIdParam}
                    onChange={(e) => setEmployeeIdParam(e.target.value)}
                    placeholder="EMP-1001"
                    className="w-full max-w-xs rounded-md border border-neutral-300 bg-white px-3 py-2 font-mono text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                  />
                  {employees.slice(0, 3).map((emp) => (
                    <button
                      key={emp.employee_id}
                      type="button"
                      onClick={() => setEmployeeIdParam(emp.employee_id)}
                      className="rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 font-mono text-xs text-neutral-700 transition-colors hover:bg-neutral-100 whitespace-nowrap shrink-0"
                    >
                      {emp.employee_id}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedEndpoint.hasBody && (
              <div className="mt-4 border-t border-neutral-200 pt-4">
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="explorer-body"
                    className="text-xs font-medium text-neutral-700"
                  >
                    Request Body (JSON)
                  </label>
                  <button
                    type="button"
                    onClick={handleFormatJson}
                    className="text-xs font-medium text-neutral-600 underline-offset-2 hover:text-neutral-900 hover:underline whitespace-nowrap shrink-0"
                  >
                    Format JSON
                  </button>
                </div>
                <textarea
                  id="explorer-body"
                  rows={8}
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  spellCheck={false}
                  className="w-full rounded-md border border-neutral-300 bg-neutral-50 p-3 font-mono text-xs leading-relaxed text-neutral-900 focus:border-neutral-900 focus:bg-white focus:outline-none"
                />
                {jsonFormatError && (
                  <p className="mt-1.5 text-xs text-red-600">{jsonFormatError}</p>
                )}
              </div>
            )}
          </div>

          {/* Live Response Output */}
          <div className="rounded-lg border border-neutral-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3">
              <div className="flex items-center gap-3 text-xs">
                <span className="font-medium text-neutral-700">Response</span>
                {activeResponse && (
                  <span
                    className={`font-mono font-medium tabular-nums ${
                      isSuccessStatus ? 'text-[#008566]' : 'text-red-600'
                    }`}
                  >
                    {activeResponse.status} {activeResponse.statusText}
                  </span>
                )}
                {activeResponse && (
                  <span className="font-mono text-neutral-500 tabular-nums">
                    {activeResponse.durationMs} ms
                  </span>
                )}
              </div>
              {activeResponse && (
                <button
                  type="button"
                  onClick={handleCopyResponse}
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 whitespace-nowrap shrink-0"
                >
                  {copiedBody ? (
                    <Check className="h-3.5 w-3.5 text-[#008566]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedBody ? 'Copied' : 'Copy Body'}
                </button>
              )}
            </div>

            {activeResponse ? (
              <div className="mt-4 space-y-4">
                <pre className="max-h-72 overflow-auto rounded-md border border-neutral-200 bg-neutral-50 p-4 font-mono text-xs leading-relaxed text-neutral-800">
                  {activeResponse.responseBody}
                </pre>
                {Object.keys(activeResponse.headers).length > 0 && (
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-neutral-500">
                    {Object.entries(activeResponse.headers).map(([key, value]) => (
                      <div key={key}>
                        <span className="font-medium text-neutral-700">{key}: </span>
                        <span className="font-mono">{value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-neutral-500">
                Click Send Request to inspect the live JSON response.
              </p>
            )}
          </div>

          {/* Matching curl command for local Spring Boot */}
          <div className="rounded-lg border border-neutral-200 bg-white p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-700">
                Spring Boot curl equivalent (localhost:8080)
              </span>
              <button
                type="button"
                onClick={handleCopyCurl}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 whitespace-nowrap shrink-0"
              >
                {copiedCurl ? (
                  <Check className="h-3.5 w-3.5 text-[#008566]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedCurl ? 'Copied' : 'Copy curl'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-md border border-neutral-200 bg-neutral-50 p-3.5 font-mono text-xs leading-relaxed text-neutral-800">
              {springBootCurl}
            </pre>
          </div>
        </div>
      </div>

      {/* Recent Session Request Log */}
      {logs.length > 0 && (
        <section className="space-y-3 border-t border-neutral-200 pt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-900">Recent Requests</h2>
            <button
              type="button"
              onClick={onClearLogs}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear History
            </button>
          </div>
          <div className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white">
            {logs.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setActiveResponse(entry)}
                className="flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left text-xs transition-colors hover:bg-neutral-50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-14 shrink-0 font-mono font-semibold text-neutral-900">
                    {entry.method}
                  </span>
                  <span className="truncate font-mono text-neutral-700">{entry.path}</span>
                </div>
                <div className="flex shrink-0 items-center gap-4 font-mono tabular-nums">
                  <span
                    className={
                      entry.status >= 200 && entry.status < 300
                        ? 'text-[#008566]'
                        : 'text-red-600'
                    }
                  >
                    {entry.status}
                  </span>
                  <span className="w-14 text-right text-neutral-500">
                    {entry.durationMs} ms
                  </span>
                  <span className="hidden w-16 text-right text-neutral-400 sm:inline">
                    {entry.timestamp}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
