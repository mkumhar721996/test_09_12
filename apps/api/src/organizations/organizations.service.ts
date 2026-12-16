import { Inject, Injectable } from '@nestjs/common';
import { Principal } from '../auth/principal';
import { ORGANIZATIONS_REPOSITORY, OrganizationRow, OrganizationsRepository } from './organizations.repository';

@Injectable()
export class OrganizationsService {
  constructor(@Inject(ORGANIZATIONS_REPOSITORY) private readonly repository: OrganizationsRepository) {}

  list(principal: Principal): Promise<OrganizationRow[]> {
    return this.repository.listFor(principal);
  }
}
