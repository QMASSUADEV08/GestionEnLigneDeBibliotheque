import '../../styles/components/livres/CarteLivre.css'
import { Lien } from '../../routeur'

export const CarteLivre = ({ livre }) => {
  const imageUrl = livre.couvertureImage || `https://picsum.photos/seed/${livre.id}/280/410`
  const categorieClass = `book-simple__category--${(livre.categorie || '')
    .toLowerCase()
    .replace(/&/g, 'et')
    .replace(/\s+/g, '-')}`

  return (
    <Lien to={`/livres/${livre.id}`} className="book-simple reveal">
      <div className="book-simple__cover-wrap">
        <img
          src={imageUrl}
          alt={`Couverture du livre ${livre.titre}`}
          className="book-simple__cover"
          loading="lazy"
        />
      </div>
      <div className="book-simple__body">
        <h4>{livre.titre}</h4>
        <p>{livre.auteur}</p>
        <span className={`book-simple__category ${categorieClass}`}>{livre.categorie}</span>
      </div>
    </Lien>
  )
}




