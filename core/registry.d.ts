type Entry={id:string,legacy:number,sha256:string}
export const registry:{
  cmPeople:Entry[]
  cmTopics:Entry[]
  cmSeed:(Entry & {alias:string})[]
  wmBooks:(Entry & {edition:string})[]
  wmCourses:(Entry & {book:string|null,cover?:string,quiz:string,lessons:string[]})[]
  wmStories:Entry[]
}
