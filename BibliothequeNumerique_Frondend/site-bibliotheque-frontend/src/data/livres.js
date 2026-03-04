import livresData from './livres.json'

export const categories = Array.isArray(livresData?.categories) ? livresData.categories : []
export const livres = Array.isArray(livresData?.livres) ? livresData.livres : []
