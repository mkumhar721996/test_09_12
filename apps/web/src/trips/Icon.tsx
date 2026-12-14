import sprite from '../../design/icons.svg?url'

export type IconName = 'users' | 'plus' | 'clock' | 'tag'

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" aria-hidden="true" focusable="false">
      <use href={`${sprite}#i-${name}`} />
    </svg>
  )
}
