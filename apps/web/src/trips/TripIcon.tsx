import iconsUrl from '../../design/icons.svg?url'

export default function TripIcon({ name }: { name: 'plus' | 'users' | 'clock' | 'tag' }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`${iconsUrl}#i-${name}`} />
    </svg>
  )
}
