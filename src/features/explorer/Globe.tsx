import {useLayoutEffect, useRef, useState} from 'react'
import {Button} from '../../components/Controls'
import styles from './Explorer.module.css'

type Planet = HTMLCanvasElement & {
  controls?: {rotate(value: boolean): void, locate(coords: GeolocationCoordinates): void}
}

export function Globe() {
  const canvas = useRef<Planet>(null)
  const [rotating, setRotating] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [finding, setFinding] = useState(false)
  const [status, setStatus] = useState('')
  useLayoutEffect(() => {
    const planet = canvas.current!
    const failed = () => setStatus('Could not load globe.')
    planet.addEventListener('globeerror', failed)
    return () => {
      planet.removeEventListener('globeerror', failed)
      delete planet.controls
    }
  }, [])

  function toggle() {
    const controller = canvas.current?.controls
    if (!controller) return
    controller.rotate(!rotating)
    setRotating(!rotating)
  }

  function locate() {
    const planet = canvas.current
    if (!planet?.controls || finding) return
    if (!window.isSecureContext || !navigator.geolocation) {
      setStatus('Open a secure browser window to use location.')
      return
    }
    function failed(error?: GeolocationPositionError) {
      if (!planet?.isConnected) return
      setFinding(false)
      setStatus(error?.code === 1 ? 'Allow location access.' : 'Location unavailable. Enable location and try again.')
    }
    setFinding(true)
    setStatus('Finding your location…')
    try {
      navigator.geolocation.getCurrentPosition(({coords}) => {
        if (!planet.isConnected) return
        planet.controls?.locate(coords)
        setRotating(false)
        setFinding(false)
        setStatus([coords.latitude,coords.longitude].map(value =>
          value.toLocaleString('en-US',{maximumFractionDigits:4})+'°').join(', '))
      }, failed, {timeout:10000, maximumAge:30000})
    } catch { failed() }
  }

  return <section className="space">
    <Button className="ball" aria-label="View continents on the world map">
      <canvas ref={canvas} id="planet" aria-busy="true" width={400} height={400} />
    </Button>
    <Button className="earthlink" id="locate" disabled={finding} onClick={locate}>আমার অবস্থান</Button>
    <span role="status" id="locStatus" className={styles.location} hidden={!status}>{status}</span>
    <Button id="spin" aria-label={rotating ? 'Pause rotation' : 'Resume rotation'} onClick={toggle}>
      {rotating ? 'Ⅱ' : '▶'}
    </Button>
  </section>
}
