import { Injectable, NotFoundException } from '@nestjs/common';
import { Actor } from '../auth/actor';
import { OrganizationDetailDto } from './organizations.dto';
import { OrganizationDetailRecord, OrganizationsRepository } from './organizations.repository';

const blankToNull = (value: string | null): string | null => (value?.trim() ? value : null);

@Injectable()
export class OrganizationsService {
  constructor(private readonly repository: OrganizationsRepository) {}

  async getDetail(actor: Actor, id: string): Promise<OrganizationDetailDto> {
    const record = await this.repository.findDetailById(id);
    // Unknown and out-of-scope ids answer alike so other organizations stay hidden.
    if (!record || !this.canOpen(actor, record)) {
      throw new NotFoundException('Organization not found');
    }
    const consultant = record.fundraisingConsultant;
    return {
      id: record.id,
      name: record.name,
      address: record.address,
      admin: record.admin,
      createdBy: record.createdBy,
      createdAt: new Date(record.createdAt).toISOString().slice(0, 10),
      fundraisingConsultant: consultant && {
        name: consultant.name,
        email: blankToNull(consultant.email),
        phone: blankToNull(consultant.phone),
      },
    };
  }

  // Scope rule: WFC Admin opens any organization, a Fundraising Consultant only an
  // assigned one, Org Admin and Org Staff only their own.
  private canOpen(actor: Actor, record: OrganizationDetailRecord): boolean {
    switch (actor.role) {
      case 'wfc_admin':
        return true;
      case 'fundraising_consultant':
        return record.fundraisingConsultantUserId === actor.userId;
      default:
        return actor.organizationId === record.id;
    }
  }
}
