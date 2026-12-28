export async function team(payload:object,upload?:{file:File,section:string,owner?:string}){
  const query=new URLSearchParams()
  if(upload){
    query.set('section',upload.section)
    if(upload.owner)query.set('owner',upload.owner)
  }
  const response=await fetch('/api/team'+(upload?'?'+query:''),{method:'POST',cache:'no-store',
    credentials:'same-origin',headers:{'Content-Type':upload?.file.type||'application/json'},
    body:upload?.file??JSON.stringify(payload)})
  if(!response.ok)throw Object.assign(Error('Request failed'),{name:response.status===409?'Conflict':
    [401,403].includes(response.status)?'AccessDenied':'RequestError'})
  return response.json()
}
