import {PlaceCards,type Cards} from '../explorer/PlaceCards'
import {flushSync} from 'react-dom'
import {createRoot,type Root} from 'react-dom/client'
import {Search,type Source} from './Search'
import {Admin,type AdminProps} from '../admin/Admin'

type Notice={message?:string,path?:string,label?:string,retry?:(button:HTMLButtonElement)=>void,slot?:'account'|'notebook'}
export function createPages(){
  let root:Root|undefined
  function clear(){root?.unmount();root=undefined}
  function mount(host:HTMLElement,view:React.ReactNode){
    clear()
    const page=root=createRoot(host)
    flushSync(()=>page.render(view))
  }
  return {
    clear,
    restore(input:HTMLInputElement,query:string){
      input.value=query
      flushSync(()=>input.dispatchEvent(new Event('input',{bubbles:true})))
    },
    standalone(host:HTMLElement,source:Source){
      mount(host,<main className="wrap"><h2>Search</h2><Search source={source}/></main>)
    },
    places(host:HTMLElement,source:Source,heading:string,grid:string,cards:Cards){
      mount(host,<><Search source={source} heading={hidden=><div hidden={hidden} className="choose" role="heading" aria-level={2}><b>{heading}</b></div>}/>
        <PlaceCards className={grid} {...cards}/></>)
    },
    page(host:HTMLElement,source:Source,title:string,body:Notice){
      mount(host,<main className="wrap">
        <Search source={source} heading={hidden=><h2 hidden={hidden}>{title}</h2>}/>
        {body.message&&<p>{body.message}</p>}
        {body.retry&&<button className="light" data-retry="" onClick={e=>body.retry?.(e.currentTarget)}>Retry</button>}
        {body.label&&<button className="light" data-nav={body.path}>{body.label}</button>}
        {body.slot==='account'&&<div data-account=""/>}
        {body.slot==='notebook'&&<div data-notebook=""/>}
      </main>)
    },
    admin(host:HTMLElement,props:AdminProps){mount(host,<Admin {...props}/>)}
  }
}
