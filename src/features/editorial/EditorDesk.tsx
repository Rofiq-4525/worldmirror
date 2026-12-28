import {useState,type FormEvent} from 'react'
import {remote} from '../../bridge/remote'
import {topics} from '../news/catalog'
import {labels,Publication,type Content,type Section} from './Publication'
import styles from './Editor.module.css'

type Item={id:string,version:number,section:Section,draft:Content|null,live:Content|null,
  history:{actor:string,event:string,at_time:string,version:number}[]}
type Panel={editor:string,items:Item[],total:number}
type Edit={section:Section,id?:string,version:number,doc:Partial<Content>}
export function EditorDesk({expected}:{expected:string}){
  const [panel,setPanel]=useState<Panel>()
  const [edit,setEdit]=useState<Edit>()
  const [offset,setOffset]=useState(0)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  async function refresh(start=0,command?:object){
    if(busy)return
    setBusy(true)
    setMessage('')
    const call=(command:object)=>remote('editor',{expected,command})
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
      setMessage(error instanceof Error&&error.name==='NoteConflict'?'This revision changed. Reload before continuing.':
        'Check the fields or reload to verify the current status.')
    }finally{setBusy(false)}
  }
  function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(!edit)return
    const doc=Object.fromEntries(new FormData(event.currentTarget))
    void refresh(0,{...edit,action:'draft',doc})
  }
  function decide(row:Item,action:'publish'|'withdraw'){
    const content=action==='publish'?row.draft:row.live
    const verb=action==='publish'?'Publish publicly':'Withdraw from public view'
    if(content&&window.confirm(verb+' — '+content.title+'?'))
      void refresh(0,{action,id:row.id,version:row.version})
  }
  return <details className={styles.desk} onToggle={e=>{if(e.currentTarget.open&&!panel&&!busy)void refresh()}}>
    <summary>Content editor · Azim Ahmed</summary>
    <small>AI editor · All four sections · Owner approval required</small>
    <p role="status">{message}</p>
    {!edit&&<div className={styles.actions}>
      <button type="button" disabled={busy} onClick={()=>setEdit({section:'news',version:0,doc:{}})}>New draft</button>
      <button type="button" disabled={busy} onClick={()=>void refresh(offset)}>Reload</button>
    </div>}
    {edit?<form onSubmit={save}>
      <label>Section<select value={edit.section} disabled={!!edit.id} onChange={e=>setEdit({...edit,section:e.target.value as Section})}>
        {Object.entries(labels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <label>Title<input name="title" defaultValue={edit.doc.title} maxLength={180} required/></label>
      <label>Author or publisher<input name="byline" defaultValue={edit.doc.byline} maxLength={100}/></label>
      {edit.section==='news'?<>
        <label>Country code<input name="country" defaultValue={edit.doc.country||'BD'} pattern="[A-Z]{2}" required/></label>
        <label>News type<select name="tone" defaultValue={edit.doc.tone}><option>Positive</option><option>Negative</option></select></label>
        <label>Topic<select name="topic" defaultValue={edit.doc.topic}>{topics.map(t=><option key={t}>{t}</option>)}</select></label>
      </>:<label>Category<input name="topic" maxLength={80} defaultValue={edit.doc.topic}/></label>}
      <label>Content<textarea name="body" dir="auto" maxLength={20000} required defaultValue={edit.doc.body}/></label>
      <label>{edit.section==='news'?'Source URL':'Resource URL'}<input type="url" name="link" pattern="https://.+" required={edit.section==='news'} defaultValue={edit.doc.link}/></label>
      <label>Cloudinary image URL<input type="url" name="image" defaultValue={edit.doc.image}/></label>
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
            <button disabled={busy} onClick={()=>setEdit({section:row.section,id:row.id,version:row.version,doc})}>Edit</button>
            {row.draft&&<button disabled={busy} onClick={()=>decide(row,'publish')}>Approve &amp; publish</button>}
            {row.live&&<button disabled={busy} onClick={()=>decide(row,'withdraw')}>Withdraw</button>}
          </div>
          <details><summary>Recent activity</summary>{row.history.map(h=>
            <small key={h.version}>{h.actor==='owner'?'Owner':panel.editor} · {h.event} · {new Date(h.at_time).toLocaleString()}</small>)}</details>
        </section>
      })}
      <div className={styles.actions}>
        {offset>0&&<button disabled={busy} onClick={()=>void refresh(offset-10)}>Previous</button>}
        {offset+10<panel.total&&<button disabled={busy} onClick={()=>void refresh(offset+10)}>Next</button>}
      </div>
    </>}
  </details>
}
