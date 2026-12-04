import { SITE } from './site';

/** Données structurées schema.org, construites à partir de l'identité du site (URL comprise). */
const url = (path = '/') => new URL(path, SITE.url).toString();

/** Le site : aide Google à afficher « Nounou Calculette » comme nom du site dans les résultats. */
export const websiteLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE.name,
  url: url(),
  inLanguage: 'fr-FR',
  description: SITE.description,
};

/** L'outil de calcul : application web gratuite, utilisable dans le navigateur. */
export const appLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: SITE.name,
  url: url('/simulateur/'),
  description: SITE.description,
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'Tous (navigateur web)',
  browserRequirements: 'Nécessite JavaScript',
  inLanguage: 'fr-FR',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
};

/** Balise <script> JSON-LD prête à insérer. */
export const ldScript = (data: object) => ({ type: 'application/ld+json', dangerouslySetInnerHTML: { __html: JSON.stringify(data) } });
