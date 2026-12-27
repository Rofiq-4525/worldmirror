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
    clear(){root?.unmount();root=undefined},
    access(host:HTMLElement,props:AccessProps){show(host,<Access {...props}/>)},
    profile(host:HTMLElement,props:ProfileProps){show(host,<Profile {...props}/>)},
    district(host:HTMLElement,props:DistrictProps){show(host,<District {...props}/>)}
  }
}
