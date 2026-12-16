import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EmployeesController } from './employees.controller';
import { EmployeeRow, EmployeesRepository } from './employees.repository';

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
const user = { subject: 'okta|amara', tenantId: 't1' };

function make(found: EmployeeRow | null = row) {
  const repo: EmployeesRepository = {
    findByOkta: jest.fn(async () => found),
    updateContact: jest.fn(async (_t, _s, c) =>
      found ? { ...found, phone: c.phone, personal_email: c.personalEmail, address: c.address } : null,
    ),
  };
  return { repo, controller: new EmployeesController(repo) };
}

describe('EmployeesController', () => {
  it('returns the caller own record with job title and employment type', async () => {
    const res = await make().controller.getMine(user);
    expect(res).toMatchObject({
      name: 'Amara Okafor',
      employeeId: 'EMP-0412',
      department: 'Finance',
      jobTitle: 'Senior accountant',
      employmentType: 'Full-time, permanent',
      contact: { workEmail: 'amara.okafor@example.com' },
    });
  });

  it('answers 404 for another id, same as a missing record', async () => {
    const { controller } = make();
    await expect(controller.getById(user, 'emp-other')).rejects.toThrow(NotFoundException);
    await expect(make(null).controller.getById(user, 'emp-1')).rejects.toThrow(NotFoundException);
    expect((await controller.getById(user, 'emp-1')).id).toBe('emp-1');
  });

  it('updates only contact details for the caller', async () => {
    const { controller, repo } = make();
    const res = await controller.updateContact(user, { phone: '+234 1', personalEmail: 'new@example.org', address: '1 High St' });
    expect(res.contact.phone).toBe('+234 1');
    expect(repo.updateContact).toHaveBeenCalledWith('t1', 'okta|amara', {
      phone: '+234 1',
      personalEmail: 'new@example.org',
      address: '1 High St',
    });
  });

  it('rejects invalid email and unknown fields without writing', async () => {
    const { controller, repo } = make();
    const ok = { phone: '1', personalEmail: 'a@b.co', address: 'x' };
    await expect(controller.updateContact(user, { ...ok, personalEmail: 'nope' })).rejects.toThrow(BadRequestException);
    await expect(controller.updateContact(user, { ...ok, jobTitle: 'CEO' })).rejects.toThrow(BadRequestException);
    await expect(controller.updateContact(user, { salary: '1' })).rejects.toThrow(BadRequestException);
    expect(repo.updateContact).not.toHaveBeenCalled();
  });
});
