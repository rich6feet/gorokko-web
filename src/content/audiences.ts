// Who Rokko is for: the rows on /for/. Contractors and home inspectors have their own pages; the
// other kinds of business are the ones in the homepage picker (src/content/home-kinds.json).
// Keep claims fail-closed: no integrations, prices, or results that are not approved in config/site.ts.

export type Audience = {
  title: string;
  short: string;
  href: string;
};

export const audiences: Audience[] = [
  {
    title: 'Contractors and home-service teams',
    short: 'HVAC, plumbing, electrical, roofing, remodeling. Keep the office and the crew on the same page.',
    href: '/use-cases/',
  },
  {
    title: 'Home inspectors',
    short: 'Buyer’s inspections and insurance inspections. Book it, get it signed and paid, deliver the report, and remind the client before the form ages out.',
    href: '/for/home-inspectors/',
  },
  {
    title: 'Salons, restaurants, property offices, and venues',
    short: 'Pick your kind of business and see a few sample jobs you could hand him.',
    href: '/#who',
  },
];
