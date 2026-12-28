import {cookies} from 'next/headers'
import {z} from 'zod'
import {client,enabled,guestClient,headers,identity,pilot,site} from '../../../server/session'
const key='__Secure-worldmirror-staff'
const cookie={secure:true,httpOnly:true,sameSite:'strict' as const,path:'/api/team'}
const reply=(status:number,result:unknown={})=>Response.json(result,{status,headers})
const section=z.enum(['news','library','courses','community','country','region','home'])
const login=z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_.-]{2,39}$/)
const pass=z.string().min(14).refine(s=>s.trim().length>=14&&Buffer.byteLength(s)<=64)
const ident={login,revision:z.int().nonnegative()}
const change=z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('list')}),
  z.strictObject({action:z.literal('dismiss'),...ident}),
  z.strictObject({action:z.literal('save'),...ident,kind:z.enum(['agent','person']),sections:z.array(section).min(1).max(7),
    password:z.union([pass,z.literal('')]),name:z.string().trim().min(1).max(80),publish:z.boolean()})
])
const requestSchema=z.discriminatedUnion('op',[
  z.strictObject({op:z.literal('team'),expected:z.uuid(),command:change}),
  z.strictObject({op:z.literal('login'),login,password:pass}),
  z.strictObject({op:z.literal('staff'),login:login.optional(),command:z.union([
    z.strictObject({action:z.enum(['session','logout'])}),
    z.strictObject({action:z.literal('list'),offset:z.int().nonnegative()}),
    z.strictObject({action:z.enum(['withdraw','publish']),id:z.uuid(),version:z.int().positive()}),
    z.strictObject({action:z.literal('draft'),id:z.uuid().optional(),version:z.int().nonnegative(),section,
      doc:z.record(z.string(),z.string().max(20000))})
  ])})
])
const allowed=['image/jpeg','image/png','application/pdf']
async function read(request:Request,max:number){
  if(!request.body||Number(request.headers.get('content-length'))>max)return null
  const reader=request.body.getReader(),chunks:Uint8Array[]=[]
  let size=0
  try{
    while(true){
      const part=await reader.read()
      if(part.done)return Buffer.concat(chunks)
      size+=part.value.length
      if(size>max){await reader.cancel();return null}
      chunks.push(part.value)
    }
  }finally{reader.releaseLock()}
}
export async function POST(request:Request){
  if(!enabled||!pilot)return reply(404)
  const url=new URL(request.url)
  if(request.headers.get('origin')!==site||url.origin!==site)return reply(403)
  const mime=request.headers.get('content-type')?.split(';')[0]
  const jar=await cookies()
  const bearer=jar.get(key)?.value
  const anon=guestClient()
  try{
    if(mime&&allowed.includes(mime)){
      const scope=section.safeParse(url.searchParams.get('section'))
      if(!scope.success)return reply(400)
      const owner=url.searchParams.get('owner')
      const db=owner?await client():anon
      if(owner?(await identity(db))?.uid!==owner:!bearer)return reply(401)
      const bytes=await read(request,2097152)
      if(!bytes)return reply(413)
      const command={action:'upload',section:scope.data,mime,bytes:bytes.toString('base64')}
      const result=owner?await db.rpc('wm_editor_desk',{command}):await db.rpc('wm_staff_desk',{bearer,command})
      return result.error?reply(result.error.code==='42501'?403:400):reply(200,result.data)
    }
    if(mime!=='application/json')return reply(415)
    const buffer=await read(request,90000)
    if(!buffer)return reply(413)
    const input=requestSchema.safeParse(JSON.parse(buffer.toString()))
    if(!input.success)return reply(400)
    const data=input.data
    if(data.op==='team'){
      const db=await client()
      if((await identity(db))?.uid!==data.expected)return reply(403)
      const result=await db.rpc('wm_team',{command:data.command})
      return result.error?reply(result.error.code==='40001'?409:result.error.code==='42501'?403:400):reply(200,result.data)
    }
    if(data.op==='login'){
      const result=await anon.rpc('wm_staff_login',{login:data.login,secret:data.password})
      if(result.error||!result.data)return reply(401)
      jar.set(key,result.data,{...cookie,maxAge:28800})
      return reply(200)
    }
    if(data.command.action==='logout')jar.set(key,'',{...cookie,maxAge:0})
    if(!bearer)return reply(401)
    const result=await anon.rpc('wm_staff_desk',{bearer,command:{...data.command,actor:data.login}})
    if(result.error)return reply(result.error.code==='42501'?403:result.error.code==='40001'?409:400)
    return reply(200,result.data)
  }catch{return reply(400)}
}

export async function GET(request:Request){
  if(!enabled||!pilot)return reply(404)
  const id=z.uuid().safeParse(new URL(request.url).searchParams.get('file'))
  if(!id.success)return reply(404)
  const bearer=(await cookies()).get(key)?.value
  const load=async(db:ReturnType<typeof guestClient>,token?:string)=>db.rpc('wm_file',{file_id:id.data,bearer:token??null})
  try{
    let result=await load(guestClient(),bearer)
    if(!result.data)result=await load(await client())
    const file=result.data
    if(!file||!allowed.includes(file.mime))return reply(404)
    return new Response(new Uint8Array(Buffer.from(file.bytes,'base64')),{headers:{
      ...headers,'Content-Type':file.mime,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",
      'Cross-Origin-Resource-Policy':'same-origin','Content-Disposition':file.mime==='application/pdf'?'attachment; filename="worldmirror.pdf"':'inline'
    }})
  }catch{return reply(404)}
}
