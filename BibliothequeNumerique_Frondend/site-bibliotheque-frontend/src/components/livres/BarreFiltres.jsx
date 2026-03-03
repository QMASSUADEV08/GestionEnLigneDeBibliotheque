import '../../styles/components/livres/BarreFiltres.css'
import { categories } from '../../data/livres'

export const BarreFiltres = ({
  recherche,
  setRecherche,
  categorie,
  setCategorie,
  statut,
  setStatut,
  nbResultats
}) => {
  const reinitialiser = () => {
    setRecherche('')
    setCategorie('')
    setStatut('')
  }

  return (
    <div className="filter-bar reveal">
      <div className="filter-bar__field">
        <label>Recherche</label>
        <input
          value={recherche}
          onChange={(event) => setRecherche(event.target.value)}
          placeholder="Titre, auteur, mot-cle"
        />
      </div>
      <div className="filter-bar__field">
        <label>Categorie</label>
        <select value={categorie} onChange={(event) => setCategorie(event.target.value)}>
          <option value="">Toutes</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
      <div className="filter-bar__field">
        <label>Disponibilite</label>
        <select value={statut} onChange={(event) => setStatut(event.target.value)}>
          <option value="">Toutes</option>
          <option value="Disponible">Disponible</option>
          <option value="Limite">Limite</option>
        </select>
      </div>
      <div className="filter-bar__meta">
        <span>{nbResultats} resultat(s)</span>
        <button type="button" className="btn btn--ghost" onClick={reinitialiser}>
          Reinitialiser
        </button>
      </div>
    </div>
  )
}




