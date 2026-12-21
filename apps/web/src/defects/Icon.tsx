import iconsUrl from '../../design/icons.svg?url'

export default function Icon({ name }: { name: 'flag' | 'user' | 'search' }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`${iconsUrl}#i-${name}`} />
    </svg>
  )
}
