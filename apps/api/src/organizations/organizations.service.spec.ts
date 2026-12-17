import { NotFoundException } from '@nestjs/common';
import { Actor } from '../auth/actor';
import { OrganizationDetailRecord, OrganizationsRepository } from './organizations.repository';
import { OrganizationsService } from './organizations.service';

const record = (over: Partial<OrganizationDetailRecord> = {}): OrganizationDetailRecord => ({
  id: 'a',
  name: 'Riverside Community Trust',
  address: '14 Mill Lane, Leeds LS1 4AB',
  admin: 'Priya Shah',
  createdBy: 'WFC Admin',
  createdAt: '2026-03-03',
  fundraisingConsultantUserId: 'fc1',
  fundraisingConsultant: { name: 'Daniel Ortiz', email: 'd.ortiz@example.org', phone: '+44 113 000 0000' },
  ...over,
});

const wfcAdmin: Actor = { userId: 'u1', role: 'wfc_admin' };
const fc: Actor = { userId: 'fc1', role: 'fundraising_consultant' };
const orgAdminOfA: Actor = { userId: 'u2', role: 'org_admin', organizationId: 'a' };
const orgStaffOfA: Actor = { userId: 'u3', role: 'org_staff', organizationId: 'a' };
const orgAdminOfB: Actor = { userId: 'u4', role: 'org_admin', organizationId: 'b' };

function serviceWith(rec: OrganizationDetailRecord | null) {
  const repo: OrganizationsRepository = { findDetailById: async () => rec };
  return new OrganizationsService(repo);
}

describe('OrganizationsService.getDetail', () => {
  it('returns name, address, admin and created by (AC2)', async () => {
    await expect(serviceWith(record()).getDetail(wfcAdmin, 'a')).resolves.toMatchObject({
      id: 'a',
      name: 'Riverside Community Trust',
      address: '14 Mill Lane, Leeds LS1 4AB',
      admin: 'Priya Shah',
      createdBy: 'WFC Admin',
      createdAt: '2026-03-03',
    });
  });

  it.each([wfcAdmin, fc, orgAdminOfA, orgStaffOfA])(
    'returns the consultant name, email and phone to $role (AC3, AC5)',
    async (actor) => {
      const result = await serviceWith(record()).getDetail(actor, 'a');
      expect(result.fundraisingConsultant).toEqual({
        name: 'Daniel Ortiz',
        email: 'd.ortiz@example.org',
        phone: '+44 113 000 0000',
      });
    },
  );

  it('returns a null consultant when unassigned (AC4)', async () => {
    const rec = record({ fundraisingConsultant: null, fundraisingConsultantUserId: null });
    expect((await serviceWith(rec).getDetail(wfcAdmin, 'a')).fundraisingConsultant).toBeNull();
  });

  it('normalizes a blank phone to null (AC7)', async () => {
    const rec = record({ fundraisingConsultant: { name: 'Rosa', email: 'r@example.org', phone: '  ' } });
    expect((await serviceWith(rec).getDetail(wfcAdmin, 'a')).fundraisingConsultant).toEqual({
      name: 'Rosa',
      email: 'r@example.org',
      phone: null,
    });
  });

  it('normalizes a blank email to null (AC8)', async () => {
    const rec = record({ fundraisingConsultant: { name: 'Samir', email: '', phone: '+44 1' } });
    expect((await serviceWith(rec).getDetail(wfcAdmin, 'a')).fundraisingConsultant).toEqual({
      name: 'Samir',
      email: null,
      phone: '+44 1',
    });
  });

  it('hides another organization from Org Admin and Org Staff', async () => {
    await expect(serviceWith(record()).getDetail(orgAdminOfB, 'a')).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      serviceWith(record()).getDetail({ ...orgStaffOfA, organizationId: 'b' }, 'a'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('hides an organization not assigned to the Fundraising Consultant', async () => {
    const other = record({ fundraisingConsultantUserId: 'someone-else' });
    await expect(serviceWith(other).getDetail(fc, 'a')).rejects.toBeInstanceOf(NotFoundException);
    const none = record({ fundraisingConsultant: null, fundraisingConsultantUserId: null });
    await expect(serviceWith(none).getDetail(fc, 'a')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('gives NotFound for an unknown id', async () => {
    await expect(serviceWith(null).getDetail(wfcAdmin, 'zzz')).rejects.toBeInstanceOf(NotFoundException);
  });
});
