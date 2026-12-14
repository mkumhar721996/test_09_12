import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { TeamMember } from './employee-directory';
import { ManagerGuard } from './manager.guard';
import { Principal } from './principal';
import { TeamService } from './team.service';

@Controller('team')
export class TeamController {
  constructor(private readonly team: TeamService) {}

  @Get('direct-reports')
  @UseGuards(ManagerGuard)
  async directReports(@Req() req: { principal: Principal }): Promise<{ directReports: TeamMember[] }> {
    return { directReports: await this.team.listDirectReports(req.principal) };
  }
}
