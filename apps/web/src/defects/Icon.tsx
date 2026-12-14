// Draws a glyph from the design system sprite (public/icons.svg).
export default function Icon({ name }: { name: 'flag' | 'user' }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`/icons.svg#i-${name}`} />
    </svg>
  )
}
