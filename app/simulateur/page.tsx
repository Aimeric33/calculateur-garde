import type { Metadata } from 'next';
import Simulator from '@/components/simulator/Simulator';
import { appLd, ldScript } from '@/lib/jsonld';

export const metadata: Metadata = {
  title: 'Simulateur de salaire assistante maternelle',
  description:
    'Simulez le salaire de votre assmat en 4 étapes : contrat, planning, congés, indemnités. Salaire mois par mois, congés payés et fin de contrat, en PDF.',
  alternates: { canonical: '/simulateur/' },
};

export default function SimulateurPage() {
  return (
    <>
      <Simulator />
      <script {...ldScript(appLd)} />
    </>
  );
}
