import {Admin,SuperAdmin,type Places} from '../editorial/Team'
import styles from './Account.module.css'
import {flushSync} from 'react-dom'
import {createRoot,type Root} from 'react-dom/client'
import type {ReactNode} from 'react'
import {Access,District,Profile,type AccessProps,type DistrictProps,type ProfileProps} from './Forms'

export function createAccount() {
  let root:Root | undefined
  function show(host:HTMLElement,view:ReactNode) {
    const page=root=createRoot(host)
    flushSync(()=>page.render(view))
  }
  return {
    staff(host:HTMLElement,places:Places,owner?:string){
      show(host,<main className="wrap">{owner?<SuperAdmin expected={owner} places={places}/>:<Admin places={places}/>}</main>)
    },
    invite(google:NonNullable<AccessProps['google']>){
      if(document.getElementById('joinMirror'))return
      const dialog=document.createElement('dialog')
      dialog.id='joinMirror'
      dialog.className=styles.invite
      dialog.setAttribute('aria-labelledby','joinHeading')
      document.body.append(dialog)
      const prompt=createRoot(dialog)
      const dismiss=()=>dialog.close()
      dialog.addEventListener('close',()=>{prompt.unmount();dialog.remove()},{once:true})
      dialog.addEventListener('click',event=>{if(event.target===dialog)dismiss()})
      flushSync(()=>prompt.render(<section>
        <h2 id="joinHeading">Join WorldMirror</h2>
        <p>Sign in to post, react, follow and save your progress.</p>
        <Access prompt google={google} signup={false} toggle={dismiss} notice="" authenticate={async()=>{}}/>
        <button className={styles.dismiss} type="button" onClick={dismiss}>Continue browsing</button>
      </section>))
      dialog.showModal()
    },
    clear(){root?.unmount();root=undefined},
    access(host:HTMLElement,props:AccessProps){show(host,<Access {...props}/>)},
    profile(host:HTMLElement,props:ProfileProps){show(host,<Profile {...props}/>)},
    district(host:HTMLElement,props:DistrictProps){show(host,<District {...props}/>)}
  }
}
