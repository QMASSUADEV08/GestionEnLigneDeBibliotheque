import demoData from './demoSiteData.json'

const clone = (value) => JSON.parse(JSON.stringify(value))

const buildOnlineCover = (item, index) => {
  const seed = encodeURIComponent(item?.id || `livre-${index + 1}`)
  return `https://picsum.photos/seed/${seed}/640/960`
}

export const demoCatalogue = Array.isArray(demoData?.catalogue)
  ? clone(demoData.catalogue).map((item, index) => ({
      ...item,
      couvertureImage: item?.couvertureImage || buildOnlineCover(item, index)
    }))
  : []

export const creerDemoUtilisateur = (email = '') => {
  const base = demoData?.utilisateur ? clone(demoData.utilisateur) : {}
  if (email) base.email = email
  return base
}

export const creerDemoDemandes = () =>
  Array.isArray(demoData?.demandes) ? clone(demoData.demandes) : []

export const creerDemoNotifications = () =>
  Array.isArray(demoData?.notifications) ? clone(demoData.notifications) : []

export const demoTemplates = demoData?.templates ? clone(demoData.templates) : {}
