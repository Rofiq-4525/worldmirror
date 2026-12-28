import "./pwa.mjs"
import {catalog} from './catalog.mjs'
import {environment} from "./environment.mjs"

import { cp, mkdir } from 'node:fs/promises'
console.log("WorldMirror build",environment(process.env))
await catalog()
for (const dir of ['core','data']) {
  const dest = 'public/' + dir
  await mkdir(dest, {recursive:true})
  const files = dir === 'core'
    ? ['engine.js','explorer','identity.js','validation.js','storage.js','registry.js','base.css','tokens.css','fonts','LICENSES.txt']
    : ['countries','regions','news','community','library','courses','maps','media'].map(n=>n+'.json')
  for (const file of files) await cp(dir+'/'+file,dest+'/'+file,{recursive:true})
}
