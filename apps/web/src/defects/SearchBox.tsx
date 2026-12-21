import Icon from './Icon'

export default function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="search-box">
      <Icon name="search" />
      <input
        type="search"
        className="input"
        aria-label="Search defects"
        placeholder="Search by ID, title or description"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
