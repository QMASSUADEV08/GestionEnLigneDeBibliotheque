/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const CLE_DEMO = 'bn_site_demo_mode'
const CLE_DEMO_USER_SET = 'bn_site_demo_mode_user_set'
const ContexteDemo = createContext(null)

export const FournisseurDemo = ({ children }) => {
  const [demoMode, setDemoModeState] = useState(() => {
    if (typeof window === 'undefined') return false
    const userSet = window.localStorage.getItem(CLE_DEMO_USER_SET) === 'true'
    if (!userSet) return false
    const saved = window.localStorage.getItem(CLE_DEMO)
    if (saved === null) return false
    return saved === 'true'
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    window.localStorage.setItem(CLE_DEMO, demoMode ? 'true' : 'false')
  }, [demoMode])

  const setDemoMode = (next) => {
    setDemoModeState((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(CLE_DEMO_USER_SET, 'true')
      }
      return resolved
    })
  }

  const value = useMemo(
    () => ({
      demoMode,
      setDemoMode,
      basculerDemoMode: () => setDemoMode((v) => !v)
    }),
    [demoMode]
  )

  return <ContexteDemo.Provider value={value}>{children}</ContexteDemo.Provider>
}

export const useDemoMode = () => {
  const ctx = useContext(ContexteDemo)
  if (!ctx) throw new Error('useDemoMode doit etre utilise dans FournisseurDemo')
  return ctx
}

export const utiliserDemoMode = useDemoMode
