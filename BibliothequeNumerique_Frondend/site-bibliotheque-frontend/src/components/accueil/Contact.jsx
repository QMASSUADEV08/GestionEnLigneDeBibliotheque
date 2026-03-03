import '../../styles/components/accueil/Contact.css'
import { EnteteSection } from '../commun/EnteteSection'

export const Contact = () => {
  return (
    <section className="section contact-section" id="contact">
      <div className="contact-free reveal">
        <div className="contact-free__left reveal">
          <EnteteSection
            sourcil="Contact"
            titre="Parlons de vos besoins documentaires"
            description="Une equipe dediee vous accompagne pour la recherche, la reservation et la formation documentaire."
            variante="signature"
            animer
          />

          <div className="contact-free__infos reveal">
            <div>
              <strong>Adresse</strong>
              <span>Campus UIYA, Yamoussoukro</span>
            </div>
            <div>
              <strong>Email</strong>
              <span>contact@uiya.edu</span>
            </div>
            <div>
              <strong>Telephone</strong>
              <span>+225 01 23 45 67 89</span>
            </div>
          </div>
        </div>

        <form className="contact-free__form reveal">
          <label>
            Nom complet
            <input type="text" placeholder="Votre nom" />
          </label>
          <label>
            Email
            <input type="email" placeholder="prenom.nom@uiya.edu" />
          </label>
          <label>
            Telephone
            <input type="text" placeholder="+225 00 00 00 00 00" />
          </label>
          <label>
            Message
            <textarea rows="4" placeholder="Expliquez votre besoin" />
          </label>
          <button type="button" className="btn btn--primary">
            Envoyer le message
          </button>
        </form>
      </div>
    </section>
  )
}
