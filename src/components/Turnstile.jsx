import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let scriptPromise

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = SCRIPT_SRC
      s.async = true
      s.defer = true
      s.onload = () => resolve(window.turnstile)
      s.onerror = () => {
        scriptPromise = null
        reject(new Error('Turnstile failed to load'))
      }
      document.head.appendChild(s)
    })
  }
  return scriptPromise
}

/** Cloudflare Turnstile widget. Calls onToken(token | '') when the token changes. */
const Turnstile = forwardRef(function Turnstile({ siteKey, onToken, theme = 'light' }, ref) {
  const boxRef = useRef(null)
  const widgetId = useRef(null)
  const onTokenRef = useRef(onToken)
  onTokenRef.current = onToken

  useImperativeHandle(ref, () => ({
    reset() {
      if (window.turnstile && widgetId.current != null) {
        window.turnstile.reset(widgetId.current)
        onTokenRef.current('')
      }
    },
  }))

  useEffect(() => {
    let cancelled = false
    loadTurnstile()
      .then((ts) => {
        if (cancelled || !boxRef.current) return
        widgetId.current = ts.render(boxRef.current, {
          sitekey: siteKey,
          theme,
          callback: (t) => onTokenRef.current(t),
          'expired-callback': () => onTokenRef.current(''),
          'error-callback': () => onTokenRef.current(''),
        })
      })
      .catch(() => onTokenRef.current(''))
    return () => {
      cancelled = true
      if (window.turnstile && widgetId.current != null) {
        window.turnstile.remove(widgetId.current)
        widgetId.current = null
      }
    }
  }, [siteKey, theme])

  return <div ref={boxRef} className="turnstile" />
})

export default Turnstile
