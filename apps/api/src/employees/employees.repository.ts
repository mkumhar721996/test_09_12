export interface EmployeeRow {
  id: string;
  name: string;
  employee_number: string;
  job_title: string;
  employment_type: string;
  department: string;
  manager: string | null;
  start_date: string;
  location: string;
  work_email: string;
  phone: string;
  personal_email: string;
  address: string;
}

export interface ContactDetails {
  phone: string;
  personalEmail: string;
  address: string;
}

export interface EmployeesRepository {
  findByOkta(tenantId: string, subject: string): Promise<EmployeeRow | null>;
  updateContact(
    tenantId: string,
    subject: string,
    contact: ContactDetails,
  ): Promise<EmployeeRow | null>;
}

export const EMPLOYEES_REPOSITORY = Symbol('EMPLOYEES_REPOSITORY');
