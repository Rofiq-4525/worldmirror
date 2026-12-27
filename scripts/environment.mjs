export function environment(env) {
  const stage = env.VERCEL_ENV ?? (env.WM_STAGE || 'development')
  if (!['development', 'preview', 'production'].includes(stage)) throw Error('Unknown WorldMirror stage')
  const forbidden = ['DATABASE_URL','POSTGRES_URL','SUPABASE_SERVICE_ROLE_KEY','NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_DATABASE_URL','NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY']
  if (forbidden.some(key=>env[key])) throw Error('Unsupported credential')
  const values=[env.WM_SITE_URL,env.WM_SUPABASE_URL,env.WM_SUPABASE_PUBLISHABLE_KEY]
  if(values.some(Boolean)){
    if(stage!=='preview' || env.VERCEL_GIT_COMMIT_REF!=='develop' || !values.every(Boolean) ||
      !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(values[1]) || !values[2].startsWith('sb_publishable_') ||
      values[0]!=='https://worldmirror-git-develop-mohammad-rofiq.vercel.app') throw Error('Invalid staging configuration')
    return {stage,storage:'supabase',remoteWrites:true}
  }
  return {stage,storage:'browser',remoteWrites:false}
}
