'use client'
import {useEffect,useRef,useState} from 'react'
import {mountWorldMirror} from '../bridge/bootstrap'
import styles from './page.module.css'

export default function Home() {
  const host = useRef<HTMLDivElement>(null)
  const [status,setStatus] = useState<'loading'|'ready'|'failed'>('loading')
  useEffect(() => {
    const root = host.current!
    const controller = new AbortController()
    // The engine owns only the empty host's descendants. Cancel Strict Mode's probe.
    const timer = setTimeout(() => {
      mountWorldMirror(root, controller.signal).then(() => {
        if (!controller.signal.aborted) setStatus('ready')
      }).catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.error(error)
        root.replaceChildren()
        setStatus('failed')
      })
    }, 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [])
  return <>
    {status === 'loading' && <p id="loading" className={styles.loading} role="status">Loading...</p>}
    {status === 'failed' && <p id="loading" className={styles.loading} role="alert">Could not load WorldMirror. <button className="light" onClick={()=>location.reload()}>Retry</button></p>}
    <div className={styles.mount} ref={host} />
  </>
}
