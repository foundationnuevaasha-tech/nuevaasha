import { z } from "zod";
import type { Permission } from "../../shared/rbac";
import { ForbiddenError, requirePermission } from "../auth/session";
import { storyCleared } from "../cms/queries";
import { getCms, mutate, newId, now } from "../cms/store";
import { ISSUE_SECTIONS, type Cms, type Issue, type IssueSection, type Story } from "../../shared/types";
import { sendEmail, siteUrl } from "../email";
import { renderIssueEmail } from "../newsletter";
import { httpsUrl, imageSrc, lines, optionalText, safeHref, slugify, text } from "../validation";

/** `redirect` tells the Angular client to navigate (replaces Next.js redirect() in server actions). */
export type AdminState = { ok: boolean; message: string; at?: number; redirect?: string } | null;

const ok = (message: string): AdminState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): AdminState => ({ ok: false, message, at: Date.now() });

/**
 * Wraps every admin mutation: server-side permission check → validated write → audit log → cache refresh.
 * Errors are turned into user-facing messages; internal details are never leaked.
 */
async function guarded(permission: Permission, run: (actor: string) => Promise<string>): Promise<AdminState> {
  try {
    const session = await requirePermission(permission);
    const message = await run(session.name);
    return ok(message);
  } catch (err) {
    if (err instanceof ForbiddenError) return fail(err.message);
    if (err instanceof z.ZodError) return fail(err.issues[0]?.message ?? "Please check the form.");
    if (err instanceof UserError) return fail(err.message);
    console.error("[admin] action failed", err);
    return fail("Something went wrong. Please try again.");
  }
}

class UserError extends Error {}

const get = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const checked = (fd: FormData, k: string) => fd.get(k) === "on";

/* ═════════════ Generic list operations (toggle / reorder / delete) ═════════════ */

type ListKey = "slides" | "projects" | "posts" | "stories" | "partners" | "images" | "homeSections" | "scholarships" | "issues";

const LISTS: Record<ListKey, { label: string; edit: Permission; publish: Permission; del: Permission }> = {
  slides: { label: "carousel slide", edit: "carousel.manage", publish: "content.publish", del: "content.delete" },
  homeSections: { label: "homepage section", edit: "carousel.manage", publish: "carousel.manage", del: "users.manage" },
  projects: { label: "project", edit: "content.edit", publish: "content.publish", del: "content.delete" },
  posts: { label: "blog post", edit: "content.edit", publish: "content.publish", del: "content.delete" },
  stories: { label: "story", edit: "content.edit", publish: "content.publish", del: "content.delete" },
  partners: { label: "partner", edit: "partners.manage", publish: "partners.manage", del: "partners.manage" },
  images: { label: "gallery image", edit: "media.manage", publish: "media.manage", del: "media.manage" },
  scholarships: { label: "scholarship", edit: "scholarships.manage", publish: "scholarships.manage", del: "scholarships.manage" },
  issues: { label: "newsletter edition", edit: "newsletter.manage", publish: "newsletter.manage", del: "newsletter.manage" },
};

const listKey = z.enum(["slides", "projects", "posts", "stories", "partners", "images", "homeSections", "scholarships", "issues"]);
const itemName = (item: Record<string, unknown>) => String(item.heading ?? item.title ?? item.name ?? item.label ?? item.caption ?? item.id ?? item.key);

function findList(cms: Cms, key: ListKey) {
  return cms[key] as unknown as Record<string, unknown>[];
}

