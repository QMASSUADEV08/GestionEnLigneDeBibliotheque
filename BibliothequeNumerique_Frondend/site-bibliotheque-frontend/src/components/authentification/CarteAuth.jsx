import '../../styles/components/authentification/CarteAuth.css'
import { Lien } from '../../routeur'

export const CarteAuth = ({ titre, sousTitre, onSubmit, labelBouton, textePied, lienPied }) => {
  return (
    <div className="auth-card reveal">
      <div>
        <h2>{titre}</h2>
        <p>{sousTitre}</p>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const nom = form.get('name')
          const email = form.get('email')
          onSubmit({ name: nom, email })
        }}
      >
        {titre.includes('Creer') && (
          <label>
            Nom complet
            <input name="name" type="text" required placeholder="Votre nom" />
          </label>
        )}
        <label>
          Email institutionnel
          <input name="email" type="email" required placeholder="prenom.nom@uiya.edu" />
        </label>
        <button type="submit" className="btn btn--primary">
          {labelBouton}
        </button>
      </form>
      <div className="auth-card__footer">
        <span>{textePied}</span>
        <Lien to={lienPied.to}>{lienPied.label}</Lien>
      </div>
    </div>
  )
}




