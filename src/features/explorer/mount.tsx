import {flushSync} from 'react-dom'
import {createRoot, type Root} from 'react-dom/client'
import {Explorer, type View} from './Explorer'
import {PlaceCards, type Cards} from './PlaceCards'

// The hash router restores scroll and search immediately after rendering.
// Commit the page before it measures the canvas or inserts a new map grid.
export function createExplorer() {
  let page: Root | undefined
  let cards: Root | undefined
  function clearCards() {
    cards?.unmount()
    cards = undefined
  }
  function clear() {
    clearCards()
    page?.unmount()
    page = undefined
  }
  return {
    clear,
    show(host: HTMLElement, view: View) {
      clearCards()
      page ??= createRoot(host)
      flushSync(() => page!.render(<Explorer view={view} />))
    },
    cards(host: HTMLElement, props: Cards) {
      clearCards()
      cards = createRoot(host)
      flushSync(() => cards!.render(<PlaceCards {...props} />))
    },
    clearCards
  }
}
