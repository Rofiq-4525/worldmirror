import {useRef,useState,type FormEvent} from 'react'
import {preparePhoto} from './photo'
import styles from './Notebook.module.css'

export type Note={id:string,place:string,date:string,body:string,photo:string}
export type EditorProps={
  textOnly?:boolean
  note?:Note
  place:string
  requiresUpload:()=>boolean
  save:(note:Note)=>Promise<void>
  done:()=>void
}
function today() {
  const date=new Date()
  date.setMinutes(date.getMinutes()-date.getTimezoneOffset())
  return date.toISOString().slice(0,10)
}

export function Editor({textOnly,note,place,requiresUpload,save,done}:EditorProps) {
  const [photo,setPhoto]=useState(note?.photo || '')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const file=useRef<HTMLInputElement>(null)
  const version=useRef(0)
  async function select(image?:File) {
    const request=++version.current
    setError('')
    if (!image) {
      if (file.current) file.current.value=''
      setPhoto('')
      setBusy(false)
      return
    }
    setBusy(true)
    try {
      const result=await preparePhoto(image)
      if (request===version.current) setPhoto(result)
    } catch {
      if (request===version.current) setError('Choose a smaller image.')
    } finally {
      if (request===version.current) setBusy(false)
    }
  }
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (requiresUpload() && photo.startsWith('data:')) {
      setError('Photo upload is unavailable. Remove the photo to save without it.')
      return
    }
    const form=event.currentTarget
    const fields=new FormData(form)
    setBusy(true)
    try {
      await save({id:note?.id || crypto.randomUUID(),place:String(fields.get('place')),
        date:String(fields.get('date')),body:String(fields.get('body')),photo})
      if (form.isConnected) done()
    } catch (reason) {
      setError(reason instanceof Error && reason.name==='NoteConflict'
        ? 'This note changed in another tab. Copy your draft before reopening the latest note.'
        : 'Could not save. Check storage or connection.')
      setBusy(false)
    }
  }
  return <form className="panel" onSubmit={submit}>
    <label>Place or area<input id="place" name="place" required maxLength={150} defaultValue={note?.place || place}/></label>
    <label>Date<input type="date" id="date" name="date" required defaultValue={note?.date || today()}/></label>
    <label>Experience<textarea id="body" name="body" rows={5} maxLength={12000} required defaultValue={note?.body || ''}/></label>
    {textOnly?<p>Only text notes sync in this preview.</p>:<label>Add photo<input id="file" type="file" accept="image/*" ref={file} onChange={e=>{
      const image=e.target.files?.[0]
      if (image) void select(image)
    }}/></label>}
    <img className={'photo '+styles.photo} id="preview" alt="" src={photo || undefined}/>
    <button type="button" id="clear" hidden={!photo} onClick={()=>select()}>Remove photo</button>
    <p id="error" className="warn" role="alert">{error}</p>
    <div className="line"><button id="save" className="solid" disabled={busy}>Save</button><button type="button" data-nav="book">Cancel</button></div>
  </form>
}
