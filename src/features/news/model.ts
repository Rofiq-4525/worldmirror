import {tags, topics} from './catalog'

export type Story = [country: string, title: string, lead: string, body: string]
export type Country = {key: string, label: string, en: string, native: string, flag?: string}
export type NewsRoute = {
  stories: (Story | undefined)[]
  index?: number
  entryKey: string
  selected: string
  language: string
  groups: {name: string, countries: Country[]}[]
  normalize(text: string): string
  showDialog(dialog: HTMLDialogElement): void
  close(): void
  open(index: number): string
  back(fromFeed: boolean): void
  save(values: string[]): boolean
}
export type Filters = {tone: number, tab: number, country: string, topic: string}
export type Brief = {open: boolean, edition: number, period: number}
export type StoryItem = {index: number, story: Story}

export function feed(route: NewsRoute, filters: Filters, following: Set<string>) {
  const {tone, tab, country, topic} = filters
  const order = tab === 1 ? [3,1,0,2,8,6,4,7,5] : [0,2,1,3,5,8,4,7,6]
  const items = []
  for (const index of order) {
    const story = route.stories[index]
    if (!story || Number(index >= 4) !== tone) continue
    if (country && story[0] !== country) continue
    if (topic && !tags[index].includes(topics.indexOf(topic))) continue
    const followed = following.has(story[0]) || tags[index].some(tag => following.has(topics[tag]))
    if (tab === 4 && !followed) continue
    const score = Number(followed)*3 + Number(story[0] === route.selected)
    items.push({index, story, score})
  }
  return tab === 0 ? items.sort((a,b) => b.score-a.score) : items
}
