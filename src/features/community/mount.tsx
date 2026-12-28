import {flushSync} from 'react-dom'
import {createRoot, type Root} from 'react-dom/client'
import {Community} from './Community'
import type {Data, Route, Session} from './model'

export function createCommunity() {
  let root: Root | undefined
  let session: Session
  function clear() {
    root?.unmount()
    root = undefined
  }
  return {
    clear,
    reset(data:Data,explore=false) {
      clear()
      session = {data,filters:{type:0,tab:explore?1:0,topic:-1},groups:new Map(),origins:new Map()}
    },
    show(host:HTMLElement, route:Route) {
      const {id} = route
      const profile = id && /^profile-\d+$/.test(id) ? Number(id.slice(8)) : null
      if(profile!==null&&!route.cmPeople[profile])return false
      if (id!==undefined && profile===null &&
        ![...session.data.own,...route.cmSeed].some(post=>post.id===id)) return false
      const active = session
      const origin = active.origins.get(route.entryKey)
      const page = root = createRoot(host)
      flushSync(()=>page.render(<Community route={route} session={active} profile={profile}
        origin={origin} current={()=>session===active && page===root} />))
      return true
    }
  }
}
