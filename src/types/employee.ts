export interface Employee {
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  title: string;
  department: string;
}

export interface EmployeesResponse {
  Employees: Employee[];
}

export interface ApiErrorResponse {
  timestamp?: string;
  status: number;
  error: string;
  message: string;
  fieldErrors?: Record<string, string>;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface RequestLogEntry {
  id: string;
  method: HttpMethod;
  path: string;
  status: number;
  statusText: string;
  durationMs: number;
  timestamp: string;
  requestBody?: string;
  responseBody: string;
  headers: Record<string, string>;
}

export type AppView = 'directory' | 'explorer' | 'code';
