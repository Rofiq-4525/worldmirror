// Phase 2 is a read-only catalogue with local demo storage in every environment.
export function environment(env) {
  const stage = env.VERCEL_ENV ?? (env.WM_STAGE || 'development')
  if (!['development', 'preview', 'production'].includes(stage)) throw Error('Unknown WorldMirror stage')
  const forbidden = ['DATABASE_URL','POSTGRES_URL','SUPABASE_SERVICE_ROLE_KEY','NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_DATABASE_URL','NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY']
  if (forbidden.some(key=>env[key])) throw Error('Database configuration is not supported by the Phase 2 static build')
  return {stage,storage:'browser',remoteWrites:false}
}
