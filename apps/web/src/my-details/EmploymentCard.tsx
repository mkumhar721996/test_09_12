import type { EmployeeSelfView } from './types'

export function EmploymentCard({ employee }: { employee: EmployeeSelfView }) {
  return (
    <div className="card stack" aria-labelledby="emp-h">
      <div className="card-title">
        <h2 className="text-xl" id="emp-h">
          Employment details
        </h2>
      </div>
      <dl className="facts">
        <dt>Job title</dt>
        <dd>{employee.jobTitle}</dd>
        <dt>Employment type</dt>
        <dd>
          <span className="badge">{employee.employmentType}</span>
        </dd>
        <dt>Department</dt>
        <dd>{employee.department}</dd>
        <dt>Manager</dt>
        <dd>{employee.manager ?? 'None'}</dd>
        <dt>Start date</dt>
        <dd>{employee.startDate}</dd>
        <dt>Work location</dt>
        <dd>{employee.location}</dd>
      </dl>
      <p className="text-muted">
        To change your job title or employment type, ask HR. Pay and tax details are handled by
        payroll and are not shown here.
      </p>
    </div>
  )
}
