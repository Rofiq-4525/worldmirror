import {environment} from './scripts/environment.mjs'
const target=environment(process.env)
export default {
  agentRules: false,
  experimental: { agentUpgrade: false },
  env: {NEXT_PUBLIC_WM_REMOTE:String(target.remoteWrites),NEXT_PUBLIC_WM_PILOT:String(target.stage==='production')},
  devIndicators: false,
  reactStrictMode: true
}
