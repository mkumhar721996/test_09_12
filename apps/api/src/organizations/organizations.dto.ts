export type FundraisingConsultantDto = {
  name: string;
  email: string | null;
  phone: string | null;
};

export type OrganizationDetailDto = {
  id: string;
  name: string;
  address: string;
  admin: string;
  createdBy: string;
  createdAt: string;
  fundraisingConsultant: FundraisingConsultantDto | null;
};