export async function toggleItem(_p: AdminState, fd: FormData): Promise<AdminState> {
  const key = listKey.parse(get(fd, "list"));
  const field = z.enum(["enabled", "status"]).parse(get(fd, "field"));
  const id = get(fd, "id");
  const perm = field === "status" ? LISTS[key].publish : LISTS[key].edit;
  return guarded(perm, async (actor) => {
    const detail = await mutate(
      (cms) => {
        const item = findList(cms, key).find((i) => (i.id ?? i.key) === id);
        if (!item) throw new UserError("Item not found.");
        if ("updatedAt" in item) item.updatedAt = now();
        if (field === "status") {
          if (key === "stories" && item.status !== "published" && !item.sample && !(item.consentRecorded && item.authorApproved))
            throw new UserError("Before publishing, record written consent and the author's approval of the final text (Edit → Consent & approval).");
          item.status = item.status === "published" ? "draft" : "published";
          if (item.status === "published" && "publishedAt" in item && !item.publishedAt) item.publishedAt = now();
          return `${itemName(item)} → ${item.status}`;
        }
        item.enabled = !item.enabled;
        return `${itemName(item)} → ${item.enabled ? "enabled" : "disabled"}`;
      },
      (detail) => ({ actor, action: field === "status" ? "publish" : "toggle", entity: LISTS[key].label, detail })
    );
    return `Updated: ${detail}`;
  });
}

export async function moveItem(_p: AdminState, fd: FormData): Promise<AdminState> {
  const key = listKey.parse(get(fd, "list"));
  const id = get(fd, "id");
  const dir = get(fd, "dir") === "up" ? -1 : 1;
  return guarded(LISTS[key].edit, async (actor) => {
    await mutate(
      (cms) => {
        const list = findList(cms, key);
        const hasOrder = list.every((i) => typeof i.order === "number");
        const scoped = key === "images" ? list.filter((i) => i.albumId === list.find((x) => x.id === id)?.albumId) : list;
        const sorted = hasOrder ? [...scoped].sort((a, b) => (a.order as number) - (b.order as number)) : scoped;
        const idx = sorted.findIndex((i) => (i.id ?? i.key) === id);
        const swap = idx + dir;
        if (idx < 0 || swap < 0 || swap >= sorted.length) return;
        if (hasOrder) {
          sorted.forEach((it, i) => (it.order = i + 1));
          [sorted[idx].order, sorted[swap].order] = [sorted[swap].order, sorted[idx].order];
        } else {
          [list[idx], list[swap]] = [list[swap], list[idx]];
        }
      },
      { actor, action: "reorder", entity: LISTS[key].label, detail: `Moved ${id} ${dir < 0 ? "up" : "down"}` }
    );
    return "Order updated.";
  });
}

export async function deleteItem(_p: AdminState, fd: FormData): Promise<AdminState> {
  const key = listKey.parse(get(fd, "list"));
  if (key === "homeSections") return fail("Homepage sections can be disabled, not deleted.");
  const id = get(fd, "id");
  return guarded(LISTS[key].del, async (actor) => {
    const name = await mutate(
      (cms) => {
        const list = findList(cms, key);
        const idx = list.findIndex((i) => i.id === id);
        if (idx < 0) throw new UserError("Item not found.");
        const n = itemName(list[idx]);
        list.splice(idx, 1);
        return n;
      },
      (n) => ({ actor, action: "delete", entity: LISTS[key].label, detail: `Deleted “${n}”` })
    );
    return `Deleted “${name}”.`;
  });
}

/* ═════════════ Carousel ═════════════ */

const slideSchema = z.object({
  heading: text(120, "Please add a heading."),
  description: optionalText(300),
  image: imageSrc,
  alt: text(200, "Please describe the image (alt text) for screen-reader users."),
  ctaLabel: optionalText(40),
  ctaHref: safeHref,
});

