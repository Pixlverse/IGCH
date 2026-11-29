/**
 * Page-change feedback, driven purely by CSS from <LinkPending>: a thin bar
 * at the top after a short delay, then a heartbeat "Loading…" pill if the
 * wait goes on. Fast navigations never show anything.
 */
export function RouteProgress({ label }: { label: string }) {
  return (
    <div className="route-progress" aria-hidden="true">
      <span className="route-progress__bar" />
      <span className="route-progress__pill">
        <HeartbeatLine />
        {label}
      </span>
    </div>
  )
}

/** An ECG trace that draws itself on a loop. */
export function HeartbeatLine({ className }: { className?: string }) {
  return (
    <svg className={`heartbeat ${className ?? ''}`} viewBox="0 0 120 40" aria-hidden="true">
      <path d="M0 20h34l6-12 8 26 8-30 7 24 5-8h52" />
    </svg>
  )
}
