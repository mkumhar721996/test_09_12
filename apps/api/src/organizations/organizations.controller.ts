import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from './current-user.decorator';
import { CurrentUser as CurrentUserShape } from './organization-scope';
import { OrganizationsService } from './organizations.service';
import { OrganizationSummary } from './organizations.repository';

@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly service: OrganizationsService) {}

  @Get()
  list(@CurrentUser() user: CurrentUserShape): Promise<OrganizationSummary[]> {
    return this.service.listFor(user);
  }
}
