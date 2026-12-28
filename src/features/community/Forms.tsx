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
      if(route.service){
        await route.service.profile(profile)
        if(!form.isConnected||!form.closest('dialog[open]'))return
      }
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
    <small>{error?'Save incomplete. Check your connection, browser storage or changes in another session.':
      route.publicCommunity?'Your name, bio and interests will be public. Photos stay on this device.':route.service?'Members can see your name, bio and interests. Photos stay on this device.':'Preview only · Saved in this browser'}</small>
    <Button className="cmPrimary" type="submit" disabled={busy}>Save profile</Button>
  </form>
}

function Comments({id}:{id:string}) {
  const {data,save,route} = useCommunity()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const replies = data.comments[id] || []
  return <>
    <div className="cmReplies">{replies.length ? replies.map((text,i)=>
      <p key={i}><b>{route.service?.labels[id]?.[i]??'You'}</b><br /><Lines text={text} /></p>) : <p>No comments yet.</p>}</div>
    <form onSubmit={async e=>{
      e.preventDefault()
      const field = e.currentTarget.querySelector('textarea')!
      const text=field.value.trim()
      if(!text||busy)return
      setBusy(true)
      setError(false)
      try{
        if(route.service)await route.service.comment(id,text)
        if(save({comments:{...data.comments,[id]:[...replies,text]}}))field.value=''
        field.focus()
      }catch{setError(true)}
      finally{setBusy(false)}
    }}>
      <textarea aria-label="Comment" required readOnly={busy} maxLength={1600} placeholder="Write a comment" />
      {route.service&&<small>{route.publicCommunity?'Replies to public posts are public.':'Visible to signed-in members.'}</small>}
      {error&&<p role="alert">Could not confirm your comment. Your draft is still here.</p>}
      <Button className="cmPrimary" disabled={busy} type="submit">Comment</Button>
    </form>
  </>
}

function Compose({article,add}:{article:boolean,add(item:Post):void}) {
  const {route} = useCommunity()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  return <form onSubmit={async e=>{
    e.preventDefault()
    const form=e.currentTarget
    const fields = new FormData(form)
    const body = String(fields.get('body')).trim()
    const title = String(fields.get('title')||'').trim()
    if (busy || !body || (article && !title)) return
    const item={id:crypto.randomUUID(),body,title,author:3,topic:Number(fields.get('topic'))}
    if(!route.service)return add(item)
    setBusy(true)
    setError(false)
    try{
      const created=await route.service.post(item)
      if(form.isConnected&&form.closest('dialog[open]'))add(created)
    }catch{setError(true)}
    finally{setBusy(false)}
  }}>
    <select aria-label="Topic" name="topic" disabled={busy}>{route.cmTopics.map((label,i)=>
      <option key={i} value={i}>{label}</option>)}</select>
    {article && <input name="title" required readOnly={busy} maxLength={160} placeholder="Article title" aria-label="Title" />}
    <textarea name="body" required readOnly={busy} maxLength={route.service?12000:undefined} rows={6} placeholder="Share your thoughts…" aria-label="Content" />
    <small>{route.publicCommunity?'Anyone can read this post.':route.service?'Visible to signed-in members.':'Preview only · Saved in this browser'}</small>
    {error&&<p role="alert">Could not confirm publication. Your draft is still here.</p>}
    <Button className="cmPrimary" disabled={busy} type="submit">{route.service?'Publish':'Add to preview'}</Button>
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
