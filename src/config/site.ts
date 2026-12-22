export const site = {
  name: 'Rokko',
  origin: 'https://gorokko.com',
  defaultTitle: 'Rokko. Your AI operator.',
  defaultDescription:
    'Rokko is an AI operator for your business. He helps with messages, scheduling, paperwork and follow-ups. Big moves wait for your yes.',
  demoPath: '/demo/',
  bookingUrl: 'https://links.serviceosllc.com/widget/form/xFqXRCYsiCDGj5hQo6S7',
  calendarPath: '/book/',
  calendarUrl: 'https://links.serviceosllc.com/widget/booking/6goTW1YljKlb3R1fjnNd',
  legalEntity: null,
  analyticsId: null,
  // Paid-traffic funnel (/go/). The discovery page embeds this GHL calendar directly.
  discoveryPath: '/go/discovery/',
  bookedPath: '/go/booked/',
  discoveryCalendarUrl: 'https://links.serviceosllc.com/widget/booking/6goTW1YljKlb3R1fjnNd',
  // Ad tags stay off until Richard supplies the real ids (fail closed: null ships no tag code).
  // googleTagId: 'AW-…' (Google Ads) or 'G-…' (GA4). metaPixelId: numeric Meta pixel id.
  googleTagId: null as string | null,
  metaPixelId: null as string | null,
  // Public contact address, already shown on the /go/ pages.
  contactEmail: 'rich@serviceosllc.com',
  publicSecurityContact: null,
  pricingApproved: false,
  proofApproved: false,
  legalApproved: false,
} as const;

// Legal links for every footer, and for the site's own /privacy/, /terms/ and /sms-terms/ pages.
// The GHL booking and demo forms link to these same ServiceOS LLC policies, which have named
// GoRokko since 2026-11-24.
export const funnelLegalLinks: { label: string; href: string }[] | null = [
  { label: 'Privacy policy', href: 'https://serviceosllc.com/privacy' },
  { label: 'Terms of service', href: 'https://serviceosllc.com/terms' },
  { label: 'SMS terms', href: 'https://serviceosllc.com/sms-terms' },
];

export const indexedRoutes = [
  '/',
  '/product/',
  '/use-cases/',
  '/use-cases/owner-operations/',
  '/use-cases/ai-receptionist/',
  '/use-cases/speed-to-lead/',
  '/use-cases/no-show-rescheduling/',
  '/use-cases/sales-to-operations/',
  '/for/',
  '/for/home-inspectors/',
  '/resources/',
  '/about/',
  '/demo/',
  '/book/',
] as const;
