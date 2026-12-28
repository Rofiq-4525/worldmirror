'use client'
import {useCallback, useEffect, useState} from 'react'
import {prepareWorldMirror, type PreparedApp} from '../bridge/bootstrap'
import {LoadStatus} from '../components/Controls'
import {Shell} from '../components/Shell'
import styles from './page.module.css'

export default function Home() {
  const [app, setApp] = useState<PreparedApp>()
  const [failed, setFailed] = useState(false)
  const fail = useCallback((error: unknown) => {
    console.error(error)
    setFailed(true)
  }, [])
  useEffect(() => {
    if(process.env.NODE_ENV==="production" && "serviceWorker" in navigator){
      void navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"}).catch(()=>{})
    }
    const controller = new AbortController()
    const timer = setTimeout(() => {
      prepareWorldMirror(controller.signal).then(result => {
        if (!controller.signal.aborted) setApp(result)
      }).catch(error => { if (!controller.signal.aborted) fail(error) })
    }, 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [fail])
  if (failed || !app) return <LoadStatus failed={failed} />
  return <div className={styles.mount}><Shell app={app} fail={fail} /></div>
}
