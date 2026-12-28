const targets={
  preview:{branch:'develop',site:'https://worldmirror-git-develop-mohammad-rofiq.vercel.app',db:'https://mxxraefumvdmgndcpgra.supabase.co'},
  production:{branch:'main',site:'https://worldmirror-gold.vercel.app',db:'https://gaqhrzbngxuurcrdngam.supabase.co'}
}

export function environment(env) {
  const stage = env.VERCEL_ENV ?? (env.WM_STAGE || 'development')
  if (!['development', 'preview', 'production'].includes(stage)) throw Error('Unknown WorldMirror stage')
  const forbidden = ['DATABASE_URL','POSTGRES_URL','SUPABASE_SERVICE_ROLE_KEY','NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_DATABASE_URL','NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY']
  if (forbidden.some(key=>env[key])) throw Error('Unsupported credential')
  const values=[env.WM_SITE_URL,env.WM_SUPABASE_URL,env.WM_SUPABASE_PUBLISHABLE_KEY]
  if(stage==='production'||values.some(Boolean)){
    const target=targets[stage]
    if(!target || env.VERCEL_ENV!==stage || env.VERCEL_GIT_COMMIT_REF!==target.branch ||
      values[0]!==target.site || values[1]!==target.db || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(values[2]??''))
      throw Error('Invalid WorldMirror deployment configuration')
    return {stage,storage:'supabase',remoteWrites:true}
  }
  return {stage,storage:'browser',remoteWrites:false}
}
