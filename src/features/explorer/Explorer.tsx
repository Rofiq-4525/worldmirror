import {usePublications} from '../editorial/Publication'
import {Contacts,type Directory} from './Contacts'
import {Globe} from './Globe'
import {Fragment} from "react"
import {Button} from '../../components/Controls'
import styles from './Explorer.module.css'

type Link = {path: string, label: string}

export type View =
  | {kind: 'home'}
  | {kind: 'atlas', trail: Link[], title: string, diary?: string, notice?: string}
  | {kind: 'region', directory:Directory, trail: Link[], title: string, level: string, tag: string,
     id: string, blog?: string, gallery?: string[], spots?: {name: string, description?: string}[],
     features?: string[]}
  | {kind: 'status', title: string, text: string, error: boolean}

function Atlas({view}: {view: Extract<View, {kind: 'atlas'}>}) {
  return <main className="wrap atlas">
    <div className="track"><Button data-nav="">Home</Button>
      {view.trail.map(item => <Fragment key={item.path}> › <Button data-nav={item.path}>{item.label}</Button></Fragment>)}
    </div>
    <div className="line"><h2>{view.title}</h2>
      {view.diary && <Button className="light" data-nav={view.diary}>＋ Write in diary</Button>}
    </div>
    <div id="myPlace" />
    {view.notice && <div className="panel">{view.notice}</div>}
  </main>
}

function Region({view}: {view: Extract<View, {kind: 'status'|'region'}>}) {
  const ready = view.kind === 'region'
  const updates=usePublications('region')(doc=>ready&&doc.place===view.id)
  return <>
    <header className="strata-header" id="pageHeader" data-level={ready ? view.level : undefined}>
      <div className={'container ' + styles.header}>
        <div id="trail" className="trail">
          {ready && <>{view.trail.map(({path,label}) => <Fragment key={path}>
            <span data-nav={path} tabIndex={0} role="link" className={styles.link}>{label}</span>
            <span className="sep">/</span>
          </Fragment>)}<span>{view.title}</span></>}
        </div>
        <div id="levelTag">{ready && <span className="level-tag">{view.tag}</span>}</div>
        <h1 className="region-title" id="regionTitle">{view.title}</h1>
      </div>
    </header>
    <main className="container" id="mainContent">
      {!ready ? <p className={view.error ? 'error-state' : 'loading'}>{view.text}</p> : <>
        <div id="myPlace" />
        <Button className="solid" data-nav={'write/'+view.id}>＋ Write in diary</Button>
        {updates.view}
        {!updates.has&&view.blog && <section><h2 className="section-title">Description</h2>
          <p className="blog-text">{view.blog.split('\n').map((line,i) =>
            <Fragment key={i}>{i>0 && <br />}{line}</Fragment>)}</p></section>}
        {!!view.gallery?.length && <section><h2 className="section-title"><span className="bar" />Photo</h2>
          <div className="gallery" id="galleryGrid">{view.gallery.map((src,i) =>
            <img key={i} src={src} alt={view.title} loading="lazy" />)}</div></section>}
        {!!view.spots?.length && <section><h2 className="section-title"><span className="bar" />Attractions</h2>
          <div id="spotsList">{view.spots.map((spot,i) => <div className="spot-card" key={i}>
            <h4>{spot.name}</h4>{spot.description && <p>{spot.description}</p>}</div>)}</div></section>}
        {!!view.features?.length && <section><h2 className="section-title"><span className="bar" />Features</h2>
          <ul className="feature-list" id="featureList">{view.features.map((text,i) => <li key={i}>{text}</li>)}</ul></section>}
        <Contacts key={view.id} directory={view.directory}/>
      </>}
    </main>
    <footer className="site-footer">WorldMirror</footer>
  </>
}

function Home(){
  const updates=usePublications('home')(()=>true)
  return <main className="wrap"><Globe /><div id="myPlace" />{updates.view}</main>
}

export function Explorer({view}: {view: View}) {
  if (view.kind === 'home') return <Home/>
  if (view.kind === 'atlas') return <Atlas view={view} />
  return <Region view={view} />
}
