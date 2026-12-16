interface ComponentLabelProps {
  projectName: string
  componentName: string
  archived: boolean
}

/** "Project / Component", marked Archived when the component has since been archived. */
export function ComponentLabel({ projectName, componentName, archived }: ComponentLabelProps) {
  return (
    <span className="name-wrap">
      {projectName} / {componentName}
      {archived && (
        <>
          {' '}
          <span className="badge">Archived</span>
        </>
      )}
    </span>
  )
}
