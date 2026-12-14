export interface TeamMember {
  id: string;
  name: string;
  jobTitle: string;
  employmentType: string;
}

export abstract class EmployeeDirectory {
  abstract findDirectReports(tenantId: string, managerOktaSubject: string): Promise<TeamMember[]>;
}
