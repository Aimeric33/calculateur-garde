import Link from 'next/link';
import { SITE } from '@/lib/site';
import { Logo } from './SiteHeader';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="in">
        <div className="f-brand">
          <Link href="/" className="brand"><Logo size={24} /> {SITE.name}</Link>
          <p>Calculateur gratuit du salaire d&apos;une assistante maternelle : mensualisation, congés payés, indemnités d&apos;entretien et fin de contrat, selon la convention collective IDCC 3239. Résultats indicatifs, calculés dans votre navigateur.</p>
        </div>
        <nav className="f-col" aria-label="Simulateur">
          <b>Simulateur</b>
          <Link href="/simulateur/">Simuler le salaire gratuitement</Link>
          <Link href="/#calcul">Ce qui est calculé</Link>
          <Link href="/#fonctionnement">Comment fonctionne le calcul ?</Link>
          <Link href="/#faq">Questions fréquentes</Link>
        </nav>
        <nav className="f-col" aria-label="Informations">
          <b>Informations</b>
          <Link href="/mentions-legales/">Mentions légales</Link>
        </nav>
      </div>
      <div className="in f-bottom">© {new Date().getFullYear()} {SITE.name}</div>
    </footer>
  );
}
