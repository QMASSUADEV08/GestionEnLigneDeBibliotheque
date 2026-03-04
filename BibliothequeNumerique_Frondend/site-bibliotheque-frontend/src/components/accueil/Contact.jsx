import '../../styles/components/accueil/Contact.css'
import { EnteteSection } from '../commun/EnteteSection'

export const Contact = () => {
  const soumettreContact = (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const nom = String(form.get('nom') || '').trim()
    const email = String(form.get('email') || '').trim()
    const telephone = String(form.get('telephone') || '').trim()
    const message = String(form.get('message') || '').trim()
    const sujet = encodeURIComponent('Demande d accompagnement - Bibliotheque UIYA')
    const corps = encodeURIComponent(
      `Nom: ${nom}\nEmail: ${email}\nTelephone: ${telephone}\n\nMessage:\n${message}`
    )
    window.location.href = `mailto:contact@uiya.edu?subject=${sujet}&body=${corps}`
  }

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

        <form className="contact-free__form reveal" onSubmit={soumettreContact}>
          <label>
            Nom complet
            <input name="nom" type="text" placeholder="Votre nom" required />
          </label>
          <label>
            Email
            <input name="email" type="email" placeholder="prenom.nom@uiya.edu" required />
          </label>
          <label>
            Telephone
            <input name="telephone" type="text" placeholder="+225 00 00 00 00 00" />
          </label>
          <label>
            Message
            <textarea name="message" rows="4" placeholder="Expliquez votre besoin" required />
          </label>
          <button type="submit" className="btn btn--primary">
            Envoyer le message
          </button>
        </form>
      </div>
    </section>
  )
}
