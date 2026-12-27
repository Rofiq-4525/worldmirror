import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {environment} from '../scripts/environment.mjs'

test('all three stages retain local demo storage',()=>{
  for(const stage of ['development','preview','production']){
    assert.deepEqual(environment({VERCEL_ENV:stage}), {stage,storage:'browser',remoteWrites:false})
  }
  assert.throws(()=>environment({WM_STAGE:'unknown'}))
  assert.throws(()=>environment({VERCEL_ENV:'preview',WM_STAGE:'production',DATABASE_URL:'dummy'}))
  assert.throws(()=>environment({NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY:'dummy'}))
})

test('static export contains the Next shell and unchanged assets only',()=>{
  const html=readFileSync('out/index.html','utf8')
  assert.match(html, /_next\/static/)
  assert.match(html, /id="loading"/)
  for(const name of ['engine','explorer/globe','identity','validation','registry','storage']){
    const file='core/'+name+'.js'
    assert.deepEqual(readFileSync('out/'+file),readFileSync(file))
  }
  for(const file of ['core/base.css','core/tokens.css'])assert.deepEqual(readFileSync('out/'+file),readFileSync(file))
  for(const name of ['countries','regions','news','community','library','courses','maps','media']){
    const file='data/'+name+'.json'
    assert.deepEqual(readFileSync('out/'+file),readFileSync(file))
  }
  for(const file of ['.env','AGENTS.md','tests','docs','core/migration.js','core/transfer.js','scripts/transfer.mjs'])assert.equal(existsSync('out/'+file),false)
})
