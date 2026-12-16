// Shared site data — content taken from nuevaasha.org

export const ORIGINAL = 'https://www.nuevaasha.org';

export const contact = {
  phone: '+91 87091 24026',
  phoneHref: 'tel:+918709124026',
  email: 'admin@nuevaasha.org',
  address: '2nd Floor, Badal Market, Yadav Colony, Digha Ghat, Patna, Bihar - 800011',
  instagram: 'https://www.instagram.com/nuevaashafoundation',
};

/**
 * What Google Maps searches for. Google doesn't know "Badal Market" (it lands in the wrong area),
 * but this finds Yadav Colony, Digha Ghat. If the office is ever added to Google Maps, use its name here.
 */
const MAP_QUERY = encodeURIComponent('Yadav Colony, Digha Ghat, Patna, Bihar 800011');
/** Exact office location (from the Google Maps "Embed a map" share code). */
const OFFICE = { lat: 25.647066, lng: 85.084251 };
export const map = {
  /** Google Maps share-embed of the office pin (no API key needed). Allowed in the CSP frame-src in server.ts. */
  embed:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3596.73057155363!2d85.08425187543963!3d25.647066177423717!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39ed570020d38abb%3A0x483e991335cecf18!2sBienestar%20Solutions%20Pvt%20Ltd!5e0!3m2!1sen!2sus!4v1797416920269!5m2!1sen!2sus',
  /** Opens Google Maps (app on phones) at the exact office location, with a Directions button. */
  open: `https://www.google.com/maps/search/?api=1&query=${OFFICE.lat}%2C${OFFICE.lng}`,
  /** Fallback text search if the pin ever needs to change. */
  search: `https://www.google.com/maps/search/?api=1&query=${MAP_QUERY}`,
};

// All routes are local — every page renders inside the new header/footer.
export const links = {
  donate: '/donate',
  blog: '/blog',
  stars2026: '/naf-stars-2026',
  privacy: '/privacy-policy',
  refund: '/refund-policy',
  terms: '/terms-and-conditions',
};

export const bank = {
  accountName: 'Nueva Asha Foundation',
  accountNumber: '551705000061',
  ifsc: 'ICIC0005517',
  branch: 'A N college',
  upi: 'nuevaasha@icici',
  whatsapp: 'https://wa.me/918709124026',
  ceoEmail: 'ceo@nuevaasha.org',
};

export type NavProject = { href: string; name: string; blurb: string; image: string };
