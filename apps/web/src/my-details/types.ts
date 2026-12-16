export interface ContactDetails {
  phone: string
  personalEmail: string
  address: string
}

export interface EmployeeSelfView {
  id: string
  name: string
  initials: string
  employeeId: string
  jobTitle: string
  employmentType: string
  department: string
  manager: string | null
  startDate: string
  location: string
  contact: ContactDetails & { workEmail: string }
}
