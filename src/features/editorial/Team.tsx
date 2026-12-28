import {useEffect,useState,type FormEvent} from 'react'
import {EditorDesk} from './EditorDesk'
import {labels,type Section} from './Publication'
import styles from './Editor.module.css'
import {team} from './teamClient'

type Member={login:string,name:string,sections:Section[],publish:boolean,active:boolean,revision:number,kind:'agent'|'person'}
export type Places={country:{id:string,name:string,defaults:Record<string,string>}[],region:{id:string,name:string,defaults:Record<string,string>}[]}
const blank:Member={login:'',name:'',sections:[],publish:false,kind:'person',revision:0,active:false}

export function SuperAdmin({expected,places}:{expected:string,places:Places}){
  const [rows,setRows]=useState<Member[]>()
  const [edit,setEdit]=useState<Member>()
  const [busy,setBusy]=useState(false)
  const [msg,setMsg]=useState('')
  async function update(command:object){
    setBusy(true)
    setMsg('')
    try{
      const result=await team({op:'team',expected,command})
      setRows(result.members)
      setEdit(undefined)
      if('action' in command&&command.action!=='list')setMsg('Access updated. Previous sessions have ended.')
    }catch(error){
      setMsg(error instanceof Error&&error.name==='Conflict'?'ID already exists or has changed. Reload and check.':
        'Unable to update access. Check your account, ID and password.')
    }finally{setBusy(false)}
  }
  useEffect(()=>{void update({action:'list'})},[expected])
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(!edit)return
    const form=new FormData(e.currentTarget)
    if(!form.getAll('sections').length){setMsg('Select at least one section.');return}
    const password=String(form.get('password'))
    if(password&&(password.trim().length<14||new TextEncoder().encode(password).length>64)){
      setMsg('Use at least 14 characters and at most 64 bytes.');return
    }
    void update({action:'save',login:form.get('login'),revision:edit.revision,name:form.get('name'),
      kind:form.get('kind'),publish:form.has('publish'),sections:form.getAll('sections'),password})
  }
  if(!rows)return <p role="status">{busy?'Checking access…':'Super Admin access required. '}{!busy&&<a href="#/account">My account</a>}</p>
  return <section className={styles.desk}>
    <div className={styles.top}><div><small>WorldMirror · Owner</small><h2>Super Admin</h2></div><a href="#/account">Account</a></div>
    <div className={styles.links}><a href="#/admin">Admin sign in ↗</a><span>{rows.filter(r=>r.active).length} active</span></div>
    <p role="status">{msg}</p>
    {edit?<form onSubmit={save}>
      <h3>{edit.revision?'Manage access':'Add admin'}</h3>
      <label>Admin ID<input required name="login" readOnly={!!edit.revision} autoComplete="off" pattern={'[a-z][a-z0-9_.\\-]{2,39}'} title="3–40 lowercase letters, numbers, dots, hyphens or underscores. Start with a letter." defaultValue={edit.login}/></label>
      <label>Name<input required name="name" maxLength={80} defaultValue={edit.name}/></label>
      <label>Account type<select name="kind" defaultValue={edit.kind}><option value="person">Person</option><option value="agent">AI agent</option></select></label>
      <label>{edit.active?'New password · leave blank to keep':'Set password'}<input required={!edit.active} type="password" autoComplete="new-password" name="password" minLength={14} maxLength={64}/></label>
      <small>14–64 characters in English. Share through a secure channel.</small>
      <fieldset className={styles.scopes}><legend>Sections</legend>
        {Object.entries(labels).map(([key,label])=><label key={key}><input type="checkbox" name="sections" value={key} defaultChecked={edit.sections.includes(key as Section)}/>{label}</label>)}
      </fieldset>
      <label className={styles.choice}><input type="checkbox" name="publish" defaultChecked={edit.publish}/>Allow publishing and withdrawal</label>
      <small>Unchecked admins can view and edit drafts in their sections. Saving ends existing sessions.</small>
      <div className={styles.actions}><button disabled={busy}>{edit.active?'Save changes':'Activate admin'}</button>
        <button className="light" type="button" disabled={busy} onClick={()=>setEdit(undefined)}>Cancel</button></div>
    </form>:<>
      <div className={styles.actions}><button disabled={busy} onClick={()=>setEdit({...blank})}>Add admin</button>
        <button disabled={busy} className="light" onClick={()=>void update({action:'list'})}>Reload</button></div>
      {rows.map(row=><article key={row.login} className={styles.row}>
        <strong>{row.name} · {row.kind==='agent'?'AI agent':'Person'}</strong>
        <small>{row.login} · {row.active?row.publish?'Publisher':'Draft only':'Inactive'}</small>
        <div>{row.sections.map(key=>labels[key]).join(' · ')}</div>
        <div className={styles.actions}><button disabled={busy} onClick={()=>setEdit(row)}>{row.active?'Manage access':'Set password & activate'}</button>
          {row.active&&<button disabled={busy} className="light" onClick={()=>{
            if(confirm('Dismiss '+row.login+' and end all their sessions?'))void update({action:'dismiss',login:row.login,revision:row.revision})
          }}>Dismiss</button>}
        </div>
      </article>)}
    </>}
    <EditorDesk expected={expected} places={places}/>
  </section>
}

export function Admin({places}:{places:Places}){
  const [member,setMember]=useState<Member>()
  const [pending,setPending]=useState(true)
  const [msg,setMsg]=useState('')
  async function check(form?:FormData){
    setPending(true)
    setMsg('')
    try{
      if(form)await team({op:'login',login:form.get('login'),password:form.get('password')})
      setMember(await team({op:'staff',command:{action:'session'}}))
    }catch{setMember(undefined);if(form)setMsg('Sign in failed. Check your ID and password or try later.')}
    finally{setPending(false)}
  }
  useEffect(()=>{void check()},[])
  async function logout(){
    try{await team({op:'staff',command:{action:'logout'}});setMember(undefined);setMsg('Signed out.')}
    catch{setMsg('Could not confirm sign out. Reload and try again.')}
  }
  return <section className={styles.desk}>
    <div className={styles.top}><h2>Admin panel</h2><a href="#/">Home</a></div>
    <p role="status">{msg}</p>
    {member?<><div className={styles.links}><strong>{member.name}</strong><button className="light" onClick={logout}>Sign out</button></div>
      <small>{member.sections.map(s=>labels[s]).join(' · ')}</small>
      <EditorDesk staff={member} places={places} onExpire={()=>{setMember(undefined);setMsg('Session ended. Sign in again.')}}/>
    </>:<form onSubmit={e=>{e.preventDefault();void check(new FormData(e.currentTarget))}}>
      <label>Admin ID<input required name="login" autoComplete="username" autoCapitalize="none"/></label>
      <label>Password<input required type="password" name="password" autoComplete="current-password"/></label>
      <button disabled={pending}>{pending?'Checking…':'Sign in'}</button>
    </form>}
  </section>
}
