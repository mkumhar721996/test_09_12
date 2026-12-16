import { useCallback, useEffect, useRef, useState } from 'react'
import { ArchiveDialog } from './ArchiveDialog'
import * as api from './catalogApi'
import type { CatalogComponent, CatalogProject, WriteResult } from './catalogApi'
import { ComponentDialog } from './ComponentDialog'
import { Icon } from './Icon'
import { NameDialog } from './NameDialog'
import { ProjectCard, type ComponentAction, type ProjectAction } from './ProjectCard'

type Dialog =
  | { kind: 'add-project' }
  | { kind: 'rename-project'; project: CatalogProject }
  | { kind: 'add-component'; projectId: string }
  | { kind: 'edit-component'; component: CatalogComponent; project: CatalogProject }
  | { kind: 'archive-project'; project: CatalogProject }
  | { kind: 'archive-component'; component: CatalogComponent; project: CatalogProject }

type Load = { state: 'loading' } | { state: 'error' } | { state: 'ready'; projects: CatalogProject[] }

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function ProjectsPage() {
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [showArchived, setShowArchived] = useState(false)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [notice, setNotice] = useState<'forbidden' | 'failed' | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const noticeRef = useRef<HTMLDivElement>(null)

  const reload = useCallback(async () => {
    try {
      setLoad({ state: 'ready', projects: await api.fetchProjects() })
    } catch {
      setLoad({ state: 'error' })
    }
  }, [])

  const retry = useCallback(() => {
    setLoad({ state: 'loading' })
    void reload()
  }, [reload])

  useEffect(() => {
    void reload()
  }, [reload])

  useEffect(() => {
    if (notice) noticeRef.current?.focus()
  }, [notice])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(timer)
  }, [toast])

  const closeDialog = useCallback(() => setDialog(null), [])

  /**
   * Settles a write. Success reloads and confirms; a refusal shows the notice.
   * Field errors and failures are handed back so an open dialog can show them.
   */
  async function finish(result: WriteResult, message: string, inDialog: boolean): Promise<WriteResult> {
    if (result.ok) {
      setNotice(null)
      setDialog(null)
      setToast(message)
      await reload()
    } else if (result.kind === 'forbidden') {
      setDialog(null)
      setNotice('forbidden')
    } else if (!inDialog) {
      setDialog(null)
      setNotice('failed')
    }
    return result
  }

  async function restore(run: () => Promise<WriteResult>, message: string) {
    await finish(await run(), message, false)
  }

  function onProjectAction(action: ProjectAction, project: CatalogProject) {
    if (action === 'rename-project') setDialog({ kind: 'rename-project', project })
    else if (action === 'add-component') setDialog({ kind: 'add-component', projectId: project.id })
    else if (action === 'archive-project') setDialog({ kind: 'archive-project', project })
    else void restore(() => api.setProjectArchived(project.id, false), `Project “${project.name}” restored`)
  }

  function onComponentAction(action: ComponentAction, component: CatalogComponent, project: CatalogProject) {
    if (action === 'edit-component') setDialog({ kind: 'edit-component', component, project })
    else if (action === 'archive-component') setDialog({ kind: 'archive-component', component, project })
    else void restore(() => api.setComponentArchived(component.id, false), `Component “${component.name}” restored`)
  }

  async function confirmArchive(current: Extract<Dialog, { kind: 'archive-project' | 'archive-component' }>) {
    setPending(true)
    if (current.kind === 'archive-project') {
      await restore(() => api.setProjectArchived(current.project.id, true), `Project “${current.project.name}” archived`)
    } else {
      await restore(
        () => api.setComponentArchived(current.component.id, true),
        `Component “${current.component.name}” archived`,
      )
    }
    setPending(false)
  }

  const projects = load.state === 'ready' ? load.projects : []
  const visible = projects.filter((p) => showArchived || !p.archived)

  function renderDialog() {
    if (!dialog) return null
    switch (dialog.kind) {
      case 'add-project':
        return (
          <NameDialog
            mode="add"
            initialName=""
            onClose={closeDialog}
            onSubmit={async (name) => finish(await api.addProject(name), `Project “${name}” added`, true)}
          />
        )
      case 'rename-project': {
        const { project } = dialog
        return (
          <NameDialog
            mode="edit"
            initialName={project.name}
            onClose={closeDialog}
            onSubmit={async (name) =>
              finish(await api.renameProject(project.id, name), `Project renamed to “${name}”`, true)
            }
          />
        )
      }
      case 'add-component':
        return (
          <ComponentDialog
            mode="add"
            projects={projects}
            initialName=""
            initialProjectId={dialog.projectId}
            onClose={closeDialog}
            onSubmit={async (name, projectId) => {
              const target = projects.find((p) => p.id === projectId)
              return finish(
                await api.addComponent(projectId, name),
                `Component “${name}” added to ${target?.name ?? 'the project'}`,
                true,
              )
            }}
          />
        )
      case 'edit-component': {
        const { component, project } = dialog
        return (
          <ComponentDialog
            mode="edit"
            projects={projects}
            initialName={component.name}
            initialProjectId={project.id}
            onClose={closeDialog}
            onSubmit={async (name, projectId) => {
              const target = projects.find((p) => p.id === projectId)
              const message =
                projectId === project.id
                  ? `Component renamed to “${name}”`
                  : `Component “${name}” moved to ${target?.name ?? 'the project'}`
              return finish(await api.updateComponent(component.id, projectId, name), message, true)
            }}
          />
        )
      }
      case 'archive-project': {
        const active = dialog.project.components.filter((c) => !c.archived).length
        return (
          <ArchiveDialog
            title={`Archive project “${dialog.project.name}”?`}
            text={`It and its ${plural(active, 'active component')} will no longer be offered when logging a defect. Existing defects keep their tags, and you can restore it later.`}
            keepLabel="Keep project"
            confirmLabel="Archive project"
            pending={pending}
            onConfirm={() => void confirmArchive(dialog)}
            onClose={closeDialog}
          />
        )
      }
      case 'archive-component':
        return (
          <ArchiveDialog
            title={`Archive component “${dialog.component.name}”?`}
            text="It will no longer be offered when logging a defect. Defects already tagged to it still show it, and you can restore it later."
            keepLabel="Keep component"
            confirmLabel="Archive component"
            pending={pending}
            onConfirm={() => void confirmArchive(dialog)}
            onClose={closeDialog}
          />
        )
    }
  }

  const openAddProject = () => setDialog({ kind: 'add-project' })

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">
          <nav aria-label="Breadcrumb">
            <ol className="breadcrumb">
              <li>Settings</li>
              <li aria-current="page">Projects and components</li>
            </ol>
          </nav>
          <h1>Projects and components</h1>
          <p className="text-muted">
            Defects are tagged to a component, and each component belongs to one project. Archive what is no longer
            used; defects keep their tag.
          </p>
        </div>
      </div>

      <div className="page-body">
        {load.state === 'loading' && (
          <div aria-busy="true" className="stack">
            <div className="card stack">
              <span className="skeleton" />
              <span className="skeleton" />
              <span className="skeleton" />
            </div>
            <div className="card stack">
              <span className="skeleton" />
              <span className="skeleton" />
            </div>
          </div>
        )}

        {load.state === 'error' && (
          <div className="alert alert-danger" role="alert">
            <Icon name="flag" />
            <div>
              <strong>We could not load projects and components</strong>
              <p>The list did not load, so nothing here has changed. Try again in a moment.</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        {load.state === 'ready' && (
          <div className="stack">
            {notice === 'forbidden' && (
              <div className="alert alert-info">
                <Icon name="user" />
                <div>
                  <strong>You are signed in as a Reporter</strong>
                  <p>You can see the projects and components. Only a Manager or Admin can add or change them.</p>
                </div>
              </div>
            )}
            {notice && (
              <div className="alert alert-danger" role="alert" tabIndex={-1} ref={noticeRef}>
                <Icon name="flag" />
                <div>
                  <strong>Your change was not saved</strong>
                  <p>
                    {notice === 'forbidden'
                      ? 'Only a Manager or Admin can add or change projects and components. Ask one of them to make this change.'
                      : 'Something went wrong on our side. Try again in a moment.'}
                  </p>
                </div>
              </div>
            )}

            {projects.length === 0 ? (
              <div className="empty-state card">
                <h3>No projects yet</h3>
                <p>
                  Projects and their components are what reporters tag defects to. Add the first project, then its
                  components.
                </p>
                <button type="button" className="btn btn-primary" onClick={openAddProject}>
                  <Icon name="plus" />
                  Add project
                </button>
              </div>
            ) : (
              <>
                <div className="toolbar">
                  <label className="cluster">
                    <input
                      type="checkbox"
                      className="switch"
                      checked={showArchived}
                      onChange={(e) => setShowArchived(e.target.checked)}
                    />{' '}
                    <span>Show archived</span>
                  </label>
                  <span className="toolbar-spacer" />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setDialog({ kind: 'add-component', projectId: '' })}
                  >
                    <Icon name="plus" />
                    Add component
                  </button>
                  <button type="button" className="btn btn-primary" onClick={openAddProject}>
                    <Icon name="plus" />
                    Add project
                  </button>
                </div>
                <div className="stack">
                  {visible.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      showArchived={showArchived}
                      onProjectAction={onProjectAction}
                      onComponentAction={onComponentAction}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {renderDialog()}

      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
