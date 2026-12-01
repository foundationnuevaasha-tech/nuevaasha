import type { Type } from '@angular/core';
import { Routes } from '@angular/router';
import { adminGuard } from './admin/admin-guard';
import { SiteLayout } from './layout/site-layout';
import * as legal from './pages/legal-content';

/**
 * Public site routes (same URLs as the Next.js site). Pages are lazy-loaded so each visitor
 * downloads only the code for the page they open.
 */
const admin = (title: string, load: () => Promise<Type<unknown>>) => ({ title: `${title} · Admin`, loadComponent: load });

export const routes: Routes = [
  /* ── Admin dashboard (browser-rendered; every data view and action is re-checked on the server) ── */
  { path: 'admin/login', ...admin('Sign in', () => import('./admin/pages/login').then((m) => m.AdminLoginPage)) },
  {
    path: 'admin',
    loadComponent: () => import('./admin/admin-layout').then((m) => m.AdminLayout),
    canActivate: [adminGuard],
    children: [
      { path: '', pathMatch: 'full', ...admin('Dashboard', () => import('./admin/pages/dashboard').then((m) => m.AdminDashboardPage)) },
      { path: 'homepage', ...admin('Homepage & carousel', () => import('./admin/pages/content').then((m) => m.AdminHomepagePage)) },
      { path: 'homepage/slides/:id', ...admin('Edit slide', () => import('./admin/pages/content').then((m) => m.AdminSlidePage)) },
      { path: 'projects', ...admin('Projects', () => import('./admin/pages/content').then((m) => m.AdminProjectsPage)) },
      { path: 'projects/:id', ...admin('Edit project', () => import('./admin/pages/content').then((m) => m.AdminProjectPage)) },
      { path: 'blog', ...admin('Blog & updates', () => import('./admin/pages/content').then((m) => m.AdminBlogPage)) },
      { path: 'blog/:id', ...admin('Edit post', () => import('./admin/pages/content').then((m) => m.AdminPostPage)) },
      { path: 'stories', ...admin('Stories', () => import('./admin/pages/content').then((m) => m.AdminStoriesPage)) },
      { path: 'stories/:id', ...admin('Edit story', () => import('./admin/pages/content').then((m) => m.AdminStoryPage)) },
      { path: 'scholarships', ...admin('Scholarships', () => import('./admin/pages/media').then((m) => m.AdminScholarshipsPage)) },
      { path: 'partners', ...admin('Partners', () => import('./admin/pages/media').then((m) => m.AdminPartnersPage)) },
      { path: 'gallery', ...admin('Gallery', () => import('./admin/pages/media').then((m) => m.AdminGalleryPage)) },
      { path: 'media', ...admin('Media library', () => import('./admin/pages/media').then((m) => m.AdminMediaPage)) },
      { path: 'newsletter', ...admin('Newsletter', () => import('./admin/pages/comms').then((m) => m.AdminNewsletterPage)) },
      { path: 'newsletter/issues', ...admin('Newsletter editions', () => import('./admin/pages/comms').then((m) => m.AdminIssuesPage)) },
      { path: 'newsletter/issues/:id', ...admin('Edit newsletter edition', () => import('./admin/pages/comms').then((m) => m.AdminIssuePage)) },
      { path: 'messages', ...admin('Contact messages', () => import('./admin/pages/comms').then((m) => m.AdminMessagesPage)) },
      { path: 'outbox', ...admin('Email outbox', () => import('./admin/pages/comms').then((m) => m.AdminOutboxPage)) },
      { path: 'audit', ...admin('Audit log', () => import('./admin/pages/comms').then((m) => m.AdminAuditPage)) },
      { path: 'account', ...admin('My account', () => import('./admin/pages/people').then((m) => m.AdminAccountPage)) },
      { path: 'users', ...admin('Users & roles', () => import('./admin/pages/people').then((m) => m.AdminUsersPage)) },
    ],
  },

  /* ── Public site ── */
  {
    path: '',
    component: SiteLayout,
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/home').then((m) => m.HomePage) },
      { path: 'about', loadComponent: () => import('./pages/about').then((m) => m.AboutPage) },
      { path: 'donate', loadComponent: () => import('./pages/donate').then((m) => m.DonatePage) },
      { path: 'scholarships', loadComponent: () => import('./pages/scholarships').then((m) => m.ScholarshipsPage) },
      { path: 'naf-stars-2026', loadComponent: () => import('./pages/naf-stars-2026').then((m) => m.NafStars2026Page) },
      { path: 'gallery', loadComponent: () => import('./pages/gallery').then((m) => m.GalleryPage) },
      { path: 'newsletter', loadComponent: () => import('./pages/newsletter').then((m) => m.NewsletterPage) },
      { path: 'newsletter/confirm', data: { kind: 'confirm' }, loadComponent: () => import('./pages/newsletter').then((m) => m.NewsletterTokenPage) },
      { path: 'newsletter/unsubscribe', data: { kind: 'unsubscribe' }, loadComponent: () => import('./pages/newsletter').then((m) => m.NewsletterTokenPage) },
      { path: 'newsletter/issues/:slug', loadComponent: () => import('./pages/newsletter').then((m) => m.IssuePage) },
      { path: 'projects', loadComponent: () => import('./pages/projects').then((m) => m.ProjectsPage) },
      { path: 'projects/:slug', loadComponent: () => import('./pages/project-detail').then((m) => m.ProjectDetailPage) },
      { path: 'stories', loadComponent: () => import('./pages/stories').then((m) => m.StoriesPage) },
      { path: 'stories/:slug', loadComponent: () => import('./pages/stories').then((m) => m.StoryPage) },
      { path: 'blog', loadComponent: () => import('./pages/blog').then((m) => m.BlogPage) },
      { path: 'blog/page/:n', loadComponent: () => import('./pages/blog').then((m) => m.BlogPage) },
      { path: 'blog/:slug', loadComponent: () => import('./pages/blog').then((m) => m.PostPage) },
      { path: 'partners', loadComponent: () => import('./pages/partners').then((m) => m.PartnersPage) },
      { path: 'contact', loadComponent: () => import('./pages/contact').then((m) => m.ContactPage) },
      { path: 'privacy-policy', title: 'Privacy Policy', data: { page: legal.privacy }, loadComponent: () => import('./pages/legal-page').then((m) => m.LegalPage) },
      { path: 'refund-policy', title: 'Refund Policy', data: { page: legal.refund }, loadComponent: () => import('./pages/legal-page').then((m) => m.LegalPage) },
      { path: 'terms-and-conditions', title: 'Terms and Conditions', data: { page: legal.terms }, loadComponent: () => import('./pages/legal-page').then((m) => m.LegalPage) },
      { path: '**', loadComponent: () => import('./pages/not-found').then((m) => m.NotFoundPage) },
    ],
  },
];
