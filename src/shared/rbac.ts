/**
 * Role-based access control. The permission matrix is the single source of truth and is
 * enforced inside every server action (see lib/auth/session.ts → requirePermission).
 * In Phase 5 roles/permissions move to the `roles`, `permissions`, `role_permissions`
 * tables so the foundation can adjust them without code changes.
 */

export const PERMISSIONS = {
  "content.edit": "Create and edit pages, projects, posts, stories",
  "content.publish": "Publish / unpublish content",
  "content.delete": "Delete content",
  "carousel.manage": "Manage homepage carousel and sections",
  "media.manage": "Upload and manage images and galleries",
  "partners.manage": "Manage partners & supporters",
  "scholarships.manage": "Edit scholarship amounts and details",
  "newsletter.manage": "View subscribers and prepare campaigns",
  "newsletter.send": "Send newsletter campaigns",
  "messages.view": "Read contact form submissions",
  "users.manage": "Create users, assign roles, disable accounts",
  "audit.view": "View audit logs",
} as const;

export type Permission = keyof typeof PERMISSIONS;

export const ROLES = {
  super_admin: { label: "Super Admin", description: "Complete system administration, users, security and all content." },
  admin: { label: "Admin", description: "Manages all website content, media and newsletter operations." },
  content_manager: { label: "Content Manager", description: "Manages approved content and media; updates website sections." },
  editor: { label: "Editor", description: "Creates and edits drafts. Publishing only if granted." },
} as const;

export type Role = keyof typeof ROLES;

const ALL = Object.keys(PERMISSIONS) as Permission[];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: ALL,
  admin: ALL.filter((p) => p !== "users.manage"),
  content_manager: ["content.edit", "content.publish", "carousel.manage", "media.manage", "partners.manage", "scholarships.manage"],
  editor: ["content.edit"],
};

export const can = (role: Role, permission: Permission) => ROLE_PERMISSIONS[role].includes(permission);

export const isRole = (v: unknown): v is Role => typeof v === "string" && v in ROLES;
