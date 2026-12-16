import spriteUrl from '../../design/icons.svg?url'

/** A glyph from the design system sprite (`apps/web/design/icons.svg`); decorative, so aria-hidden. */
export function Icon({ name }: { name: 'plus' | 'flag' | 'user' }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`${spriteUrl}#i-${name}`} />
    </svg>
  )
}
