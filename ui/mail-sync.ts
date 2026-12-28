import * as React from 'react'

// Only incoming mail is retried. A failed send may already have reached Gmail.
export function useMailSync(state, api, refresh) {
  const [status, set] = React.useState({ pending: false, error: '' })
  const check = React.useRef(() => {})
  const account = state?.connected ? JSON.stringify(state.config) : ''
  React.useEffect(() => {
    let stopped = false, pending = false, timer, failures = 0
    async function sync() {
      if (pending || stopped) return
      clearTimeout(timer)
      pending = true
      set(last => ({ ...last, pending: true }))
      try {
        await api('sync')
        if (stopped) return
        failures = 0
        set({ pending: false, error: '' })
        refresh(n => n + 1)
      } catch (err) {
        if (stopped) return
        failures++
        set({ pending: false, error: err.message })
      } finally {
        pending = false
        if (!stopped) timer = setTimeout(sync, failures === 1 ? 10000 : failures === 2 ? 30000 : 60000)
      }
    }
    set({ pending: false, error: '' })
    if (account) {
      check.current = sync
      sync()
    }
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [account, api, refresh])
  return { ...status, check: () => check.current() }
}