export async function saveSlide(_p: AdminState, fd: FormData): Promise<AdminState> {
  const id = get(fd, "id");
  return guarded("carousel.manage", async (actor) => {
    const data = slideSchema.parse(Object.fromEntries(fd));
    if (!!data.ctaLabel !== !!data.ctaHref) throw new UserError("Add both a button label and a link, or leave both empty.");
    const wantPublish = checked(fd, "publish");
    if (wantPublish) await requirePermission("content.publish");
    await mutate(
      (cms) => {
        const existing = cms.slides.find((s) => s.id === id);
        if (existing) Object.assign(existing, data, { updatedAt: now() }, wantPublish ? { status: "published" } : {});
        else
          cms.slides.push({
            id: newId(),
            ...data,
            enabled: true,
            status: wantPublish ? "published" : "draft",
            order: Math.max(0, ...cms.slides.map((s) => s.order)) + 1,
            updatedAt: now(),
          });
      },
      { actor, action: id ? "update" : "create", entity: "carousel slide", detail: data.heading }
    );
    return id ? "Slide saved." : wantPublish ? "Slide created and published." : "Slide created as a draft.";
  });
}

/* ═════════════ Homepage impact numbers ═════════════ */

/** A short display value like "100", "95%", "21+", "1,200" or "₹5L" (empty allowed for "current"). */
const statValue = (required: boolean) =>
  z
    .string()
    .trim()
    .max(12, "Keep numbers short (12 characters max), e.g. 100, 95% or 21+.")
    .refine((v) => !required || v.length > 0, "Each card needs a target.");

export async function saveImpactStats(_p: AdminState, fd: FormData): Promise<AdminState> {
  return guarded("carousel.manage", async (actor) => {
    await mutate(
      (cms) => {
        cms.impactStats = cms.impactStats.map((s, i) => ({
          id: s.id,
          label: text(40).parse(get(fd, `label_${i}`)),
          current: statValue(false).parse(get(fd, `current_${i}`)),
          target: statValue(true).parse(get(fd, `target_${i}`)),
          note: optionalText(80).parse(get(fd, `note_${i}`)),
        }));
      },
      { actor, action: "update", entity: "homepage impact numbers", detail: "Current & target values" }
    );
    return "Impact numbers saved. The homepage updates within a few seconds.";
  });
}

/* ═════════════ Projects ═════════════ */

const projectSchema = z.object({
  title: text(150),
  shortName: text(60),
  category: text(60),
  subtitle: optionalText(300),
  summary: text(300),
  location: optionalText(100),
  image: imageSrc,
  projectStatus: z.enum(["ongoing", "completed", "planned"]),
  introTitle: optionalText(150),
  introBody: optionalText(1000),
  activities: lines,
  outcomes: lines,
  seoTitle: optionalText(70),
  seoDescription: optionalText(170),
});

export async function saveProject(_p: AdminState, fd: FormData): Promise<AdminState> {
  const id = get(fd, "id");
  return guarded("content.edit", async (actor) => {
    const d = projectSchema.parse(Object.fromEntries(fd));
    const slug = slugify(get(fd, "slug") || d.title);
    await mutate(
      (cms) => {
        if (cms.projects.some((p) => p.slug === slug && p.id !== id)) throw new UserError("Another project already uses that URL slug.");
        const intro = d.introTitle && d.introBody ? { title: d.introTitle, body: d.introBody } : undefined;
        const fields = {
          slug,
          title: d.title,
          shortName: d.shortName,
          category: d.category,
          subtitle: d.subtitle || d.summary,
          summary: d.summary,
          location: d.location,
          image: d.image,
          projectStatus: d.projectStatus,
          intro,
          activities: d.activities,
          outcomes: d.outcomes,
          seoTitle: d.seoTitle,
          seoDescription: d.seoDescription,
        };
        const existing = cms.projects.find((p) => p.id === id);
        if (existing) Object.assign(existing, fields);
        else
          cms.projects.push({
            id: newId(),
            ...fields,
            features: [],
            gallery: [],
            status: "draft",
            order: cms.projects.length + 1,
            publishedAt: null,
          });
      },
      { actor, action: id ? "update" : "create", entity: "project", detail: d.title }
    );
    return id ? "Project saved." : "Project created as a draft. Publish it from the list when ready.";
  });
}

/* ═════════════ Blog ═════════════ */

