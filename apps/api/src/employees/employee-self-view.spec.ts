import { toSelfView } from './employee-self-view';
import { EmployeeRow } from './employees.repository';

const row: EmployeeRow = {
  id: 'emp-1',
  name: 'Amara Okafor',
  employee_number: 'EMP-0412',
  job_title: 'Senior accountant',
  employment_type: 'Full-time, permanent',
  department: 'Finance',
  manager: 'Daniel Reyes',
  start_date: '3 Mar 2021',
  location: 'Lagos office',
  work_email: 'amara.okafor@example.com',
  phone: '+234 802 555 0147',
  personal_email: 'amara.o@example.org',
  address: '14 Adeola Odeku Street',
};

describe('toSelfView', () => {
  it('maps profile and employment details', () => {
    expect(toSelfView(row)).toMatchObject({
      initials: 'AO',
      employeeId: 'EMP-0412',
      jobTitle: 'Senior accountant',
      employmentType: 'Full-time, permanent',
      contact: { workEmail: 'amara.okafor@example.com' },
    });
  });

  it('never carries salary, bank ID or tax ID', () => {
    const view = toSelfView({ ...row, salary: '90000', bank_id: 'NG0123', tax_id: 'TX-99' } as EmployeeRow);
    expect(Object.keys(view)).not.toContain('salary');
    expect(JSON.stringify(view)).not.toMatch(/90000|NG0123|TX-99|salary|bank|tax/i);
  });
});
