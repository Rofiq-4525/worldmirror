import {client,enabled,headers,site} from '../../../server/session'

export async function GET(request:Request){
  if(!enabled || !site)return new Response(null,{status:404,headers})
  const url=new URL(request.url)
  const code=url.searchParams.get('code')
  let route='expired'
  try{
    if(url.origin===site && url.searchParams.get('error')==='access_denied'){
      route='account'
    }else if(code && url.origin===site && !url.searchParams.has('error')){
      const {error}=await (await client()).auth.exchangeCodeForSession(code)
      if(!error)route=url.searchParams.get('flow')==='reset'?'reset':'account'
    }
  }catch{ /* Never log callback parameters. */ }
  return new Response(null,{status:303,headers:{...headers,Location:site+'/#/'+route}})
}
