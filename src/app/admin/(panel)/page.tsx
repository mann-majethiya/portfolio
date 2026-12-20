import type { Metadata } from 'next';
import Link from 'next/link';
import { count, desc, eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { disciplines, pages, projects, sections, siteSettings, skills } from '@/db/schema';
import { requireAdminSession } from '@/lib/auth-guard';

export const instant = false;

export const metadata: Metadata = {
  title: 'Dashboard',
};

interface RecentEditItem {
  id: string;
  kind: string;
  label: string;
  href: string;
  updatedAt: Date;
}

export default async function AdminDashboardPage() {
  await requireAdminSession();
  const db = getDb();

  const [
    [publishedCount],
    [draftCount],
    [draftPagesCount],
    [disciplineCount],
    [sectionCount],
    recentProjects,
    recentDisciplines,
    recentPages,
    recentSkills,
    recentSettings,
  ] = await Promise.all([
    db.select({ value: count() }).from(projects).where(eq(projects.status, 'published')),
    db.select({ value: count() }).from(projects).where(eq(projects.status, 'draft')),
    db.select({ value: count() }).from(pages).where(eq(pages.status, 'draft')),
    db.select({ value: count() }).from(disciplines),
    db.select({ value: count() }).from(sections),
    db
      .select({ id: projects.id, title: projects.title, updatedAt: projects.updatedAt })
      .from(projects)
      .orderBy(desc(projects.updatedAt))
      .limit(5),
    db
      .select({ id: disciplines.id, title: disciplines.title, updatedAt: disciplines.updatedAt })
      .from(disciplines)
      .orderBy(desc(disciplines.updatedAt))
      .limit(5),
    db
      .select({ id: pages.id, title: pages.title, updatedAt: pages.updatedAt })
      .from(pages)
      .orderBy(desc(pages.updatedAt))
      .limit(5),
    db
      .select({ id: skills.id, name: skills.name, updatedAt: skills.updatedAt })
      .from(skills)
      .orderBy(desc(skills.updatedAt))
      .limit(5),
    db
      .select({
        id: siteSettings.id,
        siteName: siteSettings.siteName,
        updatedAt: siteSettings.updatedAt,
      })
      .from(siteSettings)
      .orderBy(desc(siteSettings.updatedAt))
      .limit(2),
  ]);

  const recentEdits: RecentEditItem[] = [
    ...recentProjects.map((r) => ({
      id: `project-${r.id}`,
      kind: 'Project',
      label: r.title,
      href: '/admin/projects',
      updatedAt: r.updatedAt,
    })),
    ...recentDisciplines.map((r) => ({
      id: `discipline-${r.id}`,
      kind: 'Discipline',
      label: r.title,
      href: '/admin/disciplines',
      updatedAt: r.updatedAt,
    })),
    ...recentPages.map((r) => ({
      id: `page-${r.id}`,
      kind: 'Page',
      label: r.title,
      href: '/admin/pages',
      updatedAt: r.updatedAt,
    })),
    ...recentSkills.map((r) => ({
      id: `skill-${r.id}`,
      kind: 'Skill',
      label: r.name,
      href: '/admin/skills',
      updatedAt: r.updatedAt,
    })),
    ...recentSettings.map((r) => ({
      id: `settings-${r.id}`,
      kind: 'Settings',
      label: `${r.siteName} settings`,
      href: '/admin/settings',
      updatedAt: r.updatedAt,
    })),
  ]
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 5);

  const stats = [
    { label: 'Published projects', value: publishedCount?.value ?? 0, href: '/admin/projects' },
    { label: 'Draft projects', value: draftCount?.value ?? 0, href: '/admin/projects' },
    { label: 'Draft pages', value: draftPagesCount?.value ?? 0, href: '/admin/pages' },
    { label: 'Disciplines', value: disciplineCount?.value ?? 0, href: '/admin/disciplines' },
    { label: 'Sections', value: sectionCount?.value ?? 0, href: '/admin/pages' },
  ];

  const quickLinks = [
    { label: 'New project', href: '/admin/projects' },
    { label: 'Edit home page', href: '/admin/pages' },
    { label: 'Upload media', href: '/admin/media' },
    { label: 'Account settings', href: '/admin/settings/account' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Dashboard</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Overview of portfolio content and recent updates.
        </p>
      </div>

      {/* Counts */}
      <section
        aria-label="Content counts"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-lg border border-neutral-200 bg-white p-5 transition hover:border-neutral-300"
          >
            <p className="text-sm text-neutral-600">{stat.label}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-neutral-900">
              {stat.value}
            </p>
          </Link>
        ))}
      </section>

      {/* Quick actions */}
      <section aria-label="Quick actions" className="space-y-3">
        <h2 className="text-sm font-semibold text-neutral-900">Quick actions</h2>
        <div className="flex flex-wrap gap-2.5">
          {quickLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Recent edits */}
      <section aria-label="Recent edits" className="space-y-3">
        <h2 className="text-sm font-semibold text-neutral-900">Recent edits</h2>
        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
          {recentEdits.length === 0 ? (
            <p className="p-6 text-sm text-neutral-600">No content edits recorded yet.</p>
          ) : (
            <ul className="divide-y divide-neutral-200">
              {recentEdits.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="flex flex-col justify-between gap-1 px-5 py-3.5 transition hover:bg-neutral-50 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <span className="mr-2 inline-block rounded bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700">
                        {item.kind}
                      </span>
                      <span className="text-sm font-medium text-neutral-900">{item.label}</span>
                    </div>
                    <time
                      dateTime={item.updatedAt.toISOString()}
                      className="shrink-0 text-xs text-neutral-500"
                    >
                      {item.updatedAt.toISOString().slice(0, 16).replace('T', ' ')} UTC
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
