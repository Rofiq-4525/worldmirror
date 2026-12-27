// Operate on reviewed offline files only. Never open a live database or overwrite input.
import {readFile,writeFile} from 'node:fs/promises'
import {catalog} from './catalog.mjs'
import {selectExport,transfer,undoTransfer} from '../core/transfer.js'
const [mode,file,owner,output]=process.argv.slice(2)
try{
  if(!['check','stage','undo'].includes(mode)||!file||!owner|| (mode!=='check'&&!output))throw Error()
  const input=JSON.parse(await readFile(file,'utf8'))
  if(input.owner!==owner||input.consent!==true)throw Error()
  let result
  if(mode==='undo'){
    result={snapshot:undoTransfer(input.snapshot,input.receipt,owner)}
  }else{
    const source=selectExport(input)
    result=transfer(source,{catalog:await catalog(),owner,consent:true,target:input.target,apply:mode==='stage'})
    console.log(result.report)
    if(result.report.invalid||result.report.conflicts)process.exitCode=1
  }
  if(mode!=='check'&&!process.exitCode){
    await writeFile(output,JSON.stringify({owner,consent:true,...result}),{flag:'wx',mode:0o600})
  }
}catch{
  console.error('Transfer stopped. Check arguments, owner, consent, input format and unused output path.')
  process.exitCode=1
}
