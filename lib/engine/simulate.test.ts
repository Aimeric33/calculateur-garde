import { describe, expect, it } from 'vitest';
import { adaptPrefill, buildParams, EXAMPLE, simulate, type FormState } from '@/lib/engine';

const round = (x: number) => Math.round(x * 100) / 100;

describe('exemple par défaut (année incomplète, 44 semaines)', () => {
  const P = buildParams(EXAMPLE);
  const R = simulate(P, 'I');

  it('calcule le salaire mensualisé', () => {
    expect(round(R.full)).toBe(616); // 42 h × 44 × 4 ÷ 12
  });
  it('paie le premier mois en entier (début le lundi 3 janvier, premier jour ouvré)', () => {
    expect(round(R.rows[0].mens)).toBe(616);
  });
  it("garde les totaux de l'exemple (non-régression)", () => {
    expect(round(R.grand)).toBe(22462.56);
    expect(round(R.reg)).toBe(112);
  });
});

describe("période d'adaptation (art. 94 : heures non faites déduites du salaire mensualisé)", () => {
  // Deux semaines du 3 au 14 janvier 2028, accueil progressif : 1 h, 2 h, 3 h, 4 h 30, 6 h, puis le planning complet
  const s: FormState = { ...EXAMPLE, adapt: { on: true, end: '2028-01-14', hours: {} } };
  s.adapt.hours = adaptPrefill(s);
  const R = simulate(buildParams(s), 'I');
  const jan = R.rows[0];
  it('propose un accueil progressif sur les jours prévus', () => {
    expect(Object.values(s.adapt.hours)).toEqual([1, 2, 3, 4.5, 6, 9.5, 9.5, 4, 9.5, 9.5]);
  });
  it('déduit les heures non faites au prorata des heures prévues du mois', () => {
    expect(jan.adaptMiss).toBe(25.5); // 84 h prévues − 58,5 h faites
    expect(round(jan.adaptDed)).toBe(88.5); // 616 € × 25,5 h ÷ 177,5 h
    expect(round(jan.pay)).toBe(527.5);
    expect(jan.adaptH).toBe(58.5);
  });
  it('ne touche pas aux mois suivants', () => {
    expect(round(R.rows[1].pay)).toBe(616);
    expect(R.rows[1].adaptDed).toBe(0);
  });
  it("compte les heures faites pour l'acquisition des congés", () => {
    const base = simulate(buildParams(EXAMPLE), 'I').rows[0];
    expect(jan.acq).toBeLessThan(base.acq);
  });
});

describe("adaptation avec plus d'heures que prévu (bilan par semaine)", () => {
  const run = (hours: Record<string, number>) =>
    simulate(buildParams({ ...EXAMPLE, adapt: { on: true, end: '2028-01-07', hours } }), 'I').rows[0];
  it('paie les heures en plus comme heures complémentaires, au taux normal', () => {
    const jan = run({ '2028-01-03': 12.5 }); // 45 h faites sur 42 h prévues
    expect(jan.adaptDed).toBe(0);
    expect(jan.compH).toBe(3);
    expect(round(jan.compPay)).toBe(12); // 3 h × 4 €
    expect(round(jan.pay)).toBe(628);
  });
  it('compense dans la semaine une journée plus courte et une plus longue', () => {
    const jan = run({ '2028-01-03': 7.5, '2028-01-04': 11.5 }); // − 2 h puis + 2 h
    expect(jan.adaptDed).toBe(0);
    expect(jan.compH).toBe(0);
    expect(round(jan.pay)).toBe(616);
  });
});

describe('adaptation sur des jours hors planning (planning mardi et jeudi)', () => {
  const days = { ...EXAMPLE.days, 1: [false, '08:30', '18:00'], 3: [false, '08:30', '12:30'], 5: [false, '08:30', '18:00'] } as FormState['days'];
  const base: FormState = { ...EXAMPLE, days, adapt: { on: true, end: '2028-01-07', hours: {} } };
  const run = (hours: Record<string, number>) => simulate(buildParams({ ...base, adapt: { ...base.adapt, hours } }), 'I').rows[0];
  it('propose tous les jours de la semaine, accueil progressif sur les jours prévus', () => {
    expect(adaptPrefill(base)).toEqual({ '2028-01-04': 1, '2028-01-06': 2 });
  });
  it('compte les heures faites le lundi et le mercredi dans le bilan de la semaine', () => {
    const jan = run({ '2028-01-03': 2, '2028-01-04': 3, '2028-01-05': 4, '2028-01-06': 6 }); // 15 h sur 19 h
    expect(jan.adaptMiss).toBe(4);
    expect(jan.compH).toBe(0);
    expect(jan.adaptH).toBe(15);
    expect(jan.gardeDays).toBe(10); // 8 mardis et jeudis + lundi 3 et mercredi 5
  });
  it('paie en heures complémentaires ce qui dépasse les heures prévues', () => {
    const jan = run({ '2028-01-03': 3, '2028-01-05': 5 }); // mardi et jeudi complets + 8 h
    expect(jan.adaptDed).toBe(0);
    expect(jan.compH).toBe(8);
    expect(round(jan.compPay)).toBe(32);
  });
});

describe('planning qui change et heures majorées (cas réel, année complète)', () => {
  const two = { 1: [false, '08:30', '18:00'], 2: [true, '08:30', '18:00'], 3: [false, '08:30', '18:00'], 4: [true, '08:30', '18:00'], 5: [false, '08:30', '18:00'], 6: [false, '08:30', '12:30'] } as FormState['days'];
  const full = { 1: [true, '08:30', '18:00'], 2: [true, '08:30', '18:00'], 3: [true, '08:30', '18:00'], 4: [true, '08:30', '18:00'], 5: [true, '08:30', '18:00'], 6: [false, '08:30', '12:30'] } as FormState['days'];
  const s: FormState = {
    ...EXAMPLE, start: '2026-12-07', end: '2029-08-31', rate: 4.5, maj: 10, vacWeeks: 5, ent: 4.79,
    days: two, chg: { on: true, date: '2027-03-01', rate: 3.5, days: full },
    vac: [['2026-12-21', '2027-01-03'], ['2027-04-19', '2027-04-24'], ['2027-08-09', '2027-08-28'], ['2027-12-20', '2027-12-26'],
      ['2028-04-17', '2028-04-22'], ['2028-08-07', '2028-08-26'], ['2028-12-25', '2028-12-31'], ['2029-04-16', '2029-04-21'], ['2029-08-06', '2029-08-25']],
  };
  const R = simulate(buildParams(s), 'C');
  it('mensualise 45 h et paie les heures majorées à part', () => {
    expect(round(R.full)).toBe(682.5);
    const mars = R.rows.find((r) => r.y === 2027 && r.mo === 3)!;
    expect(mars.majH).toBe(10);
    expect(round(mars.majPay)).toBe(38.5);
  });
  it('retrouve le total du PDF envoyé', () => {
    expect(round(R.grand)).toBe(22795.42);
  });
});
