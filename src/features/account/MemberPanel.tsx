import {useEffect,useState} from 'react'
import styles from './Account.module.css'

type Change={action:'list'}|{action:'allow'|'pause'|'resume'|'cancel',address:string}
type Panel={savedAt:string|null,members:{email:string,state:'Pending'|'Expired'|'Active'|'Paused'}[]}
export type Manage=(change:Change)=>Promise<Panel|null>

export function MemberPanel({manage}:{manage:Manage}){
  const [panel,setPanel]=useState<Panel|null>(null)
  const [address,setAddress]=useState('')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  useEffect(()=>{
    let live=true
    manage({action:'list'}).then(data=>{if(live)setPanel(data)})
      .catch(()=>{if(live)setMessage('Member settings unavailable. Reload to retry.')})
    return ()=>{live=false}
  },[manage])
  if(!panel)return message?<p role="status">{message}</p>:null
  const count=panel.members.filter(m=>m.state==='Active'||m.state==='Pending').length
  async function change(request:Change){
    if(busy)return
    setBusy(true)
    try{
      const next=await manage(request)
      setPanel(next)
      if(request.action==='allow')setAddress('')
      setMessage(request.action==='allow'?'Approved for 7 days. Share the sign-in link privately.':'Member settings updated.')
    }catch{setMessage('Could not update. Check the email and reload the list.')}
    finally{setBusy(false)}
  }
  return <details className={styles.members}>
    <summary>Manage members · {count}/20</summary>
    <p>Approve a Google email for first sign-in within 7 days. No email is sent.</p>
    <form onSubmit={event=>{event.preventDefault();void change({action:'allow',address:address.trim()})}}>
      <label>Google email<input required type="email" maxLength={254} value={address}
        onChange={event=>setAddress(event.target.value)} autoComplete="off"/></label>
      <button className="solid" disabled={busy||count>=20}>Allow access</button>
    </form>
    <button type="button" onClick={async()=>{
      const link=location.origin+'/#/account'
      try{await navigator.clipboard.writeText(link);setMessage('Sign-in link copied.')}
      catch{setMessage(link)}
    }}>Copy sign-in link</button>
    <p role="status">{message}</p>
    {panel.members.map(({email,state})=>{
      const action=state==='Active'?'pause':state==='Paused'?'resume':'cancel'
      return <div key={email}>
        <span>{email} · {state}</span>
        <button type="button" disabled={busy||(action==='resume'&&count>=20)}
          onClick={()=>void change({action,address:email})}>
          {action==='pause'?'Pause':action==='resume'?'Resume':'Cancel invitation'}
        </button>
      </div>
    })}
    <p>Latest database copy · {panel.savedAt?new Date(panel.savedAt).toLocaleString():'Pending'}</p>
  </details>
}