const postSchema = z.object({
  title: text(150),
  excerpt: text(400),
  body: text(50_000, "Please write the post content."),
  image: imageSrc,
  category: text(60),
  author: text(80),
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a publication date."),
  seoTitle: optionalText(70),
  seoDescription: optionalText(170),
});

export async function savePost(_p: AdminState, fd: FormData): Promise<AdminState> {
  const id = get(fd, "id");
  return guarded("content.edit", async (actor) => {
    const d = postSchema.parse(Object.fromEntries(fd));
    const slug = slugify(get(fd, "slug") || d.title);
    if (!slug) throw new UserError("Please add a title.");
    const wantPublish = checked(fd, "publish");
    if (wantPublish) await requirePermission("content.publish");
    await mutate(
      (cms) => {
        if (cms.posts.some((p) => p.slug === slug && p.id !== id)) throw new UserError("Another post already uses that URL slug.");
        const fields = { ...d, slug, publishedAt: `${d.publishedAt}T09:00:00.000Z`, undated: false };
        const existing = cms.posts.find((p) => p.id === id);
        if (existing) Object.assign(existing, fields, wantPublish ? { status: "published" } : {});
        else cms.posts.push({ id: newId(), ...fields, gallery: [], status: wantPublish ? "published" : "draft" });
      },
      { actor, action: id ? "update" : "create", entity: "blog post", detail: `${d.title}${wantPublish ? " (published)" : ""}` }
    );
    return wantPublish ? "Post saved and published." : "Post saved.";
  });
}

/* ═════════════ Stories ═════════════ */

const storySchema = z.object({
  title: text(150),
  kind: z.enum(["Beneficiary story", "Field story", "Education success", "Community experience"]),
  excerpt: text(400),
  body: text(50_000),
  image: imageSrc,
});

export async function saveStory(_p: AdminState, fd: FormData): Promise<AdminState> {
  const id = get(fd, "id");
  return guarded("content.edit", async (actor) => {
    const d = storySchema.parse(Object.fromEntries(fd));
    const consent = checked(fd, "consentRecorded");
    const approved = checked(fd, "authorApproved");
    const slug = slugify(get(fd, "slug") || d.title);
    const unpublished = await mutate(
      (cms) => {
        if (cms.stories.some((s) => s.slug === slug && s.id !== id)) throw new UserError("Another story already uses that URL slug.");
        const existing = cms.stories.find((s) => s.id === id);
        const fields = { ...d, slug, consentRecorded: consent, authorApproved: approved };
        if (!existing) {
          cms.stories.push({ id: newId(), ...fields, gallery: [], sample: false, status: "draft", publishedAt: null });
          return false;
        }
        Object.assign(existing, fields);
        // Withdrawn consent or approval takes a live story off the website straight away.
        if (existing.status === "published" && !existing.sample && !(consent && approved)) {
          existing.status = "draft";
          return true;
        }
        return false;
      },
      (u) => ({ actor, action: id ? "update" : "create", entity: "story", detail: `${d.title}${u ? " (unpublished: consent/approval removed)" : ""}` })
    );
    return unpublished ? "Story saved and taken off the website, because consent or author approval is no longer recorded." : "Story saved.";
  });
}

/* ═════════════ Gallery ═════════════ */

export async function saveImage(_p: AdminState, fd: FormData): Promise<AdminState> {
  const id = get(fd, "id");
  return guarded("media.manage", async (actor) => {
    const d = z.object({ albumId: text(60), src: imageSrc, alt: text(200, "Alt text is required."), caption: optionalText(200) }).parse(Object.fromEntries(fd));
    await mutate(
      (cms) => {
        if (!cms.albums.some((a) => a.id === d.albumId)) throw new UserError("Please choose an album.");
        const existing = cms.images.find((i) => i.id === id);
        if (existing) Object.assign(existing, d);
        else cms.images.push({ id: newId(), ...d, order: cms.images.filter((i) => i.albumId === d.albumId).length + 1 });
      },
      { actor, action: id ? "update" : "create", entity: "gallery image", detail: d.caption || d.alt }
    );
    return id ? "Image details saved." : "Image added to the album.";
  });
}

