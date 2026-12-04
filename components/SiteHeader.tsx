'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SITE } from '@/lib/site';

/** Logo « calculette-doudou » : une calculette dont l'écran sourit. Même dessin que app/icon.svg. */
export function Logo({ size = 28 }: { size?: number }) {
  const key = { width: 4.2, height: 3.6, rx: 1.4, fill: '#fff8f1' };
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="5" y="2" width="22" height="28" rx="7" fill="var(--copper)" />
      <rect x="8.5" y="5.5" width="15" height="10.5" rx="3.6" fill="#fff8f1" />
      <circle cx="12.9" cy="9.7" r="1.25" fill="var(--navy)" />
      <circle cx="19.1" cy="9.7" r="1.25" fill="var(--navy)" />
      <path d="M13.3 12.3q2.7 2.3 5.4 0" fill="none" stroke="var(--navy)" strokeWidth="1.45" strokeLinecap="round" />
      <circle cx="11" cy="12.6" r="1" fill="#e9a07a" />
      <circle cx="21" cy="12.6" r="1" fill="#e9a07a" />
      <rect x="8.5" y="19" {...key} /><rect x="13.9" y="19" {...key} /><rect x="19.3" y="19" {...key} />
      <rect x="8.5" y="23.8" {...key} /><rect x="13.9" y="23.8" {...key} /><rect x="19.3" y="23.8" {...key} fill="var(--navy)" />
    </svg>
  );
}

const LINKS = [
  { href: '/#calcul', label: 'Ce qui est calculé' },
  { href: '/#fonctionnement', label: 'Comment fonctionne le calcul ?' },
  { href: '/#faq', label: 'Questions' },
];

export default function SiteHeader() {
  const path = usePathname() || '/';
  const [open, setOpen] = useState(false);

  // Fermeture du menu mobile : changement de page ou touche Échap
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);
  // Logo : déjà sur l'accueil, le lien ne naviguerait pas (même adresse) ; on remonte en haut et on retire l'ancre éventuelle
  const goHome = (e: React.MouseEvent) => {
    close();
    if (path !== '/') return;
    e.preventDefault();
    if (location.hash) history.replaceState(null, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return (
    <header className={'site-header' + (open ? ' open' : '')}>
      <div className="in">
        <Link href="/" className="brand" onClick={goHome}><Logo /> {SITE.name}</Link>
        <button
          type="button"
          className="burger"
          aria-expanded={open}
          aria-controls="menu-principal"
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          onClick={() => setOpen((o) => !o)}
        >
          <span /><span /><span />
        </button>
        <div className="menu" id="menu-principal">
          <nav className="nav" aria-label="Navigation principale">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={close}>{l.label}</Link>
            ))}
          </nav>
          <Link href="/simulateur/" className="btn primary big head-cta" onClick={close}>Simuler le salaire gratuitement</Link>
        </div>
      </div>
    </header>
  );
}
