import type { Metadata } from 'next';
import Simulator from '@/components/simulator/Simulator';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: { absolute: `${SITE.name} | ${SITE.tagline}` },
  description: SITE.description,
  alternates: { canonical: '/simulateur/' },
};

export default function SimulateurPage() {
  return <Simulator />;
}
