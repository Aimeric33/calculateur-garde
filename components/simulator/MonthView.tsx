'use client';
import { useMemo, useRef, useState } from 'react';
import { MOIS, MOISL, eur, fmtPeriod, hm, num, type MonthRow, type Params, type SimResult } from '@/lib/engine';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const monthName = (r: MonthRow) => `${cap(MOISL[r.mo - 1])} ${r.y}`;

/** Bilan d'une période de référence (juin → mai) : sommes et congés payés acquis. */
interface PeriodSum { p: number; first: number; pay: number; ent: number; acq: number }

/**
 * Vue « mois par mois » : graphique de tous les mois du contrat, détail du mois choisi,
 * bilans par période de référence. Le tableau complet reste disponible en dessous.
 */
export default function MonthView({ R, P }: { R: SimResult; P: Params }) {
  const rows = R.rows;
  const C = R.F === 'C';

  // Mois affiché au départ : le mois en cours s'il fait partie du contrat, sinon le premier
  const [sel, setSel] = useState(() => {
    const now = new Date();
    const k = rows.findIndex((r) => r.y === now.getFullYear() && r.mo === now.getMonth() + 1);
    return k >= 0 ? k : 0;
  });
  const i = Math.min(sel, rows.length - 1);
  const r = rows[i];
  const colsRef = useRef<HTMLDivElement>(null);
  const monthRef = useRef<HTMLElement>(null);

  // Cumul des jours acquis dans la période de chaque mois, et bilans par période
  const { cum, periods } = useMemo(() => {
    const cum: number[] = [];
    const periods: PeriodSum[] = [];
    let c = 0;
    rows.forEach((x, k) => {
      let ps = periods[periods.length - 1];
      if (!ps || ps.p !== x.p) { ps = { p: x.p, first: k, pay: 0, ent: 0, acq: 0 }; periods.push(ps); c = 0; }
      c += x.acq; cum.push(c);
      ps.pay += x.pay; ps.ent += x.ent + x.meal; ps.acq += x.acq;
    });
    return { cum, periods };
  }, [rows]);

  // Retenues du mois : congés sans solde (année complète) et heures non faites pendant l'adaptation
  const cut = (x: MonthRow) => (C ? x.ded : 0) + x.adaptDed;
  const max = Math.max(...rows.map((x) => x.pay + cut(x)), R.full) || 1;
  const pct = (v: number) => `${(Math.max(0, v) / max) * 100}%`;
  const hasExtra = rows.some((x) => x.extraPay > 0.005);
  const hasCp = rows.some((x) => x.cpPay > 0.005);
  const hasDed = rows.some((x) => cut(x) > 0.005);
  const many = rows.length > 24;

  const go = (k: number) => {
    const n = Math.max(0, Math.min(rows.length - 1, k));
    setSel(n);
    return n;
  };
  // Flèches gauche / droite dans le graphique : mois précédent / suivant, le focus suit
  const onKey = (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'Home' ? -Infinity : e.key === 'End' ? Infinity : 0;
    if (!d) return;
    e.preventDefault();
    const n = go(Number.isFinite(d) ? i + d : d < 0 ? 0 : rows.length - 1);
    (colsRef.current?.children[n] as HTMLElement | undefined)?.focus();
  };

  const ent = r.ent + r.meal;

  return (
    <div className="mv">
      {/* Graphique */}
      <div className="mv-chart">
        <div className="chart-h">
          <div aria-live="polite"><span>Salaire net versé en {MOISL[r.mo - 1]} {r.y}</span><b>{eur(r.pay, false)}</b></div>
          <ul className="chart-legend">
            <li>Salaire mensualisé</li>
            {hasExtra && <li className="ex">Heures en plus</li>}
            {hasCp && <li className="cp">Congés payés</li>}
            {hasDed && <li className="ded">Retenue</li>}
          </ul>
        </div>
        <div className={'mv-cols' + (many ? ' many' : '')} ref={colsRef} role="listbox" aria-label="Choisir un mois" onKeyDown={onKey}
          style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}>
          {rows.map((x, k) => (
            <button
              key={x.m0}
              type="button"
              role="option"
              aria-selected={k === i}
              tabIndex={k === i ? 0 : -1}
              className="mv-col"
              aria-label={`${monthName(x)} : ${eur(x.pay)}`}
              data-tip={`${cap(MOIS[x.mo - 1])} ${x.y} · ${eur(x.pay)}`}
              style={{ '--h': pct(x.pay), '--d': k } as React.CSSProperties}
              onClick={() => go(k)}
            >
              {cut(x) > 0.005 && <i className="ded" style={{ height: pct(cut(x)) }} />}
              {x.cpPay > 0.005 && <i className="cp" style={{ height: pct(x.cpPay) }} />}
              {x.extraPay > 0.005 && <i className="ex" style={{ height: pct(x.extraPay) }} />}
              <i style={{ height: pct(x.mens - cut(x)) }} />
            </button>
          ))}
          <span className="ref" style={{ bottom: pct(R.full) }}><b>{eur(R.full)} / mois</b></span>
        </div>
        <div className="mv-axis" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}>
          {rows.map((x, k) => (
            <span key={x.m0} className={k === i ? 'on' : undefined}>
              <em>{MOIS[x.mo - 1][0].toUpperCase()}</em>
              {(k === 0 || x.mo === 1) && <b>{x.y}</b>}
            </span>
          ))}
        </div>
      </div>

      {/* Détail du mois choisi */}
      <section className="mv-month" ref={monthRef} aria-live="polite" aria-label={`Détail de ${monthName(r)}`}>
        <header className="mv-mh">
          <button type="button" className="mv-nav" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Mois précédent">
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M7.5 3 4.5 6l3 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <div>
            <h3>{monthName(r)}</h3>
          </div>
          <button type="button" className="mv-nav" onClick={() => go(i + 1)} disabled={i === rows.length - 1} aria-label="Mois suivant">
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M4.5 3 7.5 6l-3 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </header>

        <div className="mv-body">
          {/* Fiche de paie simplifiée */}
          <dl className="mv-slip">
            <div><dt>Salaire mensualisé{r.partial && <small>{r.mensDet}</small>}</dt><dd>{eur(r.mens, false)}</dd></div>
            {r.adaptDed > 0.005 && (
              <div><dt>Retenue · période d'adaptation<small>{hm(r.adaptH)} faites sur {r.adaptDays} jour{r.adaptDays > 1 ? 's' : ''} · {hm(r.adaptMiss)} non faites</small><small>{r.adaptDet}</small></dt><dd className="neg">− {eur(r.adaptDed)}</dd></div>
            )}
            {r.extraLines.length > 0 && (
              <div><dt>Heures en plus{r.extraLines.map((t) => <small key={t}>{t}</small>)}</dt><dd className="pos">{r.extraPay > 0.005 ? `+ ${eur(r.extraPay)}` : '—'}</dd></div>
            )}
            {C && r.ded > 0.005 && (
              <div><dt>Retenue · congés sans solde<small>{r.dedDet}</small>{r.unpaidTxt && <small>{r.unpaidTxt}</small>}</dt><dd className="neg">− {eur(r.ded)}</dd></div>
            )}
            {r.cpPay > 0.005 && (
              <div><dt>Congés payés<small>{C ? '10 % plus favorable que le maintien' : r.cpTxt}</small></dt><dd className="pos">+ {eur(r.cpPay)}</dd></div>
            )}
            <div className="sum"><dt>Salaire net à verser</dt><dd>{eur(r.pay, false)}</dd></div>
            <div><dt>Entretien et repas<small>{r.gardeDays} jour{r.gardeDays > 1 ? 's' : ''} de garde</small></dt><dd>{eur(ent, false)}</dd></div>
            <div className="total"><dt>Total du mois</dt><dd>{eur(r.pay + ent, false)}</dd></div>
          </dl>

          {/* Repères du mois */}
          <div className="mv-facts">
            <div className="mv-fact"><span>Jours de garde</span><b>{r.gardeDays}</b></div>
            <div className="mv-fact"><span>Jours sans accueil</span><b>{r.vacDays}</b>{r.vacTxt.map((t) => <small key={t}>{t}</small>)}</div>
            <div className="mv-fact"><span>Heures prévues</span><b>{hm(r.schedH)}</b><small>{r.majH > 0 ? `dont ${hm(r.majH)} supp.` : "0 h supp."}</small></div>
            <div className="mv-cp">
              <span className="mv-cp-t">Congés payés · jours ouvrables</span>
              <dl>
                <div><dt>Acquis ce mois</dt><dd>{num(r.acq)} j</dd></div>
                <div><dt>Cumul de la période</dt><dd>{num(cum[i])} j</dd></div>
                <div><dt>Disponibles</dt><dd>{num(r.bankBefore || 0)} j</dd></div>
                <div><dt>Pris ce mois</dt><dd>{r.pris || 0} j</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Bilans par période de référence et fin de contrat */}
      <div className="mv-sec">
        <h3>Bilan par période de référence</h3>
        <p>Du 1er juin au 31 mai : la période sur laquelle les congés payés sont acquis.</p>
      </div>
      <div className="mv-periods">
        {periods.map((ps) => (
          <button type="button" key={ps.p} className="mv-period" onClick={() => { go(ps.first); monthRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }} aria-label={`Aller au premier mois de la période ${fmtPeriod(ps.p, P.start, P.end)}`}>
            <span className="mv-pt">{fmtPeriod(ps.p, P.start, P.end)}</span>
            <dl>
              <div><dt>Salaires</dt><dd>{eur(ps.pay)}</dd></div>
              <div><dt>Entretien et repas</dt><dd>{eur(ps.ent)}</dd></div>
              <div className="sum"><dt>Total</dt><dd>{eur(ps.pay + ps.ent)}</dd></div>
            </dl>
            <span className="mv-pf">{num(ps.acq)} j de congés acquis{R.closed[ps.p] ? ` → ${R.closed[ps.p].days} j` : ''}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
