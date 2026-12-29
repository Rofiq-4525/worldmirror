import "./pwa.mjs"
import {catalog} from './catalog.mjs'
import {environment} from "./environment.mjs"

import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
const target=environment(process.env)
console.log("WorldMirror build",target)
await catalog()
// Keep the original dataset for exports. The globe needs polygons only when unfolded.
const {shapes,...atlas}=JSON.parse(await readFile('data/countries.json','utf8'))
await mkdir('public/data',{recursive:true})
await writeFile('public/data/atlas.json',JSON.stringify(atlas))
await writeFile('public/data/shapes.json',JSON.stringify({shapes}))
for (const dir of ['core','data']) {
  const dest = 'public/' + dir
  await mkdir(dest, {recursive:true})
  const files = dir === 'core'
    ? ['engine.js','explorer','identity.js','validation.js','storage.js','registry.js','base.css','tokens.css','fonts','LICENSES.txt']
    : ['countries','regions','news','community','library','courses','maps','media'].map(n=>n+'.json')
  for (const file of files) {
    const live=dir==='data'&&target.stage==='production'
    if(live&&file==='community.json'){
      const {cmTopics,cmPeople}=JSON.parse(await readFile('data/community.json','utf8'))
      const people=cmPeople.map((row,i)=>[i===3?'You':'Member','','','',row.at(-1)])
      await writeFile(dest+'/'+file,JSON.stringify({cmTopics,cmPeople:people,cmSeed:[]}))
      continue
    }
    const source=live&&['news.json','library.json','courses.json'].includes(file)?'data/live':dir
    await cp(source+'/'+file,dest+'/'+file,{recursive:true})
  }
}
