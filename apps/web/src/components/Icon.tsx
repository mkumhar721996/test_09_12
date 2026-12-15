import iconSprite from '../../design/icons.svg?raw'

export function IconSprite() {
  return <div hidden dangerouslySetInnerHTML={{ __html: iconSprite }} />
}

export function Icon({ name }: { name: 'flag' | 'clock' | 'check' }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  )
}
