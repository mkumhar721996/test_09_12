import { OrganizationDetailDto } from './organizations.dto';

export type OrganizationDetailRecord = Omit<OrganizationDetailDto, 'createdAt'> & {
  createdAt: Date | string;
  fundraisingConsultantUserId: string | null;
};

// Provider token; the concrete implementation comes with the organizations persistence (STORY-047).
export abstract class OrganizationsRepository {
  abstract findDetailById(id: string): Promise<OrganizationDetailRecord | null>;
}
