import {useState,Fragment} from 'react'
import {createPortal} from 'react-dom'

type Person={id:string,name:string,role?:string,phone?:string,address?:string,details?:string}
export type Directory={people:Person[],empty:boolean,layer:(close:()=>void)=>void,close:()=>void}
const fields=[['role','Role / Title'],['phone','Phone'],['address','Address'],['details','Details']] as const

export function Contacts({directory}:{directory:Directory}){
 const {people,empty,layer,close}=directory
 const [count,setCount]=useState(8)
 const [person,setPerson]=useState<Person>()
 return <>
   <section id="localContacts" hidden={!people.length}>
     <h2 className="section-title"><span className="bar"/>Local contacts</h2>
     <div className="people-list" id="peopleGrid">{people.slice(0,count).map((p,i)=>
       <div className="person-card" key={p.id||i} onClick={()=>{setPerson(p);layer(()=>setPerson(undefined))}}>
         <div className="name">{p.name||'Unnamed'}</div>{p.role&&<div className="role">{p.role}</div>}
       </div>)}</div>
     {count<people.length&&<button className="show-more-btn" onClick={()=>setCount(count+8)}>Show more ({people.length-count})</button>}
   </section>
   {empty&&<p className="empty-note">No local information yet.</p>}
   {person&&createPortal(<div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget)close()}}>
     <div className="modal-sheet">
       <h3>{person.name}</h3>
       {fields.map(([field,label])=>person[field]&&<div className="modal-row" key={field}>
         <span className="label">{label}</span>
         {person[field].split('\n').map((line,i)=><Fragment key={i}>{i>0&&<br/>}{line}</Fragment>)}
       </div>)}
       <button className="modal-close" onClick={()=>close()}>Close</button>
     </div>
   </div>,document.getElementById('modalRoot')!)}
 </>
}
