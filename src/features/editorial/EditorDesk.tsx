import {useState,type FormEvent} from 'react'
import {team} from './teamClient'
import type {Places} from './Team'
import {remote} from '../../bridge/remote'
import {topics} from '../news/catalog'
import {labels,Publication,type Content,type Section} from './Publication'
import styles from './Editor.module.css'

type Item={id:string,version:number,section:Section,draft:Content|null,live:Content|null,
  history:{actor:string,event:string,at_time:string,version:number}[]}
type Panel={editor:string,items:Item[],total:number}
type Edit={section:Section,id?:string,version:number,doc:Partial<Content>}
type Staff={sections:Section[],login:string,publish:boolean}
export function EditorDesk({expected,staff,places,onExpire}:{expected?:string,staff?:Staff,places?:Places,onExpire?:()=>void}){
  const sections=staff?.sections??(Object.keys(labels) as Section[]).filter(s=>places||!['country','region'].includes(s))
  const publish=!staff||staff.publish
  const [find,setFind]=useState('')

  const [panel,setPanel]=useState<Panel>()
  const [edit,setEdit]=useState<Edit>()
  const [offset,setOffset]=useState(0)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  async function refresh(start=0,command?:object){
    if(busy)return
    setBusy(true)
    setMessage('')
    const call=(command:object)=>staff?team({op:'staff',command,login:staff.login}):remote('editor',{expected,command})
    try{
      if(command){
        await call(command)
        setEdit(undefined)
        setPanel(undefined)
        setMessage('Changes saved.')
      }
      const result=await call({action:'list',offset:start})
      setPanel(result)
      setOffset(start)
    }catch(error){
      if(error instanceof Error&&error.name==='AccessDenied')onExpire?.()
      setMessage(error instanceof Error&&['NoteConflict','Conflict'].includes(error.name)?'This revision changed. Reload before continuing.':
        'Check the fields or reload to verify the current status.')
    }finally{setBusy(false)}
  }
  function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(!edit)return
    const doc=Object.fromEntries(new FormData(event.currentTarget))
    if(edit.section==='library'){
      if(doc.publication==='magazine')doc.topic='Magazine · '+(String(doc.topic).trim()||'General')
      delete doc.publication
    }
    if(edit.doc.asset){doc.asset=edit.doc.asset;doc.format=edit.doc.format!}
    void refresh(0,{...edit,action:'draft',doc})
  }
  async function upload(file?:File){
    if(!file||!edit)return
    if(file.size>2097152||!['image/jpeg','image/png','application/pdf'].includes(file.type)){
      setMessage('Select a JPG, PNG or PDF up to 2 MB.');return
    }
    setBusy(true)
    try{
      const result=await team({},{file,section:edit.section,owner:expected})
      setEdit({...edit,doc:{...edit.doc,...result}})
      setMessage('File attached. Save the draft to keep it.')
    }catch(error){
      if(error instanceof Error&&error.name==='AccessDenied')onExpire?.()
      setMessage('Upload failed. Check file type, size and available space.')
    }finally{setBusy(false)}
  }
  const locations=edit&&(edit.section==='country'||edit.section==='region')?places?.[edit.section]:undefined
  const selected=locations?.find(p=>p.id===edit?.doc.place)
  function decide(row:Item,action:'publish'|'withdraw'){
    const content=action==='publish'?row.draft:row.live
    const verb=action==='publish'?'Publish publicly':'Withdraw from public view'
    if(content&&window.confirm(verb+' — '+content.title+'?'))
      void refresh(0,{action,id:row.id,version:row.version})
  }
  return <details className={styles.desk} onToggle={e=>{if(e.currentTarget.open&&!panel&&!busy)void refresh()}}>
    <summary>Content editor</summary>
    <small>{publish?'Review, publish or withdraw content':'Draft only · Approval required'}</small>
    <p role="status">{message}</p>
    {!edit&&<div className={styles.actions}>
      <button type="button" disabled={busy} onClick={()=>setEdit({section:sections[0],version:0,doc:{}})}>New draft</button>
      <button type="button" disabled={busy} onClick={()=>void refresh(offset)}>Reload</button>
    </div>}
    {edit?<form onSubmit={save}>
      <label>Section<select value={edit.section} disabled={busy||!!edit.id||!!edit.doc.asset} onChange={e=>{setFind('');setEdit({...edit,section:e.target.value as Section,doc:{}})}}>
        {Object.entries(labels).filter(([id])=>sections.includes(id as Section)).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      {locations&&<>
        <label>Find a place<input type="search" value={find} onChange={e=>setFind(e.target.value)} placeholder="Name or ID"/></label>
        <label>Location<select name="place" value={selected?.id||''} required onChange={e=>{
          const p=locations.find(x=>x.id===e.target.value)
          setEdit({...edit,doc:{...edit.doc,...p?.defaults,place:p?.id}})
        }}>
          <option value="">Select a place</option>
          {selected&&<option value={selected.id}>{selected.name} · {selected.id}</option>}
          {locations.filter(p=>p!==selected&&(p.name+' '+p.id).toLowerCase().includes(find.toLowerCase())).slice(0,100).map(p=>
            <option key={p.id} value={p.id}>{p.name} · {p.id}</option>)}
        </select></label>
        {edit.section==='country'&&selected&&<div key={selected.id}>
          {(['capital','population','area','language','phone'] as const).map(field=>
            <label key={field}>{field==='area'?'Area (km²)':field}<input name={field} defaultValue={edit.doc[field]??selected.defaults[field]}
            type={['area','population'].includes(field)?'number':'text'} min="0" step="any" required/></label>)}
        </div>}
      </>}
      {edit.section==='library'&&<label>Publication type<select name="publication" defaultValue={edit.doc.topic?.startsWith('Magazine · ')?'magazine':'ebook'}>
        <option value="ebook">E-book</option><option value="magazine">Magazine</option>
      </select></label>}
      <label>Title<input name="title" defaultValue={edit.doc.title} maxLength={180} required/></label>
      <label>Author or publisher<input name="byline" defaultValue={edit.doc.byline} maxLength={100}/></label>
      {edit.section==='news'?<>
        <label>Country code<input name="country" defaultValue={edit.doc.country||'BD'} pattern="[A-Z]{2}" required/></label>
        <label>News type<select name="tone" defaultValue={edit.doc.tone}><option>Positive</option><option>Negative</option></select></label>
        <label>Topic<select name="topic" defaultValue={edit.doc.topic}>{topics.map(t=><option key={t}>{t}</option>)}</select></label>
      </>:<label>Category<input name="topic" maxLength={edit.section==='library'?69:80} defaultValue={edit.section==='library'?edit.doc.topic?.replace(/^Magazine · /,''):edit.doc.topic}/></label>}
      <label>Content<textarea key={edit.doc.place} name="body" dir="auto" maxLength={20000} required defaultValue={edit.doc.body}/></label>
      <label>{edit.section==='news'?'Source URL':'Resource URL'}<input type="url" name="link" pattern="https://.+" required={edit.section==='news'} defaultValue={edit.doc.link}/></label>
      <label>Cloudinary image URL<input type="url" name="image" defaultValue={edit.doc.image}/></label>
      <label>Upload JPG, PNG or PDF · 2 MB max<input type="file" accept="image/jpeg,image/png,application/pdf" disabled={busy}
        onChange={e=>{void upload(e.target.files?.[0]);e.target.value=''}}/></label>
      {edit.doc.asset&&<button type="button" disabled={busy} onClick={()=>setEdit({...edit,doc:{...edit.doc,asset:undefined,format:undefined}})}>Remove attachment</button>}
      <div className={styles.actions}><button disabled={busy}>Save draft</button>
        <button disabled={busy} type="button" onClick={()=>setEdit(undefined)}>Cancel</button></div>
    </form>:panel&&<>
      {!panel.total&&<p>No drafts yet.</p>}
      {panel.items.map(row=>{
        const doc=row.draft||row.live!
        return <section key={row.id} className={styles.row}>
          <strong>{labels[row.section]} · {row.draft?(row.live?'Revision pending':'Draft'):'Published'}</strong>
          <Publication doc={doc} preview/>
          {row.draft&&row.live&&<details><summary>Current public version</summary><Publication doc={row.live} preview/></details>}
          <div className={styles.actions}>
             {!places&&['country','region'].includes(row.section)?<a href="#/super-admin">Edit in Super Admin</a>:
              <button disabled={busy} onClick={()=>{setFind('');setEdit({section:row.section,id:row.id,version:row.version,doc})}}>Edit</button>}
            {publish&&row.draft&&<button disabled={busy} onClick={()=>decide(row,'publish')}>Approve &amp; publish</button>}
            {publish&&row.live&&<button disabled={busy} onClick={()=>decide(row,'withdraw')}>Withdraw</button>}
          </div>
          <details><summary>Recent activity</summary>{row.history.map(h=>
            <small key={h.version}>{h.actor==='owner'?'Super Admin':h.actor} · {h.event} · {new Date(h.at_time).toLocaleString()}</small>)}</details>
        </section>
      })}
      <div className={styles.actions}>
        {offset>0&&<button disabled={busy} onClick={()=>void refresh(offset-10)}>Previous</button>}
        {offset+10<panel.total&&<button disabled={busy} onClick={()=>void refresh(offset+10)}>Next</button>}
      </div>
    </>}
  </details>
}
