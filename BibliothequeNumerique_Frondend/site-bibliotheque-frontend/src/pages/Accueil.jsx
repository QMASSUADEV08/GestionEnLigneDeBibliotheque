import { Banniere } from '../components/accueil/Banniere'
import { APropos } from '../components/accueil/APropos'
import { LivresVedettes } from '../components/accueil/LivresVedettes'
import { PointsForts } from '../components/accueil/PointsForts'
import { Processus } from '../components/accueil/Processus'
import { Statistiques } from '../components/accueil/Statistiques'
import { Temoignages } from '../components/accueil/Temoignages'
import { Contact } from '../components/accueil/Contact'
import { AppelAction } from '../components/accueil/AppelAction'

export const Accueil = () => {
  return (
    <main>
      <Banniere />
      <APropos />
      <LivresVedettes />
      <PointsForts />
      <Processus />
      <Statistiques />
      <Temoignages />
      <Contact />
      <AppelAction />
    </main>
  )
}




