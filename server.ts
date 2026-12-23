import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface EmployeeRecord {
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  title: string;
  department: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,31}$/;

const SEED_EMPLOYEES: EmployeeRecord[] = [
  {
    employee_id: 'EMP-1001',
    first_name: 'Jordan',
    last_name: 'Taylor',
    email: 'jordan.taylor@example.com',
    title: 'Software Engineer',
    department: 'Engineering',
  },
  {
    employee_id: 'EMP-1002',
    first_name: 'Amina',
    last_name: 'Bello',
    email: 'amina.bello@example.com',
    title: 'Senior Backend Engineer',
    department: 'Engineering',
  },
  {
    employee_id: 'EMP-1003',
    first_name: 'David',
    last_name: 'Okafor',
    email: 'david.okafor@example.com',
    title: 'API Quality Engineer',
    department: 'Quality Engineering',
  },
];

let employees: EmployeeRecord[] = SEED_EMPLOYEES.map((item) => ({ ...item }));

function sanitizeString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function validateEmployeeInput(
  body: unknown,
  options: { requireId: boolean; existingId?: string }
): { data?: EmployeeRecord; errors?: Record<string, string> } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: { body: 'Request body must be a JSON object.' } };
  }

  const raw = body as Record<string, unknown>;
  const employee_id = options.requireId
    ? sanitizeString(raw.employee_id)
    : options.existingId ?? sanitizeString(raw.employee_id);
  const first_name = sanitizeString(raw.first_name);
  const last_name = sanitizeString(raw.last_name);
  const email = sanitizeString(raw.email).toLowerCase();
  const title = sanitizeString(raw.title);
  const department = sanitizeString(raw.department) || 'General';

  const errors: Record<string, string> = {};

  if (!employee_id) {
    errors.employee_id = 'Employee ID is required.';
  } else if (!ID_PATTERN.test(employee_id)) {
    errors.employee_id = 'Use 2-32 letters, numbers, hyphens, or underscores.';
  }

  if (!first_name) {
    errors.first_name = 'First name is required.';
  } else if (first_name.length > 80) {
    errors.first_name = 'First name must be 80 characters or fewer.';
  }

  if (!last_name) {
    errors.last_name = 'Last name is required.';
  } else if (last_name.length > 80) {
    errors.last_name = 'Last name must be 80 characters or fewer.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (email.length > 120 || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!title) {
    errors.title = 'Job title is required.';
  } else if (title.length > 80) {
    errors.title = 'Job title must be 80 characters or fewer.';
  }

  if (department.length > 80) {
    errors.department = 'Department must be 80 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    data: {
      employee_id,
      first_name,
      last_name,
      email,
      title,
      department,
    },
  };
}

function sendError(
  res: Response,
  status: number,
  error: string,
  message: string,
  fieldErrors?: Record<string, string>
) {
  res.status(status).json({
    timestamp: new Date().toISOString(),
    status,
    error,
    message,
    ...(fieldErrors ? { fieldErrors } : {}),
  });
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Handle malformed JSON payloads cleanly
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, next: NextFunction) => {
    if (err.type === 'entity.parse.failed') {
      sendError(res, 400, 'Bad Request', 'Request body contains invalid JSON.');
      return;
    }
    if (err.type === 'entity.too.large') {
      sendError(res, 413, 'Payload Too Large', 'Request body exceeds the 64 KB limit.');
      return;
    }
    next(err);
  });

  // GET /api/employees — returns { "Employees": [...] } matching the Spring Boot schema
  app.get('/api/employees', (req: Request, res: Response) => {
    const search = sanitizeString(req.query.search).toLowerCase();
    const department = sanitizeString(req.query.department).toLowerCase();

    const filtered = employees.filter((emp) => {
      const matchesDepartment =
        !department || department === 'all' || emp.department.toLowerCase() === department;
      const matchesSearch =
        !search ||
        emp.employee_id.toLowerCase().includes(search) ||
        `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(search) ||
        emp.email.toLowerCase().includes(search) ||
        emp.title.toLowerCase().includes(search) ||
        emp.department.toLowerCase().includes(search);
      return matchesDepartment && matchesSearch;
    });

    res.status(200).json({ Employees: filtered });
  });

  // GET /api/employees/:id
  app.get('/api/employees/:id', (req: Request, res: Response) => {
    const targetId = sanitizeString(req.params.id);
    const match = employees.find(
      (emp) => emp.employee_id.toLowerCase() === targetId.toLowerCase()
    );

    if (!match) {
      sendError(res, 404, 'Not Found', `No employee found with ID '${targetId}'.`);
      return;
    }

    res.status(200).json(match);
  });

  // POST /api/employees
  app.post('/api/employees', (req: Request, res: Response) => {
    const result = validateEmployeeInput(req.body, { requireId: true });
    if (result.errors || !result.data) {
      sendError(
        res,
        400,
        'Bad Request',
        'Validation failed. Check the provided employee fields.',
        result.errors
      );
      return;
    }

    const exists = employees.some(
      (emp) => emp.employee_id.toLowerCase() === result.data!.employee_id.toLowerCase()
    );
    if (exists) {
      sendError(
        res,
        409,
        'Conflict',
        `An employee with ID '${result.data.employee_id}' already exists.`,
        { employee_id: 'This Employee ID is already in use.' }
      );
      return;
    }

    employees.push(result.data);
    const location = `/api/employees/${encodeURIComponent(result.data.employee_id)}`;
    res.setHeader('Location', location);
    res.status(201).json(result.data);
  });

  // PUT /api/employees/:id
  app.put('/api/employees/:id', (req: Request, res: Response) => {
    const targetId = sanitizeString(req.params.id);
    const index = employees.findIndex(
      (emp) => emp.employee_id.toLowerCase() === targetId.toLowerCase()
    );

    if (index === -1) {
      sendError(res, 404, 'Not Found', `No employee found with ID '${targetId}'.`);
      return;
    }

    const existing = employees[index];
    const result = validateEmployeeInput(req.body, {
      requireId: false,
      existingId: existing.employee_id,
    });

    if (result.errors || !result.data) {
      sendError(
        res,
        400,
        'Bad Request',
        'Validation failed. Check the provided employee fields.',
        result.errors
      );
      return;
    }

    const updated: EmployeeRecord = {
      ...result.data,
      employee_id: existing.employee_id,
    };
    employees[index] = updated;
    res.status(200).json(updated);
  });

  // DELETE /api/employees/:id
  app.delete('/api/employees/:id', (req: Request, res: Response) => {
    const targetId = sanitizeString(req.params.id);
    const index = employees.findIndex(
      (emp) => emp.employee_id.toLowerCase() === targetId.toLowerCase()
    );

    if (index === -1) {
      sendError(res, 404, 'Not Found', `No employee found with ID '${targetId}'.`);
      return;
    }

    const [removed] = employees.splice(index, 1);
    res.status(200).json({
      deleted: true,
      employee_id: removed.employee_id,
    });
  });

  // POST /api/employees/reset — restore sample dataset for repeat testing
  app.post('/api/employees/reset', (_req: Request, res: Response) => {
    employees = SEED_EMPLOYEES.map((item) => ({ ...item }));
    res.status(200).json({ Employees: employees });
  });

  // Fallback for unknown /api routes
  app.all('/api/*', (req: Request, res: Response) => {
    sendError(res, 404, 'Not Found', `Endpoint ${req.method} ${req.path} does not exist.`);
  });

  const isProduction = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, isProduction ? '..' : '.', 'dist');

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Employee Service listening on http://localhost:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
