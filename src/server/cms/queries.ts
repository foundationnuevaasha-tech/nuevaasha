import { getCms } from "./store";

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;
const byDateDesc = <T extends { publishedAt: string | null }>(a: T, b: T) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "");

/** Public-facing queries: only published / enabled content ever leaves these helpers. */

export async function getSlides() {
  const { slides } = await getCms();
  return slides.filter((s) => s.enabled && s.status === "published").sort(byOrder);
}

export async function getProjects() {
  const { projects } = await getCms();
  return projects.filter((p) => p.status === "published").sort(byOrder);
}

export async function getProject(slug: string) {
  return (await getProjects()).find((p) => p.slug === slug) ?? null;
}

export async function getPosts() {
  const { posts } = await getCms();
  return posts.filter((p) => p.status === "published").sort(byDateDesc);
}

export async function getPost(slug: string) {
  return (await getPosts()).find((p) => p.slug === slug) ?? null;
}

export async function getStories() {
  const { stories } = await getCms();
  return stories.filter(storyCleared).sort(byDateDesc);
}

export async function getStory(slug: string) {
  return (await getStories()).find((s) => s.slug === slug) ?? null;
}

/** A story may appear publicly (on its own or in a newsletter) only when published, consented and approved by its author. */
export const storyCleared = (s: { status: string; consentRecorded: boolean; authorApproved?: boolean; sample: boolean }) =>
  s.status === "published" && (s.sample || (s.consentRecorded && !!s.authorApproved));

export async function getIssues() {
  const { issues } = await getCms();
  return issues.filter((i) => i.status === "published").sort((a, b) => b.month.localeCompare(a.month));
}

/** A published edition with its stories resolved; stories that aren't cleared for publication are left out. */
export async function getIssue(slug: string) {
  const issue = (await getIssues()).find((i) => i.slug === slug);
  if (!issue) return null;
  const { stories } = await getCms();
  return { issue, stories: issue.storyIds.map((id) => stories.find((s) => s.id === id)).filter((s) => !!s && storyCleared(s)) as typeof stories };
}

export async function getGallery() {
  const { albums, images } = await getCms();
  return albums.sort(byOrder).map((a) => ({ ...a, images: images.filter((i) => i.albumId === a.id).sort(byOrder) }));
}

export async function getPartners() {
  const { partners } = await getCms();
  return partners.filter((p) => p.enabled).sort(byOrder);
}

export async function getScholarships() {
  const { scholarships, scholarshipPage } = await getCms();
  return { programmes: scholarships.filter((s) => s.enabled).sort(byOrder), page: scholarshipPage };
}

export async function getImpactStats() {
  return (await getCms()).impactStats;
}

export async function getHomeSections() {
  return (await getCms()).homeSections;
}


