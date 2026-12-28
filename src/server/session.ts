import {cookies} from 'next/headers'
import {createServerClient} from '@supabase/ssr'
import type {Profile} from './schema'

export const site=process.env.WM_SITE_URL
export const enabled=process.env.NEXT_PUBLIC_WM_REMOTE==='true' &&
  process.env.VERCEL_ENV==='preview' && process.env.VERCEL_GIT_COMMIT_REF==='develop'
export const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}
export const authOrigin=process.env.WM_SUPABASE_URL

// Supabase owns the OAuth credentials. Check only its public provider flag.
export async function googleEnabled(){
  if(!enabled || !authOrigin || !process.env.WM_SUPABASE_PUBLISHABLE_KEY)return false
  const response=await fetch(authOrigin+'/auth/v1/settings',{
    headers:{apikey:process.env.WM_SUPABASE_PUBLISHABLE_KEY},
    cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4500)
  })
  return response.ok && (await response.json()).external?.google===true
}
export async function client(){
  if(!enabled || !site)throw Error('Staging unavailable')
  const jar=await cookies()
  return createServerClient(process.env.WM_SUPABASE_URL!,process.env.WM_SUPABASE_PUBLISHABLE_KEY!,{
    cookies:{
      getAll:()=>jar.getAll(),
      setAll:values=>values.forEach(({name,value,options})=>{
        jar.set(name,value,{...options,httpOnly:true,secure:true,sameSite:'lax',path:'/'})
      })
    }
  })
}
export type Client=Awaited<ReturnType<typeof client>>
export async function identity(db:Client){
  const {data:{user},error}=await db.auth.getUser()
  if(error && error.name!=='AuthSessionMissingError' && error.status!==401 && error.status!==403)throw error
  if(!user?.email_confirmed_at)return null
  const result=await db.from('wm_profiles').select('id,display_name').maybeSingle<Profile>()
  if(result.error)throw result.error
  if(!result.data)return null
  const name=user.app_metadata?.provider==='google' && user.user_metadata?.full_name
  const displayName=result.data.display_name==='Member' && typeof name==='string' && name.trim()
    ?name.trim().slice(0,60):result.data.display_name
  return {uid:result.data.id,displayName,email:user.email}
}
