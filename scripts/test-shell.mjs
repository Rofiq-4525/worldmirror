// Local browser regression fixture only. Next serves the actual application.
import {cp, mkdir, rm} from 'node:fs/promises'
await rm('out',{recursive:true,force:true})
await mkdir('out/_next',{recursive:true})
await cp('.next/server/app/index.html','out/index.html')
await cp('.next/static','out/_next/static',{recursive:true})
for (const path of ['core','data','library','courses','sw.js','manifest.webmanifest','offline.html','pwa','.well-known']) await cp('public/'+path,'out/'+path,{recursive:true})
