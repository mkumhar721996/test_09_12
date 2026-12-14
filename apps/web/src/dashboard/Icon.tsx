import sprite from '../../design/icons.svg?url'

export default function Icon({ name }: { name: 'search' | 'plus' }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`${sprite}#i-${name}`} />
    </svg>
  )
}
