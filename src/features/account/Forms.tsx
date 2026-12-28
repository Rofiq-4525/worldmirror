import {useEffect,useState,type FormEvent} from 'react'
import {MemberPanel,type Manage} from './MemberPanel'
import styles from './Account.module.css'

type Credentials={email:string,password:string,displayName?:string}
export type AccessProps={
  signup:boolean
  pilot?:boolean
  prompt?:boolean
  reset?:boolean
  recover?:(email:string)=>Promise<void>
  google?:{available:()=>Promise<boolean>,start:()=>Promise<string>}
  notice:string
  toggle:()=>void
  backToLogin?:()=>void
  authenticate:(credentials:Credentials)=>Promise<void>
}
export type ProfileProps={
  editorOwner?:string
  manage?:Manage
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

export function Access({signup,pilot,prompt,reset,recover,google,notice,toggle,backToLogin,authenticate}:AccessProps) {
  const {pending,error,run}=useAction()
  const [forgot,setForgot]=useState(false)
  const [sent,setSent]=useState(false)
  const [available,setAvailable]=useState<boolean|null>(null)
  useEffect(()=>{
    if(!google)return
    let active=true
    google.available().then(value=>{if(active)setAvailable(value)}).catch(()=>{if(active)setAvailable(false)})
    return ()=>{active=false}
  },[google])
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
  const provider=google&&!forgot&&!reset&&<div className={styles.provider}>
      <button type="button" className={styles.google} id={prompt?'joinGoogle':'googleSignIn'} disabled={pending||!available}
        onClick={()=>void run(async()=>{
          const url=await google.start()
          if(!url.startsWith('https://'))throw Error('Invalid provider URL')
          if(document.getElementById(prompt?'joinGoogle':'googleSignIn')?.isConnected)window.location.assign(url)
        })}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"/>
          <path fill="#FBBC05" d="M5.84 14.11A6.61 6.61 0 0 1 5.49 12c0-.73.13-1.44.35-2.11V7.05H2.18A10.94 10.94 0 0 0 1 12c0 1.78.43 3.46 1.18 4.95l3.66-2.84Z"/>
          <path fill="#EA4335" d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15C17.45 2.07 14.97 1 12 1a11 11 0 0 0-9.82 6.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36Z"/>
        </svg>
        Continue with Google
      </button>
      {available===false&&<small role="status">Google sign-in is unavailable. {pilot?'Please try again later.':'Please use email.'}</small>}
    </div>
  if(prompt)return <>{provider}{error&&<p role="alert">{error}</p>}</>
  if(pilot)return <section className="panel">
    {provider}
    <p className="warn" id="error" role="alert">{error}</p>
    <p className={styles.notice}>Sign in with Google to join WorldMirror. Your email is visible to the account administrator.</p>
    <p className={styles.notice}>Your notes and progress are private. New community posts and replies to public posts are public. Photos stay in this browser.</p>
  </section>
  return <form className="panel" onSubmit={submit}>
    {provider}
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

export function Profile({name,email,notice,district,count,signOut,manage,editorOwner}:ProfileProps) {
  const {pending,error,run}=useAction()
  return <section className="panel">
    <h3>{name}</h3><p>{email}</p><p>{notice}</p>
    <button className="row" data-nav="district">{`My district · ${district}`}</button>
    <button className="row" data-nav="book">{`Diary · ${count} notes`}</button>
    {manage&&<MemberPanel manage={manage} expected={editorOwner}/>}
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
