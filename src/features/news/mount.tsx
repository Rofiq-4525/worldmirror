import {flushSync} from 'react-dom'
import {createRoot, type Root} from 'react-dom/client'
import {WorldNews, type Session} from './WorldNews'
import type {Brief, NewsRoute} from './model'

function startSession(values: string[]): Session {
  return {filters:{tone:0,tab:0,country:'',topic:''}, following:new Set(values)}
}

export function createNews() {
  let root: Root | undefined
  let session = startSession([])
  const briefs = new Map<string,Brief>()
  return {
    clear() {
      root?.unmount()
      root = undefined
    },
    reset(values: string[]) {
      session = startSession(values)
      briefs.clear()
    },
    show(host: HTMLElement, route: NewsRoute) {
      const brief = briefs.get(route.entryKey) ?? {open:false,edition:0,period:0}
      if (route.index===undefined) {
        briefs.set(route.entryKey,brief)
        const first = briefs.keys().next()
        if (briefs.size>100 && !first.done) briefs.delete(first.value)
      }
      root = createRoot(host)
      flushSync(()=>root!.render(<WorldNews route={route} session={session} brief={brief} />))
    }
  }
}
