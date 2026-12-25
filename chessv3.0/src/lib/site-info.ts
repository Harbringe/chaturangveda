// Facts about the academy that search engines and AI assistants read.
// Used by the schema tags, llms.txt, the Markdown homepage and the WebMCP tools.

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://chaturangveda.in';

const PHONE = '+91-75691-94709';
const COUNTRIES = [
  'India', 'United States', 'United Kingdom', 'United Arab Emirates', 'Australia',
  'Singapore', 'New Zealand', 'Netherlands', 'Canada',
];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': ['EducationalOrganization', 'LocalBusiness'],
  '@id': `${SITE_URL}/#organization`,
  name: 'Chaturangveda',
  alternateName: ['Chaturangveda Chess Academy', 'Chaturangveda Online Chess'],
  url: SITE_URL,
  logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png`, width: 200, height: 200 },
  image: `${SITE_URL}/chaturangveda_logo.png`,
  description:
    'Expert online chess coaching for kids by FIDE-rated coaches. Structured 5-level curriculum from beginner to FIDE-rated player. Students across India, USA, UK, UAE, Australia, New Zealand, Netherlands and more.',
  telephone: PHONE,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Hyderabad',
    addressRegion: 'Telangana',
    addressCountry: 'IN',
  },
  geo: { '@type': 'GeoCoordinates', latitude: '17.3850', longitude: '78.4867' },
  areaServed: COUNTRIES.map((name) => ({ '@type': 'Country', name })),
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: PHONE,
    contactType: 'customer service',
    url: `${SITE_URL}/contact`,
    areaServed: ['IN', 'US', 'GB', 'AE', 'SG', 'AU', 'NZ', 'NL', 'CA'],
    availableLanguage: ['English', 'Hindi', 'Telugu'],
  },
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: WEEKDAYS, opens: '09:00', closes: '19:00' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday'], opens: '09:00', closes: '17:00' },
  ],
  sameAs: [
    'https://wa.me/917569194709',
    'https://www.instagram.com/chaturangvedamanojreddy',
  ],
  priceRange: '₹₹',
  currenciesAccepted: 'INR',
  paymentAccepted: 'Cash, Credit Card, Bank Transfer, UPI',
  numberOfEmployees: { '@type': 'QuantitativeValue', minValue: 4 },
  knowsAbout: [
    'Chess coaching', 'FIDE rated chess', 'Tournament preparation',
    'Chess for children', 'Online chess education', 'Chess curriculum development',
  ],
};

/** The public pages. Change `updated` when a page's content really changes. */
export const sitePages = [
  { path: '/', name: 'Home', about: 'Overview of the academy, results and parent reviews', updated: '2026-12-25', priority: 1.0, changeFreq: 'weekly' },
  { path: '/about', name: 'About', about: 'Who runs the academy and how it teaches', updated: '2026-12-25', priority: 0.8, changeFreq: 'monthly' },
  { path: '/book-free-trial', name: 'Book a free trial', about: 'Form to request a free 45-minute class', updated: '2026-12-25', priority: 0.95, changeFreq: 'monthly' },
  { path: '/services', name: 'Classes', about: 'Free trial, group classes and private 1-on-1 coaching', updated: '2026-04-24', priority: 0.9, changeFreq: 'monthly' },
  { path: '/curriculum', name: 'Curriculum', about: 'The five levels, from beginner to FIDE-rated tournament play', updated: '2026-04-26', priority: 0.9, changeFreq: 'monthly' },
  { path: '/coaches', name: 'Coaches', about: 'The coaching team and their experience', updated: '2026-05-09', priority: 0.85, changeFreq: 'monthly' },
  { path: '/blogs', name: 'Blog', about: 'Chess advice for parents and student stories', updated: '2026-04-24', priority: 0.75, changeFreq: 'weekly' },
  { path: '/contact', name: 'Contact', about: 'WhatsApp, phone, business hours and common questions', updated: '2026-12-25', priority: 0.65, changeFreq: 'yearly' },
  { path: '/become-a-coach', name: 'Become a coach', about: 'Application form for chess coaches', updated: '2026-12-25', priority: 0.5, changeFreq: 'yearly' },
] as const;

export const classInfo = [
  'Lessons: live online classes over Zoom, for children aged 5 and above.',
  'Free trial: one full 45-minute class with a FIDE-rated coach, with a level assessment and no obligation.',
  'Group classes: at most 5 students per batch, 2–3 sessions a week.',
  'Private classes: 1-on-1 with a custom curriculum and flexible scheduling.',
  'Curriculum: five levels, from beginner to FIDE-rated tournament preparation.',
  'Contact: phone or WhatsApp +91 75691 94709.',
  'Hours: Monday–Friday 9 AM–7 PM and Saturday 9 AM–5 PM, India time.',
];
