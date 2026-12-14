import { Injectable } from '@nestjs/common';
import { EmployeeDirectory, TeamMember } from './employee-directory';
import { Principal } from './principal';

@Injectable()
export class TeamService {
  constructor(private readonly directory: EmployeeDirectory) {}

  listDirectReports(principal: Principal): Promise<TeamMember[]> {
    return this.directory.findDirectReports(principal.tenantId, principal.sub);
  }
}