export async function saveAlbum(_p: AdminState, fd: FormData): Promise<AdminState> {
  return guarded("media.manage", async (actor) => {
    const d = z.object({ title: text(80), category: text(60), description: optionalText(400) }).parse(Object.fromEntries(fd));
    await mutate(
      (cms) => {
        const slug = slugify(d.title);
        if (cms.albums.some((a) => a.slug === slug)) throw new UserError("An album with that name already exists.");
        cms.albums.push({ id: newId(), slug, ...d, cover: "", order: cms.albums.length + 1 });
      },
      { actor, action: "create", entity: "gallery album", detail: d.title }
    );
    return "Album created.";
  });
}

/* ═════════════ Partners ═════════════ */

export async function savePartner(_p: AdminState, fd: FormData): Promise<AdminState> {
  const id = get(fd, "id");
  return guarded("partners.manage", async (actor) => {
    const d = z
      .object({ name: text(100), category: text(60), description: optionalText(400), website: httpsUrl, logo: z.union([z.literal(""), imageSrc]) })
      .parse(Object.fromEntries(fd));
    await mutate(
      (cms) => {
        const existing = cms.partners.find((p) => p.id === id);
        if (existing) Object.assign(existing, d, { sample: false });
        else cms.partners.push({ id: newId(), ...d, enabled: true, order: cms.partners.length + 1, sample: false });
      },
      { actor, action: id ? "update" : "create", entity: "partner", detail: d.name }
    );
    return id ? "Partner saved." : "Partner added.";
  });
}

/* ═════════════ Scholarships ═════════════ */

export async function saveScholarships(_p: AdminState, fd: FormData): Promise<AdminState> {
  return guarded("scholarships.manage", async (actor) => {
    const page = z.object({ intro: text(1000), objectives: lines, impact: lines, enquiry: text(300) }).parse(Object.fromEntries(fd));
    const changes = await mutate(
      (cms) => {
        const changes: string[] = [];
        cms.scholarshipPage = page;
        for (const s of cms.scholarships) {
          const d = z
            .object({
              title: text(80),
              audience: text(200),
              amount: z.coerce.number({ message: "Amount must be a number." }).int().min(0).max(10_000_000),
              period: text(30),
              description: text(600),
            })
            .parse({
              title: fd.get(`${s.id}.title`),
              audience: fd.get(`${s.id}.audience`),
              amount: fd.get(`${s.id}.amount`),
              period: fd.get(`${s.id}.period`),
              description: fd.get(`${s.id}.description`),
            });
          if (d.amount !== s.amount) changes.push(`${s.title}: ₹${s.amount.toLocaleString("en-IN")} → ₹${d.amount.toLocaleString("en-IN")}`);
          Object.assign(s, d);
        }
        return changes;
      },
      (c) => ({ actor, action: "update", entity: "scholarships", detail: c.length ? c.join("; ") : "Updated scholarship text" })
    );
    return changes.length ? `Saved. ${changes.join("; ")}` : "Scholarship information saved.";
  });
}

/* ═════════════ Newsletter ═════════════ */

export async function saveCampaign(_p: AdminState, fd: FormData): Promise<AdminState> {
  return guarded("newsletter.manage", async (actor) => {
    const d = z.object({ subject: text(150), body: text(20_000) }).parse(Object.fromEntries(fd));
    await mutate(
      (cms) => {
        cms.campaigns.unshift({ id: newId(), ...d, status: "draft", createdAt: now(), sentAt: null, recipients: 0 });
      },
      { actor, action: "create", entity: "newsletter campaign", detail: d.subject }
    );
    return "Campaign draft saved.";
  });
}

