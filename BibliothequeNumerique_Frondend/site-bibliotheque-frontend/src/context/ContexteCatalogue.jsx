/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { API_BASE, siteApi } from '../services/siteApi'
import { useDemoMode } from './ContexteDemo'
import { demoCatalogue } from '../data/demoSiteData'

const ContexteCatalogue = createContext(null)

const BACKEND_ROOT = API_BASE.replace(/\/index\.php$/, '')

const palette = [
  { de: '#1f2a44', vers: '#8b1f2f' },
  { de: '#0f1f3b', vers: '#2f5f8f' },
  { de: '#1a2e3b', vers: '#5f7a6b' },
  { de: '#2b2b3f', vers: '#8b1f2f' },
  { de: '#1f2f3f', vers: '#6e9f84' },
  { de: '#2a2838', vers: '#a56b42' }
]

const valeurTexte = (v) => String(v || '').trim()
const attendre = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const mapperImage = (couverture) => {
  const value = valeurTexte(couverture)
  if (!value) return ''
  if (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('data:')) {
    return value
  }
  if (value.startsWith('/')) return `${BACKEND_ROOT}${value}`
  return `${BACKEND_ROOT}/${value}`
}

const couleurCategorie = (categorie) => {
  const cle = valeurTexte(categorie).toLowerCase()
  const hash = [...cle].reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return palette[hash % palette.length]
}

const mapperLivre = (raw) => {
  const stock = Number(raw?.stock_disponible ?? 0)
  const dateAjout = valeurTexte(raw?.date_ajout)
  const annee = Number(dateAjout.slice(0, 4)) || new Date().getFullYear()
  const categorie = valeurTexte(raw?.categorie) || 'General'
  const titre = valeurTexte(raw?.titre) || 'Titre inconnu'
  const auteur = valeurTexte(raw?.auteur) || 'Auteur inconnu'

  return {
    id: String(raw?.id ?? ''),
    backendId: Number(raw?.id),
    titre,
    auteur,
    categorie,
    annee,
    langue: 'Francais',
    pages: Number(raw?.pages || 0) || 240,
    note: 4.2,
    statut: stock > 1 ? 'Disponible' : 'Limite',
    isbn: valeurTexte(raw?.isbn) || '-',
    description: valeurTexte(raw?.description) || 'Description indisponible.',
    couverture: couleurCategorie(categorie),
    couvertureImage: mapperImage(raw?.couverture),
    motsCles: [titre, auteur, categorie]
      .map((item) => item.toLowerCase())
      .flatMap((item) => item.split(/\s+/))
      .filter(Boolean),
    exemplairesDisponibles: Number.isFinite(stock) ? stock : 0,
    dureeEmpruntJours: Number(raw?.duree_emprunt_jours || 0) > 0 ? Number(raw.duree_emprunt_jours) : 14
  }
}

export const FournisseurCatalogue = ({ children }) => {
  const { demoMode } = useDemoMode()
  const [livres, setLivres] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  const rafraichir = useCallback(async () => {
    if (demoMode) {
      setLivres(demoCatalogue)
      setErreur('')
      setChargement(false)
      return
    }

    setChargement(true)
    setErreur('')
    try {
      let data = null
      let lastError = null
      for (let i = 0; i < 3; i += 1) {
        try {
          data = await siteApi.getPublicLivres()
          lastError = null
          break
        } catch (error) {
          lastError = error
          if (i < 2) await attendre(300 + i * 300)
        }
      }
      if (lastError) throw lastError
      const list = Array.isArray(data) ? data.map(mapperLivre).filter((item) => item.id) : []
      setLivres(list)
    } catch (error) {
      setLivres([])
      setErreur(error?.message || 'Catalogue indisponible')
    } finally {
      setChargement(false)
    }
  }, [demoMode])

  useEffect(() => {
    rafraichir()
  }, [rafraichir])

  useEffect(() => {
    if (demoMode) return undefined
    const onFocus = () => rafraichir()
    const onVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) rafraichir()
    }
    const intervalId = setInterval(rafraichir, 30000)
    if (typeof window !== 'undefined') window.addEventListener('focus', onFocus)
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)

    return () => {
      clearInterval(intervalId)
      if (typeof window !== 'undefined') window.removeEventListener('focus', onFocus)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [demoMode, rafraichir])

  const categories = useMemo(
    () => [...new Set(livres.map((item) => item.categorie).filter(Boolean))],
    [livres]
  )

  const value = {
    livres,
    categories,
    chargement,
    erreur,
    rafraichir,
    demoMode
  }

  return <ContexteCatalogue.Provider value={value}>{children}</ContexteCatalogue.Provider>
}

export const useCatalogue = () => {
  const ctx = useContext(ContexteCatalogue)
  if (!ctx) throw new Error('useCatalogue doit etre utilise dans FournisseurCatalogue')
  return ctx
}

export const utiliserCatalogue = useCatalogue
