import { useEffect } from 'react'
import { FournisseurRouteur, VueRouteur, useRouteur } from './routeur'
import { FournisseurAuth } from './context/ContexteAuth'
import { FournisseurCatalogue } from './context/ContexteCatalogue'
import { FournisseurDemo } from './context/ContexteDemo'
import { Navigation } from './components/mise-en-page/Navigation'
import { PiedDePage } from './components/mise-en-page/PiedDePage'
import { Accueil } from './pages/Accueil'
import { Livres } from './pages/Livres'
import { DetailLivre } from './pages/DetailLivre'
import { Authentification } from './pages/Authentification'
import { TableauDeBord } from './pages/TableauDeBord'
import { Paramettre } from './pages/Paramettre'
import { Introuvable } from './pages/Introuvable'

const routes = [
  { path: '/', element: () => <Accueil /> },
  { path: '/livres', element: () => <Livres /> },
  { path: '/livres/:id', element: (params) => <DetailLivre id={params.id} /> },
  { path: '/connexion', element: () => <Authentification mode="login" /> },
  { path: '/inscription', element: () => <Authentification mode="signup" /> },
  { path: '/tableau-de-bord', element: () => <TableauDeBord /> },
  { path: '/paramettre', element: () => <Paramettre /> },
  { path: '*', element: () => <Introuvable /> }
]

const useApparition = () => {
  useEffect(() => {
    const dejaObserves = new WeakSet()

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
          } else {
            entry.target.classList.remove('is-visible')
          }
        })
      },
      { threshold: 0.2 }
    )

    const observerTardif = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
          } else {
            entry.target.classList.remove('is-visible')
          }
        })
      },
      { threshold: 0.2, rootMargin: '0px 0px -25% 0px' }
    )

    const observerElement = (el) => {
      if (!el || dejaObserves.has(el)) return
      if (el.classList.contains('reveal-late')) {
        observerTardif.observe(el)
      } else if (el.classList.contains('reveal')) {
        observer.observe(el)
      } else {
        return
      }
      dejaObserves.add(el)
    }

    const scanner = (racine = document) => {
      if (racine instanceof Element) observerElement(racine)
      const elements = racine.querySelectorAll
        ? racine.querySelectorAll('.reveal, .reveal-late')
        : []
      elements.forEach((el) => observerElement(el))
    }

    scanner(document)

    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof Element) scanner(node)
        })
      })
    })

    mutationObserver.observe(document.body, { childList: true, subtree: true })

    return () => {
      mutationObserver.disconnect()
      observer.disconnect()
      observerTardif.disconnect()
    }
  }, [])
}

const useNavigationFlottante = () => {
  useEffect(() => {
    const definirEtat = () => {
      document.body.classList.toggle('nav-visible', window.scrollY > 10)
    }
    definirEtat()
    window.addEventListener('scroll', definirEtat, { passive: true })
    return () => window.removeEventListener('scroll', definirEtat)
  }, [])
}

const CadrePage = () => {
  const { chemin } = useRouteur()
  const estAuthPage = chemin === '/connexion' || chemin === '/inscription'

  if (estAuthPage) {
    return (
      <div className="app app--auth">
        <VueRouteur />
      </div>
    )
  }

  return (
    <div className="app">
      <Navigation />
      <VueRouteur />
      <PiedDePage />
    </div>
  )
}

function Application() {
  useApparition()
  useNavigationFlottante()

  return (
    <FournisseurDemo>
      <FournisseurCatalogue>
        <FournisseurAuth>
          <FournisseurRouteur routes={routes}>
            <CadrePage />
          </FournisseurRouteur>
        </FournisseurAuth>
      </FournisseurCatalogue>
    </FournisseurDemo>
  )
}

export default Application
