import {environment} from './scripts/environment.mjs'
export default {
  agentRules: false,
  experimental: { agentUpgrade: false },
  env: {NEXT_PUBLIC_WM_REMOTE: String(environment(process.env).remoteWrites)},
  devIndicators: false,
  reactStrictMode: true
}
