const marks={like:'M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z',comment:'M4 4h16v13H9l-5 4Z',share:'M12 15V2m-5 5 5-5 5 5M6 10H3v11h18V10h-3',save:'M5 3h14v18l-7-5-7 5Z',write:'M4 20l5-1L21 7l-4-4L5 15Zm10-14 4 4'}
export function Icon({name,on=false}: {name: keyof typeof marks, on?: boolean}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill={on?'currentColor':'none'}
    stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={marks[name]} />
  </svg>
}
