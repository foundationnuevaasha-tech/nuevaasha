import { ISSUE_SECTIONS, type Issue, type IssueSection } from './types';

/** "2026-11" → "November 2026" (shared by the website and the email renderer). */
export const monthLabel = (month: string) => new Date(`${month}-01T00:00:00Z`).toLocaleString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** The edition's non-empty sections in their fixed order, items sorted. */
export const sectionsInOrder = (issue: Issue) =>
  (Object.keys(ISSUE_SECTIONS) as IssueSection[])
    .map((key) => ({ key, label: ISSUE_SECTIONS[key], items: issue.items.filter((i) => i.section === key).sort((a, b) => a.order - b.order) }))
    .filter((s) => s.items.length > 0);