export async function sendCampaign(_p: AdminState, fd: FormData): Promise<AdminState> {
  const id = get(fd, "id");
  return guarded("newsletter.send", async (actor) => {
    // Only verified, currently-subscribed addresses ever receive marketing email.
    const job = await mutate((cms) => {
      const c = cms.campaigns.find((x) => x.id === id);
      if (!c) throw new UserError("Campaign not found.");
      if (c.status === "sent") throw new UserError("This campaign has already been sent.");
      const recipients = cms.subscribers.filter((s) => s.status === "subscribed" && s.verifiedAt).map((s) => ({ email: s.email, token: s.token }));
      c.status = "sent";
      c.sentAt = now();
      c.recipients = recipients.length;
      return { subject: c.subject, body: c.body, recipients };
    });
    for (const r of job.recipients) {
      await sendEmail({
        to: r.email,
        kind: "newsletter-campaign",
        subject: job.subject,
        text: `${job.body}\n\n—\nNueva Asha Foundation, Patna, Bihar\nYou are receiving this because you subscribed on our website.\nUnsubscribe: ${siteUrl()}/newsletter/unsubscribe?token=${r.token}`,
      });
    }
    await mutate(() => undefined, { actor, action: "send", entity: "newsletter campaign", detail: `${job.subject} → ${job.recipients.length} recipient(s)` });
    return `Campaign sent to ${job.recipients.length} verified subscriber(s).`;
  });
}

/* ═════════════ Newsletter editions ═════════════ */

const issueSchema = z.object({
  title: text(150, "Please add a title for this edition."),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Please choose the month of this edition."),
  intro: optionalText(3000),
  cover: z.union([z.literal(""), imageSrc]),
});

export async function saveIssue(_p: AdminState, fd: FormData): Promise<AdminState> {
  const id = get(fd, "id");
  let createdId = "";
  const state = await guarded("newsletter.manage", async (actor) => {
    const d = issueSchema.parse({ ...Object.fromEntries(fd), cover: get(fd, "cover") });
    const storyIds = fd.getAll("storyIds").map(String);
    const slug = slugify(get(fd, "slug") || `${d.month}-${d.title}`);
    if (!slug) throw new UserError("Please add a title.");
    await mutate(
      (cms) => {
        if (cms.issues.some((i) => i.slug === slug && i.id !== id)) throw new UserError("Another edition already uses that URL slug.");
        if (storyIds.some((sid) => !cms.stories.some((s) => s.id === sid))) throw new UserError("One of the chosen stories no longer exists.");
        const existing = cms.issues.find((i) => i.id === id);
        if (existing) Object.assign(existing, d, { slug, storyIds, updatedAt: now() });
        else {
          createdId = newId();
          cms.issues.unshift({ id: createdId, ...d, slug, storyIds, items: [], status: "draft", publishedAt: null, sentAt: null, recipients: 0, updatedAt: now() });
        }
      },
      { actor, action: id ? "update" : "create", entity: "newsletter edition", detail: d.title }
    );
    return id ? "Edition saved." : "Edition created.";
  });
  if (createdId && state?.ok) return { ...state, redirect: `/admin/newsletter/issues/${createdId}` };
  return state;
}

const itemSchema = z.object({
  section: z.enum(Object.keys(ISSUE_SECTIONS) as [IssueSection, ...IssueSection[]]),
  title: text(150),
  body: text(10_000, "Please write a few lines for this item."),
  image: z.union([z.literal(""), imageSrc]),
  caption: optionalText(200),
  link: safeHref,
});

export async function saveIssueItem(_p: AdminState, fd: FormData): Promise<AdminState> {
  const issueId = get(fd, "issueId");
  const itemId = get(fd, "itemId");
  return guarded("newsletter.manage", async (actor) => {
    const d = itemSchema.parse({ ...Object.fromEntries(fd), image: get(fd, "image") });
    if (d.section === "photo" && !d.image) throw new UserError("A photo story needs a photograph.");
    if (d.image && d.section === "photo" && !d.caption) throw new UserError("Please add a caption describing the photograph.");
    await mutate(
      (cms) => {
        const issue = cms.issues.find((i) => i.id === issueId);
        if (!issue) throw new UserError("Edition not found.");
        const existing = issue.items.find((i) => i.id === itemId);
        if (existing) Object.assign(existing, d);
        else issue.items.push({ id: newId(), ...d, order: Math.max(0, ...issue.items.map((i) => i.order)) + 1 });
        issue.updatedAt = now();
      },
      { actor, action: itemId ? "update" : "create", entity: "newsletter item", detail: `${ISSUE_SECTIONS[d.section]}: ${d.title}` }
    );
    return itemId ? "Item saved." : `Added to ${ISSUE_SECTIONS[d.section]}.`;
  });
}

