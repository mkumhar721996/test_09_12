import { useEffect, useState } from 'react'
import { fetchOptions, type CatalogOption } from './catalogApi'

interface ProjectComponentSelectProps {
  id: string
  value: string
  onChange: (componentId: string) => void
  'aria-describedby'?: string
}

/** Active projects and their active components, as the defect form offers them. */
export function ProjectComponentSelect({ id, value, onChange, ...rest }: ProjectComponentSelectProps) {
  const [options, setOptions] = useState<CatalogOption[] | null>(null)

  useEffect(() => {
    let current = true
    fetchOptions()
      .then((loaded) => current && setOptions(loaded))
      .catch(() => current && setOptions([]))
    return () => {
      current = false
    }
  }, [])

  const empty = options !== null && options.length === 0

  return (
    <select
      className="select"
      id={id}
      name="component"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-describedby={rest['aria-describedby']}
    >
      <option value="">{empty ? 'No projects available yet' : 'Choose a project / component'}</option>
      {(options ?? []).map((project) => (
        <optgroup key={project.id} label={project.name}>
          {project.components.map((component) => (
            <option key={component.id} value={component.id}>
              {component.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}
