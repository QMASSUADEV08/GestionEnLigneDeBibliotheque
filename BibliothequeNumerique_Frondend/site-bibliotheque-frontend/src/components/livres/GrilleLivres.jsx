import '../../styles/components/livres/GrilleLivres.css'
import { CarteLivre } from './CarteLivre'

export const GrilleLivres = ({ livres }) => {
  if (!livres.length) {
    return <p className="empty">Aucun livre ne correspond a vos criteres.</p>
  }

  return (
    <div className="grid grid--four grid--books">
      {livres.map((livre) => (
        <CarteLivre key={livre.id} livre={livre} />
      ))}
    </div>
  )
}




