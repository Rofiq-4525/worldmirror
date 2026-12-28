import {useState,type FormEvent} from 'react'
import styles from './Account.module.css'

type Credentials={email:string,password:string,displayName?:string}
export type AccessProps={
  signup:boolean
  reset?:boolean
  recover?:(email:string)=>Promise<void>
  notice:string
  toggle:()=>void
  backToLogin?:()=>void
  authenticate:(credentials:Credentials)=>Promise<void>
}
export type ProfileProps={
  name:string,email:string,notice:string,district:string,count:string
  signOut:()=>Promise<void>
}
export type DistrictProps={
  current:string
  groups:{label:string,items:{id:string,name:string}[]}[]
  save:(id:string)=>Promise<void>
}

function useAction() {
  const [pending,setPending]=useState(false)
  const [error,setError]=useState('')
  async function run(action:()=>Promise<void>) {
    if (pending) return
    setPending(true)
    setError('')
    try {
      await action()
    } catch (reason) {
      setError(typeof reason==='string' ? reason : 'Check your connection or account details.')
      setPending(false)
    }
  }
  return {pending,error,run}
}

export function Access({signup,reset,recover,notice,toggle,backToLogin,authenticate}:AccessProps) {
  const {pending,error,run}=useAction()
  const [forgot,setForgot]=useState(false)
  const [sent,setSent]=useState(false)
  if(sent)return <section className="panel" role="status">Check your email and open the link in this browser. <button type="button" onClick={backToLogin??toggle}>Back</button></section>
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data=new FormData(event.currentTarget)
    if(forgot&&recover){
      void run(async()=>{await recover(String(data.get('email')).trim());setSent(true)})
      return
    }
    void run(async()=>{await authenticate({
      email:String(data.get('email')).trim().toLowerCase(),
      password:String(data.get('pass')),
      displayName:signup ? String(data.get('nick')).trim() : undefined
    });if(signup&&recover)setSent(true)})
  }
  return <form className="panel" onSubmit={submit}>
    {signup && <label>Name<input name="nick" required maxLength={60}/></label>}
    {!reset&&<label>Email<input type="email" name="email" required autoComplete="email"/></label>}
    {!forgot&&<label>Password<input type="password" name="pass" required minLength={reset||signup&&recover?10:6} placeholder={reset||signup&&recover?'At least 10 characters':'At least 6 characters'} autoComplete={signup||reset?'new-password':'current-password'}/></label>}
    <p className="warn" id="error" role="alert">{error}</p>
    <div className="line">
      <button className="solid" id="submit" disabled={pending}>{forgot?'Send reset link':reset?'Save password':signup?'Register':'Sign in'}</button>
      <button type="button" id="switch" disabled={pending} onClick={forgot?()=>setForgot(false):toggle}>{reset?'Cancel':signup||forgot?'Sign in':'Create an account'}</button>
    </div>
    {recover&&!signup&&!forgot&&<button type="button" disabled={pending} onClick={()=>setForgot(true)}>Forgot password?</button>}
    <p className={styles.notice}>{notice}</p>
  </form>
}

export function Profile({name,email,notice,district,count,signOut}:ProfileProps) {
  const {pending,error,run}=useAction()
  return <section className="panel">
    <h3>{name}</h3><p>{email}</p><p>{notice}</p>
    <button className="row" data-nav="district">{`My district · ${district}`}</button>
    <button className="row" data-nav="book">{`Diary · ${count} notes`}</button>
    <button id="out" className="light" disabled={pending} onClick={()=>run(signOut)}>Sign out</button>
    {error && <p className="warn" role="alert">{error}</p>}
  </section>
}

export function District({current,groups,save}:DistrictProps) {
  const {pending,error,run}=useAction()
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const id=String(new FormData(event.currentTarget).get('district'))
    void run(()=>save(id))
  }
  return <form className="panel" onSubmit={submit}>
    <label>Choose your district<select id="dist" name="district" required defaultValue={current}>
      <option value="">Select district</option>
      {groups.map(group=><optgroup key={group.label} label={group.label}>
        {group.items.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
      </optgroup>)}
    </select></label>
    <button className="solid" disabled={pending}>Save</button>
    {error && <p className="warn" role="alert">{error}</p>}
  </form>
}
