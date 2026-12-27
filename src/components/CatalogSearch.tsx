type Props = {label:string, placeholder:string, value:string, onChange(value:string):void}

export function CatalogSearch({label,placeholder,value,onChange}:Props) {
  return <div className="lbFind">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <path d="M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0" />
      </svg>
      <input type="search" placeholder={placeholder} aria-label={label}
        value={value} onChange={event=>onChange(event.target.value)} />
    </div>
}
