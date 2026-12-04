import Link from 'next/link';
import {
  DD, EXAMPLE, M, MOIS, MOISL, WEEKDAYS, Y, buildParams, dayOf, eur, fmtDate, num, simulate, slotHours, wd,
} from '@/lib/engine';
import HowItWorks, { type HowStep } from '@/components/home/HowItWorks';
import Bento from '@/components/home/Bento';
import Faq from '@/components/home/Faq';
import Odometer from '@/components/home/Odometer';
import { appLd, ldScript, websiteLd } from '@/lib/jsonld';

// Délai d'animation propre à chaque élément (index utilisé par le CSS)
const d = (i: number) => ({ '--d': i }) as React.CSSProperties;

// Tous les chiffres de la page sont calculés au build avec le même moteur que le simulateur.
const P = buildParams(EXAMPLE);
const R = simulate(P, 'I');
// Année affichée : la première année civile complète du contrat d'exemple
const YR = Y(P.start) + 1;
const year = R.rows.filter((r) => r.y === YR);
const juin = year.find((r) => r.mo === 6)!;
const maxPay = Math.max(...year.map((r) => r.pay));
const yearTotal = year.reduce((a, r) => a + r.pay, 0);
const cp = R.closed[YR]; // période de référence juin YR-1 → mai YR
const fin = R.iccp + R.reg + R.rupture;
// Indemnités : premier mois de l'année affichée, et total sur le contrat
const ind = year[0];
const indTot = R.rows.reduce((a, r) => a + r.ent + r.meal, 0);
const shortDate = (n: number) => `${DD(n)} ${MOIS[M(n) - 1]}`;
const hhmm = (t: string) => t.replace(':', 'h');

// Semaines de l'année affichée (à partir de son premier lundi) : accueil ou congés
const jan1 = dayOf(YR, 1, 1);
const monday0 = jan1 + ((8 - wd(jan1)) % 7);
const weeks = Array.from({ length: 52 }, (_, i) => {
  const day = monday0 + 7 * i;
  return P.vac.some((v) => day >= v.a && day <= v.b);
});

// Planning de l'exemple, positionné sur une journée de 7 h à 19 h
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const plan = WEEKDAYS.filter(([i]) => EXAMPLE.days[i][0]).map(([i, label]) => {
  const [, a, b] = EXAMPLE.days[i];
  return { label: label.slice(0, 3) + '.', a, b, h: slotHours(EXAMPLE.days[i]), l: ((toMin(a) - 420) / 720) * 100, w: ((toMin(b) - toMin(a)) / 720) * 100 };
});

const STEPS: HowStep[] = [
  {
    t: 'Le contrat',
    d: "Dates de début et de fin, taux horaire net et taux de majoration. Un exemple pré-rempli vous permet de tester l'outil en un clic.",
    panel: {
      title: 'Le contrat', tag: 'Étape 1',
      rows: [
        { k: 'Début du contrat', v: fmtDate(P.start) },
        { k: 'Fin du contrat', v: fmtDate(P.end) },
        { k: 'Salaire horaire net', v: eur(EXAMPLE.rate) },
        { k: 'Heures au-delà de 45 h', v: `+ ${EXAMPLE.maj} %` },
      ],
      foot: `Durée du contrat : ${R.rows.length} mois`,
    },
  },
  {
    t: 'Le planning',
    d: "Saisissez les horaires d'accueil jour par jour. Si le rythme change (rentrée scolaire, temps partiel), ajoutez un nouveau planning avec sa date d'effet.",
    panel: {
      title: 'Le planning de la semaine', tag: 'Étape 2',
      rows: plan.map((p) => ({ k: p.label, v: `${hhmm(p.a)} – ${hhmm(p.b)}`, tag: `${num(p.h)} h` })),
      foot: `Total : ${num(R.H)} h par semaine`,
    },
  },
  {
    t: 'Les congés',
    d: "Indiquez vos semaines d'absence et de congés par an. Le simulateur détermine seul s'il s'agit d'une année complète ou incomplète.",
    panel: {
      title: `Les congés en ${YR}`, tag: 'Étape 3',
      rows: P.vac.filter((v) => Y(v.a) === YR).slice(0, 5).map((v) => ({
        k: `${shortDate(v.a)} → ${shortDate(v.b)}`, v: '', tag: `${Math.ceil((v.b - v.a + 1) / 7)} sem.`,
      })),
      foot: `${EXAMPLE.vacWeeks} semaines par an → année incomplète, ${R.weeks} semaines d'accueil`,
    },
  },
  {
    t: 'Les indemnités',
    d: "Indiquez l'indemnité d'entretien et, si vous ne fournissez pas les repas, l'indemnité de repas. Elles sont dues pour chaque jour d'accueil.",
    panel: {
      title: 'Les indemnités', tag: 'Étape 4',
      rows: [
        { k: 'Entretien', v: `${eur(EXAMPLE.ent)} / jour` },
        { k: 'Repas', v: EXAMPLE.meal > 0 ? `${eur(EXAMPLE.meal)} / jour` : 'Fournis par les parents' },
        { k: `Jours d'accueil en ${MOISL[ind.mo - 1].toLowerCase()} ${ind.y}`, v: `${ind.gardeDays} j` },
        { k: `Indemnités de ${MOISL[ind.mo - 1].toLowerCase()}`, v: eur(ind.ent + ind.meal) },
      ],
      foot: `Indemnités sur ${R.rows.length} mois : ${eur(indTot)}`,
    },
  },
  {
    t: 'Le résultat',
    d: 'Obtenez le calendrier complet des salaires mois par mois, le détail des congés payés et du solde de tout compte, exportable en PDF pour échanger avec votre assistante maternelle.',
    panel: {
      title: 'Mois par mois', tag: 'Résultat',
      rows: year.slice(0, 6).map((r) => ({ k: `${MOIS[r.mo - 1]} ${r.y}`, v: eur(r.pay), tag: r.cpPay > 0 ? 'congés payés' : undefined })),
      foot: `Total net sur ${R.rows.length} mois : ${eur(R.grand)}`,
    },
  },
];

