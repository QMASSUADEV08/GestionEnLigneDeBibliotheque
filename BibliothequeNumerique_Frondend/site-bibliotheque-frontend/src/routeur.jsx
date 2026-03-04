/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const ContexteRouteur = createContext(null)

const nettoyer = (path) => path.replace(/\/$/, '') || '/'

const trouverRoute = (path, routes) => {
  const current = nettoyer(path)
  const segments = current.split('/').filter(Boolean)

  for (const route of routes) {
    const routeSegments = nettoyer(route.path)
      .split('/')
      .filter(Boolean)
    if (routeSegments.length !== segments.length) {
      if (route.path !== '*' || segments.length === 0) continue
    }

    const params = {}
    let matched = true

    if (route.path === '*') {
      return { route, params }
    }

    for (let i = 0; i < routeSegments.length; i += 1) {
      const routePart = routeSegments[i]
      const pathPart = segments[i]
      if (routePart.startsWith(':')) {
        params[routePart.slice(1)] = pathPart
      } else if (routePart !== pathPart) {
        matched = false
        break
      }
    }

    if (matched) {
      return { route, params }
    }
  }

  return { route: routes.find((r) => r.path === '*'), params: {} }
}

export const FournisseurRouteur = ({ routes, children }) => {
  const [chemin, setChemin] = useState(() => window.location.pathname)

  useEffect(() => {
    const gererRetour = () => setChemin(window.location.pathname)
    window.addEventListener('popstate', gererRetour)
    return () => window.removeEventListener('popstate', gererRetour)
  }, [])

  const naviguer = useCallback(
    (vers) => {
      if (vers === chemin) return
      window.history.pushState({}, '', vers)
      setChemin(vers)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [chemin]
  )

  const value = useMemo(() => ({ chemin, naviguer, routes }), [chemin, naviguer, routes])

  return <ContexteRouteur.Provider value={value}>{children}</ContexteRouteur.Provider>
}

export const useRouteur = () => {
  const ctx = useContext(ContexteRouteur)
  if (!ctx) {
    throw new Error('useRouteur doit etre utilise dans FournisseurRouteur')
  }
  return ctx
}

export const VueRouteur = () => {
  const { chemin, routes } = useRouteur()
  const { route, params } = trouverRoute(chemin, routes)
  if (!route) return null
  return route.element(params)
}

export const Lien = ({ to, children, className, onClick, ...rest }) => {
  const { naviguer } = useRouteur()

  const handleClick = (event) => {
    if (onClick) onClick(event)
    if (event.defaultPrevented) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (to.includes('#')) {
      const [chemin, hash] = to.split('#')
      if (chemin && chemin !== window.location.pathname) {
        naviguer(chemin)
        setTimeout(() => {
          const cible = document.getElementById(hash)
          if (cible) cible.scrollIntoView({ behavior: 'smooth' })
        }, 0)
        return
      }
      const cible = document.getElementById(hash)
      if (cible) {
        cible.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }
    naviguer(to)
  }

  return (
    <a href={to} onClick={handleClick} className={className} {...rest}>
      {children}
    </a>
  )
}

export const utiliserRouteur = useRouteur