export async function deleteIssueItem(_p: AdminState, fd: FormData): Promise<AdminState> {
  const issueId = get(fd, "issueId");
  const itemId = get(fd, "itemId");
  return guarded("newsletter.manage", async (actor) => {
    const title = await mutate(
      (cms) => {
        const issue = cms.issues.find((i) => i.id === issueId);
        const idx = issue?.items.findIndex((i) => i.id === itemId) ?? -1;
        if (!issue || idx < 0) throw new UserError("Item not found.");
        issue.updatedAt = now();
        return issue.items.splice(idx, 1)[0].title;
      },
      (t) => ({ actor, action: "delete", entity: "newsletter item", detail: t })
    );
    return `Removed “${title}”.`;
  });
}

export async function moveIssueItem(_p: AdminState, fd: FormData): Promise<AdminState> {
  const issueId = get(fd, "issueId");
  const itemId = get(fd, "itemId");
  const dir = get(fd, "dir") === "up" ? -1 : 1;
  return guarded("newsletter.manage", async () => {
    await mutate((cms) => {
      const issue = cms.issues.find((i) => i.id === issueId);
      const item = issue?.items.find((i) => i.id === itemId);
      if (!issue || !item) throw new UserError("Item not found.");
      const sec = issue.items.filter((i) => i.section === item.section).sort((a, b) => a.order - b.order);
      const idx = sec.indexOf(item);
      const other = sec[idx + dir];
      if (other) [item.order, other.order] = [other.order, item.order];
    });
    return "Order updated.";
  });
}

/** Stories in an edition that are not yet cleared for publication (published + consent + author approval). */
function blockedStories(cms: Cms, issue: Issue) {
  return issue.storyIds
    .map((sid) => cms.stories.find((s) => s.id === sid))
    .filter((s): s is Story => !!s && !storyCleared(s))
    .map((s) => s.title);
}

function issueStories(cms: Cms, issue: Issue) {
  return issue.storyIds.map((sid) => cms.stories.find((s) => s.id === sid)).filter((s): s is Story => !!s);
}

export async function sendIssueTest(_p: AdminState, fd: FormData): Promise<AdminState> {
  const id = get(fd, "id");
  return guarded("newsletter.manage", async (actor) => {
    const session = await requirePermission("newsletter.manage");
    const cms = await getCms();
    const issue = cms.issues.find((i) => i.id === id);
    if (!issue) throw new UserError("Edition not found.");
    const mail = renderIssueEmail(issue, issueStories(cms, issue), { baseUrl: siteUrl(), unsubscribeUrl: null });
    await sendEmail({ to: session.email, kind: "newsletter-test", subject: `[TEST] ${mail.subject}`, text: mail.text, html: mail.html });
    await mutate(() => undefined, { actor, action: "send", entity: "newsletter edition", detail: `Test of “${issue.title}” to ${session.email}` });
    return `Test email sent to ${session.email}.`;
  });
}

