/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'
import { siteApi } from '../services/siteApi'
import { useDemoMode } from './ContexteDemo'
import {
  creerDemoDemandes,
  creerDemoNotifications,
  creerDemoUtilisateur,
  demoCatalogue,
  demoTemplates
} from '../data/demoSiteData'

const ContexteAuth = createContext(null)

const mapperStatut = (statutBrut) => {
  const statut = String(statutBrut || '').toLowerCase()
  if (statut === 'demande_prolongation') return 'En attente'
  if (['actif', 'en_livraison', 'prolonge'].includes(statut)) return 'Validee'
  if (['retourne', 'annule', 'annulee', 'expiree'].includes(statut)) return 'Terminee'
  if (['refusee', 'rejetee'].includes(statut)) return 'Refusee'
  return 'En attente'
}

const mapperUtilisateur = (raw) => {
  if (!raw) return null
  return {
    id: String(raw.id || ''),
    name: raw.nom || raw.name || 'Lecteur',
    email: raw.email || '',
    telephone: raw.telephone || '',
    photo: raw.photo || ''
  }
}

const mapperEmprunts = (items = []) =>
  items.map((item) => ({
    id: `emp-${item.id}`,
    backendId: item.id,
    titre: item?.livre?.titre || 'Livre',
    auteur: item?.utilisateur?.nom || '-',
    livreId: item?.livre?.id ?? null,
    categorie: item?.livre?.categorie || '',
    type: 'Emprunt',
    statut: mapperStatut(item.statut),
    statutBackend: String(item.statut || '').toLowerCase(),
    code: item.codeRetrait || `EMP-${item.id}`,
    creeLe: item.dateDemande || item.dateEmprunt || null,
    dateRetourPrevue: item.retourPrevu || null,
    prolongationDemandee: String(item.statut || '').toLowerCase() === 'demande_prolongation',
    source: 'backend'
  }))

const mapperReservations = (items = []) =>
  items.map((item) => ({
    id: `res-${item.id}`,
    backendId: item.id,
    titre: item?.livre?.titre || 'Livre',
    auteur: item?.utilisateur?.nom || '-',
    livreId: item?.livre?.id ?? null,
    categorie: item?.livre?.categorie || '',
    type: 'Reservation',
    statut: String(item.statut || '').toLowerCase() === 'notifiee' ? 'A confirmer' : mapperStatut(item.statut),
    statutBackend: String(item.statut || '').toLowerCase(),
    code: `RES-${item.id}`,
    creeLe: item.date || item.dateReservation || null,
    dateRetourPrevue: null,
    prolongationDemandee: false,
    source: 'backend'
  }))

const mapperNotifications = (items = []) =>
  items.map((item) => ({
    id: `n-${item.id}`,
    backendId: item.id,
    type: item.type || 'info',
    canal: item.canal || 'site',
    statut: item.statut || '',
    lu: Boolean(Number(item.lu || 0)),
    titre: item.sujet || 'Notification',
    message: item.message || '',
    creeLe: item.created_at || null
  }))

const trierDemandes = (items = []) =>
  [...items].sort((a, b) => {
    const da = new Date(a.creeLe || 0).getTime()
    const db = new Date(b.creeLe || 0).getTime()
    return db - da
  })

const injecterTemplate = (template = '', payload = {}) =>
  String(template || '').replace(/\{(\w+)\}/g, (_, key) => String(payload?.[key] ?? ''))
const attendre = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const estNombre = (valeur) => Number.isFinite(Number(valeur))
const STATUTS_EMPRUNT_EN_COURS = new Set([
  'en_attente',
  'en_attente_livraison',
  'en_livraison',
  'actif',
  'retard',
  'prolonge',
  'demande_prolongation'
])

const estMemeLivre = (demande, livreId, titreLivre) => {
  if (estNombre(demande?.livreId) && estNombre(livreId)) {
    return Number(demande.livreId) === Number(livreId)
  }
  const titreDemande = String(demande?.titre || '').trim().toLowerCase()
  const titreCible = String(titreLivre || '').trim().toLowerCase()
  return titreDemande !== '' && titreDemande === titreCible
}

const aDejaDemandeEmpruntEnCours = (demandes = [], livreId, titreLivre) =>
  demandes.some((item) => {
    if (item?.type !== 'Emprunt') return false
    const statut = String(item?.statutBackend || '').toLowerCase()
    if (!STATUTS_EMPRUNT_EN_COURS.has(statut)) return false
    return estMemeLivre(item, livreId, titreLivre)
  })

