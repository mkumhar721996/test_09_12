import type { CatalogComponent, CatalogProject } from './catalogApi'

export type ProjectAction = 'rename-project' | 'add-component' | 'archive-project' | 'restore-project'
export type ComponentAction = 'edit-component' | 'archive-component' | 'restore-component'

interface ProjectCardProps {
  project: CatalogProject
  showArchived: boolean
  onProjectAction: (action: ProjectAction, project: CatalogProject) => void
  onComponentAction: (action: ComponentAction, component: CatalogComponent, project: CatalogProject) => void
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function ProjectCard({ project, showArchived, onProjectAction, onComponentAction }: ProjectCardProps) {
  const components = project.components.filter((c) => showArchived || !c.archived)
  const headingId = `ph-${project.id}`

  return (
    <section className="card stack-sm stack" aria-labelledby={headingId}>
      <div className="proj-head">
        <div className="cluster">
          <h2 className="text-xl" id={headingId}>
            {project.name}
          </h2>
          {project.archived && <span className="badge">Archived</span>}
          <span className="text-muted">{plural(components.length, 'component')}</span>
        </div>
        <div className="row-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label={`Rename project ${project.name}`}
            onClick={() => onProjectAction('rename-project', project)}
          >
            Rename
          </button>
          {!project.archived && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-label={`Add component to ${project.name}`}
              onClick={() => onProjectAction('add-component', project)}
            >
              Add component
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label={`${project.archived ? 'Restore' : 'Archive'} project ${project.name}`}
            onClick={() => onProjectAction(project.archived ? 'restore-project' : 'archive-project', project)}
          >
            {project.archived ? 'Restore' : 'Archive'}
          </button>
        </div>
      </div>
      {components.length > 0 ? (
        <ul className="comp-list">
          {components.map((c) => (
            <li key={c.id} className={`comp-row${c.archived ? ' is-archived' : ''}`}>
              <span className="comp-name">
                {c.name}
                {c.archived && (
                  <>
                    {' '}
                    <span className="badge">Archived</span>
                  </>
                )}
              </span>
              <span className="row-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  aria-label={`Edit component ${c.name} in ${project.name}`}
                  onClick={() => onComponentAction('edit-component', c, project)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  aria-label={`${c.archived ? 'Restore' : 'Archive'} component ${c.name} in ${project.name}`}
                  onClick={() => onComponentAction(c.archived ? 'restore-component' : 'archive-component', c, project)}
                >
                  {c.archived ? 'Restore' : 'Archive'}
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="no-comps">No components yet. Add one so reporters can tag defects to this project.</p>
      )}
    </section>
  )
}
