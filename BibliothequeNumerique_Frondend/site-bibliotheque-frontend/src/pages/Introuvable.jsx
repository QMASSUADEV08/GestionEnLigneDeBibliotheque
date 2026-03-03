import '../styles/pages/Introuvable.css'
import { Lien } from '../routeur'

export const Introuvable = () => {
  return (
    <main className="section">
      <h2>Page introuvable</h2>
      <p>La page que vous recherchez nexiste pas.</p>
      <Lien to="/" className="btn btn--primary">
        Retour a l accueil
      </Lien>
    </main>
  )
}




