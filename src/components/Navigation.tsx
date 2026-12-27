import {Button} from './Controls'

type HeaderProps = {
  code: string
  name: string
  route: string
  open: boolean
  onMenu(): void
  onCountry(): void
}

export function Header({code, name, route, open, onMenu, onCountry}: HeaderProps) {
  const title = 'Select country · ' + name
  return <header className="app-strip">
  <Button id="hamburgerBtn" className="icon-btn" aria-label="Menu" aria-controls="drawer" aria-expanded={open} onClick={onMenu}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M3 5.5H21M3 12H21M3 18.5H21"/></svg>
  </Button>
  <Button type="button" className="app-wordmark jlBrand" data-nav="" aria-label="WorldMirror"><span className="wmName">World<span>Mirror</span></span><sup id="countryCode">{code}</sup></Button>
  <Button type="button" className={route === "book" ? "icon-btn active" : "icon-btn"} id="notebookBtn" data-nav="book" aria-label="Notebook" title="Notebook">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d="M5 3h14v18H5a2 2 0 0 1 0-4h14M8 3v14m3-9h5"/></svg>
  </Button>
  <Button id="countryBtn" type="button" className="icon-btn" aria-haspopup="dialog" aria-controls="countryPicker" aria-label={title} title={title} onClick={onCountry}>
<svg width="24" height="24" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><g transform="rotate(-14 14 14)"><path d="M14 2.8C20 2.4 25.6 7.3 25.2 14.2S20.2 25.1 14 25.3C7.6 25.4 2.4 20 2.8 13.7S8.4 2.9 14 2.8Z"/><path d="M14 3C7.4 6.7 7.7 21 14 25.2C20 21.8 20.8 7.6 14 3ZM3 13.7Q13 15 25 13.7M5.5 7Q14 10.5 22.5 7M5 20.5Q14 17.1 23 20.4"/></g></svg></Button>
  <div className="icon-btn" data-nav="account" tabIndex={0} role="link" aria-label="Account">
    <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>
  </div>
</header>
}

export function ScrollControl() {
  return <Button id="jlUp" aria-label="Back to top" title="Back to top" hidden><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"><path d="M12 20V4M5 11l7-7 7 7"/></svg></Button>
}

const tabs = [
  {label: 'World News', route: 'world-news', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 20h14a2 2 0 0 0 2-2V5H6v13a2 2 0 0 1-4 0V9h4M10 9h7m-7 4h7m-7 4h4"/></svg>},
  {label: 'Community', route: 'community', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M3 20a8 6 0 0 1 16 0M18 5q5 3 0 6m1 3q3 1 3 5"/></svg>},
  {label: 'Home', route: 'home', icon: null},
  {label: 'Library', route: 'library', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4h4v16H3zM10 4v16m3-15 4-1 4 15-4 1z"/></svg>},
  {label: 'Courses', route: 'study', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v8"/></svg>},
]

export function BottomNav({route, logo}: {route: string, logo: string}) {
  return <nav className="bottom-tabbar" id="bottomTabbar" aria-label="Main navigation">
    {tabs.map(tab => <Button key={tab.route} aria-label={tab.label}
      className={route === tab.route ? 'tab-item active' : 'tab-item'}
      aria-current={route === tab.route ? 'page' : undefined}
      data-route={tab.route} data-nav={tab.route === 'home' ? '' : tab.route}>
      {tab.icon ? <>{tab.icon}{tab.label}</> : <img src={logo} alt="" />}
    </Button>)}
  </nav>
}
