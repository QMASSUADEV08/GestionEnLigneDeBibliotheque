import { createContext, useContext, useMemo, useState } from 'react'

const ContexteAuth = createContext(null)

const cleUtilisateur = 'uiya_user'
const cleDemandes = 'uiya_requests'
const cleNotifications = 'uiya_notifications'

const lireLocal = (cle, fallback) => {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(cle)
    return raw ? JSON.parse(raw) : fallback
  } catch (error) {
    return fallback
  }
}

const ecrireLocal = (cle, valeur) => {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(cle, JSON.stringify(valeur))
}

const creerCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = 'UIYA-'
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

export const FournisseurAuth = ({ children }) => {
  const [utilisateur, setUtilisateur] = useState(() =>
    lireLocal(cleUtilisateur, null)
  )
  const [demandes, setDemandes] = useState(() => lireLocal(cleDemandes, []))
  const [notifications, setNotifications] = useState(() =>
    lireLocal(cleNotifications, [])
  )

  const connexion = (donnees) => {
    const prochainUtilisateur = {
      id: donnees.id || 'u-' + Date.now(),
      name: donnees.name || 'Etudiant UIYA',
      email: donnees.email
    }
    setUtilisateur(prochainUtilisateur)
    ecrireLocal(cleUtilisateur, prochainUtilisateur)
  }

  const inscription = (donnees) => {
    connexion(donnees)
    const bienvenue = {
      id: 'n-' + Date.now(),
      titre: 'Bienvenue a la bibliotheque UIYA',
      message: 'Votre compte est actif. Vous pouvez faire une demande demprunt ou reserver un livre.'
    }
    const prochainesNotifications = [bienvenue, ...notifications]
    setNotifications(prochainesNotifications)
    ecrireLocal(cleNotifications, prochainesNotifications)
  }

  const deconnexion = () => {
    setUtilisateur(null)
    ecrireLocal(cleUtilisateur, null)
  }

  const creerDemande = ({ book, type }) => {
    const code = creerCode()
    const prochaineDemande = {
      id: 'r-' + Date.now(),
      bookId: book.id,
      titre: book.titre,
      auteur: book.auteur,
      type,
      statut: 'En attente',
      code,
      creeLe: new Date().toISOString()
    }
    const prochainesDemandes = [prochaineDemande, ...demandes]
    setDemandes(prochainesDemandes)
    ecrireLocal(cleDemandes, prochainesDemandes)

    const prochainesNotifications = [
      {
        id: 'n-' + Date.now(),
        titre: 'Demande enregistree',
        message: `Votre demande pour "${book.titre}" a ete enregistree. Code: ${code}.`
      },
      ...notifications
    ]
    setNotifications(prochainesNotifications)
    ecrireLocal(cleNotifications, prochainesNotifications)

    return prochaineDemande
  }

  const value = useMemo(
    () => ({
      utilisateur,
      connexion,
      inscription,
      deconnexion,
      demandes,
      notifications,
      creerDemande
    }),
    [utilisateur, demandes, notifications]
  )

  return <ContexteAuth.Provider value={value}>{children}</ContexteAuth.Provider>
}

export const utiliserAuth = () => {
  const ctx = useContext(ContexteAuth)
  if (!ctx) {
    throw new Error('utiliserAuth doit etre utilise dans FournisseurAuth')
  }
  return ctx
}




