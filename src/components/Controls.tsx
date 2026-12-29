import type {ComponentProps, ReactNode, Ref} from 'react'
import styles from '../app/page.module.css'

export function Button(props: ComponentProps<'button'>) {
  return <button type="button" {...props} />
}

type DialogProps = {
  id: string
  titleId: string
  dialogRef: Ref<HTMLDialogElement>
  dismiss(): void
  onClose(): void
  children: ReactNode
}

export function Dialog({id, titleId, dialogRef, dismiss, onClose, children}: DialogProps) {
  return <dialog ref={dialogRef} id={id} aria-labelledby={titleId} onClose={onClose}
    onClick={event => { if (event.target === event.currentTarget) dismiss() }}>
    {children}
  </dialog>
}

export function LoadStatus({failed}: {failed: boolean}) {
  return <p id="loading" className={styles.loading} role={failed ? 'alert' : 'status'}>
    {failed ? <>Could not load WorldMirror. <Button className="light" onClick={()=>location.reload()}>Retry</Button></> :
      <img src="/pwa/icon-192.png" alt="Loading WorldMirror" width="76" height="76" fetchPriority="high"/>}
  </p>
}
