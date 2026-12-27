export async function remote(op?:string,fields:Record<string,unknown>={}){
  const response=await fetch('/api/wm',{
    method:op?'POST':'GET',cache:'no-store',credentials:'same-origin',
    headers:{'Content-Type':'application/json'},
    body:op?JSON.stringify({...fields,op}):undefined
  })
  if(response.status===409)throw Object.assign(Error('Conflict'),{name:'NoteConflict'})
  if(response.status===401 && op!=='login'){
    document.documentElement.style.visibility='hidden'
    location.reload()
    throw Error('Session changed')
  }
  if(!response.ok)throw 'Check your account details and connection, then try again.'
  return response.json()
}
