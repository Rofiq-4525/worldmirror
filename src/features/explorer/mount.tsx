import {flushSync} from 'react-dom'
import {createRoot, type Root} from 'react-dom/client'
import {Explorer, type View} from './Explorer'

// The hash router restores scroll and search immediately after rendering.
// Commit the page before it measures the canvas or inserts a new map grid.
export function createExplorer() {
  let page: Root | undefined
  function clear() {
    page?.unmount()
    page = undefined
  }
  return {
    clear,
    show(host: HTMLElement, view: View) {
      page ??= createRoot(host)
      flushSync(() => page!.render(<Explorer view={view} />))
    },
  }
}
