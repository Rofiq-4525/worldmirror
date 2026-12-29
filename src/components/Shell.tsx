import {createPages} from '../features/search/mount'
import {createDetails} from '../features/explorer/Details'
import {createAccount} from '../features/account/mount'
import {createNotebook} from '../features/notebook/mount'
import {createCourses} from '../features/courses/mount'
import {createLibrary} from '../features/library/mount'
import {createCommunity} from '../features/community/mount'
import {createNews} from '../features/news/mount'
import {createExplorer} from '../features/explorer/mount'
import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import type {PreparedApp} from '../bridge/bootstrap'
import type {ShellActions} from '../bridge/shell'
import {BottomNav, Header, ScrollControl} from './Navigation'
import {Button, Dialog, LoadStatus} from './Controls'
import styles from '../app/page.module.css'

const links = [
  ['', 'Home'], ['search', 'Search'], ['book', 'My diary'],
  ['account', 'Account'], ['district', 'My district'], ['admin', 'Admin panel']
]

function Drawer({open, close}: {open: boolean, close(): void}) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (open) { setVisible(true); return }
    const timer = setTimeout(() => setVisible(false), 200)
    return () => clearTimeout(timer)
  }, [open])
  const hidden = !open && !visible
  return <>
    <div id="drawerOverlay" className="drawer-overlay" hidden={hidden} onClick={close} />
    <nav id="drawer" className={open ? 'drawer open' : 'drawer'} hidden={hidden}>
      <div className="drawer-brand jlBrand"><span className="wmName">World<span>Mirror</span></span></div>
      <div className="drawer-links">
        {links.map(([path, text]) =>
          <div key={path} className="drawer-link" data-nav={path} role="link" tabIndex={0}>{text}</div>)}
      </div>
    </nav>
  </>
}

type PickerProps = {open: boolean, actions: ShellActions | null, code: string, onClose(): void}

function CountryPicker({open, actions, code, onClose}: PickerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLElement>(null)
  const [query, setQuery] = useState('')
  const rows = open && actions ? actions.countries(query) : []
  useLayoutEffect(() => {
    if (open && dialog.current && !dialog.current.open) {
      actions?.showDialog(dialog.current)
      dialog.current.querySelector("input")?.focus()
    }
  }, [open, actions])
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0
  }, [open, query])
  const close = () => actions?.close()
  return <Dialog id="countryPicker" titleId="countryTitle" dialogRef={dialog}
    dismiss={close} onClose={() => { setQuery(''); onClose() }}>
    <form onSubmit={event => {
      event.preventDefault()
      if (rows.length) actions?.selectCountry(rows[0].code)
    }}>
      <div><h2 id="countryTitle">Select country</h2>
        <Button id="closeCountry" aria-label="Close" onClick={close}>×</Button>
      </div>
      <p>Choose the language for place names.</p>
      <input type="search" id="countrySearch" aria-label="Search countries"
        placeholder="Search country or code" autoComplete="off"
        value={query} onChange={event => setQuery(event.target.value)} />
      <section id="countryList" ref={list}>
        {rows.length ? rows.map(row =>
          <Button key={row.code} data-code={row.code} aria-pressed={row.code === code}
            onClick={() => actions?.selectCountry(row.code)}>
            <span>{row.name}</span><small>{row.language}</small><b>{row.code}</b>
          </Button>) : <p>No countries found</p>}
      </section>
    </form>
  </Dialog>
}

export function Shell({app, fail}: {app: PreparedApp, fail(error: unknown): void}) {
  const [actions, connect] = useState<ShellActions | null>(null)
  const [route, setRoute] = useState('')
  const [country, updateCountry] = useState({code: 'BD', name: 'Bangladesh'})
  const [drawer, setDrawer] = useState(false)
  const [sync,setSync]=useState<{message:string,retry?:()=>void}>()
  const [picker, setPicker] = useState(0)
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    app.start({
      syncStatus:(message,retry)=>setSync({message,retry}),
      pages:createPages(), details:createDetails(),
      account: createAccount(), notebook: createNotebook(),
      courses: createCourses(), library: createLibrary(), community: createCommunity(),
      news: createNews(), explorer: createExplorer(), connect, setRoute, setDrawer,
      setCountry: (code, name) => updateCountry({code, name})
    }).catch(fail)
  }, [app, fail])
  return <>
    <Header {...country} route={route} open={drawer} onMenu={() => actions?.openMenu()}
      onCountry={() => { if (actions) setPicker(value => value + 1) }} />
    <CountryPicker key={picker} open={picker > 0} actions={actions} code={country.code} onClose={() => setPicker(0)} />
    <ScrollControl />
    <Drawer open={drawer} close={() => actions?.close()} />
    {/* The engine owns the descendants of these three empty containers. */}
    <div id="modeBanner" />
    {sync?.message&&<div className={styles.sync} role="status">
      {sync.message}{sync.retry&&<Button onClick={sync.retry}>Retry</Button>}
    </div>}
    <div id="app" />
    <LoadStatus failed={false} />
    <BottomNav route={route} logo={app.logo} />
    <div id="modalRoot" />
  </>
}
