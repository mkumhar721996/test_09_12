import { Controller, Get, Req } from '@nestjs/common';
import { Request } from 'express';
import { Principal } from '../auth/principal';
import { OrganizationsService } from './organizations.service';
import { OrganizationRow } from './organizations.repository';

@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly service: OrganizationsService) {}

  @Get()
  list(@Req() req: Request & { principal: Principal }): Promise<OrganizationRow[]> {
    return this.service.list(req.principal);
  }
}
