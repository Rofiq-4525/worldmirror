// Generate a deterministic staging seed from the reviewed, versioned sample files only.
import {readFile} from 'node:fs/promises'
import {registry} from '../core/registry.js'
import {bindCatalog} from '../core/identity.js'
import {pathToFileURL} from 'node:url'

export async function rows(){
  const entries=[]
  for(const name of ['community','library','courses']){
    const data=JSON.parse(await readFile(new URL('../data/'+name+'.json',import.meta.url),'utf8'))
    await bindCatalog(structuredClone(data))
    for(const [kind,items] of Object.entries(data)){
      const definitions=registry[kind]
      if(!definitions || items.length!==definitions.length)throw Error('Incomplete '+kind)
      for(const content of items){
        const id=Array.isArray(content)?content.at(-1).id:content.permanentId??content.id
        const def=definitions.find(row=>row.id===id)
        if(!def)throw Error('Unregistered item')
        entries.push({id,kind,slot:def.legacy,content})
      }
    }
  }
  return entries
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const json=JSON.stringify(await rows())
  if(json.includes('$wmseed$'))throw Error('Invalid delimiter in seed')
  console.log(`insert into public.wm_catalog(id,kind,slot,content)
select id,kind,slot,content from jsonb_to_recordset($wmseed$${json}$wmseed$::jsonb)
as t(id text,kind text,slot integer,content jsonb)
on conflict (id) do nothing;`)
}