export async function sendIssue(_p: AdminState, fd: FormData): Promise<AdminState> {
  const id = get(fd, "id");
  return guarded("newsletter.send", async (actor) => {
    // Claim the edition first (inside the write queue) so a double click can't send it twice.
    const job = await mutate((cms) => {
      const issue = cms.issues.find((x) => x.id === id);
      if (!issue) throw new UserError("Edition not found.");
      if (issue.sentAt) throw new UserError("This edition has already been sent.");
      if (issue.status !== "published") throw new UserError("Publish the edition on the website first, so the “View on our website” link works.");
      const blocked = blockedStories(cms, issue);
      if (blocked.length) throw new UserError(`These stories aren't cleared for publication yet (published, consent and author approval): ${blocked.join(", ")}.`);
      if (!issue.storyIds.length && !issue.items.length) throw new UserError("This edition is empty. Add a story or an item first.");
      // Only verified, currently-subscribed addresses ever receive the newsletter.
      const recipients = cms.subscribers.filter((s) => s.status === "subscribed" && s.verifiedAt).map((s) => ({ email: s.email, token: s.token }));
      issue.sentAt = now();
      issue.recipients = recipients.length;
      return { issue: structuredClone(issue), stories: issueStories(cms, issue), recipients };
    });
    for (const r of job.recipients) {
      const mail = renderIssueEmail(job.issue, job.stories, { baseUrl: siteUrl(), unsubscribeUrl: `${siteUrl()}/newsletter/unsubscribe?token=${r.token}` });
      await sendEmail({ to: r.email, kind: "newsletter-edition", subject: mail.subject, text: mail.text, html: mail.html });
    }
    await mutate(() => undefined, { actor, action: "send", entity: "newsletter edition", detail: `${job.issue.title} → ${job.recipients.length} recipient(s)` });
    return `Edition sent to ${job.recipients.length} verified subscriber(s).`;
  });
}

export async function setSubscriberStatus(_p: AdminState, fd: FormData): Promise<AdminState> {
  const id = get(fd, "id");
  return guarded("newsletter.manage", async (actor) => {
    let email = "";
    await mutate(
      (cms) => {
        const s = cms.subscribers.find((x) => x.id === id);
        if (!s) throw new UserError("Subscriber not found.");
        if (s.status === "unsubscribed") throw new UserError("Already unsubscribed. Only the subscriber can opt in again.");
        s.status = "unsubscribed";
        s.unsubscribedAt = now();
        email = s.email;
        cms.consentEvents.unshift({ id: newId(), subscriberId: s.id, type: "unsubscribed", at: s.unsubscribedAt });
      },
      { actor, action: "unsubscribe", entity: "subscriber", detail: "Unsubscribed by admin" }
    );
    return `${email} unsubscribed.`;
  });
}

/* ═════════════ Messages ═════════════ */

export async function markMessageRead(_p: AdminState, fd: FormData): Promise<AdminState> {
  const id = get(fd, "id");
  return guarded("messages.view", async () => {
    await mutate((cms) => {
      const m = cms.messages.find((x) => x.id === id);
      if (m) m.status = m.status === "new" ? "read" : "new";
    });
    return "Updated.";
  });
}

/* ═════════════ Media (Cloudinary uploads) ═════════════ */

export async function registerMedia(_p: AdminState, fd: FormData): Promise<AdminState> {
  return guarded("media.manage", async (actor) => {
    const cloud = process.env["CLOUDINARY_CLOUD_NAME"];
    if (!cloud) throw new UserError("Cloudinary is not configured yet.");
    const d = z
      .object({
        src: z.string().url(),
        publicId: text(200),
        alt: text(200, "Please add alt text describing the image."),
        blurred: z.enum(["0", "1"]).default("0"),
      })
      .parse(Object.fromEntries(fd));
    if (!d.src.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`)) throw new UserError("Upload URL is not from our Cloudinary account.");
    const note = d.blurred === "1" ? "Faces blurred on upload" : "Uploaded without face blurring";
    await mutate(
      (cms) => {
        cms.media.unshift({ id: newId(), src: d.src, publicId: d.publicId, alt: d.alt, source: "upload", note });
      },
      { actor, action: "upload", entity: "media", detail: `${d.publicId} (${note.toLowerCase()})` }
    );
    return "Image uploaded and added to the media library.";
  });
}
