/**
 * Content model for the Nueva Asha CMS.
 *
 * PROTOTYPE NOTE: during the prototype these records are persisted to `data/cms.json`
 * so the foundation can try the admin dashboard without a database. The shapes mirror
 * the PostgreSQL tables in `db/schema.ts`; Phase 5 swaps `lib/cms/store.ts` for Drizzle
 * queries without changing any page or admin component.
 */

export type Status = "draft" | "published";

export type Media = {
  id: string;
  src: string; // local /images/* during the prototype; Cloudinary secure_url in production
  publicId?: string; // Cloudinary public ID (production)
  alt: string;
  source: "existing-site" | "upload";
  note?: string;
};

export type Slide = {
  id: string;
  image: string;
  alt: string;
  heading: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  enabled: boolean;
  status: Status;
  order: number;
  updatedAt: string;
};

export type Project = {
  id: string;
  slug: string;
  legacyPath?: string;
  title: string;
  shortName: string;
  category: string;
  subtitle: string;
  summary: string;
  image: string;
  gallery: string[];
  location: string;
  intro?: { title: string; body: string };
  features: { title: string; body: string }[];
  activities: string[];
  outcomes: string[];
  projectStatus: "ongoing" | "completed" | "planned";
  status: Status;
  order: number;
  publishedAt: string | null;
  seoTitle: string;
  seoDescription: string;
};

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  /** Plain text: blank line = new paragraph, "## " = heading, "- " = list item. Never rendered as HTML. */
  body: string;
  category: string;
  author: string;
  status: Status;
  publishedAt: string | null;
  seoTitle: string;
  seoDescription: string;
  gallery: string[];
  undated?: boolean; // migrated posts had no date on the old site
};

export type Story = {
  id: string;
  slug: string;
  title: string;
  kind: "Beneficiary story" | "Field story" | "Education success" | "Community experience";
  excerpt: string;
  body: string;
  image: string;
  gallery: { src: string; caption: string }[];
  consentRecorded: boolean;
  /** The person featured has read and approved this final text (it is usually edited from a handwritten or spoken account). */
  authorApproved?: boolean;
  sample: boolean;
  status: Status;
  publishedAt: string | null;
};

export type Album = { id: string; slug: string; title: string; category: string; description: string; cover: string; order: number };
export type GalleryImage = { id: string; albumId: string; src: string; alt: string; caption: string; order: number };

export type Partner = {
  id: string;
  name: string;
  category: string;
  description: string;
  website: string;
  logo: string;
  enabled: boolean;
  order: number;
  sample: boolean;
};

export type Scholarship = {
  id: string;
  title: string;
  audience: string;
  amount: number;
  period: string;
  description: string;
  enabled: boolean;
  order: number;
};

export type ScholarshipPage = {
  intro: string;
  objectives: string[];
  impact: string[];
  enquiry: string;
};

export type Subscriber = {
  id: string;
  email: string;
  status: "pending" | "subscribed" | "unsubscribed";
  consentText: string;
  consentAt: string;
  verifiedAt: string | null;
  unsubscribedAt: string | null;
  source: string;
  token: string;
  sample?: boolean;
};

export type ConsentEvent = { id: string; subscriberId: string; type: "consent_given" | "verified" | "unsubscribed"; at: string };

export type Campaign = {
  id: string;
  subject: string;
  body: string;
  status: "draft" | "sent";
  createdAt: string;
  sentAt: string | null;
  recipients: number;
};

/** Sections of a monthly newsletter edition. Beneficiary stories are picked from Stories; the rest are written in the edition. */
export const ISSUE_SECTIONS = {
  project: "Project activities",
  scholarship: "Scholarship updates",
  achievement: "Foundation achievements",
  photo: "Photo stories",
} as const;
export type IssueSection = keyof typeof ISSUE_SECTIONS;

export type IssueItem = {
  id: string;
  section: IssueSection;
  title: string;
  /** Same plain-text format as story bodies. Never rendered as HTML. */
  body: string;
  image: string; // "" = no image
  caption: string;
  link: string; // "" or an internal path / https URL
  order: number;
};

/** A monthly newsletter edition: emailed to verified subscribers and archived on the website. */
export type Issue = {
  id: string;
  slug: string;
  title: string;
  month: string; // YYYY-MM
  intro: string;
  cover: string;
  storyIds: string[];
  items: IssueItem[];
  status: Status;
  publishedAt: string | null;
  sentAt: string | null;
  recipients: number;
  updatedAt: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
  status: "new" | "read";
};

/** Emails that Resend would send. In the prototype they are recorded here instead of being delivered. */
export type OutboxEmail = { id: string; to: string; subject: string; text: string; kind: string; createdAt: string; status?: string };

export type AuditEntry = { id: string; at: string; actor: string; action: string; entity: string; detail: string };

export type HomeSectionKey =
  | "about"
  | "whatWeDo"
  | "scholarships"
  | "flagship"
  | "projects"
  | "map"
  | "stories"
  | "updates"
  | "gallery"
  | "partners"
  | "taxBenefit"
  | "sdg"
  | "newsletter"
  | "contact";

export type HomeSection = { key: HomeSectionKey; label: string; enabled: boolean };

/** Impact numbers on the homepage (flagship section): where we are now vs. the goal. Values are display text, e.g. "100", "95%", "21+". */
export type ImpactStat = { id: string; label: string; current: string; target: string; note: string };

export type Cms = {
  version: 1;
  media: Media[];
  slides: Slide[];
  projects: Project[];
  posts: Post[];
  stories: Story[];
  albums: Album[];
  images: GalleryImage[];
  partners: Partner[];
  scholarships: Scholarship[];
  scholarshipPage: ScholarshipPage;
  subscribers: Subscriber[];
  consentEvents: ConsentEvent[];
  campaigns: Campaign[];
  issues: Issue[];
  messages: ContactMessage[];
  outbox: OutboxEmail[];
  audit: AuditEntry[];
  homeSections: HomeSection[];
  impactStats: ImpactStat[];
};
