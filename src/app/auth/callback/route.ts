import {client,enabled,headers,identity,pilot,site} from '../../../server/session'

export async function GET(request:Request){
  if(!enabled || !site)return new Response(null,{status:404,headers})
  const url=new URL(request.url)
  const code=url.searchParams.get('code')
  let route=pilot?'account':'expired'
  try{
    if(url.origin===site && url.searchParams.get('error')==='access_denied'){
      route='account'
    }else if(code && url.origin===site && !url.searchParams.has('error')){
      const db=await client()
      const {error}=await db.auth.exchangeCodeForSession(code)
      if(!error && pilot){
        if(!await identity(db))await db.auth.signOut({scope:'local'})
      }else if(!error)route=url.searchParams.get('flow')==='reset'?'reset':'account'
    }
  }catch{ /* Never log callback parameters. */ }
  return new Response(null,{status:303,headers:{...headers,Location:site+'/#/'+route}})
}
