import {useEffect,useState} from 'react'
import {EditorDesk} from '../editorial/EditorDesk'
import styles from './Account.module.css'

type Change={action:'list'}|{action:'pause'|'resume',address:string}
type Panel={savedAt:string|null,members:{email:string,state:'Active'|'Paused'}[]}
export type Manage=(change:Change)=>Promise<Panel|null>

export function MemberPanel({manage,expected}:{manage:Manage,expected?:string}){
  const [panel,setPanel]=useState<Panel|null>(null)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  useEffect(()=>{
    let live=true
    manage({action:'list'}).then(data=>{if(live)setPanel(data)})
      .catch(()=>{if(live)setMessage('Member settings unavailable. Reload to retry.')})
    return ()=>{live=false}
  },[manage])
  if(!panel)return message?<p role="status">{message}</p>:null
  const count=panel.members.filter(m=>m.state==='Active').length
  async function change(request:Change){
    if(busy)return
    setBusy(true)
    try{
      const next=await manage(request)
      setPanel(next)
      setMessage('Member settings updated.')
    }catch{setMessage('Could not update. Reload the list and try again.')}
    finally{setBusy(false)}
  }
  return <><details className={styles.members}>
    <summary>Manage members · {count} active</summary>
    <p>Anyone with a verified Google account can join.</p>
    <button type="button" onClick={async()=>{
      const link=location.origin+'/#/account'
      try{await navigator.clipboard.writeText(link);setMessage('Sign-in link copied.')}
      catch{setMessage(link)}
    }}>Copy sign-in link</button>
    <p role="status">{message}</p>
    {panel.members.map(({email,state})=>{
      const action=state==='Active'?'pause':'resume'
      return <div key={email}>
        <span>{email} · {state}</span>
        <button type="button" disabled={busy}
          onClick={()=>void change({action,address:email})}>
          {action==='pause'?'Pause':'Resume'}
        </button>
      </div>
    })}
    <p>Latest database copy · {panel.savedAt?new Date(panel.savedAt).toLocaleString():'Pending'}</p>
  </details>{expected&&<><button type="button" className="row" data-nav="super-admin">Super Admin →</button><EditorDesk expected={expected}/></>}</>
}
