import {Button} from '../../components/Controls'
import {editions, morning, evening, quotes} from './catalog'
import type {Brief, StoryItem} from './model'
import styles from './QuickUpdates.module.css'

const css = (name: string) => name+' '+styles[name]

function Rates() {
  return <div className={css('wmMarket')}>
    <div className={css('wmRates')}>
      {quotes.map(([name,unit,price,delta]) => <div key={name}>
        <strong>{name}</strong><small>{unit}</small><b>{price}</b>
        <em className={css(delta.startsWith('+') ? 'gain' : 'loss')}>{delta}</em>
      </div>)}
    </div>
    <p>Sample prices · Not live</p>
  </div>
}

type Props = {
  items: StoryItem[]
  state: Brief
  update(change: Partial<Brief>): void
  read(index: number): void
}

export function QuickUpdates({items, state, update, read}: Props) {
  const {edition, period} = state
  return <details className={css('wmQuick')} open={state.open}
    onToggle={event => update({open:event.currentTarget.open})}>
    <summary>Quick Updates</summary>
    <div className="wmQuickBody">
      <div className={css('wmEditions')}>
        {editions.map((title,i) => <Button key={title} data-edition={i}
          aria-pressed={edition===i} onClick={()=>update({edition:i})}>{title}</Button>)}
      </div>
      {edition === 0 ? <Rates /> : <>
        {edition === 1 && <div className={css('wmPeriod')} role="group" aria-label="Daily Brief edition">
          {['Morning Brief','Evening Brief'].map((title,i) => <Button key={title}
            data-period={i} aria-pressed={period===i} onClick={()=>update({period:i})}>{title}</Button>)}
        </div>}
        <div className={css('wmLines')} lang="bn" aria-live="polite">
          {items.length ? items.slice(0,edition===2 ? 5 : 3).map(({index,story}) =>
            <Button key={index} data-story={index} className={css('wmBriefLine')}
              onClick={()=>{update({open:true});read(index)}}>
              {edition===2 ? story[1] : (period ? evening : morning)[index]}
            </Button>) : <p>এই নির্বাচনে কোনো নমুনা সংবাদ নেই।</p>}
        </div>
      </>}
    </div>
  </details>
}