const aLivreDejaChezLecteur = (demandes = [], livreId, titreLivre) =>
  demandes.some((item) => {
    if (item?.type !== 'Emprunt') return false
    const statut = String(item?.statutBackend || '').toLowerCase()
    if (!['actif', 'retard', 'prolonge', 'demande_prolongation'].includes(statut)) return false
    return estMemeLivre(item, livreId, titreLivre)
  })
const estEmpruntActif = (item) => {
  const statutBackend = String(item?.statutBackend || '').toLowerCase()
  if (statutBackend) return ['actif', 'retard', 'prolonge'].includes(statutBackend)
  return String(item?.statut || '').toLowerCase() === 'validee'
}
const estReservationConfirmable = (item) =>
  item?.type === 'Reservation' && String(item?.statutBackend || '').toLowerCase() === 'notifiee'
const estDemandeAnnulable = (item) => {
  const statutBackend = String(item?.statutBackend || '').toLowerCase()
  if (item?.type === 'Emprunt') {
    if (statutBackend) return ['en_attente', 'en_attente_livraison'].includes(statutBackend)
    return String(item?.statut || '').toLowerCase() === 'en attente'
  }
  if (item?.type === 'Reservation') {
    if (statutBackend) return ['active', 'notifiee'].includes(statutBackend)
    return String(item?.statut || '').toLowerCase() === 'en attente'
  }
  return false
}

