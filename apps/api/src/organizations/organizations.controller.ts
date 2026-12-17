import { Controller, Get, Param } from '@nestjs/common';
import { Actor, CurrentActor } from '../auth/actor';
import { OrganizationDetailDto } from './organizations.dto';
import { OrganizationsService } from './organizations.service';

@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly service: OrganizationsService) {}

  @Get(':id')
  getDetail(@Param('id') id: string, @CurrentActor() actor: Actor): Promise<OrganizationDetailDto> {
    return this.service.getDetail(actor, id);
  }
}
