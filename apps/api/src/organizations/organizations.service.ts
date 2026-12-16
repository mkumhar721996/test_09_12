import { Injectable } from '@nestjs/common';
import { CurrentUser, scopeFor } from './organization-scope';
import { OrganizationsRepository, OrganizationSummary } from './organizations.repository';

@Injectable()
export class OrganizationsService {
  constructor(private readonly repository: OrganizationsRepository) {}

  listFor(user: CurrentUser): Promise<OrganizationSummary[]> {
    return this.repository.list(scopeFor(user));
  }
}