const FAQ = [
  {
    q: 'Année complète ou année incomplète : comment savoir ?',
    a: "Tout dépend des semaines où votre enfant n'est pas accueilli. Si vos congés ne dépassent pas les 5 semaines de congés payés de l'assistante maternelle, c'est une année complète : le salaire est mensualisé sur 52 semaines. Au-delà, c'est une année incomplète : il est calculé sur les seules semaines d'accueil. Le simulateur le déduit du nombre de semaines de congés que vous indiquez.",
  },
  {
    q: 'Comment sont payés les congés payés en année incomplète ?',
    a: "Ils s'ajoutent au salaire mensualisé. Selon le contrat, ils sont versés en une fois en juin, lors de la prise principale des congés, ou au fur et à mesure de leur prise. Le simulateur compare le maintien de salaire et la règle des 10 % et retient le montant le plus favorable.",
  },
  {
    q: 'Comment est calculée la régularisation de fin de contrat en année incomplète ?',
    a: "En année incomplète, la régularisation compare les heures réellement travaillées par l'assistante maternelle aux heures déjà payées via la mensualisation. Si la balance est positive, la différence est due dans le solde de tout compte. Le simulateur fait ce bilan sur toute la durée du contrat, à la date de fin de contrat.",
  },
  {
    q: 'Les heures au-delà de 45 heures par semaine sont-elles comptées ?',
    a: 'Oui. Elles sont majorées (10 % dans l’exemple, taux modifiable) et payées chaque mois en plus du salaire mensualisé, selon les heures réellement faites.',
  },
  {
    q: "Comment recalculer le salaire en cas d'avenant (changement d'horaires) ?",
    a: "Saisissez un second planning avec sa date d'application et, si besoin, un nouveau salaire horaire. Le salaire mensualisé est recalculé à partir de cette date et la régularisation de fin de contrat en tient compte.",
  },
  {
    q: 'Le simulateur calcule-t-il les cotisations et le CMG ?',
    a: "Non. Il calcule les montants nets à verser à l'assistante maternelle : salaire, congés payés, indemnités d'entretien et de repas, fin de contrat. Les cotisations et le complément de libre choix du mode de garde sont gérés par Pajemploi et la CAF.",
  },
  {
    q: 'Les résultats ont-ils une valeur officielle ?',
    a: 'Non, ils sont indicatifs. Les calculs suivent la convention collective des particuliers employeurs (IDCC 3239). Pour un cas particulier, demandez confirmation au Relais Petite Enfance ou à Pajemploi.',
  },
  {
    q: 'Mes informations sont-elles enregistrées ?',
    a: "Non. Tout est calculé dans votre navigateur et rien n'est envoyé sur un serveur. Vos paramètres sont simplement gardés en mémoire dans le navigateur pour vous éviter de tout ressaisir.",
  },
];

const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
};

