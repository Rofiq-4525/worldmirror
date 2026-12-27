import {Fragment,useState,type ReactNode} from 'react'
import {flushSync} from 'react-dom'
import {createRoot,type Root} from 'react-dom/client'
import {Editor,type EditorProps,type Note} from './Editor'
import styles from './Notebook.module.css'

type Remove=(note:Note,remove:true)=>Promise<void>
function Diary({notes,remove}:{notes:Note[],remove:Remove}) {
  const [entries,setEntries]=useState(()=>[...notes].sort((a,b)=>b.date.localeCompare(a.date)))
  const [pending,setPending]=useState(false)
  const [error,setError]=useState('')
  async function discard(note:Note) {
    if (pending || !confirm('Delete this note?')) return
    setPending(true)
    setError('')
    try {
      await remove(note,true)
      setEntries(items=>items.filter(item=>item.id!==note.id))
    } catch (reason) {
      setError(reason instanceof Error && reason.name==='NoteConflict'
        ? 'This note changed in another tab. Reopen the diary before deleting it.'
        : 'Could not delete. Check storage or connection.')
    } finally {
      setPending(false)
    }
  }
  return <>
    <button className="solid" data-nav="write">＋ New note</button>
    {error && <p className="warn" role="alert">{error}</p>}
    {entries.length ? entries.map(note=><article key={note.id} className="panel">
      <div className="line"><h3>{note.place}</h3><small>{new Date(note.date+'T00:00').toLocaleDateString('en-US',{dateStyle:'long'})}</small></div>
      {note.photo && <img className={'photo '+styles.photo} alt="Travel photo" src={note.photo}/>}
      <p>{note.body.split('\n').map((line,i)=><Fragment key={i}>{i>0 && <br/>}{line}</Fragment>)}</p>
      <div className="line">
        <button className="light" data-nav={'write/'+note.id}>Edit</button>
        <button className="warn" data-del={note.id} disabled={pending} onClick={()=>discard(note)}>Delete</button>
      </div>
    </article>) : <div className="panel">Write your first travel story.{process.env.NEXT_PUBLIC_WM_REMOTE!=='true'&&' You can also add a photo of your area.'}</div>}
  </>
}

export function createNotebook() {
  let root:Root | undefined
  function show(host:HTMLElement,view:ReactNode) {
    const page=root=createRoot(host)
    flushSync(()=>page.render(view))
  }
  return {
    clear(){root?.unmount();root=undefined},
    list(host:HTMLElement,notes:Note[],remove:Remove){show(host,<Diary notes={notes} remove={remove}/>)},
    edit(host:HTMLElement,props:EditorProps){show(host,<Editor {...props}/>)}
  }
}
