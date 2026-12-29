import {useState,useRef,useDeferredValue,useMemo,type ReactNode} from 'react'
import {flushSync} from 'react-dom'

type Area={id:string,level:string,name_bn:string,name_en?:string,spots?:{name:string}[]}
type Place={type:string,native:string,label:string,en:string,parent:string}
export type Source={
  atlas:Map<string,Place>,areas:()=>Area[],url:(key:string)=>string,
  name:(area:Area)=>string,parent:(area:Area)=>string,levels:Record<string,string>,
  normalize:(value?:string)=>string,save:()=>void
}

function results(source:Source,query:string) {
  const {atlas,normalize,areas,url,name,levels,parent}=source
  const q=normalize(query)
  if(!q)return []
  const hits=[...atlas].filter(([key,a])=>key!=='world' && [a.native,a.label,a.en].some(s=>normalize(s).includes(q)))
    .sort((a,b)=>Number(b[1].type==='country')-Number(a[1].type==='country'))
    .slice(0,10).map(([key,a])=>({path:url(key),title:a.label,subtitle:atlas.get(a.parent)?.label || ''}))
  const limit=hits.length+50
  for(const area of areas()){
    const spot=area.level==='district' ? area.spots?.find(item=>normalize(item.name).includes(q)) : undefined
    if(!spot && !normalize(area.name_bn+' '+area.name_en).includes(q))continue
    hits.push({path:'region/'+area.id,title:spot?spot.name:name(area),
      subtitle:(spot?name(area):levels[area.level])+' · '+parent(area)})
    if(hits.length===limit)break
  }
  return hits
}
function Icon({pin=false}) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
    <path d={pin?'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0':'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0'}/>
  </svg>
}

export function Search({source,heading}:{source:Source,heading?:(hidden:boolean)=>ReactNode}) {
  const [open,setOpen]=useState(!heading)
  const [query,setQuery]=useState('')
  const input=useRef<HTMLInputElement>(null),toggle=useRef<HTMLButtonElement>(null)
  const label=open?'Close search':'Search'
  function expand(value:boolean) {
    flushSync(()=>{setOpen(value);if(!value)setQuery('')})
    if(!value)source.save()
    ;(value?input:toggle).current?.focus()
  }
  const deferred=useDeferredValue(query)
  const found=useMemo(()=>results(source,deferred),[source,deferred])
  const field=<div className="find" hidden={!open}><Icon/>
    <input id="q" type="search" placeholder="Search places" aria-label="Search" ref={input}
      value={query} onInput={e=>{setOpen(true);setQuery(e.currentTarget.value)}}/>
  </div>
  return <>
    {heading?<div className="worldHead" onKeyDown={e=>{if(open&&e.key==='Escape'){e.preventDefault();expand(false)}}}>
      {heading(open)}{field}
      <button type="button" className="searchToggle" ref={toggle} aria-label={label} title={label}
        aria-expanded={open} aria-controls="q hits" onClick={()=>expand(!open)}>
        {open?<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>:<Icon/>}
      </button>
    </div>:field}
    <div id="hits" aria-busy={query!==deferred} inert={query!==deferred} className={heading?'searchResults':undefined} aria-live="polite">
      {found.map(hit=><button className="row" key={hit.path} data-nav={hit.path}><Icon pin/>
        <span><b>{hit.title}</b><small>{hit.subtitle}</small></span>›</button>)}
      {!found.length && source.normalize(deferred) && <p>No results found</p>}
    </div>
  </>
}