export default function Home() {
  return (
    <>
      {/* Héros */}
      <section className="hero">
        <div className="shell">
          <div className="hero-copy">
            <h1>Calculateur de salaire d&apos;assistante maternelle, <em>mois par mois</em></h1>
            <p className="lead">Calculez gratuitement le salaire net de votre assmat sur toute la durée du contrat. Mensualisation, congés payés, indemnités d&apos;entretien et solde de tout compte sont détaillés et expliqués, ligne par ligne.</p>
            <div className="ctas">
              <Link href="/simulateur/" className="btn primary big">Simuler le salaire gratuitement</Link>
              <a href="#fonctionnement" className="btn big">Comment fonctionne le calcul ?</a>
            </div>
            <ul className="hero-meta">
              <li>Sans inscription</li>
              <li>Données gardées dans votre navigateur</li>
            </ul>
            <p className="hero-warn"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M8 7v4.2M8 4.6v.1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg><span><b>Simulation indicative.</b> Les calculs suivent la convention collective IDCC 3239, mais n&apos;ont pas de valeur officielle. En cas de doute, vérifiez auprès de Pajemploi ou de votre Relais Petite Enfance.</span></p>
          </div>

          <div className="visual">
            <div className="visual-bg">
              <div className="chart" aria-label={`Salaire net versé chaque mois en ${YR} : ${eur(R.full)} par mois, et ${eur(juin.pay)} en juin avec les congés payés.`} role="img">
                <div className="chart-h">
                  <div><span>Salaire net versé en {YR}</span><b><Odometer value={eur(yearTotal)} delay={0.35} /></b></div>
                  <ul className="chart-legend">
                    <li>Salaire mensualisé</li>
                    <li className="cp">Congés payés</li>
                  </ul>
                </div>
                <div className="cols">
                  {year.map((r, i) => (
                    <div
                      key={r.mo}
                      className={'col' + (r.cpPay > 0 ? ' has-cp' : '')}
                      data-tip={`${MOISL[r.mo - 1].replace(/^./, (c) => c.toUpperCase())} : ${eur(r.pay)}`}
                      style={{ ...d(i), '--h': `${(r.pay / maxPay) * 100}%` } as React.CSSProperties}
                    >
                      {r.cpPay > 0 && <i className="cp" style={{ height: `${(r.cpPay / maxPay) * 100}%` }} />}
                      <i style={{ height: `${((r.pay - r.cpPay) / maxPay) * 100}%` }} />
                    </div>
                  ))}
                  <span className="ref" style={{ bottom: `${(R.full / maxPay) * 100}%` }}><b>{eur(R.full)} / mois</b></span>
                  <span className="cp-tag" style={{ left: `${(5.5 / 12) * 100}%` }}>Juin : + {eur(juin.cpPay)}<small>de congés payés</small></span>
                </div>
                <div className="months">{year.map((r) => <span key={r.mo} className={r.cpPay > 0 ? 'hl' : undefined}>{MOIS[r.mo - 1].slice(0, 1).toUpperCase()}</span>)}</div>
              </div>
            </div>
            <div className="slip" aria-label="Exemple de résultat">
              <div className="slip-h"><b>Exemple de contrat</b><span className="tag">Année incomplète · {R.weeks} sem.</span></div>
              <dl>
                <dt>Planning</dt><dd>{num(R.H)} h / semaine</dd>
                <dt>Salaire mensualisé</dt><dd>{eur(R.full)}</dd>
                <dt>Congés payés, versés en juin {YR}</dt><dd>+ {eur(juin.cpPay)}</dd>
                <dt>Fin de contrat</dt><dd>{eur(fin)}</dd>
                <dt className="sum">Total net sur {R.rows.length} mois</dt><dd className="sum">{eur(R.grand)}</dd>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Fonctionnalités */}
      <section className="sec" id="calcul">
        <div className="shell">
          <div className="sec-head">
            <h2>Calcul du salaire d&apos;une assistante maternelle : <em>chaque montant expliqué.</em></h2>
            <p>Vérifiez précisément l&apos;origine de chaque euro versé à votre assmat, de la mensualisation initiale jusqu&apos;à la rupture du contrat.</p>
          </div>
          <Bento>
            <article className="fcard">
              <h3>Mensualisation : année complète ou incomplète</h3>
              <p>Le type de contrat est automatiquement déduit de vos semaines de congés. Le salaire mensualisé net est calculé sur 52 semaines (année complète) ou sur les semaines d&apos;accueil réel (année incomplète), indemnités d&apos;entretien et de repas comprises.</p>
              <div className="demo" aria-hidden="true">
                <div className="demo-h">Année {YR}<span className="tag">Année incomplète</span></div>
                <div className="weeks">{weeks.map((v, i) => <i key={i} className={v ? "v" : undefined} style={d(i)} />)}</div>
                <div className="legend"><span>Accueil · {R.weeks} sem.</span><span className="v">Congés · {EXAMPLE.vacWeeks} sem.</span></div>
                <div className="formula">{num(R.H)} h × {R.weeks} sem. ÷ 12 × {eur(EXAMPLE.rate)} = <b>{eur(R.full)} par mois</b></div>
              </div>
            </article>

            <article className="fcard">
              <h3>Calcul des congés payés de l&apos;assmat</h3>
              <p>Suivez les jours de congés payés acquis mois par mois. En année incomplète, le simulateur compare automatiquement le maintien de salaire et la règle des 10 % pour retenir le montant le plus favorable, selon les 3 modes de paiement légaux.</p>
              {cp && (
                <div className="demo" aria-hidden="true">
                  <div className="demo-h">Période juin {YR - 1} – mai {YR}<span className="tag n">Versés en juin {YR}</span></div>
                  <div className={'cmp ' + (cp.maint >= cp.dix ? 'tip-l' : 'tip-r')}>
                    <div className={cp.maint >= cp.dix ? 'win' : undefined}><span>Maintien de salaire</span><b>{eur(cp.maint)}</b></div>
                    <div className={cp.dix > cp.maint ? 'win' : undefined}><span>Règle des 10 %</span><b>{eur(cp.dix)}</b></div>
                  </div>
                  <div className="formula">Le plus favorable est retenu : <b>{eur(cp.value)}</b></div>
                </div>
              )}
            </article>

            <article className="fcard">
              <h3>Planning, heures majorées et jours fériés</h3>
              <p>Les heures supplémentaires au-delà de 45 h par semaine sont majorées et payées au réel chaque mois, tout comme les jours fériés travaillés (et le 1er mai payé double). Un changement de planning ? Ajoutez de nouvelles conditions en cours de contrat.</p>
              <div className="demo" aria-hidden="true">
                <div className="plan" data-scan>
                  {plan.map((p, i) => (
                    <div key={p.label} data-scan-row data-l={p.l} data-w={p.w} style={{ ...d(i), '--l': p.l, '--w': p.w } as React.CSSProperties}>
                      <span>{p.label}</span>
                      <span className="track"><i style={{ left: `${p.l}%`, width: `${p.w}%` }} /></span>
                      <span data-odometer-element data-value={`${num(p.h)} h`}>{`${num(p.h)} h`}</span>
                    </div>
                  ))}
                </div>
                <div className="formula">Semaine : <b>{num(R.H)} h</b> · majoration au-delà de 45 h</div>
              </div>
            </article>

            <article className="fcard">
              <h3>Fin de contrat et solde de tout compte</h3>
              <p>Anticipez le coût réel de la fin de contrat : indemnité compensatrice de congés payés non pris, régularisation de salaire en année incomplète, indemnité de rupture (1/80e du total des salaires bruts).</p>
              <div className="demo" aria-hidden="true">
                <div className="demo-h">Fin au {fmtDate(P.end)}<span className="tag g">À verser en plus</span></div>
                <ul className="lines" data-odometer-group>
                  <li style={d(0)}><span className="k"><i className="c">CP</i>Congés non pris</span><span className="v" data-odometer-element data-value={eur(R.iccp)}>{eur(R.iccp)}</span></li>
                  <li style={d(1)}><span className="k"><i>h</i>Régularisation des heures</span><span className="v" data-odometer-element data-value={eur(R.reg)}>{eur(R.reg)}</span></li>
                  <li style={d(2)}><span className="k"><i className="g">€</i>Indemnité de rupture</span><span className="v" data-odometer-element data-value={eur(R.rupture)}>{eur(R.rupture)}</span></li>
                  <li className="tot" style={d(3)}><span className="k">Total</span><span className="v" data-odometer-element data-value={eur(fin)}>{eur(fin)}</span></li>
                </ul>
              </div>
            </article>
          </Bento>
        </div>
      </section>

      {/* Comment ça marche */}
      <section className="dark" id="fonctionnement">
        <div className="shell">
          <div className="sec-head">
            <h2>Simulez votre contrat d&apos;assistante maternelle, <em>en 4 étapes.</em></h2>
            <p>Quatre blocs rapides à remplir, dans l&apos;ordre exact de votre contrat de travail. L&apos;échéancier se met à jour instantanément à chaque modification.</p>
          </div>
          <HowItWorks steps={STEPS} />
        </div>
      </section>

      {/* FAQ */}
      <section className="sec" id="faq">
        <div className="shell faq">
          <div className="faq-head">
            <h2>Questions fréquentes <em>sur le salaire d&apos;une assmat.</em></h2>
            <p>Une autre question ? Le Relais Petite Enfance de votre commune peut vous répondre. Vous trouverez aussi des réponses sur le site de <a href="https://www.urssaf.fr/accueil/services/services-particuliers/service-pajemploi.html" target="_blank" rel="noopener noreferrer">Pajemploi</a>.</p>
            <Link href="/simulateur/" className="btn primary big">Simuler le salaire gratuitement</Link>
          </div>
          <Faq items={FAQ} />
        </div>
        <script {...ldScript(faqLd)} />
        <script {...ldScript(websiteLd)} />
        <script {...ldScript(appLd)} />
      </section>
    </>
  );
}
