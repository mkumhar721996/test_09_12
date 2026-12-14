import { EmployeeDirectory, TeamMember } from './employee-directory';
import { Principal } from './principal';
import { TeamService } from './team.service';

class FakeDirectory extends EmployeeDirectory {
  calls: Array<[string, string]> = [];
  constructor(private readonly rows: TeamMember[]) {
    super();
  }
  async findDirectReports(tenantId: string, sub: string): Promise<TeamMember[]> {
    this.calls.push([tenantId, sub]);
    return this.rows;
  }
}

const principal: Principal = { sub: 'okta-manager', tenantId: 'tenant-1', roles: ['manager'] };

describe('TeamService', () => {
  it('lists both direct reports of the manager', async () => {
    const directory = new FakeDirectory([
      { id: '1', name: 'Amara Okafor', jobTitle: 'Senior accountant', employmentType: 'Full-time, permanent' },
      { id: '2', name: 'Tomasz Wieczorek', jobTitle: 'Payroll analyst', employmentType: 'Part-time, permanent' },
    ]);
    const result = await new TeamService(directory).listDirectReports(principal);
    expect(result).toHaveLength(2);
    expect(result.map((m) => m.name)).toEqual(['Amara Okafor', 'Tomasz Wieczorek']);
    expect(directory.calls).toEqual([['tenant-1', 'okta-manager']]);
  });
});
