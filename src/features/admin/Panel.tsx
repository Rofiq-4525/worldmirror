import {useRef,useState,useEffect} from 'react'
import styles from './Admin.module.css'

type Contact={id:string,name:string,role?:string,address?:string,phone?:string,details?:string}
type Spot={name:string,description:string}
type Area={id:string,level:string,blog?:string,gallery?:string[],features?:string[],spots?:Spot[],contacts?:Contact[]}
type Details=Omit<Contact,'id'>
export type Services={
 get:(id:string)=>Area|undefined,childrenOf:(id:string|null)=>Area[],name:(area:Area)=>string,
 levels:Record<string,string>,child:(area:Area)=>string|undefined,
 api:{
  updateRegionContent:(id:string,patch:Partial<Area>)=>Promise<void>
  createRegion:(data:{parent:string,level:string,name_bn:string,name_en:string})=>Promise<string>
  deleteRegion:(id:string)=>Promise<void>
  addPerson:(id:string,data:Details)=>Promise<string>
  updatePerson:(id:string,data:Details)=>Promise<void>
  deletePerson:(id:string)=>Promise<void>
 }
}
type Props={area:Area,services:Services,refresh:()=>void,reset:()=>void}
const lists=[
 ['gallery','Photo gallery (Image URL)','Gallery','GalleryUrl','Image URL'],
 ['spots','Attractions','Spot','SpotName','Place name'],
 ['features','Features','Feature','Feature','Enter a feature']
] as const
const fields=[['name','Name','Name'],['role','Role','Role / Title'],['phone','Phone','Phone'],['address','Address','Address']] as const
export function Panel({area,services,refresh,reset}:Props){
 const {api,levels,name}=services
 const {id,contacts=[]}=area
 const child=services.child(area)
 const [editing,edit]=useState<Contact>()
 const [saved,setSaved]=useState(false)
 const [error,setError]=useState('')
 const [pending,setPending]=useState(false)
 const form=useRef<HTMLFormElement>(null)
 useEffect(()=>{if(editing)form.current?.scrollIntoView({behavior:'smooth',block:'center'})},[editing])
 useEffect(()=>{
   if(saved){const timer=setTimeout(()=>setSaved(false),1500);return ()=>clearTimeout(timer)}
 },[saved])
 async function run(action:()=>Promise<unknown>){
   if(pending)return
   setPending(true);setError('')
   try{await action();refresh()}catch{setError('Could not save. Check storage or connection.')}
   finally{setPending(false)}
 }
 return <>
   <h3 className="section-title"><span className="bar"/>{levels[area.level]+': '+name(area)}</h3>
   {error&&<p className="warn" role="alert">{error}</p>}
   {child&&<div className="admin-card">
     <h4>{'New '+levels[child]+' Add'}</h4>
     <form id="addChildForm" className="admin-form-inline" onSubmit={e=>{
       e.preventDefault()
       const target=e.currentTarget,data=new FormData(target)
       const bn=String(data.get('bn')).trim(),en=String(data.get('en')).trim()
       if(bn)void run(async()=>{
         await api.createRegion({parent:id,level:child,name_bn:bn,name_en:en})
         alert('"'+bn+'" Added.');target.reset()
       })
     }}>
       <input type="text" name="bn" id="newRegionBn" placeholder="Name (Bangla)" required/>
       <input type="text" name="en" id="newRegionEn" placeholder="Name (English, Optional)"/>
       <button type="submit" className="admin-btn primary" disabled={pending}>Add</button>
     </form>
   </div>}
   <div className="admin-card">
     <h4>Description (Blog)</h4>
     <textarea id="blogInput" rows={6} placeholder="Describe this area..." defaultValue={area.blog}/>
     <button className="admin-btn primary" id="saveBlogBtn" disabled={pending} onClick={e=>{
       const blog=e.currentTarget.parentElement!.querySelector('textarea')!.value
       void run(async()=>{await api.updateRegionContent(id,{blog});setSaved(true)})
     }}>{saved?'Saved ✓':'Save'}</button>
   </div>
   {lists.map(([key,title,tag,input,hint])=>{
     const list=area[key]||[]
     return <div key={key} className="admin-card">
       <h4>{title}</h4>
       <div id={key+'EditList'} className="edit-list">{list.map((item,i)=><div className="edit-row" key={i}>
         <span className={key==='gallery'?styles.url:undefined}>{typeof item==='string'?item:<><strong>{item.name}</strong>{item.description&&' — '+item.description}</>}</span>
         <button className="remove-btn" data-i={i} disabled={pending}
           onClick={()=>run(()=>api.updateRegionContent(id,{[key]:list.filter((_,j)=>j!==i)}))}>✕</button>
       </div>)}</div>
       <div className="admin-form-inline">
         <input type="text" id={'new'+input} placeholder={hint}/>
         {key==='spots'&&<input type="text" id="newSpotDesc" placeholder="Short description"/>}
         <button className="admin-btn" id={'add'+tag+'Btn'} type="button" disabled={pending} onClick={e=>{
           const inputs=e.currentTarget.parentElement!.querySelectorAll('input')
           const value=inputs[0].value.trim()
           if(key==='gallery'&&!/^https?:[/][/]/i.test(value)){alert('Enter the full image URL');return}
           if(!value)return
           const item=key==='spots'?{name:value,description:inputs[1].value.trim()}:value
           void run(async()=>{
             await api.updateRegionContent(id,{[key]:[...list,item]})
             inputs.forEach(node=>{node.value=''})
           })
         }}>Add</button>
       </div>
     </div>
   })}
   <div className="admin-card">
     <h4>Local contacts</h4>
     <div id="peopleEditList" className="edit-list">
       {!contacts.length&&<p className="empty-note">No contacts yet.</p>}
       {contacts.map(p=><div className="edit-row" key={p.id}>
         <span><strong>{p.name}</strong>{p.role&&' — '+p.role}{p.phone&&' · '+p.phone}</span>
         <span><button className="edit-btn" data-id={p.id} title="Edit" onClick={()=>edit(p)}>✎</button>{' '}
         <button className="remove-btn" data-id={p.id} title="Delete" disabled={pending} onClick={()=>{
           if(confirm('Delete this contact?'))void run(async()=>{await api.deletePerson(p.id);if(editing?.id===p.id)edit(undefined)})
         }}>✕</button></span>
       </div>)}
     </div>
     <form ref={form} key={editing?.id||'new'} id="addPersonForm" className="admin-form" onSubmit={e=>{
       e.preventDefault()
       const target=e.currentTarget,data=new FormData(target)
       const field=(key:string)=>String(data.get(key)).trim()
       const contact={name:field('name'),role:field('role'),phone:field('phone'),address:field('address'),details:field('details')}
       if(contact.name)void run(async()=>{
         if(editing)await api.updatePerson(editing.id,contact)
         else await api.addPerson(id,contact)
         target.reset();edit(undefined)
       })
     }}>
       {fields.map(([key,label,hint])=><input key={key} name={key} type="text" id={'newPerson'+label} placeholder={hint} required={key==='name'} defaultValue={editing?.[key]}/>)}
       <textarea name="details" id="newPersonDetails" rows={2} placeholder="Details (Optional)" defaultValue={editing?.details}/>
       <button type="submit" className="admin-btn primary" disabled={pending}>{editing?'Update':'Add contact'}</button>
     </form>
   </div>
   <div className="admin-card danger">
     <h4>Delete this region</h4>
     <p className={styles.warning}>This permanently deletes the region. Delete its subregions separately first.</p>
     <button className="admin-btn danger" id="deleteRegionBtn" disabled={pending} onClick={()=>{
       if(confirm('"'+name(area)+'" Delete permanently? This cannot be undone.'))void run(async()=>{
         await api.deleteRegion(id);alert('Deleted.');reset()
       })
     }}>Delete</button>
   </div>
 </>
}
