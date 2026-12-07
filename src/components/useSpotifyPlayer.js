import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Plays tracks through Spotify's official embed (iFrame API), so nothing is
 * hosted here. Logged-out visitors hear Spotify's 30 s preview, logged-in
 * Spotify users hear the full song. The embed (and its script) only loads
 * once someone shows interest in the turntable, never on page load.
 */
let apiPromise = null
function loadSpotifyApi() {
  if (apiPromise) return apiPromise
  apiPromise = new Promise((resolve, reject) => {
    window.onSpotifyIframeApiReady = (api) => resolve(api)
    const s = document.createElement('script')
    s.src = 'https://open.spotify.com/embed/iframe-api/v1'
    s.async = true
    s.onerror = () => {
      apiPromise = null
      reject(new Error('spotify-api'))
    }
    document.head.appendChild(s)
  })
  return apiPromise
}

const uriOf = (record) => `spotify:track:${record.spotifyId}`

export default function useSpotifyPlayer(records) {
  const hostRef = useRef(null)
  const ctrlRef = useRef(null)
  const readyRef = useRef(null) // Promise<controller>
  const playingRef = useRef(false)
  const indexRef = useRef(0)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [status, setStatus] = useState('idle') // idle | loading | error | tap

  const ensure = useCallback(() => {
    if (readyRef.current) return readyRef.current
    setStatus((s) => (s === 'idle' ? 'loading' : s))
    readyRef.current = loadSpotifyApi()
      .then(
        (api) =>
          new Promise((resolve) => {
            const host = hostRef.current
            if (!host) return resolve(null)
            const mount = document.createElement('div')
            host.appendChild(mount)
            api.createController(
              mount,
              { uri: uriOf(records[indexRef.current]), width: 300, height: 80 },
              (ctrl) => {
                ctrlRef.current = ctrl
                ctrl.addListener('ready', () => {
                  setStatus((s) => (s === 'loading' ? 'idle' : s))
                  resolve(ctrl)
                })
                ctrl.addListener('playback_update', (e) => {
                  const isPlaying = !e.data.isPaused
                  playingRef.current = isPlaying
                  setPlaying(isPlaying)
                  if (isPlaying) setStatus('idle')
                })
              }
            )
          })
      )
      .catch(() => {
        readyRef.current = null
        setStatus('error')
        return null
      })
    return readyRef.current
  }, [records])

  // If playback never starts after a click, the browser blocked autoplay: ask for another tap.
  const watchStart = useCallback(() => {
    setTimeout(() => {
      if (!playingRef.current) setStatus((s) => (s === 'error' ? s : 'tap'))
    }, 2200)
  }, [])

  const toggle = useCallback(async () => {
    const ctrl = await ensure()
    if (!ctrl) return
    if (playingRef.current) {
      ctrl.pause()
    } else {
      ctrl.togglePlay()
      watchStart()
    }
  }, [ensure, watchStart])

  const select = useCallback(
    async (next) => {
      const i = (next + records.length) % records.length
      indexRef.current = i
      setIndex(i)
      const ctrl = ctrlRef.current ?? (await ensure())
      if (!ctrl) return
      ctrl.loadUri(uriOf(records[i]))
      ctrl.play()
      watchStart()
    },
    [ensure, records, watchStart]
  )

  const pause = useCallback(() => ctrlRef.current?.pause(), [])

  useEffect(
    () => () => {
      try {
        ctrlRef.current?.destroy?.()
      } catch {
        /* ignore */
      }
      ctrlRef.current = null
      readyRef.current = null
    },
    []
  )

  return {
    hostRef,
    index,
    record: records[index],
    playing,
    status,
    preload: ensure,
    toggle,
    pause,
    next: () => select(index + 1),
    prev: () => select(index - 1),
  }
}
