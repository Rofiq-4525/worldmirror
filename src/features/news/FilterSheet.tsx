import {Fragment, useLayoutEffect, useRef, useState} from 'react'
import {Button} from '../../components/Controls'
import {topics} from './catalog'
import type {Country, Filters, NewsRoute} from './model'

export type Sheet = 'country' | 'topic'
type Props = {
  route: NewsRoute
  mode: Sheet
  filters: Filters
  following: Set<string>
  toggle(value: string): void
  change(patch: Partial<Filters>): void
  dismiss(): void
}

export function FilterSheet({route,mode,filters,following,toggle,change,dismiss}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [query,setQuery] = useState('')
  const byCountry = mode === 'country'
  useLayoutEffect(() => {
    if (dialog.current && !dialog.current.open) route.showDialog(dialog.current)
  }, [route])
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0
  }, [query])

  function row(key: string, label: string, flag?: string) {
    const checked = filters[mode] === key
    const on = following.has(key)
    return <div className="wnOption" key={key}>
      <Button className="wnPick" aria-pressed={checked} data-value={key}
        onClick={()=>{change({[mode]:checked ? '' : key});route.close()}}>
        {flag && <img loading="lazy" decoding="async" alt="" src={flag} />}<span>{label}</span>
      </Button>
      <Button className="wnPlus" aria-pressed={on} data-follow={key}
        aria-label={(on?'Unfollow ':'Follow ')+label}
        onClick={()=>toggle(key)}>{on?'Following':'Follow'}</Button>
    </div>
  }

  function countries() {
    const q = route.normalize(query)
    const matches = (c:Country) => !q || [c.key,c.native,c.en,c.label].some(t=>route.normalize(t).includes(q))
    const options = []
    for (const group of route.groups) {
      const found = group.countries.filter(matches)
      const first = found.find(c=>c.key===route.selected)
      if (first) options.unshift(row(first.key,first.label,first.flag))
      const rest = found.filter(c=>c!==first).sort((a,b)=>a.label.localeCompare(b.label,route.language))
      if (rest.length) options.push(<Fragment key={group.name}>
        <h3>{group.name}</h3>{rest.map(c=>row(c.key,c.label,c.flag))}
      </Fragment>)
    }
    return options.length ? options : <p className="wnEmpty">No countries found</p>
  }

  return <dialog ref={dialog} className="wnSheet" aria-labelledby="wnHeading"
    onClose={dismiss} onClick={e=>{if(e.target===e.currentTarget) route.close()}}>
    <div className="wnInner">
      <header><h2 id="wnHeading">{byCountry?'News by Country':'News by Topic'}</h2>
        <Button aria-label="Close" className="wnClose" onClick={route.close}>×</Button>
      </header>
      <input type="search" placeholder="Search country or code" aria-label="Search news countries"
        autoComplete="off" hidden={!byCountry} value={query} onChange={e=>setQuery(e.target.value)} />
      <div ref={list} className={byCountry?'wnOptions':'wnOptions wnGrid'}>
        {byCountry ? countries() : topics.map(name=>row(name,name))}
      </div>
    </div>
  </dialog>
}