export const FournisseurAuth = ({ children }) => {
  const { demoMode } = useDemoMode()
  const [utilisateur, setUtilisateur] = useState(null)
  const [demandes, setDemandes] = useState([])
  const [notifications, setNotifications] = useState([])
  const [notificationsNonLues, setNotificationsNonLues] = useState(0)
  const [livresBackend, setLivresBackend] = useState([])
  const [chargement, setChargement] = useState(true)

  const chargerLivresBackend = async () => {
    try {
      const livres = await siteApi.getPublicLivres()
      const liste = Array.isArray(livres) ? livres : []
      setLivresBackend(liste)
      return liste
    } catch {
      setLivresBackend([])
      return []
    }
  }

  const chargerEspaceUtilisateur = async () => {
    const [meRes, empruntsRes, reservationsRes, notificationsRes, unreadRes] = await Promise.allSettled([
      siteApi.me(),
      siteApi.getMyEmprunts(),
      siteApi.getMyReservations(),
      siteApi.getMyNotifications({ limit: 50, canal: 'site' }),
      siteApi.getMyNotificationsUnreadCount({ canal: 'site' })
    ])

    const me = meRes?.status === 'fulfilled' ? meRes.value : null
    if (!me?.user) {
      const err = new Error('Session indisponible')
      err.status = meRes?.reason?.status || 401
      throw err
    }

    const user = mapperUtilisateur(me.user)
    const demandesMappees = trierDemandes([
      ...mapperEmprunts(
        empruntsRes?.status === 'fulfilled' && Array.isArray(empruntsRes.value) ? empruntsRes.value : []
      ),
      ...mapperReservations(
        reservationsRes?.status === 'fulfilled' && Array.isArray(reservationsRes.value)
          ? reservationsRes.value
          : []
      )
    ])

    const notifsMappees = mapperNotifications(
      notificationsRes?.status === 'fulfilled' && Array.isArray(notificationsRes.value)
        ? notificationsRes.value
        : []
    )
    setUtilisateur(user)
    setDemandes(demandesMappees)
    setNotifications(notifsMappees)
    const countApi = unreadRes?.status === 'fulfilled' ? Number(unreadRes.value?.count) : Number.NaN
    setNotificationsNonLues(Number.isFinite(countApi) ? countApi : notifsMappees.filter((n) => !n.lu).length)
  }

  useEffect(() => {
    let actif = true

    const init = async () => {
      setChargement(true)

      if (demoMode) {
        if (!actif) return
        setUtilisateur(creerDemoUtilisateur())
        setDemandes(trierDemandes(creerDemoDemandes()))
        const demoNotifs = creerDemoNotifications().map((n) => ({ ...n, lu: false }))
        setNotifications(demoNotifs)
        setNotificationsNonLues(demoNotifs.length)
        setChargement(false)
        return
      }

      await chargerLivresBackend()
      const token = typeof window !== 'undefined' ? window.localStorage.getItem('bn_site_api_token') : ''
      if (!token) {
        if (actif) {
          setUtilisateur(null)
          setDemandes([])
          setNotifications([])
          setNotificationsNonLues(0)
        }
        setChargement(false)
        return
      }
      try {
        let ok = false
        for (let i = 0; i < 3 && !ok; i += 1) {
          try {
            await chargerEspaceUtilisateur()
            ok = true
          } catch (error) {
            const statut = Number(error?.status || 0)
            if (statut === 401) throw error
            if (i < 2) await attendre(400 + i * 400)
          }
        }
      } catch (error) {
        if (Number(error?.status) === 401) {
          siteApi.clearTokens()
          if (actif) {
            setUtilisateur(null)
            setDemandes([])
            setNotifications([])
            setNotificationsNonLues(0)
          }
        }
      } finally {
        if (actif) setChargement(false)
      }
    }

    init()

    return () => {
      actif = false
    }
  }, [demoMode])

  useEffect(() => {
    if (demoMode || !utilisateur) return undefined

    let actif = true
    const synchroniser = async () => {
      try {
        await chargerEspaceUtilisateur()
      } catch (error) {
        if (!actif) return
        if (Number(error?.status) === 401) {
          siteApi.clearTokens()
          setUtilisateur(null)
          setDemandes([])
          setNotifications([])
          setNotificationsNonLues(0)
        }
      }
    }

    const onFocus = () => synchroniser()
    const onVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) synchroniser()
    }

    const intervalId = setInterval(synchroniser, 15000)
    if (typeof window !== 'undefined') window.addEventListener('focus', onFocus)
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)

    return () => {
      actif = false
      clearInterval(intervalId)
      if (typeof window !== 'undefined') window.removeEventListener('focus', onFocus)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [demoMode, utilisateur])

  const connexion = async (donnees) => {
    if (demoMode) {
      setUtilisateur(creerDemoUtilisateur(donnees.email || 'demo@uiya.edu'))
      if (!demandes.length) setDemandes(trierDemandes(creerDemoDemandes()))
      if (!notifications.length) {
        const demoNotifs = creerDemoNotifications().map((n) => ({ ...n, lu: false }))
        setNotifications(demoNotifs)
        setNotificationsNonLues(demoNotifs.length)
      }
      return { demo: true }
    }

    // Evite qu'un ancien token casse la nouvelle session.
    siteApi.clearTokens()
    const res = await siteApi.loginUser({
      email: String(donnees.email || '').trim(),
      password: String(donnees.password || '').trim()
    })
    siteApi.setTokens(res || {})
    await chargerEspaceUtilisateur()
    return res
  }

  const inscription = async (donnees) => {
    if (demoMode) {
      setUtilisateur(creerDemoUtilisateur(donnees.email || 'demo@uiya.edu'))
      setDemandes(trierDemandes(creerDemoDemandes()))
      const demoNotifs = creerDemoNotifications().map((n) => ({ ...n, lu: false }))
      setNotifications(demoNotifs)
      setNotificationsNonLues(demoNotifs.length)
      return { demo: true }
    }

    const res = await siteApi.register({
      nom: donnees.name,
      email: donnees.email,
      password: donnees.password,
      role: 'Lecteur',
      statut: 'Actif'
    })
    siteApi.setTokens(res || {})
    await chargerEspaceUtilisateur()
    return res
  }

  const mettreAJourUtilisateur = async (payload) => {
    if (demoMode) {
      const next = {
        ...(utilisateur || creerDemoUtilisateur()),
        name: payload.name,
        email: payload.email,
        telephone: payload.telephone || '',
        photo: payload.photo || ''
      }
      setUtilisateur(next)
      return next
    }

    const res = await siteApi.updateProfile({
      nom: payload.name,
      email: payload.email,
      telephone: payload.telephone || null,
      photo: payload.photo || null
    })
    const user = mapperUtilisateur(res?.user)
    setUtilisateur(user)
    return user
  }

  const changerMotDePasse = async (payload) => {
    const ancien = String(payload?.ancien || '').trim()
    const nouveau = String(payload?.nouveau || '').trim()
    if (!ancien || !nouveau) {
      throw new Error('Veuillez remplir les champs de mot de passe.')
    }
    if (nouveau.length < 6) {
      throw new Error('Le nouveau mot de passe doit contenir au moins 6 caracteres.')
    }
    if (demoMode) {
      return { demo: true, ok: true }
    }
    return siteApi.changePassword({ ancien, nouveau })
  }

  const deconnexion = async () => {
    if (!demoMode) {
      try {
        await siteApi.logout()
      } catch {
        // ignore network/logout errors
      }
      siteApi.clearTokens()
    }
    setUtilisateur(null)
    setDemandes([])
    setNotifications([])
    setNotificationsNonLues(0)
  }

  const trouverLivreBackend = async (book) => {
    if (demoMode) {
      return demoCatalogue.find((item) => String(item.id) === String(book.id)) || book
    }

    const liste = livresBackend.length ? livresBackend : await chargerLivresBackend()

    const idBrut = book.backendId ?? book.id
    if (estNombre(idBrut)) {
      const id = Number(idBrut)
      const direct = liste.find((l) => Number(l.id) === id)
      if (direct) return direct
    }

    const titre = String(book.titre || '').trim().toLowerCase()
    return liste.find((l) => String(l.titre || '').trim().toLowerCase() === titre) || null
  }

  const creerDemande = async ({ book, type }) => {
    if (!utilisateur) throw new Error('Veuillez vous connecter.')

    const backendLivre = await trouverLivreBackend(book)
    if (!backendLivre) throw new Error('Ce livre est introuvable.')
    if (aLivreDejaChezLecteur(demandes, backendLivre.id, backendLivre.titre || book.titre)) {
      throw new Error('Vous avez deja ce livre en emprunt. Veuillez le deposer d abord.')
    }
    if (type === 'Emprunt' && aDejaDemandeEmpruntEnCours(demandes, backendLivre.id, backendLivre.titre || book.titre)) {
      throw new Error('Une demande est deja en cours de traitement pour ce livre.')
    }

    if (demoMode) {
      const id = `demo-${type.toLowerCase()}-${Date.now()}`
      const codePrefix = type === 'Emprunt' ? 'EMP' : 'RES'
      const code = `${codePrefix}-DEMO-${Math.floor(Math.random() * 8999 + 1000)}`
      const nouvelle = {
        id,
        backendId: null,
        titre: book.titre,
        auteur: book.auteur,
        livreId: estNombre(book.backendId ?? book.id) ? Number(book.backendId ?? book.id) : null,
        categorie: book.categorie,
        type,
        statut: 'En attente',
        statutBackend: type === 'Emprunt' ? 'en_attente' : 'active',
        code,
        creeLe: new Date().toISOString(),
        dateRetourPrevue: type === 'Emprunt' ? new Date(Date.now() + 14 * 86400000).toISOString() : null,
        prolongationDemandee: false,
        source: 'demo'
      }
      setDemandes((prev) => trierDemandes([nouvelle, ...prev]))
      setNotifications((prev) => [
        {
          id: `n-demo-${Date.now()}`,
          backendId: null,
          type: 'demande',
          canal: 'site',
          statut: 'envoye',
          lu: false,
          titre: demoTemplates?.demandeEnregistree?.titre || 'Demande enregistree',
          message:
            injecterTemplate(demoTemplates?.demandeEnregistree?.message, {
              type: type.toLowerCase()
            }) || `Votre demande ${type.toLowerCase()} a ete creee.`,
          creeLe: new Date().toISOString()
        },
        ...prev
      ])
      setNotificationsNonLues((v) => v + 1)
      return nouvelle
    }

    let code = 'N/A'
    if (type === 'Emprunt') {
      const res = await siteApi.createMyEmprunt({
        livre_id: Number(backendLivre.id),
        mode_retrait: 'sur_place'
      })
      code = res?.code_retrait || code
    } else {
      await siteApi.createMyReservation({ livre_id: Number(backendLivre.id) })
    }

    await chargerEspaceUtilisateur()
    return { code }
  }

  const demanderProlongation = (demandeId) => {
    const cible = demandes.find((item) => item.id === demandeId)
    if (!cible || cible.type !== 'Emprunt' || cible.prolongationDemandee || !estEmpruntActif(cible)) {
      return null
    }

    if (!demoMode) {
      if (!cible.backendId) return null
      return siteApi
        .updateMyEmpruntStatus(cible.backendId, { statut: 'prolongation_demandee' })
        .then(async () => {
          await chargerEspaceUtilisateur()
          return true
        })
    }

    let modifie = false
    const prochainesDemandes = demandes.map((item) => {
      if (
        item.id !== demandeId ||
        item.type !== 'Emprunt' ||
        item.prolongationDemandee ||
        !estEmpruntActif(item)
      ) {
        return item
      }
      modifie = true
      return {
        ...item,
        prolongationDemandee: true,
        statut: item.statut === 'En attente' ? item.statut : 'En attente'
      }
    })

    if (!modifie) return null

    setDemandes(prochainesDemandes)
    setNotifications((prev) => [
      {
        id: `n-local-${Date.now()}`,
        backendId: null,
        type: 'prolongation',
        canal: 'site',
        statut: 'envoye',
        lu: false,
        titre: demoTemplates?.prolongationEnvoyee?.titre || 'Prolongation envoyee',
        message:
          demoTemplates?.prolongationEnvoyee?.message ||
          'Votre demande de prolongation a ete transmise.',
        creeLe: new Date().toISOString()
      },
      ...prev
    ])
    setNotificationsNonLues((v) => v + 1)
    return true
  }

  const annulerDemande = async (demandeId) => {
    const cible = demandes.find((item) => item.id === demandeId)
    if (!cible || !estDemandeAnnulable(cible)) return false

    if (demoMode) {
      setDemandes((prev) =>
        prev.map((item) =>
          item.id === demandeId
            ? {
                ...item,
                statut: 'Terminee',
                statutBackend: item.type === 'Emprunt' ? 'annule' : 'annulee'
              }
            : item
        )
      )
      setNotifications((prev) => [
        {
          id: `n-local-${Date.now()}`,
          backendId: null,
          type: 'annulation',
          canal: 'site',
          statut: 'envoye',
          lu: false,
          titre: demoTemplates?.demandeAnnulee?.titre || 'Demande annulee',
          message:
            injecterTemplate(demoTemplates?.demandeAnnulee?.message, {
              type: cible.type.toLowerCase(),
              code: cible.code
            }) || `Votre demande ${cible.type.toLowerCase()} (${cible.code}) a ete annulee.`,
          creeLe: new Date().toISOString()
        },
        ...prev
      ])
      setNotificationsNonLues((v) => v + 1)
      return true
    }

    if (!cible.backendId) return false
    if (cible.type === 'Emprunt') {
      await siteApi.updateMyEmpruntStatus(cible.backendId, { statut: 'annule' })
    } else {
      await siteApi.updateMyReservationStatus(cible.backendId, { statut: 'annulee' })
    }
    await chargerEspaceUtilisateur()
    return true
  }

  const confirmerReservation = async (demandeId) => {
    const cible = demandes.find((item) => item.id === demandeId)
    if (!cible || !estReservationConfirmable(cible) || !cible.backendId) return false

    if (demoMode) {
      setDemandes((prev) =>
        prev.map((item) =>
          item.id === demandeId
            ? {
                ...item,
                statut: 'Validee',
                statutBackend: 'confirmee'
              }
            : item
        )
      )
      setNotifications((prev) => [
        {
          id: `n-local-${Date.now()}`,
          backendId: null,
          type: 'reservation_confirmee',
          canal: 'site',
          statut: 'envoye',
          lu: false,
          titre: demoTemplates?.reservationConfirmee?.titre || 'Reservation confirmee',
          message:
            injecterTemplate(demoTemplates?.reservationConfirmee?.message, {
              code: cible.code
            }) || `Votre reservation (${cible.code}) a ete confirmee.`,
          creeLe: new Date().toISOString()
        },
        ...prev
      ])
      setNotificationsNonLues((v) => v + 1)
      return true
    }

    await siteApi.updateMyReservationStatus(cible.backendId, { statut: 'confirmee' })
    await chargerEspaceUtilisateur()
    return true
  }

  const marquerNotificationLue = async (id) => {
    if (!id) return
    if (demoMode) {
      setNotifications((prev) =>
        prev.map((n) => (String(n.id) === String(id) ? { ...n, lu: true } : n))
      )
      setNotificationsNonLues((v) => Math.max(0, v - 1))
      return
    }
    const notif = notifications.find((n) => String(n.id) === String(id))
    if (!notif?.backendId || notif.lu) return
    await siteApi.markMyNotificationRead(notif.backendId)
    setNotifications((prev) =>
      prev.map((n) => (String(n.id) === String(id) ? { ...n, lu: true } : n))
    )
    setNotificationsNonLues((v) => Math.max(0, v - 1))
  }

  const marquerToutesNotificationsLues = async () => {
    if (demoMode) {
      setNotifications((prev) => prev.map((n) => ({ ...n, lu: true })))
      setNotificationsNonLues(0)
      return
    }
    await siteApi.markAllMyNotificationsRead({ canal: 'site' })
    setNotifications((prev) => prev.map((n) => ({ ...n, lu: true })))
    setNotificationsNonLues(0)
  }

  const value = {
    utilisateur,
    connexion,
    inscription,
    mettreAJourUtilisateur,
    changerMotDePasse,
    deconnexion,
    demandes,
    notifications,
    notificationsNonLues,
    creerDemande,
    demanderProlongation,
    annulerDemande,
    confirmerReservation,
    marquerNotificationLue,
    marquerToutesNotificationsLues,
    chargement,
    demoMode
  }

  return <ContexteAuth.Provider value={value}>{children}</ContexteAuth.Provider>
}

export const useAuth = () => {
  const ctx = useContext(ContexteAuth)
  if (!ctx) {
    throw new Error('useAuth doit etre utilise dans FournisseurAuth')
  }
  return ctx
}

export const utiliserAuth = useAuth
