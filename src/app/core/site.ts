// Shared site data — content taken from nuevaasha.org

export const ORIGINAL = 'https://www.nuevaasha.org';

export const contact = {
  phone: '+91 87091 24026',
  phoneHref: 'tel:+918709124026',
  email: 'admin@nuevaasha.org',
  address: '2nd Floor, Badal Market, Yadav Colony, Digha Ghat, Patna, Bihar - 800011',
  instagram: 'https://www.instagram.com/nuevaashafoundation',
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
