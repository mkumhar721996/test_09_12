import { OrganizationScope } from './organization-scope';

export interface OrganizationSummary {
  id: string;
  name: string;
}

export abstract class OrganizationsRepository {
  abstract list(scope: OrganizationScope): Promise<OrganizationSummary[]>;
}
