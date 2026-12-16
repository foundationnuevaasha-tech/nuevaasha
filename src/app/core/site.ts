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
export const map = {
  /** Embeddable map (no API key needed). Allowed in the CSP frame-src in server.ts. */
  embed: `https://www.google.com/maps?q=${MAP_QUERY}&z=16&output=embed`,
  /** Opens Google Maps (app on phones) at the address, with a Directions button. */
  open: `https://www.google.com/maps/search/?api=1&query=${MAP_QUERY}`,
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
