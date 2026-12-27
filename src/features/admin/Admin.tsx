import {useState} from 'react'
import {Search,type Source} from '../search/Search'
import {Panel,type Services} from './Panel'
import styles from './Admin.module.css'

export type AdminProps=Services & {
 source:Source,loggedIn:boolean,demo?:{email:string,password:string},
 login:(email:string,password:string)=>Promise<boolean>,logout:()=>void
}
const levels=['Division','District','Upazila','Union','Village','WestVillage']
const hints=['Select','Select district','Upazila / Subdivision / Borough','Union / Municipality / Block / Ward','Village / Village council','Village']

export function Admin(props:AdminProps){
 const {source,demo,login,logout}=props
 const [signed,setSigned]=useState(props.loggedIn)
 const [error,setError]=useState(false)
 const [path,setPath]=useState<string[]>([])
 const [changed,setChanged]=useState(false)
 const [,refresh]=useState(0)
 const selected=path.at(-1)
 const area=selected?props.get(selected):undefined
 function choose(index:number,id:string){
   setChanged(true)
   setPath([...path.slice(0,index),id])
 }
 return <>
   <header className="strata-header" data-level="admin">
     <div className={'container '+styles.container}>
       <Search key={String(signed)} source={source} heading={hidden=><div className="header-top" hidden={hidden}>
         <h1 className={'region-title '+styles.title}>Admin panel</h1>
         <button id="logoutBtn" className="admin-btn ghost" hidden={!signed} onClick={logout}>Sign out</button>
       </div>}/>
     </div>
   </header>
   <main className="container" id="adminRoot">
     {!signed?<section>
       <h2 className="section-title"><span className="bar"/>Admin sign in</h2>
       {demo&&<div className={'empty-note '+styles.demo}>Demo mode — Use the details below to test edits locally. Changes stay in this browser.</div>}
       <form id="loginForm" className={'admin-form '+styles.login} onSubmit={async e=>{
         e.preventDefault()
         const data=new FormData(e.currentTarget)
         const ok=await login(String(data.get('email')).trim(),String(data.get('password')))
         setSigned(ok);setError(!ok)
       }}>
         <label>Email<input type="email" name="email" id="loginEmail" required placeholder="admin@example.com" defaultValue={demo?.email}/></label>
         <label>Password<input type="password" name="password" id="loginPassword" required defaultValue={demo?.password}/></label>
         <button type="submit" className="admin-btn primary">Sign in</button>
         <p id="loginError" className={'error-state '+styles.error} hidden={!error}>{error&&'Sign-in failed. Check your email and password.'}</p>
       </form>
     </section>:<section>
       <h2 className="section-title"><span className="bar"/>Select a region</h2>
       <div className="cascade" id="cascade">{levels.map((level,i)=>{
         const parent=i?props.get(path[i-1]):undefined
         const enabled=!i||!!(parent&&props.child(parent))
         const rows=enabled?props.childrenOf(parent?.id??null):[]
         return <select key={level} id={'sel'+level} disabled={!enabled} value={path[i]||''} onChange={e=>choose(i,e.target.value)}>
           <option value="">{changed?'Select':hints[i]}</option>
           {rows.map(row=><option key={row.id} value={row.id}>{props.name(row)}</option>)}
         </select>
       })}</div>
       <div className="admin-panel" id="editPanel" hidden={!area}>
         {area&&<Panel key={area.id} area={area} services={props} refresh={()=>refresh(v=>v+1)}
           reset={()=>{setPath([]);setChanged(false)}}/>}
       </div>
     </section>}
   </main>
 </>
}
