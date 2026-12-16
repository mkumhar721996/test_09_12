import { EmployeeRow } from './employees.repository';

export interface EmployeeSelfView {
  id: string;
  name: string;
  initials: string;
  employeeId: string;
  jobTitle: string;
  employmentType: string;
  department: string;
  manager: string | null;
  startDate: string;
  location: string;
  contact: { workEmail: string; phone: string; personalEmail: string; address: string };
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

// Field-by-field whitelist: a column added to the table later is never leaked.
export function toSelfView(row: EmployeeRow): EmployeeSelfView {
  return {
    id: row.id,
    name: row.name,
    initials: initialsOf(row.name),
    employeeId: row.employee_number,
    jobTitle: row.job_title,
    employmentType: row.employment_type,
    department: row.department,
    manager: row.manager,
    startDate: row.start_date,
    location: row.location,
    contact: {
      workEmail: row.work_email,
      phone: row.phone,
      personalEmail: row.personal_email,
      address: row.address,
    },
  };
}
