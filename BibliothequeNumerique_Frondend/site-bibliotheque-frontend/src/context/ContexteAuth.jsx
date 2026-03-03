import { createContext, useContext, useEffect, useMemo, useState } from 'react'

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

const normaliserUtilisateur = (user) => {
  if (!user) return null
  const email = user.email || ''
  const baseNom = email.includes('@') ? email.split('@')[0].replace(/[._-]/g, ' ') : ''
  const nomNettoye =
    !user.name || user.name === 'Etudiant UIYA' || user.name === 'Utilisateur'
      ? baseNom || 'Lecteur'
      : user.name

  return {
    id: user.id,
    name: nomNettoye,
    email: user.email || '',
    telephone: user.telephone || '',
    photo: user.photo || ''
  }
}

const creerCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = 'UIYA-'
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

const ajouterJoursISO = (jours) => {
  const date = new Date()
  date.setDate(date.getDate() + jours)
  return date.toISOString()
}

const construireDemande = ({ utilisateur, book, type }) => {
  const code = creerCode()
  const duree = Number(book?.dureeEmpruntJours) > 0 ? Number(book.dureeEmpruntJours) : 14

  return {
    id: 'r-' + Date.now(),
    bookId: book.id,
    titre: book.titre,
    auteur: book.auteur,
    categorie: book.categorie || '',
    type,
    statut: 'En attente',
    code,
    creeLe: new Date().toISOString(),
    dateRetourPrevue: type === 'Emprunt' ? ajouterJoursISO(duree) : null,
    dureeEmpruntJours: type === 'Emprunt' ? duree : null,
    prolongationDemandee: false,
    prolongationStatut: null,
    prolongationMotif: '',
    utilisateur: {
      id: utilisateur.id,
      nom: utilisateur.name,
      email: utilisateur.email,
      telephone: utilisateur.telephone || '',
      photo: utilisateur.photo || ''
    },
    adminMeta: {
      source: 'site',
      version: 1
    }
  }
}

export const FournisseurAuth = ({ children }) => {
  const [utilisateur, setUtilisateur] = useState(() =>
    normaliserUtilisateur(lireLocal(cleUtilisateur, null))
  )
  const [demandes, setDemandes] = useState(() => lireLocal(cleDemandes, []))
  const [notifications, setNotifications] = useState(() => lireLocal(cleNotifications, []))

  useEffect(() => {
    if (!utilisateur) return
    const utilisateurNormalise = normaliserUtilisateur(utilisateur)
    if (JSON.stringify(utilisateurNormalise) !== JSON.stringify(utilisateur)) {
      setUtilisateur(utilisateurNormalise)
      ecrireLocal(cleUtilisateur, utilisateurNormalise)
    }
  }, [utilisateur])

  const connexion = (donnees) => {
    const prochainUtilisateur = normaliserUtilisateur({
      id: donnees.id || 'u-' + Date.now(),
      name: donnees.name,
      email: donnees.email,
      telephone: donnees.telephone,
      photo: donnees.photo
    })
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

  const mettreAJourUtilisateur = (payload) => {
    if (!utilisateur) return null
    const prochain = normaliserUtilisateur({ ...utilisateur, ...payload })
    setUtilisateur(prochain)
    ecrireLocal(cleUtilisateur, prochain)

    const prochainesDemandes = demandes.map((demande) => ({
      ...demande,
      utilisateur: {
        ...(demande.utilisateur || {}),
        id: prochain.id,
        nom: prochain.name,
        email: prochain.email,
        telephone: prochain.telephone || '',
        photo: prochain.photo || ''
      }
    }))
    setDemandes(prochainesDemandes)
    ecrireLocal(cleDemandes, prochainesDemandes)

    return prochain
  }

  const deconnexion = () => {
    setUtilisateur(null)
    ecrireLocal(cleUtilisateur, null)
  }

  const creerDemande = ({ book, type }) => {
    if (!utilisateur || !book || !type) return null
    const prochaineDemande = construireDemande({ utilisateur, book, type })

    const prochainesDemandes = [prochaineDemande, ...demandes]
    setDemandes(prochainesDemandes)
    ecrireLocal(cleDemandes, prochainesDemandes)

    const prochainesNotifications = [
      {
        id: 'n-' + Date.now(),
        titre: 'Demande enregistree',
        message: `Votre demande ${type.toLowerCase()} pour "${book.titre}" a ete enregistree. Code: ${prochaineDemande.code}.`
      },
      ...notifications
    ]
    setNotifications(prochainesNotifications)
    ecrireLocal(cleNotifications, prochainesNotifications)

    return prochaineDemande
  }

  const demanderProlongation = (demandeId) => {
    const demande = demandes.find((item) => item.id === demandeId)
    if (!demande || demande.type !== 'Emprunt' || demande.prolongationDemandee) return null

    const prochainesDemandes = demandes.map((item) =>
      item.id === demandeId
        ? {
            ...item,
            prolongationDemandee: true,
            prolongationStatut: 'En attente',
            statut: item.statut === 'En attente' ? item.statut : 'Prolongation demandee',
            prolongationDemandeeLe: new Date().toISOString(),
            adminMeta: {
              ...(item.adminMeta || {}),
              prolongation: true
            }
          }
        : item
    )

    setDemandes(prochainesDemandes)
    ecrireLocal(cleDemandes, prochainesDemandes)

    const prochainesNotifications = [
      {
        id: 'n-' + Date.now(),
        titre: 'Prolongation envoyee',
        message: `Votre demande de prolongation pour "${demande.titre}" est en attente de validation.`
      },
      ...notifications
    ]
    setNotifications(prochainesNotifications)
    ecrireLocal(cleNotifications, prochainesNotifications)

    return true
  }

  const value = useMemo(
    () => ({
      utilisateur,
      connexion,
      inscription,
      mettreAJourUtilisateur,
      deconnexion,
      demandes,
      notifications,
      creerDemande,
      demanderProlongation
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
