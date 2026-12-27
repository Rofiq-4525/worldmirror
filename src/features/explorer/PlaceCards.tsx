import {useLayoutEffect, useRef} from 'react'
import {Button} from '../../components/Controls'

export type Place = {
  id: string
  name: string
  subtitle: string
  selected: boolean
  flag?: string
  count?: string
  compact?: boolean
  draw?(target: HTMLElement): void
}

function PlaceCard({place, choose}: {place: Place, choose(id: string): void}) {
  const ref = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (!place.draw || !ref.current) return
    // Preserve the original SVG and canvas without adding a wrapper to the card layout.
    const holder = document.createElement('div')
    place.draw(holder)
    const graphic = holder.firstElementChild
    if (!graphic) return
    ref.current.prepend(graphic)
    return () => graphic.remove()
  }, [place])
  return <Button ref={ref} className={place.flag && place.name.length > 13 ? 'placeCard longCountry' : 'placeCard'}
    data-place={place.id} aria-pressed={place.selected} onClick={() => choose(place.id)}>
    {place.flag && <div className="flagStamp">
      <img className="flagIcon" src={place.flag} alt="" />
      <div className="flagCount" aria-hidden="true" style={place.compact ? {fontSize:'15cqw'} : undefined}>{place.count}</div>
    </div>}
    <span><b>{place.name}</b>{place.subtitle && place.subtitle !== place.name && <small>{place.subtitle}</small>}</span>
  </Button>
}

export type Cards = {places: Place[], choose(id: string): void}
export function PlaceCards({places, choose}: Cards) {
  return <>{places.map(place => <PlaceCard key={place.id} place={place} choose={choose} />)}</>
}
