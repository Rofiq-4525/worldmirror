import {useLayoutEffect,useRef,useState} from 'react'
import {Button} from '../../components/Controls'
import {Lines,useCommunity} from './shared'
import type {Panel,PersonalProfile,Post} from './model'

async function resize(file: File, limit:number) {
  const image = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1,limit/Math.max(image.width,image.height))
    canvas.width = Math.max(1,Math.round(image.width*scale))
    canvas.height = Math.max(1,Math.round(image.height*scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error('Canvas unavailable')
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    return canvas.toDataURL('image/jpeg',.85)
  } finally { image.close() }
}

function EditProfile() {
  const {route,data,save} = useCommunity()
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState(false)
  const old = data.profile
  async function submit(form:HTMLFormElement) {
    if (busy) return
    const fields = new FormData(form)
    const profile:PersonalProfile = {...old,name:String(fields.get('name')).trim(),
      bio:String(fields.get('bio')).trim(),interests:fields.getAll('interests').map(Number)}
    setBusy(true)
    setError(false)
    try {
      for (const key of ['photo','cover'] as const) {
        const file = fields.get(key)
        if (file instanceof File && file.size) profile[key] = await resize(file,key==='photo'?512:1280)
      }
      if (!form.isConnected || !form.closest('dialog[open]')) return
      if (save({profile},true)) route.close()
      else setError(true)
    } catch { setError(true) }
    finally { setBusy(false) }
  }
  return <form onSubmit={e=>{e.preventDefault();void submit(e.currentTarget)}}>
    <label>Name<input name="name" maxLength={50} defaultValue={old?.name} placeholder="Your name" /></label>
    <label>Profile photo<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" /></label>
    <label>Cover photo<input type="file" name="cover" accept="image/jpeg,image/png,image/webp" /></label>
    <label>Bio<textarea name="bio" rows={2} maxLength={240} defaultValue={old?.bio} /></label>
    <strong>Interests</strong>
    <div className="cmChecks">{route.cmTopics.map((topic,i)=>
      <label key={i}><input type="checkbox" name="interests" value={i}
        defaultChecked={old?.interests.includes(i)} />{topic}</label>)}</div>
    <small>{error?'Could not save. Try a smaller photo or check browser storage.':'Preview only · Saved in this browser'}</small>
    <Button className="cmPrimary" type="submit" disabled={busy}>Save profile</Button>
  </form>
}

function Comments({id}:{id:string}) {
  const {data,save} = useCommunity()
  const replies = data.comments[id] || []
  return <>
    <div className="cmReplies">{replies.length ? replies.map((text,i)=>
      <p key={i}><b>You</b><br /><Lines text={text} /></p>) : <p>No comments yet.</p>}</div>
    <form onSubmit={e=>{
      e.preventDefault()
      const field = e.currentTarget.querySelector('textarea')!
      if (!field.value.trim()) return
      save({comments:{...data.comments,[id]:[...replies,field.value.trim()]}})
      field.value=''
      field.focus()
    }}>
      <textarea aria-label="Comment" required maxLength={1600} placeholder="Write a comment" />
      <Button className="cmPrimary" type="submit">Comment</Button>
    </form>
  </>
}

function Compose({article,add}:{article:boolean,add(item:Post):void}) {
  const {route} = useCommunity()
  return <form onSubmit={e=>{
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    const body = String(fields.get('body')).trim()
    const title = String(fields.get('title')||'').trim()
    if (!body || (article && !title)) return
    add({id:crypto.randomUUID(),body,title,author:3,topic:Number(fields.get('topic'))})
  }}>
    <select aria-label="Topic" name="topic">{route.cmTopics.map((label,i)=>
      <option key={i} value={i}>{label}</option>)}</select>
    {article && <input name="title" required maxLength={160} placeholder="Article title" aria-label="Title" />}
    <textarea name="body" required rows={6} placeholder="Share your thoughts…" aria-label="Content" />
    <small>Preview only · Saved in this browser</small>
    <Button className="cmPrimary" type="submit">Add to preview</Button>
  </form>
}

export function Forms({panel,dismiss,add}:{panel:Panel,dismiss():void,add(item:Post):void}) {
  const {route} = useCommunity()
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const dialog = ref.current!
    if (!dialog.open) route.showDialog(dialog)
    if (panel.kind==='share') dialog.querySelector('textarea')?.select()
  },[panel,route])
  const heading = panel.kind==='write' ? (panel.article?'Write an article':'Write a post') :
    {edit:'Edit profile',comments:'Comments',share:'Share'}[panel.kind]
  return <dialog className="wnSheet cmSheet" ref={ref} aria-labelledby="cmHeading"
    onClose={dismiss} onClick={e=>{if(e.target===e.currentTarget) route.close()}}>
    <div className="wnInner">
      <header><h2 id="cmHeading">{heading}</h2>
        <Button className="wnClose" aria-label="Close" onClick={route.close}>×</Button>
      </header>
      <div className="cmPanel">
        {panel.kind==='edit' && <EditProfile />}
        {panel.kind==='write' && <Compose article={panel.article} add={add} />}
        {panel.kind==='comments' && <Comments id={panel.id} />}
        {panel.kind==='share' && <textarea rows={6} readOnly aria-label="Text to copy" value={panel.text} />}
      </div>
    </div>
  </dialog>
}
