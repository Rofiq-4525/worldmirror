export function environment(env:NodeJS.ProcessEnv):{
  stage:'development'|'preview'|'production'
  storage:'browser'|'supabase'
  remoteWrites:boolean
}
