import type { EmployeeSelfView } from './types'

export function ProfileCard({ employee }: { employee: EmployeeSelfView }) {
  return (
    <div className="card stack" aria-labelledby="prof-h">
      <div className="me-head">
        <span className="avatar" aria-hidden="true">
          {employee.initials}
        </span>
        <div>
          <h2 className="text-xl" id="prof-h">
            {employee.name}
          </h2>
          <span className="text-muted">
            Employee ID <span className="mono">{employee.employeeId}</span>
          </span>
        </div>
      </div>
    </div>
  )
}
